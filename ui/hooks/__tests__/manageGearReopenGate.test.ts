import {
  createManageGearReopenGate,
} from '@/ui/hooks/manageGearReopenGate';

describe('createManageGearReopenGate', () => {
  it('does not reopen until armed', () => {
    const gate = createManageGearReopenGate();
    expect(gate.consumeOnFocus()).toBe(false);
  });

  it('reopens once after arm, then clears', () => {
    const gate = createManageGearReopenGate();
    gate.arm();
    expect(gate.consumeOnFocus()).toBe(true);
    expect(gate.consumeOnFocus()).toBe(false);
  });

  it('can arm again for a later Manage round-trip', () => {
    const gate = createManageGearReopenGate();
    gate.arm();
    expect(gate.consumeOnFocus()).toBe(true);
    gate.arm();
    expect(gate.consumeOnFocus()).toBe(true);
  });
});
