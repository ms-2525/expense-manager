/**
 * Settings → Masters → Tags (PRD §12.3 / §12.9).
 * Shared manage flow (ticket 04b).
 */

import { SimpleMasterManageScreen } from '@/ui/masters/SimpleMasterManageScreen';
import { tagsManageConfig } from '@/ui/masters/simpleMasterConfigs';

export default function TagsScreen() {
  return <SimpleMasterManageScreen config={tagsManageConfig} />;
}
