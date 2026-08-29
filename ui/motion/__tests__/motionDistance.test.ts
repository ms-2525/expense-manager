import { motionDistance } from '@/ui/motion';

describe('motionDistance', () => {
  it('overlay cards travel the same sheet distance as the calculator', () => {
    expect(motionDistance.card).toBe(72);
    expect(motionDistance.screen).toBe(72);
  });
});
