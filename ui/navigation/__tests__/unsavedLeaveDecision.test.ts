import { decideAmbiguousLeave } from '@/ui/navigation/unsavedLeaveDecision';

describe('decideAmbiguousLeave', () => {
  it('allows leave when not dirty', () => {
    expect(
      decideAmbiguousLeave({
        enabled: true,
        isDirty: false,
        allowOnce: false,
        dialogVisible: false,
      }),
    ).toBe('allow');
  });

  it('shows dialog when dirty', () => {
    expect(
      decideAmbiguousLeave({
        enabled: true,
        isDirty: true,
        allowOnce: false,
        dialogVisible: false,
      }),
    ).toBe('show_dialog');
  });

  it('allows leave after allowOnce even if dirty', () => {
    expect(
      decideAmbiguousLeave({
        enabled: true,
        isDirty: true,
        allowOnce: true,
        dialogVisible: false,
      }),
    ).toBe('allow');
  });

  it('maps second back while dialog open to keep editing', () => {
    expect(
      decideAmbiguousLeave({
        enabled: true,
        isDirty: true,
        allowOnce: false,
        dialogVisible: true,
      }),
    ).toBe('keep_editing');
  });

  it('allows leave when guard disabled', () => {
    expect(
      decideAmbiguousLeave({
        enabled: false,
        isDirty: true,
        allowOnce: false,
        dialogVisible: false,
      }),
    ).toBe('allow');
  });
});
