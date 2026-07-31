/**
 * Settings → Masters → Payment modes (PRD §12.4 / §12.9).
 * Shared manage flow (ticket 04b).
 */

import { SimpleMasterManageScreen } from '@/ui/masters/SimpleMasterManageScreen';
import { paymentModesManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function PaymentModesScreen() {
  return <SimpleMasterManageScreen config={paymentModesManageConfig} />;
}
