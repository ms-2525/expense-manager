import {
  CATCH_UP_CANDIDATE_CAP,
  collectPostedDates,
  datesStillOpenForTemplate,
  listAllCatchUpCandidates,
  listCatchUpCandidatesForTemplate,
  nextDueAfterResolve,
  nextDueAfterTemplateSave,
  type RecurringTemplateSchedule,
} from '@/domain/recurring';

function baseTemplate(
  overrides: Partial<RecurringTemplateSchedule> = {},
): RecurringTemplateSchedule {
  return {
    id: 't1',
    name: 'Rent',
    isActive: true,
    type: 'expense',
    pattern: 'monthly_once',
    monthDay: 1,
    weeklyWeekday: null,
    weeklyDaysMask: null,
    annualMonth: null,
    annualDay: null,
    startDate: '2026-01-01',
    endDate: null,
    nextDueDate: null,
    incomeAmountMinor: 0,
    expenseAmountMinor: 15_000_00,
    transferAmountMinor: 0,
    outflowAccountId: 'acc1',
    inflowAccountId: null,
    categoryId: 'cat1',
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    remarks: null,
    cashbackPercentBp: 0,
    ...overrides,
  };
}

describe('collectPostedDates', () => {
  it('adds lastPostedDate when it is missing from occurrence dates', () => {
    expect(collectPostedDates(['2026-02-05'], '2026-02-01')).toEqual([
      '2026-02-05',
      '2026-02-01',
    ]);
  });

  it('does not duplicate lastPostedDate already in occurrence dates', () => {
    expect(collectPostedDates(['2026-02-01'], '2026-02-01')).toEqual([
      '2026-02-01',
    ]);
  });
});

describe('listCatchUpCandidatesForTemplate', () => {
  it('returns empty for inactive templates', () => {
    const t = baseTemplate({ isActive: false, nextDueDate: '2026-01-01' });
    expect(listCatchUpCandidatesForTemplate(t, '2026-06-01')).toEqual([]);
  });

  it('uses scheduled dates not open date (monthly rent)', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
    });
    // Open on 15 Mar → Jan, Feb, Mar 1st only
    const c = listCatchUpCandidatesForTemplate(t, '2026-03-15');
    expect(c.map((x) => x.scheduledDate)).toEqual([
      '2026-01-01',
      '2026-02-01',
      '2026-03-01',
    ]);
    expect(c.every((x) => x.templateId === 't1')).toBe(true);
    // Empty/null template time → date-only candidates (catch-up still day-based).
    expect(c.every((x) => x.transactionTime === null)).toBe(true);
    expect(c.every((x) => x.tagIds.length === 0)).toBe(true);
  });

  it('copies template tag ids onto each candidate', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      tagIds: ['tag-home', 'tag-rent'],
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-02-01');
    expect(c).toHaveLength(2);
    expect(c.map((x) => x.tagIds)).toEqual([
      ['tag-home', 'tag-rent'],
      ['tag-home', 'tag-rent'],
    ]);
  });

  it('stamps template transactionTime on candidates without affecting schedule', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      transactionTime: '09:30',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-01-01');
    expect(c).toHaveLength(1);
    expect(c[0]!.scheduledDate).toBe('2026-01-01');
    expect(c[0]!.transactionTime).toBe('09:30');
  });

  it('caps at 24 candidates per template', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-12-31');
    expect(c).toHaveLength(CATCH_UP_CANDIDATE_CAP);
    expect(c[0]!.scheduledDate).toBe('2026-01-01');
    expect(c[23]!.scheduledDate).toBe('2026-01-24');
  });

  it('respects end_date', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      endDate: '2026-01-03',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-01-10');
    expect(c.map((x) => x.scheduledDate)).toEqual([
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
    ]);
  });

  it('starts from nextDueDate cursor (after cancel/accept)', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-05',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-01-07');
    expect(c.map((x) => x.scheduledDate)).toEqual([
      '2026-01-05',
      '2026-01-06',
      '2026-01-07',
    ]);
  });

  it('weekly multi generates matching weekdays only', () => {
    // Mon+Wed mask = 5
    const t = baseTemplate({
      pattern: 'weekly_multi',
      weeklyDaysMask: 5,
      monthDay: null,
      startDate: '2026-03-16', // Mon
      nextDueDate: '2026-03-16',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-03-25');
    expect(c.map((x) => x.scheduledDate)).toEqual([
      '2026-03-16',
      '2026-03-18',
      '2026-03-23',
      '2026-03-25',
    ]);
  });

  it('monthly day-31 uses last day of short months in candidates', () => {
    const t = baseTemplate({
      pattern: 'monthly_once',
      monthDay: 31,
      startDate: '2026-01-31',
      nextDueDate: '2026-01-31',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-04-01');
    expect(c.map((x) => x.scheduledDate)).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
    ]);
  });

  it('does not yield future dates past today', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-10',
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-01-10');
    expect(c.map((x) => x.scheduledDate)).toEqual(['2026-01-10']);
  });

  it('excludes skip_dates so Cancel mid-list does not re-prompt', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      skipDates: ['2026-01-02'],
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-01-03');
    expect(c.map((x) => x.scheduledDate)).toEqual([
      '2026-01-01',
      '2026-01-03',
    ]);
  });

  it('excludes postedDates so an already-saved occurrence is not re-offered', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
    });
    const c = listCatchUpCandidatesForTemplate(t, '2026-02-15');
    expect(c.map((x) => x.scheduledDate)).toEqual(['2026-01-01']);
  });
});

