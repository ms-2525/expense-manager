import * as fs from 'node:fs';
import * as path from 'node:path';

import { toggleSpring } from '@/ui/motion';

const root = path.join(__dirname, '../../..');

describe('toggleSpring', () => {
  it('is the named switch spring moved from Toggle (full object)', () => {
    expect(toggleSpring).toEqual({
      damping: 28,
      stiffness: 420,
      mass: 0.4,
      overshootClamping: false,
    });
  });

  it('Toggle imports toggleSpring and has no local SPRING object', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/components/Toggle.tsx'),
      'utf8',
    );
    expect(src).toContain('toggleSpring');
    expect(src).toMatch(/from ['"]@\/ui\/motion['"]/);
    expect(src).not.toMatch(/\bconst SPRING\b/);
  });
});
