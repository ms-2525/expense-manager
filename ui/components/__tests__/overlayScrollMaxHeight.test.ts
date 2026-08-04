import {
  OVERLAY_FOOTER_SLOT_RESERVE,
  overlayScrollMaxHeight,
} from '@/ui/components/overlayScrollMaxHeight';

describe('overlayScrollMaxHeight', () => {
  it('uses the full card max when there is no sticky footer', () => {
    expect(overlayScrollMaxHeight(600, false)).toBe(600);
  });

  it('reserves sticky footer space so the scroll body cannot fill the card', () => {
    expect(overlayScrollMaxHeight(600, true)).toBe(
      600 - OVERLAY_FOOTER_SLOT_RESERVE,
    );
  });

  it('keeps a usable scroll floor on short viewports', () => {
    expect(overlayScrollMaxHeight(100, true)).toBe(80);
  });
});
