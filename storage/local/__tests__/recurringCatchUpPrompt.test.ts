import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  catchUpCandidateFingerprint,
  deferCatchUpPrompt,
  shouldAutoPromptCatchUp,
} from '../recurringCatchUpPrompt';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('catchUpCandidateFingerprint', () => {
  it('is empty for no candidates', () => {
    expect(catchUpCandidateFingerprint([])).toBe('');
  });

  it('is order-independent', () => {
    const a = catchUpCandidateFingerprint([
      { key: 't1::2026-01-02' },
      { key: 't1::2026-01-01' },
    ]);
    const b = catchUpCandidateFingerprint([
      { key: 't1::2026-01-01' },
      { key: 't1::2026-01-02' },
    ]);
    expect(a).toBe(b);
    expect(a).toBe('t1::2026-01-01|t1::2026-01-02');
  });
});

describe('shouldAutoPromptCatchUp / deferCatchUpPrompt', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('prompts when nothing deferred yet', async () => {
    await expect(
      shouldAutoPromptCatchUp([{ key: 't1::2026-01-01' }]),
    ).resolves.toBe(true);
  });

  it('does not re-prompt the same deferred set (survives reload)', async () => {
    const list = [{ key: 't1::2026-01-01' }, { key: 't2::2026-01-02' }];
    await deferCatchUpPrompt(list);
    await expect(shouldAutoPromptCatchUp(list)).resolves.toBe(false);
  });

  it('prompts again when the pending set changes', async () => {
    await deferCatchUpPrompt([{ key: 't1::2026-01-01' }]);
    await expect(
      shouldAutoPromptCatchUp([
        { key: 't1::2026-01-01' },
        { key: 't1::2026-02-01' },
      ]),
    ).resolves.toBe(true);
  });

  it('never prompts for an empty list', async () => {
    await expect(shouldAutoPromptCatchUp([])).resolves.toBe(false);
  });
});