describe('listAllCatchUpCandidates', () => {
  it('merges templates sorted by date', () => {
    const a = baseTemplate({
      id: 'a',
      name: 'A',
      pattern: 'daily',
      nextDueDate: '2026-01-02',
      startDate: '2026-01-01',
    });
    const b = baseTemplate({
      id: 'b',
      name: 'B',
      pattern: 'daily',
      nextDueDate: '2026-01-01',
      startDate: '2026-01-01',
    });
    const all = listAllCatchUpCandidates([a, b], '2026-01-02');
    expect(all.map((x) => `${x.templateId}:${x.scheduledDate}`)).toEqual([
      'b:2026-01-01',
      'a:2026-01-02',
      'b:2026-01-02',
    ]);
  });
});

describe('datesStillOpenForTemplate', () => {
  it('is the same remaining list catch-up and New save pass for one template', () => {
    const rent = baseTemplate({
      id: 'rent',
      name: 'Rent',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
    });
    const gym = baseTemplate({
      id: 'gym',
      name: 'Gym',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
    });
    const candidates = listAllCatchUpCandidates([rent, gym], '2026-02-15');
    const earlier = candidates.find(
      (c) => c.templateId === 'rent' && c.scheduledDate === '2026-01-01',
    );
    expect(earlier).toBeDefined();

    const catchUpRemaining = datesStillOpenForTemplate(
      candidates,
      earlier!.templateId,
      earlier!.key,
    );
    const newSaveRemaining = datesStillOpenForTemplate(
      candidates,
      earlier!.templateId,
      earlier!.key,
    );

    expect(newSaveRemaining).toEqual(catchUpRemaining);
    expect(catchUpRemaining).toEqual(['2026-02-01']);
  });

  it('keeps input order and drops only the resolved key', () => {
    const candidates = [
      {
        templateId: 't1',
        key: 't1::2026-03-01',
        scheduledDate: '2026-03-01',
      },
      {
        templateId: 't2',
        key: 't2::2026-01-01',
        scheduledDate: '2026-01-01',
      },
      {
        templateId: 't1',
        key: 't1::2026-01-01',
        scheduledDate: '2026-01-01',
      },
    ];
    expect(
      datesStillOpenForTemplate(candidates, 't1', 't1::2026-03-01'),
    ).toEqual(['2026-01-01']);
  });

  it('does not put a skip date back into dates still open', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      skipDates: ['2026-02-01'],
    });
    const candidates = listCatchUpCandidatesForTemplate(t, '2026-03-15');
    expect(candidates.map((c) => c.scheduledDate)).toEqual([
      '2026-01-01',
      '2026-03-01',
    ]);
    const earlier = candidates[0]!;
    expect(
      datesStillOpenForTemplate(candidates, t.id, earlier.key),
    ).toEqual(['2026-03-01']);
  });
});

