import { isSmsFeatureAvailable } from '../platform';

describe('capture platform', () => {
  it('matches Platform.OS === android', () => {
    const { Platform } = require('react-native');
    expect(isSmsFeatureAvailable()).toBe(Platform.OS === 'android');
  });
});
