import {
  DIALOG_DISMISS_VARIANT,
  dialogConfirmPaint,
  screenConfirmPaint,
} from '@/ui/components/dialogActionPaint';

describe('dialogActionPaint', () => {
  it('paints stay / dismiss as primary blue', () => {
    expect(DIALOG_DISMISS_VARIANT).toBe('primary');
  });

  it('paints constructive go as solid green', () => {
    expect(dialogConfirmPaint(false)).toEqual({
      variant: 'success',
      filled: true,
    });
  });

  it('paints destructive go as solid red', () => {
    expect(dialogConfirmPaint(true)).toEqual({
      variant: 'danger',
      filled: true,
    });
  });

  it('paints screen go / destroy as the same hues without a solid fill', () => {
    expect(screenConfirmPaint(false)).toEqual({ variant: 'success' });
    expect(screenConfirmPaint(true)).toEqual({ variant: 'danger' });
  });
});
