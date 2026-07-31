/**
 * Settings → Masters → Master scope (ticket 06 / PRD §12.8).
 * Six independent Global / Individual switches with conversion warnings.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  MASTER_TYPES,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  convertMasterScope,
  getMasterScopeMap,
  getScopeConversionPreview,
  openAppDatabase,
  userFacingErrorMessage,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  globalToIndividualWarning,
  individualToGlobalWarning,
  MASTER_TYPE_LABELS,
} from '@/ui/presentation';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import { Toggle } from '@/ui/components/Toggle';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, fonts, fontSize, space, textStyles } from '@/ui/theme/tokens';

type PendingSwitch = {
  masterType: MasterType;
  target: MasterScope;
  title: string;
  message: string;
  footnote: string;
  details: { label: string; value: string }[];
};

export default function MasterScopeScreen() {
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();
  const [scopes, setScopes] = useState<Record<MasterType, MasterScope> | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingSwitch | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      const db = await openAppDatabase();
      const map = await getMasterScopeMap(db, userId);
      setScopes(map);
    } catch (e) {
      showError('Could not load', e, 'Could not load master scopes.');
    } finally {
      setLoading(false);
    }
  }, [userId, showError]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function requestSwitch(masterType: MasterType, nextIndividual: boolean) {
    if (!userId || !scopes || busy) return;
    const target: MasterScope = nextIndividual ? 'individual' : 'global';
    if (scopes[masterType] === target) return;

    try {
      const db = await openAppDatabase();
      const preview = await getScopeConversionPreview(db, userId, masterType);
      const label = MASTER_TYPE_LABELS[masterType];
      if (target === 'individual') {
        const w = globalToIndividualWarning({
          typeLabel: label,
          accountCount: preview.accountCount,
          masterCount: preview.masterCount,
        });
        setPending({
          masterType,
          target,
          title: w.title,
          message: w.message,
          footnote: w.footnote,
          details: [
            { label: 'Accounts', value: String(preview.accountCount) },
            { label: 'Items to clone', value: String(preview.masterCount) },
          ],
        });
      } else {
        const w = individualToGlobalWarning({ typeLabel: label });
        setPending({
          masterType,
          target,
          title: w.title,
          message: w.message,
          footnote: w.footnote,
          details: [
            {
              label: 'Per-account items',
              value: String(preview.masterCount),
            },
          ],
        });
      }
    } catch (e) {
      showError(
        'Could not prepare switch',
        e,
        userFacingErrorMessage(e, 'Could not prepare scope change.'),
      );
    }
  }

  async function confirmSwitch() {
    if (!userId || !pending) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      await convertMasterScope(
        db,
        userId,
        pending.masterType,
        pending.target,
      );
      setPending(null);
      await load();
    } catch (e) {
      setPending(null);
      showError(
        'Conversion failed',
        e,
        userFacingErrorMessage(
          e,
          'Scope conversion failed. No partial changes should remain.',
        ),
      );
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading || !scopes) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Global shares one list across all accounts. Individual gives each
          account its own list. Switching rewrites masters and re-points
          transactions where needed.
        </Text>

        <GradientSurface variant="surface" style={styles.card}>
          {MASTER_TYPES.map((type, index) => {
            const isIndividual = scopes[type] === 'individual';
            return (
              <View key={type}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <View style={styles.row}>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>
                      {MASTER_TYPE_LABELS[type]}
                    </Text>
                    <Text style={styles.rowDetail}>
                      {isIndividual ? 'Individual' : 'Global'}
                    </Text>
                  </View>
                  <Toggle
                    value={isIndividual}
                    disabled={busy}
                    onValueChange={(on) => {
                      void requestSwitch(type, on);
                    }}
                  />
                </View>
              </View>
            );
          })}
        </GradientSurface>

        <Text style={styles.footnote}>
          Toggle on = Individual. Off = Global. You will confirm before any
          conversion runs.
        </Text>
      </ScrollView>

      <WarningDialog
        visible={pending != null}
        title={pending?.title ?? ''}
        message={pending?.message ?? ''}
        details={pending?.details}
        footnote={pending?.footnote}
        tone="warning"
        loading={busy}
        cancelLabel="Cancel"
        confirmLabel="Switch scope"
        confirmDestructive={false}
        onCancel={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => {
          void confirmSwitch();
        }}
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingBottom: space[32],
  },
  intro: {
    ...textStyles.subtext,
    lineHeight: 20,
    marginBottom: space[16],
  },
  card: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[14],
    paddingHorizontal: space[14],
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  rowDetail: {
    ...textStyles.subtext,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
  },
  footnote: {
    ...textStyles.subtext,
    marginTop: space[16],
    lineHeight: 18,
  },
});
