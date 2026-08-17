import {
  EXCEL_ADD_ONLY_PICK_RULE,
  EXCEL_ADD_ONLY_PREVIEW_SUB,
} from '../excelAddOnlyCopy';

describe('excel add-only copy', () => {
  it('says add and duplicate, not replace', () => {
    expect(EXCEL_ADD_ONLY_PICK_RULE).toMatch(/adds new rows/i);
    expect(EXCEL_ADD_ONLY_PICK_RULE).toMatch(/duplicate/i);
    expect(EXCEL_ADD_ONLY_PREVIEW_SUB).toMatch(/added/i);
    expect(EXCEL_ADD_ONLY_PREVIEW_SUB).toMatch(/duplicate/i);
    expect(EXCEL_ADD_ONLY_PREVIEW_SUB).toMatch(/do not replace/i);
  });
});
