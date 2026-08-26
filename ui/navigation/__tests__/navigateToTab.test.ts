import * as fs from 'node:fs';
import * as path from 'node:path';
import { router, type Href } from 'expo-router';

import { navigateToTab } from '../navigateToTab';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('navigateToTab', () => {
  it('calls navigate, never push', () => {
    const appRouter = {
      navigate: jest.fn(),
      push: jest.fn(),
    };
    navigateToTab(
      appRouter as unknown as typeof router,
      '/(tabs)/cards' as Href,
    );
    expect(appRouter.navigate).toHaveBeenCalledWith('/(tabs)/cards');
    expect(appRouter.push).not.toHaveBeenCalled();
  });

  it('card reminder opens the Cards tab with the helper', () => {
    expect(read('ui/cards/CardPaymentReminderProvider.tsx')).toContain(
      "navigateToTab(router, '/(tabs)/cards'",
    );
  });

  it('root (tabs) screen is not swipe-dismissible', () => {
    expect(read('app/_layout.tsx')).toMatch(
      /name="\(tabs\)"[\s\S]*?gestureEnabled: false[\s\S]*?headerBackButtonMenuEnabled: false/,
    );
  });
});
