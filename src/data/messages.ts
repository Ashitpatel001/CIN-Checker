import type { IssueCode, OtherKind } from '../core/types.ts';

export const MCA_PORTAL_URL = 'https://www.mca.gov.in/content/mca/global.html';
export const MCA_MASTER_DATA_URL =
  'https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html';

export const FORMAT_DISCLAIMER =
  'Format check only — not legal advice and not an MCA registry lookup. A valid format does not confirm that a company or LLP exists, is active, or is compliant. Verify live entity status on the official MCA Master Data portal.';

export const NOTICES = {
  emptyInput: 'Paste one or more CINs or LLPINs above, then press Check numbers.',
  staleInput: 'Input changed. Check again.',
  splitOnSeparators:
    'Multiple entries were split automatically on separators (new lines, commas, semicolons, tabs, or spaces).',
  cappedAtLimit(limit: number, totalFound: number): string {
    return `Processed the first ${limit.toLocaleString('en-US')} of ${totalFound.toLocaleString('en-US')} entries to keep your browser responsive.`;
  },
  truncatedDisplay(shown: number, total: number): string {
    return `Showing the first ${shown.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} results. Export CSV to download all ${total.toLocaleString('en-US')} rows.`;
  },
} as const;

export interface OtherKindGuidance {
  kind: OtherKind;
  label: string;
  description: string;
  example: string;
}

export const OTHER_KIND_INFO: Record<OtherKind, OtherKindGuidance> = {
  FCRN: {
    kind: 'FCRN',
    label: 'Foreign Company Registration Number (FCRN)',
    description:
      'An FCRN (F followed by 5 digits) is issued to a foreign company establishing a place of business in India, not a domestic CIN or LLPIN.',
    example: 'F01234',
  },
  PAN: {
    kind: 'PAN',
    label: 'Permanent Account Number (PAN)',
    description:
      'A 10-character PAN (5 letters, 4 digits, 1 letter) is issued by the Income Tax Department, not an MCA CIN or LLPIN.',
    example: 'AAFCF6518C',
  },
  GSTIN: {
    kind: 'GSTIN',
    label: 'Goods and Services Tax Identification Number (GSTIN)',
    description:
      'A 15-character GSTIN is a tax registration number (2-digit state code + 10-character PAN + 3 suffix characters), not an MCA CIN or LLPIN.',
    example: '27AAFCF6518C1ZT',
  },
  DIN: {
    kind: 'DIN',
    label: 'Director Identification Number (DIN)',
    description:
      'An 8-digit DIN identifies an individual company director or designated partner, not a company (21-character CIN) or LLP (AAA-1234 LLPIN).',
    example: '12345678',
  },
};

export const ISSUE_LABELS: Record<IssueCode, string> = {
  LENGTH: 'Wrong length',
  LISTING_INVALID: 'Invalid listing status',
  NIC_NOT_DIGITS: 'NIC code not digits',
  STATE_UNKNOWN: 'Unknown state or ROC code',
  YEAR_NOT_DIGITS: 'Year not digits',
  YEAR_OUT_OF_RANGE: 'Year out of range',
  TYPE_CODE_NOT_LETTERS: 'Type code not letters',
  REGNO_NOT_DIGITS: 'Registration number not digits',
  LLPIN_FORMAT: 'Invalid LLPIN format',
  NOT_CIN_OR_LLPIN: 'Different identifier type',
  UNKNOWN_INPUT: 'Unrecognized format',
  UNRECOGNIZED_TYPE_CODE: 'Unrecognized company type code',
  PRIVATE_BUT_LISTED: 'Private company marked as listed',
  OPC_BEFORE_2013: 'OPC dated before 2013',
  NEW_ROC_OLD_YEAR: '2026 ROC code with earlier year',
  REGNO_ZERO: 'All-zero registration number',
  DUPLICATE: 'Duplicate entry',
  SOURCES_DIFFER: 'Secondary sources differ on definition',
  WHITESPACE_REMOVED: 'Whitespace removed',
  UPPERCASED: 'Converted to uppercase',
  HYPHEN_ADDED: 'Hyphen added',
};

