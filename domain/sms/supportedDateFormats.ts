/**
 * Read-only reference for SMS date patterns recognized by `extractDate.ts`.
 * Example anchor: 1 Jan 2026 → 2026-01-01 (storage YYYY-MM-DD).
 */

export const SMS_DATE_FORMAT_EXAMPLE_LABEL = '1 Jan 2026';
export const SMS_DATE_STORAGE_EXAMPLE = '2026-01-01';

export type SmsDateFormatGroup = {
  title: string;
  examples: readonly string[];
};

/** Representative examples shown in SMS Helper settings. */
export const SMS_DATE_FORMAT_GROUPS: readonly SmsDateFormatGroup[] = [
  {
    title: 'Day first (numeric)',
    examples: ['01-01-26', '1-1-2026', '01/01/2026', '01.01.26'],
  },
  {
    title: 'Named month',
    examples: [
      '01-Jan-2026',
      '1 Jan 26',
      '01Jan26',
      '01/Jan/2026',
    ],
  },
  {
    title: 'Year first (4-digit year only)',
    examples: ['2026-01-01', '2026/01/01', '2026.01.01'],
  },
  {
    title: 'With time → stored as HH:mm',
    examples: [
      '01-01-2026 14:30',
      '01-01-26, 14:30:45',
      '01-01-26; 2:30 PM',
      '01 Jan 2026 2:30 PM',
      '2026-01-01T14:30:45+05:30',
    ],
  },
] as const;

/**
 * Full format catalog (1 Jan 2026) — used by tests to ensure YYYY-MM-DD output.
 * Only list patterns the parser accepts.
 */
export const SMS_DATE_FORMAT_CATALOG: readonly {
  format: string;
  example: string;
  expectTime?: string;
}[] = [
  { format: 'dd-MM-yy', example: '01-01-26' },
  { format: 'dd-MM-yyyy', example: '01-01-2026' },
  { format: 'd-M-yy', example: '1-1-26' },
  { format: 'd-M-yyyy', example: '1-1-2026' },
  { format: 'dd/MM/yy', example: '01/01/26' },
  { format: 'dd/MM/yyyy', example: '01/01/2026' },
  { format: 'd/M/yy', example: '1/1/26' },
  { format: 'd/M/yyyy', example: '1/1/2026' },
  { format: 'dd.MM.yy', example: '01.01.26' },
  { format: 'dd.MM.yyyy', example: '01.01.2026' },
  { format: 'd.M.yy', example: '1.1.26' },
  { format: 'd.M.yyyy', example: '1.1.2026' },
  { format: 'yyyy-MM-dd', example: '2026-01-01' },
  { format: 'yyyy/MM/dd', example: '2026/01/01' },
  { format: 'yyyy.MM.dd', example: '2026.01.01' },
  { format: 'dd-MMM-yy', example: '01-Jan-26' },
  { format: 'dd-MMM-yyyy', example: '01-Jan-2026' },
  { format: 'd-MMM-yy', example: '1-Jan-26' },
  { format: 'd-MMM-yyyy', example: '1-Jan-2026' },
  { format: 'dd MMM yy', example: '01 Jan 26' },
  { format: 'dd MMM yyyy', example: '01 Jan 2026' },
  { format: 'd MMM yy', example: '1 Jan 26' },
  { format: 'd MMM yyyy', example: '1 Jan 2026' },
  { format: 'dd.MMM.yy', example: '01.Jan.26' },
  { format: 'dd.MMM.yyyy', example: '01.Jan.2026' },
  { format: 'dd/MMM/yy', example: '01/Jan/26' },
  { format: 'dd/MMM/yyyy', example: '01/Jan/2026' },
  { format: 'ddMMMyy', example: '01Jan26' },
  { format: 'ddMMMyyyy', example: '01Jan2026' },
  { format: 'dMMMyy', example: '1Jan26' },
  { format: 'dMMMyyyy', example: '1Jan2026' },
  { format: 'dd-MM-yyyy HH:mm', example: '01-01-2026 14:30', expectTime: '14:30' },
  { format: 'dd-MM-yy HH:mm', example: '01-01-26 14:30', expectTime: '14:30' },
  {
    format: 'dd-MM-yy, HH:mm:ss',
    example: '01-01-26, 14:30:45',
    expectTime: '14:30',
  },
  {
    format: 'dd-MM-yy; HH:mm:ss',
    example: '01-01-26; 14:30:45',
    expectTime: '14:30',
  },
  {
    format: 'dd-MM-yy, h:mm a',
    example: '01-01-26, 2:30 PM',
    expectTime: '14:30',
  },
  { format: 'dd/MM/yyyy HH:mm', example: '01/01/2026 14:30', expectTime: '14:30' },
  { format: 'dd.MM.yyyy HH:mm', example: '01.01.2026 14:30', expectTime: '14:30' },
  { format: 'dd-MMM-yyyy HH:mm', example: '01-Jan-2026 14:30', expectTime: '14:30' },
  { format: 'dd MMM yyyy HH:mm', example: '01 Jan 2026 14:30', expectTime: '14:30' },
  { format: 'ddMMMyyyy HH:mm', example: '01Jan2026 14:30', expectTime: '14:30' },
  { format: 'yyyy-MM-dd HH:mm', example: '2026-01-01 14:30', expectTime: '14:30' },
  { format: "yyyy-MM-dd'T'HH:mm", example: '2026-01-01T14:30', expectTime: '14:30' },
  {
    format: "yyyy-MM-dd'T'HH:mm:ss",
    example: '2026-01-01T14:30:45',
    expectTime: '14:30',
  },
  {
    format: "yyyy-MM-dd'T'HH:mm:ssXXX",
    example: '2026-01-01T14:30:45+05:30',
    expectTime: '14:30',
  },
  { format: 'dd-MM-yyyy h:mm a', example: '01-01-2026 2:30 PM', expectTime: '14:30' },
  { format: 'dd/MM/yyyy h:mm a', example: '01/01/2026 2:30 PM', expectTime: '14:30' },
  { format: 'dd-MMM-yyyy h:mm a', example: '01-Jan-2026 2:30 PM', expectTime: '14:30' },
  { format: 'dd MMM yyyy h:mm a', example: '01 Jan 2026 2:30 PM', expectTime: '14:30' },
  { format: 'ddMMMyyyy h:mm a', example: '01Jan2026 2:30 PM', expectTime: '14:30' },
];

export const SMS_DATE_FORMAT_FOOTNOTE =
  'Parsed dates are always saved as YYYY-MM-DD in the ledger. Built-in patterns only — no separatorless numeric dates (e.g. 01012026). Year-first dates require a 4-digit year. If no date appears in the SMS, the received date on your phone is used. Day-first numeric dates use day · month · year (Indian style).';
