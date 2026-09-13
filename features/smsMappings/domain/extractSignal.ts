/**
 * Extract a stable merchant-like signal from an SMS body.
 *
 * Used by SMS mappings (Analyse word grouping, live-mapping suggestions).
 * Strong signals only by default (UPI + phrase). Weak residual tokens
 * are gated by `SMS_MAPPINGS_ALLOW_WEAK_TOKEN` in config and stay off.
 *
 * UPI handles are normalized to local-part only (`swiggy@ybl` → `swiggy`)
 * so the same merchant groups one key across PSP suffixes.
 */

import { SMS_MAPPINGS_ALLOW_WEAK_TOKEN } from '../config';
import type { SmsBodySignal } from './types';

/** Common Indian UPI PSP handles (for detection). */
const UPI_HANDLES = [
  '@barodampay',
  '@rbl',
  '@idbi',
  '@upi',
  '@aubank',
  '@axisbank',
  '@bandhan',
  '@dlb',
  '@indus',
  '@kbl',
  '@federal',
  '@sbi',
  '@uco',
  '@citi',
  '@citigold',
  '@dbs',
  '@freecharge',
  '@okhdfcbank',
  '@okaxis',
  '@oksbi',
  '@okicici',
  '@yesg',
  '@hsbc',
  '@icici',
  '@indianbank',
  '@allbank',
  '@kotak',
  '@ikwik',
  '@unionbankofindia',
  '@uboi',
  '@unionbank',
  '@paytm',
  '@ybl',
  '@axl',
  '@ibl',
  '@sib',
  '@yespay',
] as const;

const UPI_HANDLE_RE = new RegExp(
  `([a-zA-Z0-9._-]{2,})(?:${UPI_HANDLES.map((h) =>
    h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  ).join('|')})`,
  'i',
);

/** Any VPA-like handle (fallback when PSP list misses a suffix). */
const GENERIC_VPA_RE = /\b([a-zA-Z0-9._-]{2,})@[a-zA-Z0-9.-]{2,}\b/;

