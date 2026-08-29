import { EXCEL_DOCUMENT_PICKER_TYPES } from '../excelImportWizardShared';

describe('EXCEL_DOCUMENT_PICKER_TYPES', () => {
  it('accepts official xlsx and Android octet-stream', () => {
    expect(EXCEL_DOCUMENT_PICKER_TYPES).toEqual(
      expect.arrayContaining([
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/octet-stream',
      ]),
    );
  });
});
