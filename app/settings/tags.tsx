/**
 * Settings → Masters → Tags (PRD §12.3 / §12.9).
 * Option A: Account-wise → account picker first (ticket 06).
 */

import { SimpleMasterSettingsRoute } from '@/ui/masters/SimpleMasterSettingsRoute';
import { createTagsManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function TagsScreen() {
  return (
    <SimpleMasterSettingsRoute
      masterType="tag"
      pathRoot="Tags"
      listPath="/settings/tags"
      entityLabel="tags"
      countSingular="tag"
      countPlural="tags"
      createConfig={createTagsManageConfig}
    />
  );
}
