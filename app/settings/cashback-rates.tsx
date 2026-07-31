/**
 * Settings → Masters → Cashback rates.
 * Quick-pick percentages for transaction form (stored as basis points).
 */

import { SimpleMasterManageScreen } from '@/ui/masters/SimpleMasterManageScreen';
import { cashbackRatesManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function CashbackRatesScreen() {
  return <SimpleMasterManageScreen config={cashbackRatesManageConfig} />;
}