describe('nextDueAfterResolve', () => {
  it('returns earliest remaining when more candidates in session', () => {
    const t = baseTemplate({ pattern: 'daily', nextDueDate: '2026-01-01' });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-01',
        remainingScheduledDates: ['2026-01-03', '2026-01-02'],
      }),
    ).toBe('2026-01-02');
  });

  it('advances past resolved when none remain (no re-prompt)', () => {
    const t = baseTemplate({ pattern: 'daily', nextDueDate: '2026-01-01' });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-05',
        remainingScheduledDates: [],
      }),
    ).toBe('2026-01-06');
  });

  it('returns null when next would pass end_date', () => {
    const t = baseTemplate({
      pattern: 'daily',
      endDate: '2026-01-05',
      nextDueDate: '2026-01-05',
    });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-05',
        remainingScheduledDates: [],
      }),
    ).toBeNull();
  });

  it('after later-first Accept then earlier Accept, pointer is next after latest posted', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
    });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-01',
        remainingScheduledDates: [],
      }),
    ).toBe('2026-03-01');
  });

  it('ignores stale remaining that still lists an already-posted date', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
    });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-01',
        remainingScheduledDates: ['2026-02-01'],
      }),
    ).toBe('2026-03-01');
  });

  it('after Accept later then Cancel earlier, pointer is next after latest posted', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
      skipDates: [],
    });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-01',
        remainingScheduledDates: [],
      }),
    ).toBe('2026-03-01');
  });

  it('later-first then earlier Accept does not re-list either posted date', () => {
    const today = '2026-02-15';
    let t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
    });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-02-01',
        remainingScheduledDates: ['2026-01-01'],
      }),
    ).toBe('2026-01-01');

    t = {
      ...t,
      nextDueDate: '2026-01-01',
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
    };
    expect(
      listCatchUpCandidatesForTemplate(t, today).map((x) => x.scheduledDate),
    ).toEqual(['2026-01-01']);

    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-01',
        remainingScheduledDates: [],
      }),
    ).toBe('2026-03-01');

    t = {
      ...t,
      nextDueDate: '2026-03-01',
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-01-01', '2026-02-01'],
    };
    expect(
      listCatchUpCandidatesForTemplate(t, today).map((x) => x.scheduledDate),
    ).toEqual([]);
  });

  it('after Cancel later then Accept earlier, pointer steps past the skipped later date', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      lastPostedDate: '2026-01-01',
      postedDates: ['2026-01-01'],
      skipDates: ['2026-02-01'],
    });
    expect(
      nextDueAfterResolve({
        template: t,
        resolvedDate: '2026-01-01',
        remainingScheduledDates: ['2026-02-01'],
      }),
    ).toBe('2026-03-01');
  });
});

describe('nextDueAfterTemplateSave (❓ Q3 Option A)', () => {
  it('later-first Accept then amount-only Save keeps the earlier unpaid date', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 1,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
    });
    expect(
      nextDueAfterTemplateSave({
        template: t,
        previousNextDue: '2026-01-01',
      }),
    ).toBe('2026-01-01');
  });

  it('later-first then 1st→5th Save points at the first still-valid day (Jan 5)', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-01-01',
      monthDay: 5,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-02-01'],
    });
    expect(
      nextDueAfterTemplateSave({
        template: t,
        previousNextDue: '2026-01-01',
      }),
    ).toBe('2026-01-05');
  });

  it('after chronological posts, amount-only Save keeps the pointer after last posted', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-03-01',
      monthDay: 1,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-01-01', '2026-02-01'],
    });
    expect(
      nextDueAfterTemplateSave({
        template: t,
        previousNextDue: '2026-03-01',
      }),
    ).toBe('2026-03-01');
  });

  it('after chronological posts, 1st→5th Save does not resurrect Jan/Feb 5ths (future only)', () => {
    const t = baseTemplate({
      startDate: '2026-01-01',
      nextDueDate: '2026-03-01',
      monthDay: 5,
      lastPostedDate: '2026-02-01',
      postedDates: ['2026-01-01', '2026-02-01'],
    });
    expect(
      nextDueAfterTemplateSave({
        template: t,
        previousNextDue: '2026-03-01',
      }),
    ).toBe('2026-03-05');
  });

  it('does not resurrect a skipped date already behind the pointer', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-03',
      skipDates: ['2026-01-02'],
    });
    expect(
      nextDueAfterTemplateSave({
        template: t,
        previousNextDue: '2026-01-03',
      }),
    ).toBe('2026-01-03');
  });

  it('returns null when the next valid day would pass end_date', () => {
    const t = baseTemplate({
      pattern: 'daily',
      startDate: '2026-01-01',
      nextDueDate: '2026-01-05',
      endDate: '2026-01-04',
      lastPostedDate: '2026-01-04',
      postedDates: ['2026-01-04'],
    });
    expect(
      nextDueAfterTemplateSave({
        template: t,
        previousNextDue: '2026-01-05',
      }),
    ).toBeNull();
  });
});
