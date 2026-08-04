import { isMessageDateFarFromReceived } from './messageDateMismatch';
import type { SmsCandidate } from './types';

export type SmsParseCautionKind =
  | 'possibleDuplicate'
  | 'dateSourceMessage'
  | 'dateSourceReceived'
  | 'dateFarFromReceived';

export type SmsParseCaution = {
  kind: SmsParseCautionKind;
  label: string;
};

export type SmsParseCautionInput = Pick<
  SmsCandidate,
  | 'possibleDuplicate'
  | 'dateSource'
  | 'transactionDate'
  | 'transactionTime'
  | 'receivedAt'
>;

/** Caution family shown on inbox cards and the SMS Add form (PRD §7.1). */
export function collectSmsParseCautions(
  candidate: SmsParseCautionInput,
): SmsParseCaution[] {
  const cautions: SmsParseCaution[] = [];

  if (candidate.possibleDuplicate) {
    cautions.push({
      kind: 'possibleDuplicate',
      label: 'Possible duplicate',
    });
  }

  if (candidate.dateSource === 'message') {
    cautions.push({ kind: 'dateSourceMessage', label: 'In message' });
  } else {
    cautions.push({ kind: 'dateSourceReceived', label: 'Arrived' });
  }

  if (isMessageDateFarFromReceived(candidate)) {
    cautions.push({
      kind: 'dateFarFromReceived',
      label: 'Date far from received',
    });
  }

  return cautions;
}

/** Notification subtitle — duplicate and date mismatch; date source optional. */
export function smsParseCautionSummary(
  cautions: readonly SmsParseCaution[],
  options?: { includeDateSource?: boolean },
): string {
  const includeDateSource = options?.includeDateSource ?? false;
  return cautions
    .filter((caution) => {
      if (
        !includeDateSource &&
        (caution.kind === 'dateSourceMessage' ||
          caution.kind === 'dateSourceReceived')
      ) {
        return false;
      }
      return true;
    })
    .map((caution) => caution.label)
    .join(' · ');
}
