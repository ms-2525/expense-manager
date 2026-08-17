import {
  attachmentsAllFilterEmptyCopy,
  filterAttachmentsAll,
  attachmentsAllPresenceBucket,
  selectAttachmentsAllFilter,
} from '../attachmentsAllFilter';

describe('attachmentsAllPresenceBucket', () => {
  it('maps bytesPresent to the filter key', () => {
    expect(attachmentsAllPresenceBucket({ bytesPresent: true })).toBe(
      'present',
    );
    expect(attachmentsAllPresenceBucket({ bytesPresent: false })).toBe(
      'missing',
    );
  });
});

describe('filterAttachmentsAll', () => {
  const list = [
    { id: 'a', bytesPresent: true },
    { id: 'm', bytesPresent: false },
    { id: 'b', bytesPresent: true },
  ];

  it('all keeps every row', () => {
    expect(filterAttachmentsAll(list, 'all')).toHaveLength(3);
  });

  it('filters by presence', () => {
    expect(filterAttachmentsAll(list, 'present').map((r) => r.id)).toEqual([
      'a',
      'b',
    ]);
    expect(filterAttachmentsAll(list, 'missing').map((r) => r.id)).toEqual([
      'm',
    ]);
  });
});

describe('selectAttachmentsAllFilter', () => {
  it('selects overview / Found / Not found; tap-again on Found or Not found returns to all', () => {
    expect(selectAttachmentsAllFilter('present', 'all')).toBe('all');
    expect(selectAttachmentsAllFilter('all', 'all')).toBe('all');
    expect(selectAttachmentsAllFilter('all', 'present')).toBe('present');
    expect(selectAttachmentsAllFilter('present', 'present')).toBe('all');
    expect(selectAttachmentsAllFilter('present', 'missing')).toBe('missing');
    expect(selectAttachmentsAllFilter('missing', 'missing')).toBe('all');
  });
});

describe('attachmentsAllFilterEmptyCopy', () => {
  it('explains a File not found filter with no rows', () => {
    expect(attachmentsAllFilterEmptyCopy('missing').title).toMatch(
      /file-not-found/i,
    );
  });

  it('explains an On this phone filter with no rows', () => {
    expect(attachmentsAllFilterEmptyCopy('present').body).toMatch(/zip/i);
  });
});
