import { FULL_RESCAN_DAYS, FULL_RESCAN_MAX_MESSAGES } from '@/domain/sms';

import {
  smsDismissAllLabel,
  smsDismissAllMessage,
  smsDismissLabel,
  smsDismissedStatusWord,
  smsHardRefreshAccessibilityLabel,
  smsHardRefreshLabel,
  smsRescanCalloutSubtitle,
  smsRescanCalloutTitle,
  smsRescanFootnote,
  smsSoftRefreshLabel,
} from '../smsRescanCopy';

describe('SMS dismiss + rescan copy', () => {
  it('names the inbox action Dismiss, not Cancel', () => {
    expect(smsDismissLabel).toBe('Dismiss');
    expect(smsDismissAllLabel).toBe('Dismiss all');
    expect(smsDismissedStatusWord).toBe('Dismissed');
  });

  it('tells Hard refresh that dismissed SMS will be shown again', () => {
    expect(smsHardRefreshLabel).toContain('dismissed SMS will be shown again');
    expect(smsHardRefreshLabel).toContain(`${FULL_RESCAN_DAYS}d`);
    expect(smsHardRefreshLabel).toContain(`${FULL_RESCAN_MAX_MESSAGES}`);
    expect(smsHardRefreshAccessibilityLabel).toContain(
      'Dismissed SMS will be shown again',
    );
    expect(smsRescanCalloutTitle('hard')).toContain(
      'dismissed SMS will be shown again',
    );
    expect(smsRescanCalloutSubtitle('hard')).toContain(
      'Dismissed SMS will be shown again',
    );
    expect(smsRescanFootnote('hard')).toMatch(/dismissed SMS/i);
  });

  it('keeps Soft refresh from bringing dismissed SMS back', () => {
    expect(smsSoftRefreshLabel).toContain('dismissed stay hidden');
    expect(smsRescanCalloutSubtitle('soft')).toMatch(/Dismissed/);
    expect(smsRescanCalloutSubtitle('soft')).toMatch(/stay out/i);
  });

  it('Dismiss all points at Hard refresh to show them again', () => {
    expect(smsDismissAllMessage).toMatch(/Hard refresh/i);
    expect(smsDismissAllMessage).toMatch(/dismissed SMS again/i);
  });
});
