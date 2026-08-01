const path = require('path');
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

/**
 * ExcelJS on Hermes: the package "browser" field points at dist/exceljs.min.js,
 * which stack-overflows (Maximum call stack size exceeded) during zip I/O.
 * Resolve the Node main entry instead and shim stream/buffer/fs for Metro.
 */
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  stream: require.resolve('readable-stream'),
  buffer: require.resolve('buffer'),
};

const previousResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'exceljs') {
    return {
      type: 'sourceFile',
      // Prefer non-min browser build over package "browser" → exceljs.min.js
      // (min build recurses on Hermes). Bare still needs Buffer polyfill.
      filePath: path.resolve(
        __dirname,
        'node_modules/exceljs/dist/exceljs.bare.js',
      ),
    };
  }
  if (typeof previousResolveRequest === 'function') {
    return previousResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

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
