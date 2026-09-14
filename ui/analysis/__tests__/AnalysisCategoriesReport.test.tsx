import type { ReactElement } from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import type { AnalysisPeriod, CategoryMatrixRow } from '@/domain/analysis';

import { AnalysisCategoriesReport } from '../AnalysisCategoriesReport';
import type { useAnalysis } from '../useAnalysis';

const periods: AnalysisPeriod[] = [
  {
    label: 'Sep',
    range: '1 to 30 Sep',
    startIso: '2026-09-01',
    endIso: '2026-09-30',
  },
  {
    label: 'Aug',
    range: '1 to 31 Aug',
    startIso: '2026-08-01',
    endIso: '2026-08-31',
  },
];

const groceries: CategoryMatrixRow = {
  categoryId: 'c1',
  categoryName: 'Groceries',
  categoryIcon: null,
  amounts: [-2000, -1500],
  rowTotal: -3500,
  subRows: [],
};

/** Only the fields this report reads — the rest of the hook stays uncalled. */
function stubAnalysis(
  matrix: CategoryMatrixRow[],
  matrixCategoryId: string | null,
): ReturnType<typeof useAnalysis> {
  return {
    state: { flow: 'expense', matrixCategoryId, periodCount: 2 },
    data: {
      window: { periods },
      currencySymbol: '₹',
      amountDisplayFormat: 'indian',
    },
    matrix,
    categoryFilterOptions: [{ id: 'c1', name: 'Groceries', icon: null }],
  } as unknown as ReturnType<typeof useAnalysis>;
}

function render(element: ReactElement) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree!;
}

function textContent(tree: renderer.ReactTestRenderer): string[] {
  return tree.root.findAllByType(Text).flatMap((node) => {
    const children: unknown = node.props.children;
    if (typeof children === 'string' || typeof children === 'number') {
      return [String(children)];
    }
    if (Array.isArray(children)) {
      return [
        children
          .filter(
            (child) => typeof child === 'string' || typeof child === 'number',
          )
          .map(String)
          .join(''),
      ];
    }
    return [];
  });
}

describe('AnalysisCategoriesReport category trend', () => {
  it('renders the trend card after the table for the all-categories total', () => {
    const tree = render(
      <AnalysisCategoriesReport
        analysis={stubAnalysis([groceries], null)}
        onCellPress={jest.fn()}
      />,
    );
    const texts = textContent(tree);

    expect(texts).toEqual(
      expect.arrayContaining([
        'Category trend',
        'All categories · expense · newest to oldest',
        'Groceries',
      ]),
    );
    expect(texts.indexOf('Category trend')).toBeGreaterThan(
      texts.indexOf('Groceries'),
    );
  });

  it('names the selected category in the trend subtitle', () => {
    const tree = render(
      <AnalysisCategoriesReport
        analysis={stubAnalysis([groceries], 'c1')}
        onCellPress={jest.fn()}
      />,
    );
    expect(textContent(tree)).toContain(
      'Groceries · expense · newest to oldest',
    );
  });

  it('omits the trend card when the table has no rows', () => {
    const tree = render(
      <AnalysisCategoriesReport
        analysis={stubAnalysis([], null)}
        onCellPress={jest.fn()}
      />,
    );
    expect(textContent(tree)).not.toContain('Category trend');
  });
});
