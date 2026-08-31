/**
 * Statement header % — choose Cashback amount vs Cashback rate report.
 * Icons + titles come from the Analysis report catalog (hub gallery).
 */

import {
  ActionOptionSheet,
  type ActionOption,
} from '@/ui/components/ActionOptionSheet';
import { ANALYSIS_REPORT_GALLERY_ACCENT } from '@/ui/analysis/AnalysisReportGallery';
import {
  analysisReportDef,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import { colors } from '@/ui/theme/tokens';

export type CardStatementCashbackReportChoice = 'cashback' | 'cashback-rates';

const STATEMENT_CASHBACK_REPORT_IDS = [
  'cashback',
  'cashback-rates',
] as const satisfies readonly AnalysisReportId[];

const OPTIONS: ActionOption<CardStatementCashbackReportChoice>[] =
  STATEMENT_CASHBACK_REPORT_IDS.map((id) => {
    const def = analysisReportDef(id);
    return {
      key: id,
      label: def.title,
      galleryIcon: {
        emoji: def.icon,
        backgroundColor:
          ANALYSIS_REPORT_GALLERY_ACCENT[id] ?? colors.primarySoft,
      },
    };
  });

type Props = {
  visible: boolean;
  onDismiss: () => void;
  onSelect: (choice: CardStatementCashbackReportChoice) => void;
};

export function CardStatementCashbackReportSheet({
  visible,
  onDismiss,
  onSelect,
}: Props) {
  return (
    <ActionOptionSheet
      visible={visible}
      title="Cashback report"
      options={OPTIONS}
      onDismiss={onDismiss}
      onSelect={onSelect}
    />
  );
}
