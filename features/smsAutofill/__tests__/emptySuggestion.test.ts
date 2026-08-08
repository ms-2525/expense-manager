import { EMPTY_AUTOFILL_SUGGESTION } from '../domain/emptySuggestion';

describe('EMPTY_AUTOFILL_SUGGESTION', () => {
  it('is a fully null suggestion shell', () => {
    expect(EMPTY_AUTOFILL_SUGGESTION).toEqual({
      categoryId: null,
      subcategoryId: null,
      payeeId: null,
      signalKey: null,
      categoryConfidence: null,
      payeeConfidence: null,
    });
  });
});
