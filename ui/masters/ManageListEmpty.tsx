/**
 * Settings manage-list empty chrome.
 * True empty → shared EmptyState + Add. Search miss → same “No matches”
 * line as before. Do not fork a second empty card.
 */

import type { ComponentProps } from 'react';
import { Text } from 'react-native';

import { EmptyState } from '@/ui/components/EmptyState';
import { manageListStyles } from '@/ui/components/manageListStyles';

export type ManageListEmptyIcon = NonNullable<
  ComponentProps<typeof EmptyState>['icon']
>;

export const MANAGE_LIST_NO_MATCHES = 'No matches';

export function ManageListEmpty({
  searching,
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: {
  searching: boolean;
  icon?: ManageListEmptyIcon;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  if (searching) {
    return <Text style={manageListStyles.empty}>{MANAGE_LIST_NO_MATCHES}</Text>;
  }
  return (
    <EmptyState
      icon={icon}
      title={title}
      body={body}
      actionLabel={actionLabel}
      onAction={onAction}
    />
  );
}
