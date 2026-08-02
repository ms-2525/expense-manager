import {
  grantMissingSmsOsPermissions,
  loadSmsOsPermissions,
  type SmsOsPermissionsSnapshot,
} from '@/ui/sms/smsOsPermissions';

jest.mock('@/capture', () => ({
  checkSmsReadPermission: jest.fn(),
  checkNotificationPermission: jest.fn(),
  checkBatteryUnrestrictedReviewed: jest.fn(),
  recheckSmsReadPermission: jest.fn(),
  requestNotificationPermission: jest.fn(),
  requestBatteryUnrestricted: jest.fn(),
  openAppBatterySettings: jest.fn(),
  openSmsSystemSettings: jest.fn(),
}));

const capture = jest.requireMock('@/capture') as {
  checkSmsReadPermission: jest.Mock;
  checkNotificationPermission: jest.Mock;
  checkBatteryUnrestrictedReviewed: jest.Mock;
  recheckSmsReadPermission: jest.Mock;
  requestNotificationPermission: jest.Mock;
  requestBatteryUnrestricted: jest.Mock;
};

describe('smsOsPermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allGranted is false when any row is missing', async () => {
    capture.checkSmsReadPermission.mockResolvedValue(true);
    capture.checkNotificationPermission.mockResolvedValue(false);
    capture.checkBatteryUnrestrictedReviewed.mockResolvedValue(true);

    const snap = await loadSmsOsPermissions();
    expect(snap.allGranted).toBe(false);
    expect(snap.rows.find((r) => r.key === 'notifications')?.granted).toBe(
      false,
    );
  });

  it('grantMissing only requests permissions that are missing', async () => {
    capture.checkSmsReadPermission.mockResolvedValue(true);
    capture.checkNotificationPermission.mockResolvedValue(true);
    capture.checkBatteryUnrestrictedReviewed.mockResolvedValue(true);
    capture.requestNotificationPermission.mockResolvedValue(true);

    const before: SmsOsPermissionsSnapshot = {
      rows: [
        { key: 'sms', label: 'SMS read', granted: true },
        { key: 'notifications', label: 'Notifications', granted: false },
        { key: 'battery', label: 'Battery unrestricted', granted: true },
      ],
      allGranted: false,
    };

    const after = await grantMissingSmsOsPermissions(before);
    expect(capture.recheckSmsReadPermission).not.toHaveBeenCalled();
    expect(capture.requestBatteryUnrestricted).not.toHaveBeenCalled();
    expect(capture.requestNotificationPermission).toHaveBeenCalledTimes(1);
    expect(after.allGranted).toBe(true);
  });
});
