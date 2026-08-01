/**
 * Settings → Masters → Payees.
 * Option A: Account-wise → account picker first (ticket 06).
 */

import { SimpleMasterSettingsRoute } from '@/ui/masters/SimpleMasterSettingsRoute';
import { createPayeesManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function PayeesScreen() {
  return (
    <SimpleMasterSettingsRoute
      masterType="payee"
      pathRoot="Payees"
      listPath="/settings/payees"
      entityLabel="payees"
      countSingular="payee"
      countPlural="payees"
      createConfig={createPayeesManageConfig}
    />
  );
}
