import { hubCategoryDeltaCaption } from '../AnalysisHubCategoryList';

describe('hubCategoryDeltaCaption', () => {
  it('hides vs prior when there is no prior period', () => {
    expect(
      hubCategoryDeltaCaption(5000, null, '₹', 'indian', 'expense'),
    ).toBeNull();
  });

  it('shows vs prior when a prior column exists', () => {
    const delta = hubCategoryDeltaCaption(5000, 2000, '₹', 'indian', 'income');
    expect(delta).not.toBeNull();
    expect(delta?.text).toMatch(/vs prior/);
  });
});
