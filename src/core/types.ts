export type Verdict = 'valid' | 'check' | 'invalid';

export type IssueSeverity = 'error' | 'warning' | 'info';

export type IssueCode =
  | 'LENGTH'
  | 'LISTING_INVALID'
  | 'NIC_NOT_DIGITS'
  | 'STATE_UNKNOWN'
  | 'YEAR_NOT_DIGITS'
  | 'YEAR_OUT_OF_RANGE'
  | 'TYPE_CODE_NOT_LETTERS'
  | 'REGNO_NOT_DIGITS'
  | 'LLPIN_FORMAT'
  | 'NOT_CIN_OR_LLPIN'
  | 'UNKNOWN_INPUT'
  | 'UNRECOGNIZED_TYPE_CODE'
  | 'PRIVATE_BUT_LISTED'
  | 'OPC_BEFORE_2013'
  | 'NEW_ROC_OLD_YEAR'
  | 'REGNO_ZERO'
  | 'DUPLICATE'
  | 'SOURCES_DIFFER'
  | 'WHITESPACE_REMOVED'
  | 'UPPERCASED'
  | 'HYPHEN_ADDED';

export interface Issue {
  code: IssueCode;
  severity: IssueSeverity;
  message: string;
  /** 0-indexed [start, end) character range in `normalized` */
  range?: [number, number];
}

export type OtherKind = 'FCRN' | 'PAN' | 'GSTIN' | 'DIN';

export type ResultKind = 'CIN' | 'LLPIN' | 'OTHER' | 'UNKNOWN';

export interface CinFields {
  listing: string;
  listingLabel: string;
  nic: string;
  state: string;
  stateName?: string;
  year: string;
  yearNumber?: number;
  typeCode: string;
  typeLabel?: string;
  regNo: string;
  summary: string;
}

export interface LlpinFields {
  prefix: string;
  number: string;
  summary: string;
}

export interface Result {
  id: number;
  /** Exact entry as pasted (after splitting separators, before normalization) */
  input: string;
  normalized: string;
  kind: ResultKind;
  otherKind?: OtherKind;
  verdict: Verdict;
  issues: Issue[];
  fields?: CinFields;
  llpinFields?: LlpinFields;
  duplicateOfId?: number;
}

export interface ParseOutcome {
  results: Result[];
  notices: string[];
  checkedYear: number;
  totalFound: number;
  capped: boolean;
}

export interface ParseOptions {
  /** Current calendar year in Asia/Kolkata (IST). Injected for determinism. */
  year?: number;
  /** Maximum number of entries to process before capping (default: 10000). */
  maxEntries?: number;
}

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface StateCodeEntry {
  code: string;
  name: string;
  roc?: string;
  source: string;
  confidence: ConfidenceLevel;
  checkedOn: string;
  isNew2026?: boolean;
  notes?: string;
}

export interface CompanyTypeEntry {
  code: string;
  label: string;
  shortLabel: string;
  privateOnly: boolean;
  source: string;
  confidence: ConfidenceLevel;
  checkedOn: string;
  sourcesDiffer?: boolean;
  notes?: string;
}
