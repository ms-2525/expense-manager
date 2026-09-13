export type PayeeMatchHit = {
  payeeId: string;
  name: string;
};

export type PayeeMatchCandidate = {
  id: string;
  name: string;
  aliases: readonly string[];
};

export type PayeeMatchFill =
  | { kind: 'none'; payeeId: null; hits: readonly PayeeMatchHit[] }
  | { kind: 'one'; payeeId: string; hits: readonly PayeeMatchHit[] }
  | { kind: 'many'; payeeId: null; hits: readonly PayeeMatchHit[] };

export type PhraseKind = 'name' | 'alias';

export type PhrasePoolEntry = {
  payeeId: string;
  kind: PhraseKind;
  text: string;
};
