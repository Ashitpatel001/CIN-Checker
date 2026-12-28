import type { IssueCode, OtherKind, ResultKind, Verdict } from '../src/core/types.ts';

export interface SingleVector {
  id: string;
  input: string;
  year?: number;
  expectedKind: ResultKind;
  expectedOtherKind?: OtherKind;
  expectedVerdict: Verdict;
  expectedIssueCodes: readonly IssueCode[];
  expectedNormalized?: string;
}

export interface BatchVector {
  id: string;
  description: string;
  input: string;
  year?: number;
  maxEntries?: number;
  expectedCount: number;
}

export const CIN_VECTORS: readonly SingleVector[] = [
  {
    id: 'T01',
    input: 'L17110MH1973PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
    expectedNormalized: 'L17110MH1973PLC019786',
  },
  {
    id: 'T02',
    input: 'l85110ka1981plc013115',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: ['UPPERCASED'],
    expectedNormalized: 'L85110KA1981PLC013115',
  },
  {
    id: 'T03',
    input: 'U62013MH2023PTC411571',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
  },
  {
    id: 'T04',
    input: 'U62099DC2026PTC469498',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
  },
  {
    id: 'T05',
    input: 'U62099UW2026PTC252762',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
  },
  {
    id: 'T06',
    input: 'U62099 DC2026 PTC469498',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: ['WHITESPACE_REMOVED'],
    expectedNormalized: 'U62099DC2026PTC469498',
  },
  {
    id: 'T07',
    input: '\u200BL17110MH1973PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
    expectedNormalized: 'L17110MH1973PLC019786',
  },
  {
    id: 'T08',
    input: '1. L17110MH1973PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
    expectedNormalized: 'L17110MH1973PLC019786',
  },
  {
    id: 'T09',
    input: '"L17110MH1973PLC019786"',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
    expectedNormalized: 'L17110MH1973PLC019786',
  },
  {
    id: 'T10',
    input: 'L17110MH1973PLC01978',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['LENGTH'],
  },
  {
    id: 'T11',
    input: 'L17110MH1973PLC0197861',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['LENGTH'],
  },
  {
    id: 'T12',
    input: 'X17110MH1973PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['LISTING_INVALID'],
  },
  {
    id: 'T13',
    input: 'L17110XX1973PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['STATE_UNKNOWN'],
  },
  {
    id: 'T14',
    input: 'L17110MH2O23PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['YEAR_NOT_DIGITS'],
  },
  {
    id: 'T15',
    input: 'L17110MH2027PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['YEAR_OUT_OF_RANGE'],
  },
  {
    id: 'T16',
    input: 'L17110MH1849PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['YEAR_OUT_OF_RANGE'],
  },
  {
    id: 'T17',
    input: 'L17110MH1850PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
  },
  {
    id: 'T18',
    input: 'L17110MH2027PLC019786',
    year: 2027,
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
  },
  {
    id: 'T19',
    input: 'L17110MH1973PLX019786',
    expectedKind: 'CIN',
    expectedVerdict: 'check',
    expectedIssueCodes: ['UNRECOGNIZED_TYPE_CODE'],
  },
  {
    id: 'T20',
    input: 'L17110MH1973PL1019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['TYPE_CODE_NOT_LETTERS'],
  },
  {
    id: 'T21',
    input: 'L1711OMH1973PLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['NIC_NOT_DIGITS'],
  },
  {
    id: 'T22',
    input: 'L17110MH1973PLC01978A',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['REGNO_NOT_DIGITS'],
  },
  {
    id: 'T23',
    input: 'L17110MH1973PLC000000',
    expectedKind: 'CIN',
    expectedVerdict: 'check',
    expectedIssueCodes: ['REGNO_ZERO'],
  },
  {
    id: 'T24',
    input: 'L17110MH1973PTC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'check',
    expectedIssueCodes: ['PRIVATE_BUT_LISTED'],
  },
  {
    id: 'T25',
    input: 'U74999MH2010OPC123456',
    expectedKind: 'CIN',
    expectedVerdict: 'check',
    expectedIssueCodes: ['OPC_BEFORE_2013'],
  },
  {
    id: 'T26',
    input: 'U62099DC2019PTC123456',
    expectedKind: 'CIN',
    expectedVerdict: 'check',
    expectedIssueCodes: ['NEW_ROC_OLD_YEAR'],
  },
  {
    id: 'T27',
    input: 'X17110XX2O23PL1019786',
    expectedKind: 'CIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: [
      'LISTING_INVALID',
      'STATE_UNKNOWN',
      'YEAR_NOT_DIGITS',
      'TYPE_CODE_NOT_LETTERS',
    ],
  },
  {
    id: 'T28',
    input: 'U17110MH1973FLC019786',
    expectedKind: 'CIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: ['SOURCES_DIFFER'],
  },
];

