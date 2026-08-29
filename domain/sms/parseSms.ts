import { isPossibleDuplicate } from './duplicate';
import { extractAmountMinor } from './extractAmount';
import { extractTransactionDate } from './extractDate';
import {
  buildSmsFingerprint,
  fingerprintStateForMessage,
  smsFingerprintHashAlias,
} from './fingerprint';
import {
  bodyMatchesAnyKeyword,
  classifySmsType,
} from './keywordGate';
import { matchAccounts } from './matchAccount';
import type {
  ParseSmsInput,
  SmsCandidate,
  SmsParseOutcome,
} from './types';

export function parseSmsMessage(input: ParseSmsInput): SmsParseOutcome {
  const { message, keywords, accounts, fingerprintStates = {} } = input;
  const fingerprint = buildSmsFingerprint(message);

  const fpState = fingerprintStateForMessage(message, fingerprintStates);
  if (fpState === 'cancelled') {
    return { kind: 'skip', reason: 'fingerprint_cancelled', fingerprint };
  }
  if (fpState === 'added') {
    return { kind: 'skip', reason: 'fingerprint_added', fingerprint };
  }

  if (bodyMatchesAnyKeyword(message.body, keywords.skip)) {
    return { kind: 'skip', reason: 'skip_keyword', fingerprint };
  }

  if (
    bodyMatchesAnyKeyword(message.body, keywords.excludeAccountNumbers)
  ) {
    return { kind: 'skip', reason: 'exclude_account_number', fingerprint };
  }

  const typeResult = classifySmsType(
    message.body,
    keywords.expense,
    keywords.income,
  );
  if (typeResult.kind === 'none') {
    return { kind: 'skip', reason: 'no_type_match', fingerprint };
  }

  const amountMinor = extractAmountMinor(message.body, keywords.currency);
  const { transactionDate, transactionTime, dateSource } = extractTransactionDate(
    message.body,
    message.receivedAt,
  );
  const accountMatch = matchAccounts(message.body, accounts);

  const candidateBase: Omit<SmsCandidate, 'possibleDuplicate'> = {
    fingerprint,
    hashAlias: smsFingerprintHashAlias(message),
    typeGuess: typeResult.kind,
    amountMinor,
    transactionDate,
    transactionTime,
    dateSource,
    accountMatch,
    body: message.body,
    receivedAt: message.receivedAt,
  };

  const possibleDuplicate = isPossibleDuplicate(
    {
      transactionDate,
      amountMinor,
      typeGuess: typeResult.kind,
      accountMatch,
      inboxAccountId: input.inboxAccountId,
    },
    input.ledgerDuplicates ?? [],
    input.openCandidates ?? [],
  );

  return {
    kind: 'candidate',
    candidate: { ...candidateBase, possibleDuplicate },
  };
}
