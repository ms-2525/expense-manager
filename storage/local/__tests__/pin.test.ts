jest.mock('expo-crypto', () => {
  const nodeCrypto = require('crypto') as typeof import('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_alg: string, data: string) =>
      nodeCrypto.createHash('sha256').update(data).digest('hex'),
    getRandomBytesAsync: async (size: number) => {
      const buf = nodeCrypto.randomBytes(size);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    },
  };
});

import { hashAppPin, verifyAppPinHash } from '../pin';

describe('app pin hash', () => {
  it('rejects non-4-digit pins', async () => {
    await expect(hashAppPin('12')).rejects.toThrow(/4 digits/);
  });

  it('round-trips verify', async () => {
    const stored = await hashAppPin('4242');
    expect(stored.startsWith('v1$')).toBe(true);
    expect(await verifyAppPinHash('4242', stored)).toBe(true);
    expect(await verifyAppPinHash('0000', stored)).toBe(false);
    expect(await verifyAppPinHash('4242', null)).toBe(false);
  });

  it('produces different salts for the same PIN', async () => {
    const a = await hashAppPin('1111');
    const b = await hashAppPin('1111');
    expect(a).not.toBe(b);
    expect(await verifyAppPinHash('1111', a)).toBe(true);
    expect(await verifyAppPinHash('1111', b)).toBe(true);
  });
});
