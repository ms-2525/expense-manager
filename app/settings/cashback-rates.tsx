/**
 * Settings → Masters → Cashback rates.
 * Option A: Account-wise → account picker first (ticket 06).
 */

import { SimpleMasterSettingsRoute } from '@/ui/masters/SimpleMasterSettingsRoute';
import { createCashbackRatesManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function CashbackRatesScreen() {
  return (
    <SimpleMasterSettingsRoute
      masterType="cashback_rate"
      pathRoot="Cashback rates"
      listPath="/settings/cashback-rates"
      entityLabel="cashback rates"
      countSingular="rate"
      countPlural="rates"
      createConfig={createCashbackRatesManageConfig}
    />
  );
}
