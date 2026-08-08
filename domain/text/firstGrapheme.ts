/** Keep a single visible character (one emoji / grapheme), not 16 code units. */
export function firstGrapheme(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: 'grapheme',
    });
    for (const { segment } of segmenter.segment(trimmed)) {
      return segment;
    }
  }
  return [...trimmed][0] ?? '';
}
