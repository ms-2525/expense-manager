import { router, type Href } from 'expo-router';

type AppRouter = typeof router;

/**
 * Open a screen inside the Settings nested stack from a root detail screen.
 * Root `settings` group uses `stackMotion.shell` (fade) — not horizontal push.
 */
export function pushSettingsScreen(appRouter: AppRouter, href: Href) {
  appRouter.push(href);
}
