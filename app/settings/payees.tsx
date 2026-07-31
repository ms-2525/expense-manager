/**
 * Settings → Masters → Payees (PRD §12.5 / §12.9).
 * Shared manage flow (ticket 04b).
 */

import { SimpleMasterManageScreen } from '@/ui/masters/SimpleMasterManageScreen';
import { payeesManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function PayeesScreen() {
  return <SimpleMasterManageScreen config={payeesManageConfig} />;
}