const PHRASE_PATTERNS: RegExp[] = [
  /\bpaid\s+to\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\bspent\s+(?:at|on)\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\bsent\s+to\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\btowards\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\bpurchase\s+of\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\bused\s+at\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\bcharged\s+(?:at|by|to)\s+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\binfo[:\s]+([a-z0-9][a-z0-9 .&'_-]{1,40})/i,
  /\bat\s+([a-z][a-z0-9 .&'_-]{2,40})\s+(?:on|avl|avbl|available|ref|upi)/i,
  // Common bank narration shapes (merchant after marker).
  /\bupi\/p2m\/([a-z0-9][a-z0-9 .&'_@-]{1,40})/i,
  /\bvpa\s*[:=]?\s*([a-z0-9._-]{2,}@[a-z0-9.-]+)/i,
  /\bto\s+vpa\s+([a-z0-9._-]{2,}@[a-z0-9.-]+)/i,
];

const UPI_KEYWORDS = ['upi', 'ref no', 'upi ref', 'upi ref no'] as const;

/** Bank / SMS boilerplate — never used as a merchant signal. */
const STOP_TOKENS = new Set([
  'inr',
  'rs',
  'rs.',
  'a/c',
  'ac',
  'acct',
  'account',
  'debited',
  'credited',
  'debit',
  'credit',
  'spent',
  'paid',
  'sent',
  'received',
  'refund',
  'payment',
  'transaction',
  'txn',
  'via',
  'from',
  'your',
  'the',
  'and',
  'for',
  'to',
  'at',
  'on',
  'by',
  'of',
  'is',
  'with',
  'no',
  'no.',
  'ref',
  'upi',
  'vpa',
  'bal',
  'avl',
  'avbl',
  'available',
  'balance',
  'limit',
  'outstanding',
  'updated',
  'total',
  'new',
  'ist',
  'neft',
  'imps',
  'rtgs',
  'ecs',
  'nach',
  'card',
  'ending',
  'xx',
  'xxx',
  'xxxx',
  'sms',
  'rcvd',
  'bank',
  'hdfc',
  'icici',
  'sbi',
  'axis',
  'kotak',
  'yes',
  'idfc',
  'federal',
  'indusind',
  'pnb',
  'bob',
  'canara',
  'pos',
  'atm',
  'inf',
  'clearing',
  'p2m',
  'p2a',
]);

const EMPTY: SmsBodySignal = {
  key: '',
  kind: 'none',
  displayLabel: null,
};

/** Strip our stored footer line: `\n[SMS Rcvd: …]`. */
export function stripStoredSmsFooter(body: string): string {
  return body.replace(/\n\[SMS Rcvd:[^\]]*\]\s*$/i, '').trim();
}

/**
 * Normalize a UPI VPA to merchant local-part only.
 * `swiggy@ybl` and `swiggy@okicici` → `swiggy`
 */
export function normalizeUpiLocalPart(raw: string): string {
  const lower = raw.toLowerCase().trim();
  const at = lower.indexOf('@');
  if (at > 0) return lower.slice(0, at);
  return lower;
}

function normalizeKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9@._&\s-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanMerchantChunk(raw: string): string {
  let s = raw.trim();
  s = s.replace(
    /\s+(?:on|avl|avbl|available|ref|upi|ist|a\/c|ac|bal|txn).*$/i,
    '',
  );
  s = s.replace(/[,;.]+$/g, '').trim();
  if (!s || /^[\d.x*-]+$/i.test(s) || s.length < 2) return '';
  return s;
}

function isMostlyNumeric(s: string): boolean {
  const digits = (s.match(/\d/g) ?? []).length;
  return digits > 0 && digits >= s.replace(/\s/g, '').length * 0.6;
}

function isUsableToken(token: string, minLen = 2): boolean {
  if (!token || token.length < minLen) return false;
  if (isMostlyNumeric(token)) return false;
  if (STOP_TOKENS.has(token.toLowerCase())) return false;
  return true;
}

function tokenize(cleanedBody: string): string[] {
  let s = cleanedBody.toLowerCase();
  s = s.replace(/[!:=]/g, ' ');
  s = s.replace(/[{}]/g, ' ');
  s = s.replace(/[\n\r]/g, ' ');
  s = s.replace(/ending /g, '');
  s = s.replace(/\bis\b|\bwith\b/g, ' ');
  s = s.replace(/\bno\.\s*/g, ' ');
  s = s.replace(/\bac\b|\bacct\b|\baccount\b/g, 'ac');
  s = s.replace(/\binr\b|\brs\.?\b/g, 'rs');
  return s.split(/\s+/).filter(Boolean);
}

function toUpiSignal(rawHandleOrLocal: string): SmsBodySignal {
  const local = normalizeUpiLocalPart(rawHandleOrLocal);
  if (!isUsableToken(local)) return EMPTY;
  const key = normalizeKey(local);
  if (key.length < 2) return EMPTY;
  return {
    key: `k:upi:${key}`,
    kind: 'upi',
    displayLabel: local,
  };
}

function toPhraseSignal(raw: string): SmsBodySignal {
  // If the phrase capture is itself a VPA, fold into UPI local-part.
  if (raw.includes('@')) return toUpiSignal(raw);
  const key = normalizeKey(raw);
  if (!key || key.length < 2) return EMPTY;
  return {
    key: `k:phrase:${key}`,
    kind: 'phrase',
    displayLabel: raw.trim(),
  };
}

function extractUpiHandle(cleaned: string): string | null {
  const known = cleaned.match(UPI_HANDLE_RE);
  if (known?.[0]) return known[0];
  const generic = cleaned.match(GENERIC_VPA_RE);
  return generic?.[0] ?? null;
}

function extractAfterVpa(tokens: string[]): string | null {
  const idx = tokens.indexOf('vpa');
  if (idx < 0 || idx >= tokens.length - 1) return null;
  const next = tokens[idx + 1]!.replace(/[()]/g, '');
  if (!isUsableToken(next.split('@')[0] ?? next)) return null;
  return next.toLowerCase();
}

function extractPhraseMerchant(cleaned: string): string | null {
  for (const re of PHRASE_PATTERNS) {
    const m = cleaned.match(re);
    if (!m?.[1]) continue;
    const chunk = cleanMerchantChunk(m[1]);
    if (!chunk) continue;
    if (chunk.includes('@')) return chunk;
    if (isUsableToken(chunk)) return chunk;
  }
  return null;
}

function extractAfterUpiKeyword(cleaned: string): string | null {
  const lower = cleaned.toLowerCase();
  for (const keyword of UPI_KEYWORDS) {
    const idx = lower.indexOf(keyword);
    if (idx < 0) continue;
    const after = lower.slice(idx + keyword.length).trim();
    const word = after.split(/[^a-z0-9@._-]+/i).find(Boolean);
    if (!word) continue;
    if (word.includes('@')) return word;
    if (isUsableToken(word)) return word;
  }
  return null;
}

function extractResidualToken(tokens: string[]): string | null {
  let best: string | null = null;
  let bestScore = 0;
  for (const t of tokens) {
    if (!isUsableToken(t, 3)) continue;
    if (/^x+\d*$/i.test(t)) continue;
    const score = t.replace(/[^a-z]/g, '').length;
    if (score > bestScore) {
      best = t;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Best-effort merchant-like signal from SMS body.
 * Returns kind `none` when the body is too generic to learn from safely.
 */
export function extractSmsBodySignal(
  body: string | null | undefined,
): SmsBodySignal {
  if (!body?.trim()) return EMPTY;

  // Always strip stored footer so live body and DB sms_body share the same path.
  const cleaned = stripStoredSmsFooter(body);
  if (!cleaned) return EMPTY;

  const tokens = tokenize(cleaned);

  const upiHandle = extractUpiHandle(cleaned);
  if (upiHandle) {
    const signal = toUpiSignal(upiHandle);
    if (signal.kind !== 'none') return signal;
  }

  const vpa = extractAfterVpa(tokens);
  if (vpa) {
    const signal = vpa.includes('@') ? toUpiSignal(vpa) : toPhraseSignal(vpa);
    if (signal.kind !== 'none') return signal;
  }

  const phrase = extractPhraseMerchant(cleaned);
  if (phrase) {
    const signal = toPhraseSignal(phrase);
    if (signal.kind !== 'none') return signal;
  }

  const afterUpi = extractAfterUpiKeyword(cleaned);
  if (afterUpi) {
    const signal = afterUpi.includes('@')
      ? toUpiSignal(afterUpi)
      : toPhraseSignal(afterUpi);
    if (signal.kind !== 'none') return signal;
  }

  if (SMS_MAPPINGS_ALLOW_WEAK_TOKEN) {
    const residual = extractResidualToken(tokens);
    if (residual) {
      const key = normalizeKey(residual);
      if (key.length >= 2) {
        return {
          key: `k:token:${key}`,
          kind: 'token',
          displayLabel: residual,
        };
      }
    }
  }

  return EMPTY;
}

export function isStrongSignal(signal: SmsBodySignal): boolean {
  return signal.kind === 'upi' || signal.kind === 'phrase';
}
