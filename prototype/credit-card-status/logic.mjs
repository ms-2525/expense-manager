/**
 * PROTOTYPE (throwaway) — pure credit-card status math.
 *
 * Question: Does open-no-pay + FIFO on closed + CF (unpaid|credit) +
 * Due=CF+activity + opening pot feel right across real-ish timelines?
 *
 * Model:
 * - Each closed pot’s FIFO obligation = its own activity only (opening pot = opening outstanding).
 * - CF on a pot = snapshot at bill-open: older unpaid remaining − free credit (credit → negative CF).
 * - Due (display) = CF + activity.
 * - Paid/pending on pot = FIFO against that pot’s activity remaining.
 * - Open pot: no payments; CF = live older unpaid − credit; position = CF + activity so far.
 *
 * Portable: no I/O. Do not ship.
 */

function parseIso(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

function toIso(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function daysInMonth(y, m) {
  return new Date(y, m, 0).getDate();
}

function clampDay(y, m, preferred) {
  return Math.min(Math.max(1, preferred), daysInMonth(y, m));
}

function addDaysIso(iso, days) {
  const { y, m, d } = parseIso(iso);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toIso(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

function addMonths(y, m, delta) {
  const dt = new Date(y, m - 1 + delta, 1);
  return { y: dt.getFullYear(), m: dt.getMonth() + 1 };
}

function cmpIso(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function closeInMonth(y, m, cycleDay) {
  return toIso(y, m, clampDay(y, m, cycleDay));
}

export function previousClose(beforeIso, cycleDay) {
  let { y, m } = parseIso(beforeIso);
  for (let i = 0; i < 48; i++) {
    const c = closeInMonth(y, m, cycleDay);
    if (cmpIso(c, beforeIso) < 0) return c;
    ({ y, m } = addMonths(y, m, -1));
  }
  throw new Error('previousClose: failed');
}

export function openWindow(todayIso, cycleDay, graceDays) {
  const t = parseIso(todayIso);
  let close = closeInMonth(t.y, t.m, cycleDay);
  if (cmpIso(todayIso, close) > 0) {
    const n = addMonths(t.y, t.m, 1);
    close = closeInMonth(n.y, n.m, cycleDay);
  }
  const prev = previousClose(close, cycleDay);
  const start = addDaysIso(prev, 1);
  return {
    id: `open:${close}`,
    startIso: start,
    closeIso: close,
    dueIso: addDaysIso(close, graceDays),
    isOpen: true,
  };
}

/** Newest first: open + `closedCount` closed. */
export function buildWindows(todayIso, cycleDay, graceDays, closedCount = 12) {
  const open = openWindow(todayIso, cycleDay, graceDays);
  const out = [open];
  let cursorClose = open.closeIso;
  for (let i = 0; i < closedCount; i++) {
    const close = previousClose(cursorClose, cycleDay);
    const prev = previousClose(close, cycleDay);
    const start = addDaysIso(prev, 1);
    out.push({
      id: `closed:${close}`,
      startIso: start,
      closeIso: close,
      dueIso: addDaysIso(close, graceDays),
      isOpen: false,
    });
    cursorClose = close;
  }
  return out;
}

export function signedCashbackMinor(amountMinor, percentBp, type) {
  if (type === 'transfer' || !percentBp) return 0;
  const base = Math.round((amountMinor * percentBp) / 10_000);
  return type === 'income' ? -base : base;
}

export function classifyTx(tx) {
  if (tx.type === 'expense') {
    if (tx.amountMinor > 0) return 'activity';
    if (tx.amountMinor < 0) return 'payment';
    return 'ignore';
  }
  if (tx.type === 'income') return tx.amountMinor !== 0 ? 'payment' : 'ignore';
  if (tx.type === 'transfer') {
    if (tx.flow === 'out' && tx.amountMinor > 0) return 'activity';
    if (tx.flow === 'in' && tx.amountMinor > 0) return 'payment';
  }
  return 'ignore';
}

export function paymentMagnitude(tx) {
  if (tx.type === 'expense' && tx.amountMinor < 0) return -tx.amountMinor;
  if (tx.type === 'income') return Math.abs(tx.amountMinor);
  if (tx.type === 'transfer' && tx.flow === 'in') return tx.amountMinor;
  return 0;
}

export function activityMagnitude(tx) {
  if (tx.type === 'expense' && tx.amountMinor > 0) return tx.amountMinor;
  if (tx.type === 'transfer' && tx.flow === 'out') return tx.amountMinor;
  return 0;
}

function inRange(date, start, end) {
  return cmpIso(date, start) >= 0 && cmpIso(date, end) <= 0;
}

function sumActivity(txs, start, end) {
  let s = 0;
  for (const tx of txs) {
    if (!inRange(tx.date, start, end)) continue;
    if (classifyTx(tx) === 'activity') s += activityMagnitude(tx);
  }
  return s;
}

function sumCashback(txs, start, end, todayIso, capToday) {
  let s = 0;
  for (const tx of txs) {
    if (!inRange(tx.date, start, end)) continue;
    if (capToday && cmpIso(tx.date, todayIso) > 0) continue;
    s += signedCashbackMinor(tx.amountMinor, tx.cashbackBp || 0, tx.type);
  }
  return s;
}

function computeOutstanding(account, txs) {
  let bal = account.openingOutstandingMinor;
  for (const tx of txs) {
    const k = classifyTx(tx);
    if (k === 'activity') bal += activityMagnitude(tx);
    else if (k === 'payment') bal -= paymentMagnitude(tx);
  }
  return bal;
}

/**
 * @param {object} account
 * @param {Array} txs
 * @param {string} todayIso
 */
export function buildCreditCardStatus(account, txs, todayIso) {
  const incomplete =
    account.billingCycleDay == null || account.graceDays == null;
  const outstanding = computeOutstanding(account, txs);

  if (incomplete) {
    return { incomplete: true, outstandingMinor: outstanding, hub: null, cycles: [] };
  }

  const windows = buildWindows(
    todayIso,
    account.billingCycleDay,
    account.graceDays,
    12,
  );
  const open = windows[0];
  const closedChrono = windows.filter((w) => !w.isOpen).slice().reverse();

  /** @type {Record<string, any>} */
  const pots = {};
  const order = []; // chronological pot ids

  let creditMinor = 0;
  let lastCreditPayment = null;

  if (account.openingOutstandingMinor > 0) {
    const id = 'opening';
    pots[id] = basePot({
      id,
      label: 'Opening outstanding',
      window: null,
      activityMinor: account.openingOutstandingMinor,
      cashbackMinor: 0,
      remaining: account.openingOutstandingMinor,
    });
    order.push(id);
  } else if (account.openingOutstandingMinor < 0) {
    creditMinor = -account.openingOutstandingMinor;
    lastCreditPayment = {
      date: account.openingAsOfDate,
      id: 'opening-credit',
      note: 'Opening credit balance',
    };
  }

  for (const w of closedChrono) {
    const activity = sumActivity(txs, w.startIso, w.closeIso);
    pots[w.id] = basePot({
      id: w.id,
      label: `${w.startIso} → ${w.closeIso}`,
      window: w,
      activityMinor: activity,
      cashbackMinor: sumCashback(txs, w.startIso, w.closeIso, todayIso, false),
      remaining: activity,
    });
    order.push(w.id);
  }

  // Snapshot CF at bill-open (day after close; opening as-of for opening pot)
  const billOpen = [];
  if (pots.opening) {
    billOpen.push({ date: account.openingAsOfDate, potId: 'opening', sort: 0 });
  }
  for (const w of closedChrono) {
    billOpen.push({ date: addDaysIso(w.closeIso, 1), potId: w.id, sort: 0 });
  }

  const pays = [];
  for (const tx of txs) {
    if (classifyTx(tx) !== 'payment') continue;
    const mag = paymentMagnitude(tx);
    if (mag <= 0) continue;
    pays.push({ date: tx.date, potId: null, sort: 1, tx, amount: mag });
  }

  const events = [...billOpen, ...pays].sort((a, b) => {
    const c = cmpIso(a.date, b.date);
    if (c !== 0) return c;
    return a.sort - b.sort;
  });

  /** pot ids activated, still with remaining > 0, oldest first */
  const unpaid = [];
  /** pots that have been activated (bill opened) */
  const activated = new Set();

  function olderUnpaidSum(beforePotId) {
    let s = 0;
    for (const id of order) {
      if (id === beforePotId) break;
      if (!activated.has(id)) continue;
      s += pots[id].remaining;
    }
    return s;
  }

  for (const ev of events) {
    if (ev.potId && ev.sort === 0) {
      // bill open
      const pot = pots[ev.potId];
      const older = olderUnpaidSum(ev.potId);
      let cf = older - creditMinor;
      const creditSource = creditMinor > 0 ? lastCreditPayment : null;
      // Consume free credit into this CF snapshot
      creditMinor = 0;

      pot.cfMinor = cf;
      pot.dueMinor = cf + pot.activityMinor;
      pot.paidMinor = 0;
      pot.remaining = pot.activityMinor; // FIFO only on own activity
      activated.add(ev.potId);

      // If CF already negative enough that "statement due" is 0 and activity
      // covered by credit: mark covered-by-prior when activity also cleared by credit.
      if (cf < 0) {
        const cover = Math.min(pot.activityMinor, -cf);
        pot.remaining = pot.activityMinor - cover;
        // leftover credit after covering activity
        const creditLeft = -cf - cover;
        if (creditLeft > 0) {
          creditMinor = creditLeft;
          lastCreditPayment = creditSource || lastCreditPayment;
        }
        if (pot.remaining <= 0) {
          pot.remaining = 0;
          pot.color = 'green';
          pot.coveredByPrior = creditSource
            ? {
                paymentDateIso: creditSource.date,
                paymentId: creditSource.id,
                note: 'Covered by payment(s) from last cycle',
              }
            : null;
          pot.fullyPaidDateIso = creditSource?.date || ev.date;
        } else {
          unpaid.push(ev.potId);
          pot.color = 'red';
        }
      } else if (pot.remaining <= 0) {
        pot.color = 'green';
        pot.fullyPaidDateIso = ev.date;
      } else {
        unpaid.push(ev.potId);
        pot.color = 'red';
      }
      continue;
    }

    // payment — FIFO closed pots only
    let left = ev.amount;
    while (left > 0 && unpaid.length) {
      const pot = pots[unpaid[0]];
      const take = Math.min(left, pot.remaining);
      pot.remaining -= take;
      pot.paidMinor += take;
      pot.payments.push({ date: ev.date, amountMinor: take, txId: ev.tx.id });
      left -= take;
      if (pot.remaining <= 0) {
        pot.remaining = 0;
        pot.color = 'green';
        pot.fullyPaidDateIso = ev.date;
        pot.coveredByPrior = null;
        unpaid.shift();
      }
    }
    if (left > 0) {
      creditMinor += left;
      lastCreditPayment = {
        date: ev.date,
        id: ev.tx.id,
        note: 'Excess payment',
      };
    }
  }

  // Finalize closed pot display pending = own remaining (activity left)
  for (const id of order) {
    const pot = pots[id];
    if (!activated.has(id)) continue;
    pot.pendingMinor = pot.remaining;
    // Statement-level pending for hub = CF snapshot + remaining activity, floored at 0
    // (CF was frozen; for simplicity hub uses own pending + note)
    pot.statementPendingMinor = Math.max(0, pot.cfMinor) + pot.remaining;
    if (pot.pendingMinor > 0) pot.color = 'red';
    else pot.color = 'green';
    if (pot.window) {
      pot.dueCountdown = countdownDue(
        pot.window.dueIso,
        todayIso,
        pot.pendingMinor,
      );
    }
  }

  // Open cycle
  const endAct = minIso(open.closeIso, todayIso);
  const openActivity = sumActivity(txs, open.startIso, endAct);
  const openCashback = sumCashback(txs, open.startIso, open.closeIso, todayIso, true);
  let olderLive = 0;
  for (const id of unpaid) olderLive += pots[id].remaining;
  const openCf = olderLive - creditMinor;
  const openDue = openCf + openActivity;
  const openPot = {
    id: open.id,
    label: `${open.startIso} → ${open.closeIso}`,
    window: open,
    isOpen: true,
    activityMinor: openActivity,
    cfMinor: openCf,
    dueMinor: openDue,
    paidMinor: 0,
    pendingMinor: null,
    cashbackMinor: openCashback,
    fullyPaidDateIso: null,
    coveredByPrior: null,
    payments: [],
    color: 'blue',
    balancePositionMinor: openDue,
    statementCountdown: countdownStatement(open.closeIso, todayIso),
    dueCountdown: null,
  };

  const closedNewest = closedChrono
    .slice()
    .reverse()
    .map((w) => pots[w.id])
    .filter(Boolean);

  const cycles = [openPot, ...closedNewest];

  // Only show pots that are "relevant": open + closed with activity or payments or within window list
  // (all 12 closed always listed)

  const lastClosed = closedNewest[0] || null;

  const hub = {
    outstandingMinor: outstanding,
    currentPeriod: {
      startIso: open.startIso,
      closeIso: open.closeIso,
      dueIso: open.dueIso,
    },
    statementCountdown: openPot.statementCountdown,
    openBalancePositionMinor: openPot.balancePositionMinor,
    lastStatement: lastClosed
      ? {
          dueMinor: lastClosed.dueMinor,
          paidMinor: lastClosed.paidMinor,
          pendingMinor: lastClosed.pendingMinor,
          statementPendingMinor: lastClosed.statementPendingMinor,
          dueIso: lastClosed.window.dueIso,
          period: {
            startIso: lastClosed.window.startIso,
            closeIso: lastClosed.window.closeIso,
          },
          fullyPaidDateIso: lastClosed.fullyPaidDateIso,
          coveredByPrior: lastClosed.coveredByPrior,
          dueCountdown: lastClosed.dueCountdown,
        }
      : null,
    limit:
      account.creditLimitMinor != null
        ? {
            totalMinor: account.creditLimitMinor,
            usedMinor: outstanding,
            availableMinor: account.creditLimitMinor - outstanding,
          }
        : null,
    creditMinorPool: creditMinor,
  };

  return {
    incomplete: false,
    outstandingMinor: outstanding,
    hub,
    cycles,
    debug: { unpaid: [...unpaid], creditMinor, order },
  };
}

function basePot(p) {
  return {
    cfMinor: 0,
    dueMinor: 0,
    paidMinor: 0,
    pendingMinor: 0,
    remaining: 0,
    fullyPaidDateIso: null,
    coveredByPrior: null,
    payments: [],
    color: 'red',
    isOpen: false,
    ...p,
  };
}

function minIso(a, b) {
  return cmpIso(a, b) <= 0 ? a : b;
}

function daysBetween(fromIso, toIso) {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  const da = new Date(a.y, a.m - 1, a.d);
  const db = new Date(b.y, b.m - 1, b.d);
  return Math.round((db - da) / 86400000);
}

export function countdownStatement(closeIso, todayIso) {
  const n = daysBetween(todayIso, closeIso);
  if (n > 0) return { kind: 'statement_in', days: n, label: `Statement in ${n} days` };
  if (n === 0) return { kind: 'statement_today', days: 0, label: 'Statement today' };
  return { kind: 'statement_passed', days: n, label: 'Statement closed' };
}

export function countdownDue(dueIso, todayIso, pendingMinor) {
  if (pendingMinor != null && pendingMinor <= 0) {
    return { kind: 'paid', days: 0, label: 'Paid' };
  }
  const n = daysBetween(todayIso, dueIso);
  if (n > 0) return { kind: 'due_in', days: n, label: `Due in ${n} days` };
  if (n === 0) return { kind: 'due_today', days: 0, label: 'Due today' };
  return { kind: 'overdue', days: -n, label: `Overdue by ${-n} days` };
}

/** Minor units: ₹1 = 100. */
export function sampleScenario() {
  const account = {
    name: 'HDFC Millennia',
    billingCycleDay: 20,
    graceDays: 20,
    openingOutstandingMinor: 5000_00, // ₹5,000.00
    openingAsOfDate: '2026-04-01',
    creditLimitMinor: 50_000_00,
  };

  const txs = [
    { id: 'e1', date: '2026-05-02', type: 'expense', amountMinor: 8000_00, cashbackBp: 100 },
    { id: 'e2', date: '2026-05-10', type: 'expense', amountMinor: 2000_00, cashbackBp: 100 },
    { id: 'p1', date: '2026-05-25', type: 'transfer', flow: 'in', amountMinor: 10000_00, cashbackBp: 0 },
    { id: 'e3', date: '2026-06-05', type: 'expense', amountMinor: 12000_00, cashbackBp: 200 },
    { id: 'r1', date: '2026-06-08', type: 'expense', amountMinor: -500_00, cashbackBp: 200 },
    { id: 'p2', date: '2026-06-28', type: 'transfer', flow: 'in', amountMinor: 20000_00, cashbackBp: 0 },
    { id: 'e4', date: '2026-07-03', type: 'expense', amountMinor: 4500_00, cashbackBp: 100 },
    { id: 'e5', date: '2026-07-12', type: 'expense', amountMinor: 1200_00, cashbackBp: 100 },
    { id: 't1', date: '2026-07-14', type: 'transfer', flow: 'out', amountMinor: 300_00, cashbackBp: 0 },
  ];

  return { account, txs, todayIso: '2026-07-15' };
}

export function fmt(minor) {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}₹${whole.toLocaleString('en-IN')}.${frac}`;
}
