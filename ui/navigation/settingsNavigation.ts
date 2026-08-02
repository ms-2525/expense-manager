import type { Href, Router } from 'expo-router';

/**
 * Open a screen inside the Settings nested stack from a root detail screen.
 * Root `settings` group uses `stackMotion.shell` (fade) — not horizontal push.
 */
export function pushSettingsScreen(router: Router, href: Href) {
  router.push(href);
}
