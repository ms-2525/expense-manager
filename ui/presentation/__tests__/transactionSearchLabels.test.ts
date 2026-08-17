import { emptyTransactionSearchFilters } from '@/domain/transactions';
import { buildActiveFilterChips } from '@/ui/presentation/transactionSearchLabels';

const lookups = {
  accountById: new Map(),
  categoryById: new Map(),
  subcategoryById: new Map(),
  payeeById: new Map(),
  modeById: new Map(),
  tagById: new Map(),
  currencySymbol: '₹',
  amountDisplayFormat: 'indian' as const,
  dateDisplayFormat: 'DD-MM-YYYY' as const,
};

describe('buildActiveFilterChips date range', () => {
  it('omits weekday so chips match ledger Recent range', () => {
    const chips = buildActiveFilterChips(
      {
        ...emptyTransactionSearchFilters(),
        startDateIso: '2026-08-01',
        endDateIso: '2026-08-07',
      },
      lookups,
    );
    expect(chips).toEqual([
      {
        key: 'dates',
        label: '01-08-2026 to 07-08-2026',
        group: 'dates',
      },
    ]);
    expect(chips[0]!.label).not.toMatch(/Sat|Fri/);
  });

  it('adds a Hide archived accounts chip', () => {
    const chips = buildActiveFilterChips(
      {
        ...emptyTransactionSearchFilters(),
        hideArchivedAccounts: true,
      },
      lookups,
    );
    expect(chips).toEqual([
      {
        key: 'hide-archived',
        label: 'Hide archived accounts',
        group: 'archived',
      },
    ]);
  });
});
