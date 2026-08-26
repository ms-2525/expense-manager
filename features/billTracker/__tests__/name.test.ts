import {
  assertBillTrackerName,
  ledgerDisplayNamesEqual,
  ledgerNameClashMessage,
  normalizeLedgerDisplayName,
} from '../domain/name';

describe('ledger display names', () => {
  it('treats HDFC and hdfc as the same after trim', () => {
    expect(ledgerDisplayNamesEqual('HDFC', 'hdfc')).toBe(true);
    expect(ledgerDisplayNamesEqual('  HDFC  ', 'hdfc')).toBe(true);
    expect(
      ledgerDisplayNamesEqual('HDFC credit card 1', 'HDFC credit card 2'),
    ).toBe(false);
  });

  it('requires a trimmed name', () => {
    expect(normalizeLedgerDisplayName('  Axis  ')).toBe('Axis');
    expect(() => assertBillTrackerName('   ')).toThrow('Name is required');
  });

  it('explains which list already has the name', () => {
    expect(ledgerNameClashMessage('account')).toBe(
      'An account with this name already exists.',
    );
    expect(ledgerNameClashMessage('tracker')).toBe(
      'A bill tracker with this name already exists.',
    );
  });
});
