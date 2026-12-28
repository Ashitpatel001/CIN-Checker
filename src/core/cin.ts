import { getCompanyTypeEntry } from '../data/companyTypes.ts';
import {
  listingInvalidMessage,
  newRocOldYearMessage,
  nicNotDigitsMessage,
  opcBefore2013Message,
  privateButListedMessage,
  regNoNotDigitsMessage,
  regNoZeroMessage,
  sourcesDifferMessage,
  stateUnknownMessage,
  typeCodeNotLettersMessage,
  unrecognizedTypeCodeMessage,
  yearNotDigitsMessage,
  yearOutOfRangeMessage,
} from '../data/messages.ts';
import { getStateEntry } from '../data/stateCodes.ts';
import type { CinFields, Issue } from './types.ts';

export const MIN_CIN_YEAR = 1850;
const OPC_INTRODUCED_YEAR = 2013;
const NEW_ROC_YEAR = 2026;

const FIVE_DIGITS_RE = /^\d{5}$/;
const FOUR_DIGITS_RE = /^\d{4}$/;
const THREE_LETTERS_RE = /^[A-Z]{3}$/;
const SIX_DIGITS_RE = /^\d{6}$/;

export interface CinValidationResult {
  issues: Issue[];
  fields: CinFields;
}

function getListingLabel(listing: string): string {
  if (listing === 'L') {
    return 'Listed';
  }
  if (listing === 'U') {
    return 'Unlisted';
  }
  return 'Invalid listing';
}

function buildCinSummary(params: {
  listing: string;
  listingLabel: string;
  state: string;
  stateName?: string;
  year: string;
  yearNumber?: number;
  typeCode: string;
  typeShortLabel?: string;
}): string {
  const {
    listing,
    listingLabel,
    state,
    stateName,
    year,
    yearNumber,
    typeCode,
    typeShortLabel,
  } = params;

  const typePart = typeShortLabel
    ? typeShortLabel
    : THREE_LETTERS_RE.test(typeCode)
      ? `company (${typeCode})`
      : 'company';

  const entityPart =
    listing === 'L' || listing === 'U'
      ? `${listingLabel} ${typePart}`
      : `${typePart.charAt(0).toUpperCase()}${typePart.slice(1)} (invalid listing "${listing}")`;

  const statePart = stateName ?? `Unknown state (${state})`;
  const yearPart = yearNumber !== undefined ? String(yearNumber) : `Invalid year (${year})`;

  return `${entityPart} · ${statePart} · ${yearPart}`;
}

/**
 * Validate all 6 segments and cross-segment rules of a 21-character CIN.
 * Collects every fault rather than stopping at the first.
 */
export function validateCin(
  normalized: string,
  currentYear: number,
): CinValidationResult {
  const issues: Issue[] = [];

  const listing = normalized.slice(0, 1);
  const nic = normalized.slice(1, 6);
  const state = normalized.slice(6, 8);
  const year = normalized.slice(8, 12);
  const typeCode = normalized.slice(12, 15);
  const regNo = normalized.slice(15, 21);

  const listingValid = listing === 'L' || listing === 'U';
  const listingLabel = getListingLabel(listing);
  if (!listingValid) {
    issues.push({
      code: 'LISTING_INVALID',
      severity: 'error',
      message: listingInvalidMessage(listing),
      range: [0, 1],
    });
  }

  if (!FIVE_DIGITS_RE.test(nic)) {
    issues.push({
      code: 'NIC_NOT_DIGITS',
      severity: 'error',
      message: nicNotDigitsMessage(nic),
      range: [1, 6],
    });
  }

  const stateEntry = getStateEntry(state);
  if (!stateEntry) {
    issues.push({
      code: 'STATE_UNKNOWN',
      severity: 'error',
      message: stateUnknownMessage(state),
      range: [6, 8],
    });
  }

  let yearNumber: number | undefined;
  if (!FOUR_DIGITS_RE.test(year)) {
    issues.push({
      code: 'YEAR_NOT_DIGITS',
      severity: 'error',
      message: yearNotDigitsMessage(year),
      range: [8, 12],
    });
  } else {
    const parsedYear = Number.parseInt(year, 10);
    yearNumber = parsedYear;
    if (parsedYear < MIN_CIN_YEAR || parsedYear > currentYear) {
      issues.push({
        code: 'YEAR_OUT_OF_RANGE',
        severity: 'error',
        message: yearOutOfRangeMessage(parsedYear, MIN_CIN_YEAR, currentYear),
        range: [8, 12],
      });
    }
  }

  let typeEntry = undefined;
  if (!THREE_LETTERS_RE.test(typeCode)) {
    issues.push({
      code: 'TYPE_CODE_NOT_LETTERS',
      severity: 'error',
      message: typeCodeNotLettersMessage(typeCode),
      range: [12, 15],
    });
  } else {
    typeEntry = getCompanyTypeEntry(typeCode);
    if (!typeEntry) {
      issues.push({
        code: 'UNRECOGNIZED_TYPE_CODE',
        severity: 'warning',
        message: unrecognizedTypeCodeMessage(typeCode),
        range: [12, 15],
      });
    } else if (typeEntry.sourcesDiffer) {
      issues.push({
        code: 'SOURCES_DIFFER',
        severity: 'info',
        message: sourcesDifferMessage(typeCode, typeEntry.notes),
        range: [12, 15],
      });
    }
  }

  if (!SIX_DIGITS_RE.test(regNo)) {
    issues.push({
      code: 'REGNO_NOT_DIGITS',
      severity: 'error',
      message: regNoNotDigitsMessage(regNo),
      range: [15, 21],
    });
  } else if (regNo === '000000') {
    issues.push({
      code: 'REGNO_ZERO',
      severity: 'warning',
      message: regNoZeroMessage(),
      range: [15, 21],
    });
  }

  if (listing === 'L' && typeEntry?.privateOnly) {
    issues.push({
      code: 'PRIVATE_BUT_LISTED',
      severity: 'warning',
      message: privateButListedMessage(typeCode, typeEntry.shortLabel),
      range: [0, 1],
    });
  }

  if (
    typeCode === 'OPC' &&
    yearNumber !== undefined &&
    yearNumber < OPC_INTRODUCED_YEAR
  ) {
    issues.push({
      code: 'OPC_BEFORE_2013',
      severity: 'warning',
      message: opcBefore2013Message(yearNumber),
      range: [8, 12],
    });
  }

  if (
    stateEntry?.isNew2026 &&
    yearNumber !== undefined &&
    yearNumber < NEW_ROC_YEAR
  ) {
    issues.push({
      code: 'NEW_ROC_OLD_YEAR',
      severity: 'warning',
      message: newRocOldYearMessage(state, yearNumber),
      range: [6, 8],
    });
  }

  const fields: CinFields = {
    listing,
    listingLabel,
    nic,
    state,
    ...(stateEntry ? { stateName: stateEntry.name } : {}),
    year,
    ...(yearNumber !== undefined ? { yearNumber } : {}),
    typeCode,
    ...(typeEntry ? { typeLabel: typeEntry.label } : {}),
    regNo,
    summary: buildCinSummary({
      listing,
      listingLabel,
      state,
      stateName: stateEntry?.name,
      year,
      yearNumber,
      typeCode,
      typeShortLabel: typeEntry?.shortLabel,
    }),
  };

  return { issues, fields };
}
