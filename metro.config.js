const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

/**
 * Metro config for Expo + NativeWind + expo-sqlite (web WASM).
 *
 * Official expo-sqlite web setup:
 * https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/#web-setup
 *
 * Apply wasm AFTER withNativeWind so NativeWind cannot drop the extension.
 */
const config = withNativeWind(getDefaultConfig(__dirname), {
  input: './global.css',
});

// Treat .wasm as a static asset (required for wa-sqlite on web).
config.resolver.sourceExts = (config.resolver.sourceExts ?? []).filter(
  (ext) => ext !== 'wasm',
);
config.resolver.assetExts = Array.from(
  new Set([...(config.resolver.assetExts ?? []), 'wasm']),
);

// SharedArrayBuffer for wa-sqlite needs COOP/COEP headers on the dev server.
const previousEnhance = config.server?.enhanceMiddleware;
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware, server) => {
    const base =
      typeof previousEnhance === 'function'
        ? previousEnhance(middleware, server)
        : middleware;
    return (req, res, next) => {
      res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      return base(req, res, next);
    };
  },
};

module.exports = config;
