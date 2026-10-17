/**
 * Statement landing: full-screen error only when there is no ledger.
 * A failed refresh keeps the last statement and shows the error inline.
 */

import React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

type StatementSnap = {
  ledger: {
    account: {
      id: string;
      name: string;
      icon: null;
      type: string;
      isCreditCard: boolean;
    };
    lines: [];
    currentBalanceMinor: number;
    openingBalanceMinor: number;
  } | null;
  status: {
    cycles: Array<{
      isOpen: boolean;
      periodStartIso: string;
      periodEndIso: string;
      dueDateIso: string;
    }>;
  } | null;
  allLinesNewest: [];
  currencySymbol: string;
  dateDisplayFormat: 'DD-MM-YYYY';
  amountDisplayFormat: 'indian';
  headerBalance: null;
  lastTxnDateLabel: null;
  todayIso: string;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  reload: () => void;
};

function mockAccountLedgerLoading() {
  return <ActivityIndicator size="large" />;
}

function mockAccountLedgerError({ message }: { message: string }) {
  return (
    <>
      <Text>Could not load ledger</Text>
      <Text>{message}</Text>
      <Text accessibilityLabel="Try again">Try again</Text>
    </>
  );
}

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  useNavigation: () => ({ setOptions: jest.fn() }),
}));

jest.mock('@/ui/components/Screen', () => ({
  Screen: (props: { children?: React.ReactNode }) => props.children ?? null,
}));

jest.mock('@/ui/accounts/accountLedgerChrome', () => ({
  AccountLedgerLoading: mockAccountLedgerLoading,
  AccountLedgerError: mockAccountLedgerError,
  useAccountLedgerHeaderActions: () => undefined,
}));

jest.mock('@/ui/analysis/AnalysisTransactionSheet', () => ({
  AnalysisTransactionSheet: () => null,
}));

jest.mock('@/ui/cards/CardStatementCashbackReportSheet', () => ({
  CardStatementCashbackReportSheet: () => null,
}));

jest.mock('@/ui/cards/useCardStatementData', () => {
  const snap: StatementSnap = {
    ledger: null,
    status: null,
    allLinesNewest: [],
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
    headerBalance: null,
    lastTxnDateLabel: null,
    todayIso: '2026-08-01',
    loading: true,
    error: null,
    notFound: false,
    reload: () => undefined,
  };
  (globalThis as { __statementSnap?: StatementSnap }).__statementSnap = snap;
  return {
    useCardStatementData: () => snap,
  };
});

import { CardStatementCategoryScreen } from '../CardStatementCategoryScreen';

function statementSnap(): StatementSnap {
  return (globalThis as { __statementSnap?: StatementSnap }).__statementSnap!;
}

const statementCycle = {
  isOpen: false,
  periodStartIso: '2026-07-03',
  periodEndIso: '2026-08-02',
  dueDateIso: '2026-08-20',
};

function resetStatementSnap() {
  const snap = statementSnap();
  snap.ledger = null;
  snap.status = null;
  snap.loading = true;
  snap.error = null;
  snap.notFound = false;
}

function paintStatementLedger() {
  const snap = statementSnap();
  snap.loading = false;
  snap.error = null;
  snap.notFound = false;
  snap.ledger = {
    account: {
      id: 'card-1',
      name: 'Ace',
      icon: null,
      type: 'Credit card',
      isCreditCard: true,
    },
    lines: [],
    currentBalanceMinor: 0,
    openingBalanceMinor: 0,
  };
  snap.status = { cycles: [statementCycle] };
}

function textOf(node: ReactTestInstance): string {
  const children = node.props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.filter((part) => typeof part === 'string').join('');
  }
  return '';
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root.findAllByType(Text).map(textOf).join('\n');
}

function renderStatement() {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <CardStatementCategoryScreen
        accountId="card-1"
        closeIso="2026-08-02"
      />,
    );
  });
  return tree!;
}

function rerenderStatement(tree: renderer.ReactTestRenderer) {
  act(() => {
    tree.update(
      <CardStatementCategoryScreen
        accountId="card-1"
        closeIso="2026-08-02"
      />,
    );
  });
}

describe('CardStatementCategoryScreen refresh', () => {
  beforeEach(() => {
    resetStatementSnap();
  });

  it('shows the spinner on first load, then the statement', () => {
    const tree = renderStatement();
    expect(tree.root.findAllByType(ActivityIndicator).length).toBeGreaterThan(
      0,
    );
    expect(allText(tree)).not.toContain('Paid');

    paintStatementLedger();
    rerenderStatement(tree);

    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(allText(tree)).toContain('Paid');
    expect(allText(tree)).toContain('Show all transactions');
    expect(allText(tree)).not.toContain('Could not load ledger');
  });

  it('keeps the statement and shows the error inline when a reload fails', () => {
    paintStatementLedger();
    statementSnap().error = 'disk';
    const tree = renderStatement();

    expect(allText(tree)).toContain('Paid');
    expect(allText(tree)).toContain('Show all transactions');
    expect(allText(tree)).toContain('disk');
    expect(allText(tree)).not.toContain('Could not load ledger');
    expect(tree.root.findAllByProps({ label: 'Try again' })).toHaveLength(0);
  });

  it('shows a full-screen error when there is no ledger', () => {
    statementSnap().loading = false;
    statementSnap().error = 'disk';
    const tree = renderStatement();

    expect(allText(tree)).toContain('Could not load ledger');
    expect(allText(tree)).toContain('disk');
    expect(allText(tree)).toContain('Try again');
    expect(allText(tree)).not.toContain('Show all transactions');
  });
});
