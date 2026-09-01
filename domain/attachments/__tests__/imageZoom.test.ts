import {
  IMAGE_ZOOM_MAX_SCALE,
  IMAGE_ZOOM_MIN_SCALE,
  imageZoomCommand,
  imageZoomPercentLabel,
  nextImageZoomScale,
} from '../imageZoom';

describe('nextImageZoomScale', () => {
  it('steps in from 1 to 2 and out from 2 to 1', () => {
    expect(nextImageZoomScale(1, 'in')).toBe(2);
    expect(nextImageZoomScale(2, 'out')).toBe(1);
  });

  it('snaps pinch leftovers onto the next whole step', () => {
    expect(nextImageZoomScale(1.4, 'in')).toBe(2);
    expect(nextImageZoomScale(1.4, 'out')).toBe(1);
    expect(nextImageZoomScale(2.2, 'in')).toBe(3);
  });

  it('clamps at min and max', () => {
    expect(nextImageZoomScale(IMAGE_ZOOM_MIN_SCALE, 'out')).toBe(
      IMAGE_ZOOM_MIN_SCALE,
    );
    expect(nextImageZoomScale(IMAGE_ZOOM_MAX_SCALE, 'in')).toBe(
      IMAGE_ZOOM_MAX_SCALE,
    );
    expect(nextImageZoomScale(4, 'in')).toBe(IMAGE_ZOOM_MAX_SCALE);
  });
});

describe('imageZoomCommand', () => {
  it('zooms in from rest to 2', () => {
    expect(imageZoomCommand(1, 'in')).toEqual({ type: 'zoom', scale: 2 });
  });

  it('resets when stepping out to min (library zoom(1) is not a true 1×)', () => {
    expect(imageZoomCommand(2, 'out')).toEqual({ type: 'reset' });
  });

  it('no-ops at the ends', () => {
    expect(imageZoomCommand(1, 'out')).toEqual({ type: 'noop' });
    expect(imageZoomCommand(5, 'in')).toEqual({ type: 'noop' });
  });
});

describe('imageZoomPercentLabel', () => {
  it('shows 100% at rest and 200% at 2×', () => {
    expect(imageZoomPercentLabel(1)).toBe('100%');
    expect(imageZoomPercentLabel(2)).toBe('200%');
  });
});
