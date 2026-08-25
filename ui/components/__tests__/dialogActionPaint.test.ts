import {
  DIALOG_DISMISS_VARIANT,
  confirmPaint,
} from '@/ui/components/dialogActionPaint';

describe('confirmPaint', () => {
  it('paints stay / dismiss as primary blue', () => {
    expect(DIALOG_DISMISS_VARIANT).toBe('primary');
  });

  it('paints constructive go as success', () => {
    expect(confirmPaint(false)).toEqual({ variant: 'success' });
  });

  it('paints destructive go as danger', () => {
    expect(confirmPaint(true)).toEqual({ variant: 'danger' });
  });
});
