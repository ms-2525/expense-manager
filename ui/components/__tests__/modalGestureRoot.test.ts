/**
 * Android Modals are a new native window. AppPressable / pinch-zoom need a
 * GestureHandlerRootView *inside* that window (copy CenteredOverlay).
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

const MODAL_HOSTS = [
  'ui/pin/PinLockProvider.tsx',
  'ui/components/AmountCalculator.tsx',
  'ui/attachments/AttachmentFullscreen.tsx',
] as const;

describe('fullscreen Modal gesture root', () => {
  it.each(MODAL_HOSTS)(
    '%s wraps Modal children in GestureHandlerRootView',
    (rel) => {
      const src = read(rel);
      const modalAt = src.indexOf('<Modal');
      const ghAt = src.indexOf('<GestureHandlerRootView');
      expect(modalAt).toBeGreaterThan(-1);
      expect(ghAt).toBeGreaterThan(modalAt);
      expect(src).toContain('</GestureHandlerRootView>');
    },
  );
});
