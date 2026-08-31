import { getCashbackCapCreateStatements } from '../tables';

describe('cashback cap tables', () => {
  it('declares three product tables', () => {
    const sql = getCashbackCapCreateStatements().join('\n');
    expect(sql).toContain('cashback_cap_rules');
    expect(sql).toContain('cashback_cap_rule_rates');
    expect(sql).toContain('cashback_cap_period_overrides');
  });
});
