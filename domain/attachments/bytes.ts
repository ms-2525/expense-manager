const KB = 1024;
const MB = 1024 * 1024;
const GB = 1024 * 1024 * 1024;

/** Human size for attachment lists and backup summaries. KB → MB → GB. */
export function formatAttachmentBytes(n: number): string {
  const bytes = n < 0 ? 0 : n;
  if (bytes < MB) return `${(bytes / KB).toFixed(1)} KB`;
  if (bytes < GB) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / GB).toFixed(1)} GB`;
}
