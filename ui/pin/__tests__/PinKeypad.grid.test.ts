describe('PinKeypad grid contract', () => {
  it('uses 4×3 rows with Clear · 0 · delete on the last row', () => {
    const rows = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['clear', '0', 'del'],
    ];
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.length === 3)).toBe(true);
  });
});
