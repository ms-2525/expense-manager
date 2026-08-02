import { memo, useCallback, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { SmsAccountChip, SmsCandidate } from '@/domain/sms';
import type { AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat, TimeDisplayFormat } from '@/domain/dates';
import { motionDuration, motionEasing } from '@/ui/motion/tokens';
import { SmsCandidateCard } from '@/ui/sms/SmsCandidateCard';
import { SmsInboxRowActions } from '@/ui/sms/SmsInboxRowActions';
import { layout, space } from '@/ui/theme/tokens';

const SLIDE_OUT_PX = Dimensions.get('window').width;
const ROW_MARGIN_BOTTOM = space[14];

type SmsInboxCandidateRowProps = {
  candidate: SmsCandidate;
  accounts: readonly SmsAccountChip[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  showAccountLabel: boolean;
  onCancel: (fingerprint: string) => void;
  onAdd: (fingerprint: string) => void;
  onAddTransfer: (fingerprint: string) => void;
};

/** Memoized list row — expand state stays inside the card so the list does not re-render. */
export const SmsInboxCandidateRow = memo(function SmsInboxCandidateRow({
  candidate,
  accounts,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  timeDisplayFormat,
  showAccountLabel,
  onCancel,
  onAdd,
  onAddTransfer,
}: SmsInboxCandidateRowProps) {
  const dismiss = useSharedValue(0);
  const [dismissing, setDismissing] = useState(false);

  const finishCancel = useCallback(() => {
    onCancel(candidate.fingerprint);
  }, [onCancel, candidate.fingerprint]);

  const handleCancel = useCallback(() => {
    if (dismissing) return;
    setDismissing(true);
    // Slightly longer than fade so the slide reads cleanly before unmount.
    dismiss.value = withTiming(
      1,
      { duration: motionDuration.sheet, easing: motionEasing.exit },
      (finished) => {
        if (finished) {
          runOnJS(finishCancel)();
        }
      },
    );
  }, [dismissing, dismiss, finishCancel]);

  const handleAdd = useCallback(() => {
    if (dismissing) return;
    onAdd(candidate.fingerprint);
  }, [dismissing, onAdd, candidate.fingerprint]);

  const handleAddTransfer = useCallback(() => {
    if (dismissing) return;
    onAddTransfer(candidate.fingerprint);
  }, [dismissing, onAddTransfer, candidate.fingerprint]);

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dismiss.value * SLIDE_OUT_PX }],
  }));

  return (
    <View style={styles.shell}>
      <Animated.View style={slideStyle}>
        <SmsCandidateCard
          candidate={candidate}
          accounts={accounts}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          dateDisplayFormat={dateDisplayFormat}
          timeDisplayFormat={timeDisplayFormat}
          showAccountLabel={showAccountLabel}
          footerAttached
        />
        <SmsInboxRowActions
          onCancel={handleCancel}
          onAdd={handleAdd}
          onAddTransfer={handleAddTransfer}
          disabled={dismissing}
        />
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  shell: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: ROW_MARGIN_BOTTOM,
    overflow: 'hidden',
  },
});
