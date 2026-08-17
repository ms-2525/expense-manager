/**
 * Corner label for `HeaderIconButton` — counts share one formatter.
 */

export function headerIconBadgeText(count: number, max = 99): string {
  if (count <= 0) return '';
  return count > max ? `${max}+` : String(count);
}
