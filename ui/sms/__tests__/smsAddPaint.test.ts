import { resolveSmsAddPaint } from '@/ui/sms/smsAddPaint';

describe('resolveSmsAddPaint', () => {
  it('is not-sms when the route is a manual add', () => {
    expect(
      resolveSmsAddPaint({
        isSmsAdd: false,
        hasCandidate: false,
        inboxReady: false,
      }),
    ).toBe('not-sms');
  });

  it('waits while the inbox list has not been built yet', () => {
    expect(
      resolveSmsAddPaint({
        isSmsAdd: true,
        hasCandidate: false,
        inboxReady: false,
      }),
    ).toBe('waiting-inbox');
  });

  it('is ready as soon as the candidate is in memory', () => {
    expect(
      resolveSmsAddPaint({
        isSmsAdd: true,
        hasCandidate: true,
        inboxReady: false,
      }),
    ).toBe('ready');
  });

  it('is missing after inbox rebuild if that SMS is not in the list', () => {
    expect(
      resolveSmsAddPaint({
        isSmsAdd: true,
        hasCandidate: false,
        inboxReady: true,
        inboxRefreshing: false,
      }),
    ).toBe('missing');
  });

  it('waits while a tray tap refresh is still filling the inbox list', () => {
    expect(
      resolveSmsAddPaint({
        isSmsAdd: true,
        hasCandidate: false,
        inboxReady: true,
        inboxRefreshing: true,
      }),
    ).toBe('waiting-inbox');
  });
});