function describeDigitMixup(positionsLabel: string, fieldLabel: string, segment: string): string {
  const hasO = /O/i.test(segment);
  const hasI = /[Il]/.test(segment);

  if (hasO && hasI) {
    return `${positionsLabel} should be ${fieldLabel}, but contain the letters O and I. Did you mean zero (0) and one (1)?`;
  }
  if (hasO) {
    return `${positionsLabel} should be ${fieldLabel}, but contain the letter O. Did you mean zero?`;
  }
  if (hasI) {
    return `${positionsLabel} should be ${fieldLabel}, but contain the letter I. Did you mean one?`;
  }
  return `${positionsLabel} should be ${fieldLabel} (digits 0-9 only), found "${segment}". Replace non-digit characters with digits.`;
}

export function lengthMessage(actualLength: number, kindHint: 'CIN' | 'LLPIN' = 'CIN'): string {
  if (kindHint === 'LLPIN') {
    return `Entry is ${actualLength} characters long. A valid LLPIN has 7 alphanumeric characters formatted as 3 letters, a hyphen, and 4 digits (e.g. AAB-1234).`;
  }
  return `Entry is ${actualLength} characters long, but a CIN must be exactly 21 characters (e.g. L17110MH1973PLC019786). Check for missing or extra characters.`;
}

export function listingInvalidMessage(found: string): string {
  return `Position 1 should be L (Listed) or U (Unlisted), found "${found}". Change position 1 to L or U.`;
}

export function nicNotDigitsMessage(segment: string): string {
  return describeDigitMixup('Positions 2-6', 'a 5-digit NIC code', segment);
}

export function stateUnknownMessage(code: string): string {
  return `Positions 7-8 show "${code}", which is not in our state or ROC code list. Check for a typo, or verify on the MCA Master Data portal if it is a newly introduced ROC code.`;
}

export function yearNotDigitsMessage(segment: string): string {
  return describeDigitMixup('Positions 9-12', 'a year', segment);
}

export function yearOutOfRangeMessage(year: number, minYear: number, maxYear: number): string {
  return `Positions 9-12 show year ${year}, which is outside the expected range (${minYear}-${maxYear}). Check for a mistyped digit in the incorporation year.`;
}

export function typeCodeNotLettersMessage(segment: string): string {
  const hasDigitOne = /1/.test(segment);
  const hasDigitZero = /0/.test(segment);
  if (hasDigitOne && !hasDigitZero) {
    return `Positions 13-15 should be a 3-letter company type code (such as PTC or PLC), found "${segment}". Did you mean the letter I or L instead of 1?`;
  }
  if (hasDigitZero && !hasDigitOne) {
    return `Positions 13-15 should be a 3-letter company type code (such as PTC or OPC), found "${segment}". Did you mean the letter O instead of 0?`;
  }
  return `Positions 13-15 should be a 3-letter company type code (such as PTC, PLC, or OPC), found "${segment}". Replace digits or symbols with letters.`;
}

export function regNoNotDigitsMessage(segment: string): string {
  return describeDigitMixup('Positions 16-21', 'a 6-digit registration number', segment);
}

