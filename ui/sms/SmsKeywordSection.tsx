import { StyleSheet, Text, View } from 'react-native';

import {
  SmsInlineKeywordAdd,
  SmsKeywordChip,
  SmsKeywordChipWell,
  SmsKeywordSectionHeader,
  useInlineKeywordAdd,
  type SmsKeywordChipVariant,
} from '@/ui/sms/SmsKeywordChips';
import {
  copyDefaultSmsKeywords,
  smsKeywordsMatchDefaults,
} from '@/ui/sms/smsKeywordDefaultsMatch';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { space } from '@/ui/theme/tokens';

type SmsKeywordSectionProps = {
  title: string;
  detail: string;
  keywords: string[];
  defaultKeywords: readonly string[];
  variant: SmsKeywordChipVariant;
  onChange: (keywords: string[]) => void;
};

export function SmsKeywordSection({
  title,
  detail,
  keywords,
  defaultKeywords,
  variant,
  onChange,
}: SmsKeywordSectionProps) {
  const add = useInlineKeywordAdd((trimmed) => {
    const next = trimmed.toLowerCase();
    if (keywords.some((k) => k.toLowerCase() === next)) return;
    onChange([...keywords, trimmed]);
  });

  function removeKeyword(keyword: string) {
    onChange(keywords.filter((k) => k !== keyword));
  }

  function resetToDefaults() {
    add.cancelAdding();
    onChange(copyDefaultSmsKeywords(defaultKeywords));
  }

  const atDefaults = smsKeywordsMatchDefaults(keywords, defaultKeywords);

  return (
    <View style={styles.section}>
      <SmsKeywordSectionHeader
        title={title}
        count={keywords.length}
        onAdd={add.startAdding}
        addAccessibilityLabel={`Add ${title.toLowerCase()}`}
        onReset={resetToDefaults}
        resetAccessibilityLabel={`Reset ${title.toLowerCase()} to defaults`}
        resetDisabled={atDefaults}
      />
      <Text style={styles.detail}>{detail}</Text>
      <SmsKeywordChipWell>
        {keywords.map((keyword) => (
          <SmsKeywordChip
            key={keyword}
            label={keyword}
            variant={variant}
            onRemove={() => removeKeyword(keyword)}
          />
        ))}
        {add.adding ? (
          <SmsInlineKeywordAdd
            value={add.draft}
            onChangeText={add.setDraft}
            onSubmit={add.submit}
            onBlur={() => {
              if (!add.draft.trim()) add.cancelAdding();
            }}
          />
        ) : null}
      </SmsKeywordChipWell>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: space[16],
  },
  detail: {
    ...smsHelperText.body,
    marginBottom: space[8],
  },
});
