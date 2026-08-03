/**
 * PROTOTYPE TUI — drive credit-card status logic.
 * Run: npm run prototype:cc-status
 * Quit: q
 */
import * as readline from 'node:readline';
import {
  buildCreditCardStatus,
  buildWindows,
  sampleScenario,
  fmt,
} from './logic.mjs';

const B = (s) => `\x1b[1m${s}\x1b[0m`;
const D = (s) => `\x1b[2m${s}\x1b[0m`;
const R = (s) => `\x1b[31m${s}\x1b[0m`;
const G = (s) => `\x1b[32m${s}\x1b[0m`;
const U = (s) => `\x1b[34m${s}\x1b[0m`;

let scenario = sampleScenario('default');
let extraPay = 0;

function state() {
  const txs = [...scenario.txs];
  if (extraPay > 0) {
    txs.push({
      id: `extra-${extraPay}`,
      date: scenario.todayIso,
      type: 'transfer',
      flow: 'in',
      amountMinor: extraPay,
      cashbackBp: 0,
    });
  }
  txs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id)));
  return buildCreditCardStatus(scenario.account, txs, scenario.todayIso);
}

function colorLine(c, text) {
  if (c === 'blue') return U(text);
  if (c === 'green') return G(text);
  if (c === 'red') return R(text);
  return text;
}

function render() {
  console.clear();
  const s = state();
  const a = scenario.account;
  console.log(B('PROTOTYPE — Credit card status logic'));
  console.log(D('Question: FIFO + CF + open-no-pay + Due=CF+activity'));
  console.log('');
  console.log(B('Account'), a.name);
  console.log(
    D(`cycle day ${a.billingCycleDay}  grace ${a.graceDays}  today ${scenario.todayIso}`),
  );
  console.log(D(`opening ${fmt(a.openingOutstandingMinor)} as of ${a.openingAsOfDate}`));
  console.log('');

  if (s.incomplete) {
    console.log(R('INCOMPLETE billing details'));
    return;
  }

  const h = s.hub;
  console.log(B('── HUB ──'));
  console.log('Outstanding', fmt(h.outstandingMinor));
  console.log(
    'Current period',
    `${h.currentPeriod.startIso} → ${h.currentPeriod.closeIso}`,
    D(h.statementCountdown.label),
  );
  console.log('Open balance position', fmt(h.openBalancePositionMinor));
  if (h.limit) {
    console.log(
      'Limit',
      fmt(h.limit.totalMinor),
      'Used',
      fmt(h.limit.usedMinor),
      'Available',
      fmt(h.limit.availableMinor),
    );
  }
  if (!h.lastStatement) {
    console.log(D('Last statement: No statement closed yet'));
  } else {
    const L = h.lastStatement;
    console.log(B('Last statement'), `${L.period.startIso} → ${L.period.closeIso}`);
    console.log(
      '  Due',
      fmt(L.dueMinor),
      'Paid',
      fmt(L.paidMinor),
      'Pending',
      fmt(L.pendingMinor),
    );
    console.log('  Due date', L.dueIso, D(L.dueCountdown?.label || ''));
    if (L.coveredByPrior) {
      console.log(
        G(`  ${L.coveredByPrior.note} · payment ${L.coveredByPrior.paymentDateIso}`),
      );
    } else if (L.fullyPaidDateIso) {
      console.log(G(`  Fully paid on ${L.fullyPaidDateIso}`));
    }
  }
  console.log(D(`Free credit pool (unallocated): ${fmt(h.creditMinorPool)}`));
  console.log('');

  console.log(B('── CYCLES (newest first, max open+12) ──'));
  for (const c of s.cycles.slice(0, 6)) {
    const w = c.window;
    const head = colorLine(
      c.color,
      `[${c.color.toUpperCase()}] ${w.startIso} → ${w.closeIso}  stmt ${w.closeIso}  due ${w.dueIso}`,
    );
    console.log(head);
    console.log(
      `  CF ${fmt(c.cfMinor)}  + activity ${fmt(c.activityMinor)}  = Due ${fmt(c.dueMinor)}`,
    );
    if (c.isOpen) {
      console.log(D('  Payment pot: (none while open)'), 'position', fmt(c.balancePositionMinor));
      console.log(D(`  ${c.statementCountdown?.label || ''}`));
    } else {
      console.log(
        `  Paid ${fmt(c.paidMinor)}  Pending ${fmt(c.pendingMinor)}  CB ${fmt(c.cashbackMinor)}`,
      );
      if (c.coveredByPrior) {
        console.log(D(`  ${c.coveredByPrior.note} @ ${c.coveredByPrior.paymentDateIso}`));
      } else if (c.fullyPaidDateIso) {
        console.log(D(`  Fully paid ${c.fullyPaidDateIso}`));
      }
      if (c.dueCountdown) console.log(D(`  ${c.dueCountdown.label}`));
      if (c.payments.length) {
        console.log(
          D(
            '  alloc: ' +
              c.payments.map((p) => `${p.date}:${fmt(p.amountMinor)}`).join(', '),
          ),
        );
      }
    }
    console.log('');
  }
  if (s.cycles.length > 6) {
    console.log(D(`… ${s.cycles.length - 6} older cycles omitted in TUI`));
    console.log('');
  }

  console.log(B('Windows check (first 3):'));
  const wins = buildWindows(scenario.todayIso, a.billingCycleDay, a.graceDays, 2);
  for (const w of wins) {
    console.log(D(`  ${w.isOpen ? 'OPEN' : 'CLSD'} ${w.startIso} → ${w.closeIso} due ${w.dueIso}`));
  }

  console.log('');
  console.log(
    B('[+]'),
    D('pay ₹1000 today  '),
    B('[-]'),
    D('undo extra  '),
    B('[t]'),
    D('+1 day  '),
    B('[T]'),
    D('-1 day  '),
    B('[r]'),
    D('reset  '),
    B('[q]'),
    D('quit'),
  );
}

function addDaysToday(n) {
  const [y, m, d] = scenario.todayIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  scenario.todayIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
if (process.stdin.isTTY) process.stdin.setRawMode(true);

render();

process.stdin.on('data', (buf) => {
  const key = buf.toString();
  if (key === 'q' || key === '\u0003') {
    rl.close();
    process.exit(0);
  }
  if (key === '+') extraPay += 1000_00;
  if (key === '-') extraPay = Math.max(0, extraPay - 1000_00);
  if (key === 't') addDaysToday(1);
  if (key === 'T') addDaysToday(-1);
  if (key === 'r') {
    scenario = sampleScenario('default');
    extraPay = 0;
  }
  render();
});