export const LLPIN_AND_OTHER_VECTORS: readonly SingleVector[] = [
  {
    id: 'L01',
    input: 'AAB-1234',
    expectedKind: 'LLPIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
    expectedNormalized: 'AAB-1234',
  },
  {
    id: 'L02',
    input: 'aab1234',
    expectedKind: 'LLPIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: ['UPPERCASED', 'HYPHEN_ADDED'],
    expectedNormalized: 'AAB-1234',
  },
  {
    id: 'L03',
    input: 'AAB–1234',
    expectedKind: 'LLPIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: [],
    expectedNormalized: 'AAB-1234',
  },
  {
    id: 'L04',
    input: 'AAB 1234',
    expectedKind: 'LLPIN',
    expectedVerdict: 'valid',
    expectedIssueCodes: ['HYPHEN_ADDED'],
    expectedNormalized: 'AAB-1234',
  },
  {
    id: 'L05',
    input: 'AA-1234',
    expectedKind: 'LLPIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['LLPIN_FORMAT'],
  },
  {
    id: 'L06',
    input: 'AAB-123',
    expectedKind: 'LLPIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['LLPIN_FORMAT'],
  },
  {
    id: 'L07',
    input: 'AAB-12345',
    expectedKind: 'LLPIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['LLPIN_FORMAT'],
  },
  {
    id: 'O01',
    input: 'F01234',
    expectedKind: 'OTHER',
    expectedOtherKind: 'FCRN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['NOT_CIN_OR_LLPIN'],
  },
  {
    id: 'O02',
    input: 'AAFCF6518C',
    expectedKind: 'OTHER',
    expectedOtherKind: 'PAN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['NOT_CIN_OR_LLPIN'],
  },
  {
    id: 'O03',
    input: '27AAFCF6518C1ZT',
    expectedKind: 'OTHER',
    expectedOtherKind: 'GSTIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['NOT_CIN_OR_LLPIN'],
  },
  {
    id: 'O04',
    input: '12345678',
    expectedKind: 'OTHER',
    expectedOtherKind: 'DIN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['NOT_CIN_OR_LLPIN'],
  },
  {
    id: 'O05',
    input: 'hello',
    expectedKind: 'UNKNOWN',
    expectedVerdict: 'invalid',
    expectedIssueCodes: ['UNKNOWN_INPUT'],
  },
];

export const BATCH_VECTORS: readonly BatchVector[] = [
  {
    id: 'B01',
    description: 'T04 comma T05',
    input: 'U62099DC2026PTC469498, U62099UW2026PTC252762',
    expectedCount: 2,
  },
  {
    id: 'B02',
    description: 'T04 space T05',
    input: 'U62099DC2026PTC469498 U62099UW2026PTC252762',
    expectedCount: 2,
  },
  {
    id: 'B03',
    description: 'empty string',
    input: '',
    expectedCount: 0,
  },
  {
    id: 'B04',
    description: 'only spaces, new lines, commas',
    input: '   \n  , \r\n , \t  \n ',
    expectedCount: 0,
  },
  {
    id: 'B05',
    description: 'CRLF, semicolon and tab mixed, 4 numbers',
    input:
      'L17110MH1973PLC019786\r\nU62013MH2023PTC411571;U62099DC2026PTC469498\tAAB-1234',
    expectedCount: 4,
  },
  {
    id: 'B06',
    description: 'T01 twice, different case',
    input: 'L17110MH1973PLC019786\nl17110mh1973plc019786',
    expectedCount: 2,
  },
  {
    id: 'B07',
    description: '5,000 lines',
    input: Array.from(
      { length: 5000 },
      (_, idx) => `L17110MH1973PLC${String(idx + 1).padStart(6, '0')}`,
    ).join('\n'),
    expectedCount: 5000,
  },
  {
    id: 'B08',
    description: '10,000 letters on one line',
    input: 'A'.repeat(10_000),
    expectedCount: 1,
  },
  {
    id: 'B10',
    description: 'comma-separated paste emits split notice',
    input: 'U62099DC2026PTC469498,U62099UW2026PTC252762',
    expectedCount: 2,
  },
  {
    id: 'B11',
    description: 'more than 10,000 entries capped with notice',
    input: Array.from(
      { length: 10_005 },
      (_, idx) => `L17110MH1973PLC${String(idx + 1).padStart(6, '0')}`,
    ).join('\n'),
    expectedCount: 10_000,
  },
];
