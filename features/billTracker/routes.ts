export const BILL_TRACKER_SETTINGS_PATH = '/settings/bill-trackers' as const;
export const BILL_TRACKER_NEW_PATH = '/settings/bill-trackers-new' as const;

export function billTrackerEditHref(id: string): string {
  return `/settings/bill-trackers-edit?id=${encodeURIComponent(id)}`;
}

export function billTrackerDetailHref(trackerId: string): string {
  return `/cards/trackers/${trackerId}`;
}

export function billTrackerCycleHref(
  trackerId: string,
  closeIso: string,
): string {
  return `/cards/trackers/${trackerId}/cycle/${closeIso}`;
}

export function billTrackerNotesHref(trackerId: string): string {
  return `/cards/trackers/${trackerId}/notes`;
}
