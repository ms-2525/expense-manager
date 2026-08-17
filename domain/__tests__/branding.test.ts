import { APP_NAME, APP_SHORT_NAME } from '../branding';

describe('product names', () => {
  it('keeps the in-app chrome name and the short mark WM$G', () => {
    expect(APP_NAME).toBe("Where'd my money go (WM$G)");
    expect(APP_SHORT_NAME).toBe('WM$G');
    expect(APP_NAME).toContain(APP_SHORT_NAME);
  });
});
