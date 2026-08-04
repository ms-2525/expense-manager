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
import {
  SmsInlineKeywordAdd,
  SmsKeywordChip,
  SmsKeywordChipWell,
  SmsSectionAddButton,
  SmsSectionResetButton,
  useInlineKeywordAdd,
} from '@/ui/sms/SmsKeywordChips';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
import { colors, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsAccountKeywordEditorProps = {
  userId: string;
  accountId: string;
  accountName: string;
  accountIcon?: string | null;
  accountType?: string | null;
  onChanged: () => void;
  /** Silent Soft refresh after keyword add/remove/reset persist succeeds. */
  onKeywordsPersisted: () => void | Promise<void>;
};

export function SmsAccountKeywordEditor({
  userId,
  accountId,
  accountName,
  accountIcon,
  accountType,
  onChanged,
  onKeywordsPersisted,
}: SmsAccountKeywordEditorProps) {
  const [keywords, setKeywords] = useState<{ id: string; keyword: string }[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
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

  const add = useInlineKeywordAdd(async (trimmed) => {
    const db = await openAppDatabase();
    await addSmsAccountKeyword(db, userId, accountId, trimmed);
    await reload();
    onChanged();
    await onKeywordsPersisted();
  });

  async function removeKeyword(keywordId: string) {
    const db = await openAppDatabase();
    await removeSmsAccountKeyword(db, userId, keywordId);
    await reload();
    onChanged();
    await onKeywordsPersisted();
  }

  async function resetToDefaults() {
    add.cancelAdding();
    const db = await openAppDatabase();
    await clearSmsAccountKeywords(db, userId, accountId);
    await reload();
    onChanged();
    await onKeywordsPersisted();
  }

  const atDefaults = !loading && keywords.length === 0;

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
          onPress={() => void resetToDefaults()}
          accessibilityLabel={`Reset keywords for ${accountName} to defaults`}
          disabled={atDefaults}
        />
        <SmsSectionAddButton
          onPress={add.startAdding}
          accessibilityLabel={`Add keyword for ${accountName}`}
        />
      </View>

      {loading ? (
        <Text style={styles.loading}>Loading…</Text>
      ) : keywords.length === 0 && !add.adding ? (
        <Text style={styles.empty}>
          No keywords → this account’s SMS inbox shows only{' '}
          <Text style={styles.emptyStrong}>unmapped</Text> messages
          (expense/income match, no account chips hit).
        </Text>
      ) : null}

      {!loading && (keywords.length > 0 || add.adding) ? (
        <SmsKeywordChipWell style={styles.well}>
          {keywords.map((row) => (
            <SmsKeywordChip
              key={row.id}
              label={row.keyword}
              variant="neutral"
              onRemove={() => void removeKeyword(row.id)}
            />
          ))}
          {add.adding ? (
            <SmsInlineKeywordAdd
              value={add.draft}
              onChangeText={add.setDraft}
              onSubmit={() => void add.submit()}
              onBlur={() => {
                if (!add.draft.trim()) add.cancelAdding();
              }}
              placeholder="Add chip"
            />
          ) : null}
        </SmsKeywordChipWell>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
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
    borderColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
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