export function llpinFormatMessage(normalized: string): string {
  const dashIndex = normalized.indexOf('-');
  if (dashIndex > 0) {
    const prefix = normalized.slice(0, dashIndex);
    const serial = normalized.slice(dashIndex + 1);

    if (/^[A-Z]{3}$/.test(prefix) && !/^\d+$/.test(serial)) {
      return describeDigitMixup(
        `Positions ${dashIndex + 2}-${normalized.length} of LLPIN`,
        'a 4-digit serial number',
        serial,
      );
    }

    if (!/^[A-Z]+$/.test(prefix) && /^\d{4}$/.test(serial)) {
      if (/1/.test(prefix) && !/0/.test(prefix)) {
        return `Positions 1-${dashIndex} of LLPIN should be 3 letters (e.g. AAB), found "${prefix}". Did you mean the letter I or L instead of 1?`;
      }
      if (/0/.test(prefix) && !/1/.test(prefix)) {
        return `Positions 1-${dashIndex} of LLPIN should be 3 letters (e.g. AAB), found "${prefix}". Did you mean the letter O instead of 0?`;
      }
      return `Positions 1-${dashIndex} of LLPIN should be 3 letters (e.g. AAB), found "${prefix}".`;
    }
  }

  const cleaned = normalized.replace(/-/g, '');
  if (/^[A-Z]{3}\d+$/.test(cleaned)) {
    const digits = cleaned.slice(3);
    return `LLPIN "${normalized}" has ${digits.length} digits after the 3-letter prefix; it must have exactly 4 digits (e.g. AAB-1234).`;
  }
  if (/^[A-Z]+\d{4}$/.test(cleaned)) {
    const letters = cleaned.slice(0, cleaned.length - 4);
    return `LLPIN "${normalized}" starts with ${letters.length} letters; it must start with exactly 3 letters followed by a hyphen and 4 digits (e.g. AAB-1234).`;
  }
  return `LLPIN "${normalized}" does not match the required AAA-1234 format (3 letters, hyphen, 4 digits). Check positions 1-3 for letters and positions 5-8 for digits.`;
}

export function notCinOrLlpinMessage(otherKind: OtherKind): string {
  const info = OTHER_KIND_INFO[otherKind];
  return `Looks like a ${info.label}, not a CIN or LLPIN. ${info.description}`;
}

export function unknownInputMessage(normalized: string): string {
  const preview = normalized.length > 32 ? `${normalized.slice(0, 32)}...` : normalized;
  return `"${preview}" does not match a 21-character CIN or an AAA-1234 LLPIN. Paste a valid CIN, LLPIN, or check for stray text.`;
}

export function unrecognizedTypeCodeMessage(code: string): string {
  return `Positions 13-15 show "${code}", which is not in our list of standard company type codes. It may still be valid — verify on the MCA Master Data portal.`;
}

export function privateButListedMessage(typeCode: string, shortLabel?: string): string {
  const labelText = shortLabel ? ` (${shortLabel})` : '';
  return `Position 1 is L (Listed), but positions 13-15 are ${typeCode}${labelText}, which is normally an unlisted company type. Verify listing status on the MCA portal.`;
}

export function opcBefore2013Message(year: number): string {
  return `Positions 13-15 show OPC (One Person Company), but positions 9-12 show year ${year}. One Person Companies were introduced under the Companies Act, 2013 — verify on the MCA portal.`;
}

export function newRocOldYearMessage(stateCode: string, year: number): string {
  return `Positions 7-8 show ROC code "${stateCode}" introduced in 2026, but positions 9-12 show year ${year}. Verify this combination on the MCA portal.`;
}

export function regNoZeroMessage(): string {
  return 'Positions 16-21 are 000000. Registration serial numbers are normally non-zero; verify on the MCA portal.';
}

export function duplicateMessage(firstId: number): string {
  return `Duplicate of entry #${firstId} earlier in this list.`;
}

export function sourcesDifferMessage(typeCode: string, note?: string): string {
  if (note) {
    return `Note for type code ${typeCode}: ${note}`;
  }
  return `Note for type code ${typeCode}: secondary sources disagree on the exact expansion of this code; verify on the MCA Master Data portal.`;
}

export function whitespaceRemovedMessage(): string {
  return 'Whitespace or invisible characters were removed during cleanup.';
}

export function uppercasedMessage(): string {
  return 'Lowercase letters were converted to uppercase.';
}

export function hyphenAddedMessage(): string {
  return 'Formatted with a standard hyphen (AAA-1234).';
}
