import { motionDistance, motionDuration } from '@/ui/motion';

describe('motionDistance', () => {
  it('overlay cards travel the same sheet distance as the calculator', () => {
    expect(motionDistance.card).toBe(72);
    expect(motionDistance.screen).toBe(72);
  });
});

describe('motionDuration', () => {
  it('bottom-nav fade uses the same clock as dialog/shell fade', () => {
    expect(motionDuration.fade).toBe(140);
    expect(motionDuration.tab).toBe(motionDuration.fade);
  });
});
