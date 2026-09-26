/**
 * Bank check for one account. The list and popup render; rules stay in domain.
 */

import { useMemo } from 'react';

import { useBankCheckScreen } from '@/ui/accounts/useBankCheckScreen';
import { BankCheckList } from '@/ui/accounts/BankCheckList';
import {
  BankCheckDeleteConfirm,
  BankCheckEditor,
} from '@/ui/accounts/BankCheckEditor';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
import { useRouter } from 'expo-router';

export function BankCheckScreen({ accountId }: { accountId: string }) {
  const router = useRouter();
  const model = useBankCheckScreen(accountId);

  const pathSegments = useMemo((): StackPathSegment[] => {
    if (!model.account) return [{ label: 'Bank check' }];
    return [accountPathSegment(model.account), { label: 'Bank check' }];
  }, [model.account]);
  useStackPathTitle(pathSegments);

  return (
    <>
      <BankCheckList
        loading={model.loading}
        error={model.error}
        notFound={model.notFound}
        days={model.days}
        currencySymbol={model.presentation.currencySymbol}
        dateDisplayFormat={model.presentation.dateDisplayFormat}
        amountDisplayFormat={model.presentation.amountDisplayFormat}
        onRetry={() => {
          void model.reload();
        }}
        onAdd={model.openAdd}
        onBack={() => router.back()}
        onOpenDay={model.openEdit}
      />
      {model.account ? (
        <BankCheckEditor
          visible={model.editorOpen}
          editing={model.editing}
          dateIso={model.dateIso}
          amountText={model.amountText}
          openingAsOfDate={model.account.openingAsOfDate}
          dateDisplayFormat={model.presentation.dateDisplayFormat}
          amountDisplayFormat={model.presentation.amountDisplayFormat}
          currencySymbol={model.presentation.currencySymbol}
          appBalanceMinor={model.appBalanceMinor}
          model={model.model}
          saving={model.saving}
          error={model.editorError}
          onChangeDate={model.onChangeDate}
          onChangeAmount={model.onChangeAmount}
          onCancel={model.closeEditor}
          onSave={model.handleSave}
          onDelete={model.editing ? model.askDelete : undefined}
        />
      ) : null}
      <BankCheckDeleteConfirm
        visible={model.confirmDelete}
        onCancel={model.cancelDelete}
        onConfirm={model.confirmDeleteDay}
      />
    </>
  );
}
