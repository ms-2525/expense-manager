/**
 * Settings → Masters → Payment modes.
 * Option A: Account-wise → account picker first (ticket 06).
 */

import { SimpleMasterSettingsRoute } from '@/ui/masters/SimpleMasterSettingsRoute';
import { createPaymentModesManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function PaymentModesScreen() {
  return (
    <SimpleMasterSettingsRoute
      masterType="payment_mode"
      pathRoot="Payment modes"
      listPath="/settings/payment-modes"
      entityLabel="payment modes"
      countSingular="mode"
      countPlural="modes"
      createConfig={createPaymentModesManageConfig}
    />
  );
}
