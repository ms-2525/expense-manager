import { Text, View } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import type { HomeSummaryStat } from '@/ui/hooks/useHomeOverview';
import { moneyColor, moneyColorRoleForMinor, stockBalanceAmountDisplay } from '@/ui/presentation';
import { homeScreenStyles as styles } from '@/ui/screens/homeScreenStyles';

type HomeBalancesSummaryProps = {
  stats: HomeSummaryStat[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

/** Home swipe widget page 1 — Balance · Outstanding · Net. */
export function HomeBalancesSummary({
  stats,
  currencySymbol,
  amountDisplayFormat,
}: HomeBalancesSummaryProps) {
  return (
    <View style={styles.widgetCard}>
      {stats.map((stat) => {
        const formatted = stockBalanceAmountDisplay(
          stat.amountMinor,
          currencySymbol,
          amountDisplayFormat,
        );
        const amountRole =
          stat.amountTone ?? moneyColorRoleForMinor(stat.amountMinor);
        const amountColor = moneyColor(amountRole);
        let subLabel: string | null = null;
        if (stat.subCount != null && stat.subCountKind === 'account') {
          subLabel =
            stat.subCount === 1
              ? '1 account'
              : `${stat.subCount} accounts`;
        }
        return (
          <View key={stat.id} style={styles.widgetStat}>
            <View style={styles.widgetTitleRow}>
              <Text style={styles.widgetLabel} numberOfLines={1}>
                {stat.label}
              </Text>
            </View>
            <Text
              style={[styles.widgetValue, { color: amountColor }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            >
              {formatted.text}
            </Text>
            {subLabel ? (
              <Text style={styles.widgetTxnCount} numberOfLines={1}>
                {subLabel}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
