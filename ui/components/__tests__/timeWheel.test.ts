import { TIME_WHEEL_ROW } from '@/ui/components/pickerSheetStyles';
import {
  clampWheelVelocity,
  indexFromWheelOffset,
  itemTranslateY,
  offsetForWheelIndex,
  shouldLoopTimeWheel,
  snapWheelOffset,
  TIME_WHEEL_MAX_VELOCITY,
  wrapIndex,
} from '@/ui/components/timeWheel';

const ROW = TIME_WHEEL_ROW;

describe('shouldLoopTimeWheel', () => {
  it('loops hours and minutes, not AM/PM', () => {
    expect(shouldLoopTimeWheel(60)).toBe(true);
    expect(shouldLoopTimeWheel(24)).toBe(true);
    expect(shouldLoopTimeWheel(12)).toBe(true);
    expect(shouldLoopTimeWheel(2)).toBe(false);
    expect(shouldLoopTimeWheel(1)).toBe(false);
    expect(shouldLoopTimeWheel(0)).toBe(false);
  });
});

describe('wrapIndex', () => {
  it('wraps past the last hour onto 0', () => {
    expect(wrapIndex(0, 24)).toBe(0);
    expect(wrapIndex(23, 24)).toBe(23);
    expect(wrapIndex(24, 24)).toBe(0);
    expect(wrapIndex(25, 24)).toBe(1);
  });

  it('wraps before 0 onto the last minute', () => {
    expect(wrapIndex(-1, 60)).toBe(59);
    expect(wrapIndex(-2, 60)).toBe(58);
  });

  it('returns 0 when the wheel is empty', () => {
    expect(wrapIndex(3, 0)).toBe(0);
  });
});

describe('indexFromWheelOffset', () => {
  it('maps a row-aligned offset onto the item', () => {
    expect(indexFromWheelOffset(0, 24, ROW)).toBe(0);
    expect(indexFromWheelOffset(ROW, 24, ROW)).toBe(1);
    expect(indexFromWheelOffset(23 * ROW, 24, ROW)).toBe(23);
  });

  it('wraps a full hour cycle back to 0', () => {
    expect(indexFromWheelOffset(24 * ROW, 24, ROW)).toBe(0);
    expect(indexFromWheelOffset(-ROW, 24, ROW)).toBe(23);
  });

  it('rounds to the nearest row', () => {
    expect(indexFromWheelOffset(ROW * 0.4, 24, ROW)).toBe(0);
    expect(indexFromWheelOffset(ROW * 0.6, 24, ROW)).toBe(1);
  });
});

describe('snapWheelOffset', () => {
  it('snaps to the nearest row', () => {
    expect(snapWheelOffset(0, ROW)).toBe(0);
    expect(snapWheelOffset(ROW * 0.4, ROW)).toBe(0);
    expect(snapWheelOffset(ROW * 0.6, ROW)).toBe(ROW);
    expect(snapWheelOffset(1.5 * ROW, ROW)).toBe(2 * ROW);
  });

  it('uses the passed row height (worklets cannot default to imported TIME_WHEEL_ROW)', () => {
    expect(snapWheelOffset(20, 40)).toBe(40);
    expect(snapWheelOffset(10, 40)).toBe(0);
  });
});

describe('offsetForWheelIndex', () => {
  it('uses a plain index offset when the wheel does not loop', () => {
    expect(offsetForWheelIndex(0, 1, 2, ROW, false)).toBe(ROW);
    expect(offsetForWheelIndex(99, 0, 2, ROW, false)).toBe(0);
  });

  it('takes the short way around a looping minute wheel', () => {
    expect(offsetForWheelIndex(59 * ROW, 0, 60, ROW, true)).toBe(60 * ROW);
    expect(offsetForWheelIndex(0, 59, 60, ROW, true)).toBe(-ROW);
  });

  it('stays put when the target is already selected', () => {
    expect(offsetForWheelIndex(12 * ROW, 12, 24, ROW, true)).toBe(12 * ROW);
    expect(offsetForWheelIndex(36 * ROW, 12, 24, ROW, true)).toBe(36 * ROW);
  });
});

describe('itemTranslateY', () => {
  it('places item 0 on the center band at offset 0', () => {
    expect(itemTranslateY(0, 0, 24, ROW, true)).toBe(0);
    expect(itemTranslateY(1, 0, 24, ROW, true)).toBe(ROW);
  });

  it('wraps the last hour to just above 0 so the wheel can loop', () => {
    expect(itemTranslateY(23, 0, 24, ROW, true)).toBe(-ROW);
  });

  it('keeps 59 just above 00 at the end of a minute cycle', () => {
    expect(itemTranslateY(0, 59 * ROW, 60, ROW, true)).toBe(ROW);
    expect(itemTranslateY(59, 59 * ROW, 60, ROW, true)).toBe(0);
  });

  it('does not wrap a finite AM/PM wheel', () => {
    expect(itemTranslateY(1, 0, 2, ROW, false)).toBe(ROW);
    expect(itemTranslateY(0, ROW, 2, ROW, false)).toBe(-ROW);
  });
});

describe('clampWheelVelocity', () => {
  it('caps extreme flings', () => {
    expect(clampWheelVelocity(TIME_WHEEL_MAX_VELOCITY + 100)).toBe(
      TIME_WHEEL_MAX_VELOCITY,
    );
    expect(clampWheelVelocity(-TIME_WHEEL_MAX_VELOCITY - 100)).toBe(
      -TIME_WHEEL_MAX_VELOCITY,
    );
    expect(clampWheelVelocity(800)).toBe(800);
  });
});
