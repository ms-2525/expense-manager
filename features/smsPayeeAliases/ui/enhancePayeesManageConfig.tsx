/**
 * Optional extras on Settings → Payees when the feature is on.
 */

import type { Payee } from '@/storage/local/payees';
import type { AppDatabase } from '@/storage/local/dbWrite';
import type { SimpleMasterManageConfig } from '@/ui/masters/SimpleMasterManageScreen';

import { SMS_PAYEE_ALIASES_ENABLED } from '../config';
import {
  phraseConflictMessage,
  phraseUniqueKey,
  poolFromPayeeRows,
} from '../domain';
import {
  listPayeesWithAliases,
  replacePayeeAliases,
} from '../storage/store';
import { PayeeAliasEditor } from './PayeeAliasEditor';
import { PayeeAliasListPills } from './PayeeAliasListPills';

export type PayeeManageRow = Payee & { aliases: string[] };

function isPayeeManageRow(row: Payee): row is PayeeManageRow {
  return Array.isArray((row as PayeeManageRow).aliases);
}

export function enhancePayeesManageConfig(
  config: SimpleMasterManageConfig<Payee>,
  listPayees: (
    db: AppDatabase,
    userId: string,
  ) => Promise<Payee[]>,
): SimpleMasterManageConfig<Payee> {
  if (!SMS_PAYEE_ALIASES_ENABLED) return config;

  return {
    ...config,
    extraInvalidTitle: 'Could not add alias',
    fetchRows: (db, userId) => listPayeesWithAliases(db, userId, listPayees),
    getSearchHaystack: (row) => {
      const aliases = isPayeeManageRow(row) ? row.aliases : [];
      return [config.getName(row), ...aliases].join(' ');
    },
    renderRowBelowTitle: (row) => (
      <PayeeAliasListPills
        aliases={isPayeeManageRow(row) ? row.aliases : []}
      />
    ),
    emptyEditorExtra: [] as string[],
    getEditorExtra: (row) =>
      isPayeeManageRow(row) ? [...row.aliases] : [],
    renderEditorExtra: (extra, onChange, ctx) => {
      const aliases = Array.isArray(extra) ? (extra as string[]) : [];
      const pool = poolFromPayeeRows(
        ctx.rows.map((item) => ({
          id: config.getId(item),
          name: config.getName(item),
          aliases: isPayeeManageRow(item) ? item.aliases : [],
        })),
      );
      return (
        <PayeeAliasEditor
          aliases={aliases}
          onChange={(next) => onChange(next)}
          payeeName={ctx.name}
          payeeId={ctx.editingId}
          pool={pool}
          disabled={ctx.disabled}
        />
      );
    },
    saveEditorExtra: async (db, userId, saved, extra) => {
      const aliases = Array.isArray(extra) ? (extra as string[]) : [];
      await replacePayeeAliases(db, userId, config.getId(saved), aliases);
    },
    validateEditorExtra: (name, extra) => {
      const aliases = Array.isArray(extra) ? (extra as string[]) : [];
      const nameKey = phraseUniqueKey(name);
      for (const alias of aliases) {
        if (phraseUniqueKey(alias) === nameKey) {
          return phraseConflictMessage(alias);
        }
      }
      return null;
    },
  };
}
