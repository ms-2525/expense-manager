import { router, type Href } from 'expo-router';

type AppRouter = typeof router;

/**
 * Switch to an existing tab. Same shape as `pushSettingsScreen`.
 * Do not `router.push` a tab href — that stacks a second `(tabs)` shell.
 */
export function navigateToTab(appRouter: AppRouter, href: Href) {
  appRouter.navigate(href);
}
