import { llpinFormatMessage } from '../data/messages.ts';
import type { Issue, LlpinFields } from './types.ts';

export interface LlpinValidationResult {
  issues: Issue[];
  llpinFields?: LlpinFields;
}

const VALID_LLPIN_RE = /^[A-Z]{3}-?\d{4}$/;

function getMalformedLlpinRange(normalized: string): [number, number] {
  const dashIndex = normalized.indexOf('-');
  if (dashIndex > 0 && dashIndex === normalized.lastIndexOf('-')) {
    const prefix = normalized.slice(0, dashIndex);
    const serial = normalized.slice(dashIndex + 1);
    const prefixOk = /^[A-Z]{3}$/.test(prefix);
    const serialOk = /^\d{4}$/.test(serial);

    if (!prefixOk && serialOk) {
      return [0, dashIndex];
    }
    if (prefixOk && !serialOk) {
      return [dashIndex + 1, normalized.length];
    }
  }
  return [0, normalized.length];
}

/**
 * Validate a normalized LLPIN candidate or build format error for a malformed LLPIN.
 */
export function validateLlpin(normalized: string): LlpinValidationResult {
  if (!VALID_LLPIN_RE.test(normalized)) {
    return {
      issues: [
        {
          code: 'LLPIN_FORMAT',
          severity: 'error',
          message: llpinFormatMessage(normalized),
          range: getMalformedLlpinRange(normalized),
        },
      ],
    };
  }

  const compact = normalized.replace(/-/g, '');
  const prefix = compact.slice(0, 3);
  const number = compact.slice(3, 7);

  return {
    issues: [],
    llpinFields: {
      prefix,
      number,
      summary: 'Limited Liability Partnership (LLP)',
    },
  };
}
