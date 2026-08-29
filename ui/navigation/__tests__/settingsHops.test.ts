/**
 * Settings hub hops go through pushSettingsScreen (same shape as navigateToTab).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { router, type Href } from 'expo-router';

import { pushSettingsScreen } from '../settingsNavigation';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('pushSettingsScreen', () => {
  it('pushes the Settings nested href', () => {
    const appRouter = {
      push: jest.fn(),
      navigate: jest.fn(),
    };
    pushSettingsScreen(
      appRouter as unknown as typeof router,
      '/settings/categories' as Href,
    );
    expect(appRouter.push).toHaveBeenCalledWith('/settings/categories');
    expect(appRouter.navigate).not.toHaveBeenCalled();
  });

  it('Settings hub tiles use the helper, not raw router.push', () => {
    const src = read('app/(tabs)/settings.tsx');
    expect(src).toContain('pushSettingsScreen(router,');
    expect(src).not.toMatch(/router\.push\('\/settings\//);
  });
});
