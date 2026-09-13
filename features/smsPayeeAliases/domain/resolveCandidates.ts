import { bodyHasExactPhrase } from './match';
import type {
  PayeeMatchCandidate,
  PayeeMatchFill,
  PayeeMatchHit,
} from './types';

function compareNameAz(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

/** Payees whose name or any alias is an exact whole-phrase hit in `body`. */
export function resolvePayeeMatches(
  body: string | null | undefined,
  payees: readonly PayeeMatchCandidate[],
): PayeeMatchHit[] {
  const hits: PayeeMatchHit[] = [];
  for (const payee of payees) {
    const nameHit = bodyHasExactPhrase(body, payee.name);
    const aliasHit = payee.aliases.some((alias) =>
      bodyHasExactPhrase(body, alias),
    );
    if (nameHit || aliasHit) {
      hits.push({ payeeId: payee.id, name: payee.name });
    }
  }
  hits.sort((a, b) => compareNameAz(a.name, b.name));
  return hits;
}

export function fillFromHits(hits: readonly PayeeMatchHit[]): PayeeMatchFill {
  if (hits.length === 0) {
    return { kind: 'none', payeeId: null, hits };
  }
  if (hits.length === 1) {
    return { kind: 'one', payeeId: hits[0]!.payeeId, hits };
  }
  return { kind: 'many', payeeId: null, hits };
}
