import {
  cycleStatementInputFromMinor,
  cycleStatementMinorFromInput,
} from '../domain/cycleStatementAmount';

describe('cycleStatementMinorFromInput', () => {
  it('treats blank and whitespace as unspecified', () => {
    expect(cycleStatementMinorFromInput('', 'indian')).toBeNull();
    expect(cycleStatementMinorFromInput('   ', 'indian')).toBeNull();
  });

  it('parses a filled amount to minor units', () => {
    expect(cycleStatementMinorFromInput('10,000.00', 'indian')).toBe(10_000_00);
  });
});

describe('cycleStatementInputFromMinor', () => {
  it('round-trips null to an empty field', () => {
    expect(cycleStatementInputFromMinor(null, 'indian')).toBe('');
  });

  it('formats a stored amount for the field', () => {
    expect(cycleStatementInputFromMinor(10_000_00, 'indian')).toBe('10,000.00');
  });
});
