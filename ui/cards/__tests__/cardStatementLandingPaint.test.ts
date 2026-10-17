import { cardStatementLandingPaint } from '../cardStatementLandingPaint';

const ready = {
  loading: false,
  error: null as string | null,
  hasLedger: true,
  hasStatus: true,
  notFound: false,
  hasCycle: true,
};

describe('cardStatementLandingPaint', () => {
  it('spinners until ledger and status exist', () => {
    expect(
      cardStatementLandingPaint({
        ...ready,
        loading: true,
        hasLedger: false,
        hasStatus: false,
        hasCycle: false,
      }),
    ).toBe('loading');
  });

  it('keeps last ledger on refresh fail (gold: error && ledger)', () => {
    expect(
      cardStatementLandingPaint({
        ...ready,
        error: 'disk',
      }),
    ).toBe('ready');
  });

  it('full-screen ledger error only when there is no ledger', () => {
    expect(
      cardStatementLandingPaint({
        ...ready,
        error: 'disk',
        hasLedger: false,
        hasStatus: false,
        hasCycle: false,
      }),
    ).toBe('error');
  });

  it('shows Card not found when the account is missing', () => {
    expect(
      cardStatementLandingPaint({
        ...ready,
        hasLedger: false,
        hasStatus: false,
        notFound: true,
        hasCycle: false,
      }),
    ).toBe('notFound');
  });

  it('shows Statement not found when the cycle id is missing', () => {
    expect(
      cardStatementLandingPaint({
        ...ready,
        hasCycle: false,
      }),
    ).toBe('cycleMissing');
  });

  it('does not replace a cached statement with the spinner', () => {
    expect(
      cardStatementLandingPaint({
        ...ready,
        loading: true,
      }),
    ).toBe('ready');
  });
});
