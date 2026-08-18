/**
 * Jest setup — mocks native modules that are not available in the test runtime.
 *
 * Reanimated 4: mock Worklets first, then call setUpTests().
 * `require('react-native-reanimated/mock')` without the Worklets mock loads
 * NativeWorklets and crashes: `loadUnpackers` of undefined.
 */

jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock'),
);

require('react-native-reanimated').setUpTests();
