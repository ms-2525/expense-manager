import { hrefAfterNewTransactionSave } from '../afterNewTransactionSave';

describe('hrefAfterNewTransactionSave', () => {
  it('opens the created detail after a copy save (not the source)', () => {
    expect(
      hrefAfterNewTransactionSave({
        isCopy: true,
        createdTransactionId: 'created-row',
      }),
    ).toBe('/transactions/created-row');
  });

  it('does not use a source id when the created id is present', () => {
    const href = hrefAfterNewTransactionSave({
      isCopy: true,
      createdTransactionId: 'created-row',
    });
    expect(href).not.toContain('source-row');
  });

  it('falls back to goBack when copy did not yield an id', () => {
    expect(
      hrefAfterNewTransactionSave({
        isCopy: true,
        createdTransactionId: '  ',
      }),
    ).toBeNull();
    expect(
      hrefAfterNewTransactionSave({
        isCopy: true,
        createdTransactionId: null,
      }),
    ).toBeNull();
  });

  it('keeps blank / SMS / catch-up on goBack', () => {
    expect(
      hrefAfterNewTransactionSave({
        isCopy: false,
        createdTransactionId: 'created-row',
      }),
    ).toBeNull();
  });
});
