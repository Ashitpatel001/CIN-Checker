import type { OtherKind } from './types.ts';

export type Classification =
  | { kind: 'CIN' }
  | { kind: 'LLPIN' }
  | { kind: 'OTHER'; otherKind: OtherKind }
  | { kind: 'CIN_WRONG_LENGTH' }
  | { kind: 'LLPIN_MALFORMED' }
  | { kind: 'UNKNOWN' };

const LLPIN_RE = /^[A-Z]{3}-?\d{4}$/;
const FCRN_RE = /^F\d{5}$/;
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const DIN_RE = /^\d{8}$/;
const CIN_WRONG_LENGTH_RE = /^[LU]\d/;
const LLPIN_MALFORMED_RE = /^[A-Z]{1,6}-?\d{1,6}$/;
const LLPIN_HYPHENATED_CANDIDATE_RE = /^[A-Z0-9]{1,6}-[A-Z0-9]{1,6}$/;

function isMalformedLlpin(normalized: string): boolean {
  if (normalized.length > 12) {
    return false;
  }
  if (LLPIN_MALFORMED_RE.test(normalized)) {
    return true;
  }
  if (LLPIN_HYPHENATED_CANDIDATE_RE.test(normalized)) {
    const dashIndex = normalized.indexOf('-');
    const prefix = normalized.slice(0, dashIndex);
    const serial = normalized.slice(dashIndex + 1);
    return /[A-Z]/.test(prefix) && /\d/.test(serial);
  }
  return false;
}

/**
 * Classify a normalized identifier strictly following Section 7.1 order.
 */
export function classifyEntry(normalized: string): Classification {
  if (normalized.length === 21) {
    return { kind: 'CIN' };
  }

  if (LLPIN_RE.test(normalized)) {
    return { kind: 'LLPIN' };
  }

  if (FCRN_RE.test(normalized)) {
    return { kind: 'OTHER', otherKind: 'FCRN' };
  }
  if (PAN_RE.test(normalized)) {
    return { kind: 'OTHER', otherKind: 'PAN' };
  }
  if (GSTIN_RE.test(normalized)) {
    return { kind: 'OTHER', otherKind: 'GSTIN' };
  }
  if (DIN_RE.test(normalized)) {
    return { kind: 'OTHER', otherKind: 'DIN' };
  }

  if (
    CIN_WRONG_LENGTH_RE.test(normalized) &&
    normalized.length >= 15 &&
    normalized.length <= 30
  ) {
    return { kind: 'CIN_WRONG_LENGTH' };
  }

  if (isMalformedLlpin(normalized)) {
    return { kind: 'LLPIN_MALFORMED' };
  }

  return { kind: 'UNKNOWN' };
}
