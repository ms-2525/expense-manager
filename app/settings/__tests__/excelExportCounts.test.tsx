/**
 * Excel Export summary counts: shared CountCell grand row + per-account cells
 * use Settings grouping and shrink on one line instead of wrapping.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import ExcelExportScreen from '@/app/settings/excel-export';
import { loadExportData } from '@/importExport/excel';

jest.mock('@/ui/components/Screen', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(View, null, children),
  };
});

const mockToggleOnChange: {
  current: ((value: boolean) => void) | null;
} = { current: null };

jest.mock('@/ui/components/Toggle', () => ({
  Toggle: ({
    onValueChange,
  }: {
    onValueChange: (value: boolean) => void;
  }) => {
    mockToggleOnChange.current = onValueChange;
    return null;
  },
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('expo-router', () => {
  const ReactLib = require('react');
  return {
    useRouter: () => ({ back: jest.fn() }),
    useFocusEffect: (effect: () => void) => {
      ReactLib.useEffect(() => {
        effect();
      }, [effect]);
    },
  };
});

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/ui/hooks/useNoticeDialog', () => ({
  useNoticeDialog: () => ({
    showError: jest.fn(),
    showNotice: jest.fn(),
    noticeDialog: null,
  }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  getUserProfile: jest.fn(async () => ({ amountDisplayFormat: 'indian' })),
}));

jest.mock('@/importExport/excel', () => ({
  MAX_IMPORT_DATA_ROWS: 1000000,
  MAX_MASTER_SHEET_ROWS: 150,
  buildExportFileName: () => 'all_transactions_export_2026-12-26_13-33.xlsx',
  buildExportWorkbook: jest.fn(() => ({})),
  cacheFileUri: (name: string) => `file:///cache/${name}`,
  loadExportData: jest.fn(),
  masterTypeExportLabel: (type: string) => type,
  writeWorkbookToUri: jest.fn(async () => 'uri'),
}));

jest.mock('@/importExport/shareCacheFile', () => ({
  shareCacheFileThenDelete: jest.fn(async () => 'shared'),
}));

const loadMock = loadExportData as jest.Mock;

function baseLoadedData() {
  return {
    transactions: [
      { outflowAccountId: 'a1', inflowAccountId: null },
    ] as { outflowAccountId: string | null; inflowAccountId: string | null }[],
    summary: {
      grand: {
        expense: 10589,
        investment: 123456,
        income: 100000,
        transfer: 9999,
        total: 555555,
      },
      byAccount: [
        {
          accountId: 'a1',
          accountName: 'Cash',
          accountIcon: null,
          accountType: 'Cash',
          income: 345678,
          expense: 456789,
          investment: 567890,
          transfer: 678901,
          rowTotal: 234567,
        },
      ],
    },
    nameMaps: {
      accountName: new Map<string, string>([['a1', 'Cash']]),
    },
    accounts: [],
    masters: {
      accounts: [{ name: 'Cash', isArchived: false }],
      categories: [],
      subcategories: [],
      paymentModes: [],
      tags: [],
      payees: [],
      cashbackRates: [],
      accountWiseEmpty: [],
    },
  };
}

const loadedData = baseLoadedData();

function findText(tree: renderer.ReactTestRenderer, value: string) {
  return tree.root
    .findAllByType(Text)
    .find((node) => node.props.children === value);
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map((node) =>
      Array.isArray(node.props.children)
        ? node.props.children.join('')
        : String(node.props.children ?? ''),
    )
    .join('\n');
}

async function renderScreen() {
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<ExcelExportScreen />);
  });
  await act(async () => {
    await Promise.resolve();
  });
  return tree!;
}

function expectShrinkOneLine(
  tree: renderer.ReactTestRenderer,
  value: string,
) {
  const node = findText(tree, value);
  expect(node).toBeTruthy();
  expect(node!.props.numberOfLines).toBe(1);
  expect(node!.props.adjustsFontSizeToFit).toBe(true);
  expect(node!.props.minimumFontScale).toBeLessThanOrEqual(0.7);
}

describe('ExcelExportScreen counts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockToggleOnChange.current = null;
    loadMock.mockResolvedValue(loadedData);
  });

  it('groups grand and per-account counts and shrinks them on one line', async () => {
    const tree = await renderScreen();

    // Shared CountCell grand row (Indian grouping from profile).
    expectShrinkOneLine(tree, '10,589');
    expectShrinkOneLine(tree, '1,23,456');
    expectShrinkOneLine(tree, '1,00,000');
    expectShrinkOneLine(tree, '9,999');
    expectShrinkOneLine(tree, '5,55,555');

    // Per-account row total + I/E/T cells.
    expectShrinkOneLine(tree, '2,34,567');
    expectShrinkOneLine(tree, '3,45,678');
    expectShrinkOneLine(tree, '4,56,789');
    expectShrinkOneLine(tree, '5,67,890');
    expectShrinkOneLine(tree, '6,78,901');
  });

  it('does not warn when an archived account is not referenced by transactions', async () => {
    const data = baseLoadedData();
    data.masters.accounts = [
      { name: 'Cash', isArchived: false },
      { name: 'Old Card', isArchived: true },
    ];
    loadMock.mockResolvedValue(data);

    const tree = await renderScreen();
    expect(allText(tree)).not.toMatch(/transactions on archived accounts/i);

    await act(async () => {
      mockToggleOnChange.current?.(true);
    });
    expect(allText(tree)).not.toMatch(/transactions on archived accounts/i);
  });

  it('warns when exported transactions reference an archived account, regardless of Include masters', async () => {
    const data = baseLoadedData();
    data.masters.accounts = [
      { name: 'Cash', isArchived: false },
      { name: 'Old Card', isArchived: true },
    ];
    data.nameMaps.accountName = new Map([
      ['a1', 'Old Card'],
      ['a2', 'Cash'],
    ]);
    data.transactions = [
      { outflowAccountId: 'a1', inflowAccountId: null },
    ];
    loadMock.mockResolvedValue(data);

    const tree = await renderScreen();
    expect(allText(tree)).toMatch(/transactions on archived accounts/i);

    await act(async () => {
      mockToggleOnChange.current?.(true);
    });
    expect(allText(tree)).toMatch(/transactions on archived accounts/i);
  });

  it('empty-state copy mentions Account Types', async () => {
    const data = baseLoadedData();
    data.transactions = [];
    data.summary = {
      grand: { expense: 0, investment: 0, income: 0, transfer: 0, total: 0 },
      byAccount: [],
    };
    loadMock.mockResolvedValue(data);

    const tree = await renderScreen();
    expect(allText(tree)).toMatch(/No transactions yet/);
    expect(allText(tree)).toMatch(/account types/i);
  });
});
