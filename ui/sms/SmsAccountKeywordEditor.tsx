import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  addSmsAccountKeyword,
  clearSmsAccountKeywords,
  listSmsAccountKeywords,
  openAppDatabase,
  removeSmsAccountKeyword,
} from '@/storage/local';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import {
  SmsKeywordChip,
  SmsKeywordChipWell,
  SmsSectionResetButton,
  smsKeywordAddAccent,
} from '@/ui/sms/SmsKeywordChips';
import { SmsKeywordAddPopup } from '@/ui/sms/SmsKeywordAddPopup';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import {
  smsKeywordRemoveCopyForSingle,
  smsKeywordResetCopyForClear,
} from '@/ui/sms/smsKeywordResetCopy';
import { SmsKeywordResetConfirmDialog } from '@/ui/sms/SmsKeywordResetConfirmDialog';
import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
import { colors, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsAccountKeywordEditorProps = {
  userId: string;
  accountId: string;
  accountName: string;
  accountIcon?: string | null;
  accountType?: string | null;
  /** Silent Soft refresh after keyword add/remove/reset persist succeeds. */
  onKeywordsPersisted: () => void | Promise<void>;
};

export function SmsAccountKeywordEditor({
  userId,
  accountId,
  accountName,
  accountIcon,
  accountType,
  onKeywordsPersisted,
}: SmsAccountKeywordEditorProps) {
  const [keywords, setKeywords] = useState<{ id: string; keyword: string }[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [popupOpen, setPopupOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<{
    id: string;
    keyword: string;
  } | null>(null);
  const [removing, setRemoving] = useState(false);
  const emoji = resolveAccountEmoji(accountIcon, accountType);

  const reload = useCallback(async () => {
    const db = await openAppDatabase();
    const rows = await listSmsAccountKeywords(db, userId, accountId);
    setKeywords(rows.map((r) => ({ id: r.id, keyword: r.keyword })));
    setLoading(false);
  }, [accountId, userId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function addKeyword(trimmed: string) {
    const db = await openAppDatabase();
    await addSmsAccountKeyword(db, userId, accountId, trimmed);
    await reload();
    await onKeywordsPersisted();
  }

  async function removeKeyword(keywordId: string) {
    if (removing) return;
    setRemoving(true);
    try {
      const db = await openAppDatabase();
      await removeSmsAccountKeyword(db, userId, keywordId);
      await reload();
      await onKeywordsPersisted();
      setPendingRemove(null);
    } finally {
      setRemoving(false);
    }
  }

  async function resetToDefaults() {
    if (resetting) return;
    setResetting(true);
    try {
      const db = await openAppDatabase();
      await clearSmsAccountKeywords(db, userId, accountId);
      await reload();
      await onKeywordsPersisted();
      setResetOpen(false);
    } finally {
      setResetting(false);
    }
  }

  const atDefaults = !loading && keywords.length === 0;
  const toRemove = keywords.map((row) => row.keyword);
  const resetCopy = smsKeywordResetCopyForClear(accountName, toRemove.length);
  const removeCopy =
    pendingRemove != null
      ? smsKeywordRemoveCopyForSingle(pendingRemove.keyword, accountName)
      : null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.emoji}>{emoji}</Text>
        <SmsTitleWithCount
          title={accountName}
          count={loading ? '…' : keywords.length}
          style={styles.name}
        />
        <SmsSectionResetButton
          onPress={() => {
            setPopupOpen(false);
            setResetOpen(true);
          }}
          accessibilityLabel={`Reset keywords for ${accountName} to defaults`}
          disabled={atDefaults}
        />
      </View>

      {loading ? (
        <Text style={styles.loading}>Loading…</Text>
      ) : keywords.length === 0 ? (
        <>
          <Text style={styles.empty}>
            No keywords → this account’s SMS inbox shows only{' '}
            <Text style={styles.emptyStrong}>unmapped</Text> messages
            (expense/income match, no account chips hit).
          </Text>
          <DashedFieldButton
            label="+ Add keyword"
            accessibilityLabel={`Add keyword for ${accountName}`}
            onPress={() => setPopupOpen(true)}
            accent={smsKeywordAddAccent('neutral')}
            style={styles.addRow}
          />
        </>
      ) : null}

      {!loading && keywords.length > 0 ? (
        <SmsKeywordChipWell style={styles.well}>
          {keywords.map((row) => (
            <SmsKeywordChip
              key={row.id}
              label={row.keyword}
              variant="neutral"
              onRemove={() => {
                setPopupOpen(false);
                setPendingRemove({ id: row.id, keyword: row.keyword });
              }}
            />
          ))}
          <DashedFieldButton
            label="+ Add keyword"
            accessibilityLabel={`Add keyword for ${accountName}`}
            onPress={() => setPopupOpen(true)}
            accent={smsKeywordAddAccent('neutral')}
            style={styles.addRow}
          />
        </SmsKeywordChipWell>
      ) : null}
      <SmsKeywordAddPopup
        visible={popupOpen}
        title={`Add keyword for ${accountName}`}
        variant="neutral"
        existing={keywords.map((row) => row.keyword)}
        onSubmit={(trimmed) => void addKeyword(trimmed)}
        onDismiss={() => setPopupOpen(false)}
      />
      <SmsKeywordResetConfirmDialog
        visible={resetOpen}
        copy={resetCopy}
        variant="neutral"
        toRemove={toRemove}
        toAdd={[]}
        loading={resetting}
        onCancel={() => {
          if (!resetting) setResetOpen(false);
        }}
        onConfirm={() => void resetToDefaults()}
      />
      <SmsKeywordResetConfirmDialog
        visible={pendingRemove != null}
        copy={
          removeCopy ?? {
            title: '',
            message: '',
            confirmLabel: 'Remove',
            confirmDestructive: true,
          }
        }
        variant="neutral"
        toRemove={pendingRemove != null ? [pendingRemove.keyword] : []}
        toAdd={[]}
        loading={removing}
        onCancel={() => {
          if (!removing) setPendingRemove(null);
        }}
        onConfirm={() => {
          if (pendingRemove != null) void removeKeyword(pendingRemove.id);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.whiteA05,
    padding: space[12],
    marginBottom: space[10],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[10],
  },
  emoji: {
    fontSize: fontSize.body,
    lineHeight: fontSize.body + 2,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  well: {
    borderColor: colors.whiteA05,
    backgroundColor: colors.veilA18,
  },
  /** Full-width row below the chips — the well wraps, so force a new line. */
  addRow: {
    flexBasis: '100%',
  },
  loading: {
    ...smsHelperText.body,
  },
  empty: {
    ...smsHelperText.body,
    paddingHorizontal: space[2],
  },
  emptyStrong: {
    ...smsHelperText.bodyStrong,
  },
});
