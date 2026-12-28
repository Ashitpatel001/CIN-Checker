import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { classifyEntry } from '../src/core/classify.ts';
import { normalizeEntry } from '../src/core/normalize.ts';
import { getCurrentIstYear, parseIdentifiers } from '../src/core/parse.ts';
import { splitInput } from '../src/core/split.ts';
import { NOTICES } from '../src/data/messages.ts';
import { resultsToCsv, sanitizeCsvCell } from '../src/lib/csv.ts';
import {
  BATCH_VECTORS,
  CIN_VECTORS,
  LLPIN_AND_OTHER_VECTORS,
  type SingleVector,
} from './vectors.ts';

const TEST_YEAR = 2026;

function assertSingleVector(vector: SingleVector): void {
  const outcome = parseIdentifiers(vector.input, {
    year: vector.year ?? TEST_YEAR,
  });

  expect(outcome.results, `${vector.id} result count`).toHaveLength(1);
  const result = outcome.results[0];
  expect(result).toBeDefined();
  if (!result) return;

  expect(result.kind, `${vector.id} kind`).toBe(vector.expectedKind);
  if (vector.expectedOtherKind !== undefined) {
    expect(result.otherKind, `${vector.id} otherKind`).toBe(
      vector.expectedOtherKind,
    );
  }
  expect(result.verdict, `${vector.id} verdict`).toBe(vector.expectedVerdict);

  if (vector.expectedNormalized !== undefined) {
    expect(result.normalized, `${vector.id} normalized`).toBe(
      vector.expectedNormalized,
    );
  }

  const actualCodes = result.issues.map((issue) => issue.code);
  for (const expectedCode of vector.expectedIssueCodes) {
    expect(actualCodes, `${vector.id} missing code ${expectedCode}`).toContain(
      expectedCode,
    );
  }
  expect(actualCodes, `${vector.id} exact issue codes`).toEqual(
    expect.arrayContaining([...vector.expectedIssueCodes]),
  );
  expect(actualCodes.length, `${vector.id} issue code count`).toBe(
    vector.expectedIssueCodes.length,
  );
}

describe('Section 10.1 CIN test vectors (T01-T28)', () => {
  for (const vector of CIN_VECTORS) {
    it(`${vector.id}: ${JSON.stringify(vector.input)} -> ${vector.expectedVerdict}`, () => {
      assertSingleVector(vector);
    });
  }

  it('T01 produces readable CinFields and summary', () => {
    const outcome = parseIdentifiers('L17110MH1973PLC019786', { year: TEST_YEAR });
    const result = outcome.results[0];
    expect(result?.fields).toEqual({
      listing: 'L',
      listingLabel: 'Listed',
      nic: '17110',
      state: 'MH',
      stateName: 'Maharashtra',
      year: '1973',
      yearNumber: 1973,
      typeCode: 'PLC',
      typeLabel: 'Public Limited Company',
      regNo: '019786',
      summary: 'Listed public company · Maharashtra · 1973',
    });
  });

  it('T27 collects all four faults with exact ranges', () => {
    const outcome = parseIdentifiers('X17110XX2O23PL1019786', { year: TEST_YEAR });
    const issues = outcome.results[0]?.issues ?? [];
    expect(issues.map((i) => i.code)).toEqual([
      'LISTING_INVALID',
      'STATE_UNKNOWN',
      'YEAR_NOT_DIGITS',
      'TYPE_CODE_NOT_LETTERS',
    ]);
    expect(issues.map((i) => i.range)).toEqual([
      [0, 1],
      [6, 8],
      [8, 12],
      [12, 15],
    ]);
  });
});

describe('Section 10.2 LLPIN and look-alike vectors (L01-L07, O01-O05)', () => {
  for (const vector of LLPIN_AND_OTHER_VECTORS) {
    it(`${vector.id}: ${JSON.stringify(vector.input)} -> ${vector.expectedVerdict}`, () => {
      assertSingleVector(vector);
    });
  }

  it('L01 populates LlpinFields cleanly', () => {
    const outcome = parseIdentifiers('AAB-1234', { year: TEST_YEAR });
    const result = outcome.results[0];
    expect(result?.llpinFields).toEqual({
      prefix: 'AAB',
      number: '1234',
      summary: 'Limited Liability Partnership (LLP)',
    });
  });
});

describe('Section 10.3 Batch and safety vectors (B01-B11)', () => {
  it('B01: comma-separated T04 and T05 yields 2 valid results and split notice', () => {
    const b01 = BATCH_VECTORS.find((v) => v.id === 'B01')!;
    const outcome = parseIdentifiers(b01.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(2);
    expect(outcome.results.every((r) => r.verdict === 'valid')).toBe(true);
    expect(outcome.notices).toContain(NOTICES.splitOnSeparators);
  });

  it('B02: space-separated complete CINs T04 and T05 yields 2 valid results and split notice', () => {
    const b02 = BATCH_VECTORS.find((v) => v.id === 'B02')!;
    const outcome = parseIdentifiers(b02.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(2);
    expect(outcome.results.every((r) => r.verdict === 'valid')).toBe(true);
    expect(outcome.notices).toContain(NOTICES.splitOnSeparators);
  });

  it('B03: empty string yields 0 results and no notices', () => {
    const b03 = BATCH_VECTORS.find((v) => v.id === 'B03')!;
    const outcome = parseIdentifiers(b03.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(0);
    expect(outcome.notices).toEqual([]);
  });

  it('B04: only spaces, newlines, commas yields 0 results', () => {
    const b04 = BATCH_VECTORS.find((v) => v.id === 'B04')!;
    const outcome = parseIdentifiers(b04.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(0);
  });

  it('B05: CRLF, semicolon, and tab mixed yields 4 valid results and split notice', () => {
    const b05 = BATCH_VECTORS.find((v) => v.id === 'B05')!;
    const outcome = parseIdentifiers(b05.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(4);
    expect(outcome.results.every((r) => r.verdict === 'valid')).toBe(true);
    expect(outcome.notices).toContain(NOTICES.splitOnSeparators);
  });

  it('B06: T01 twice in different case flags second with DUPLICATE', () => {
    const b06 = BATCH_VECTORS.find((v) => v.id === 'B06')!;
    const outcome = parseIdentifiers(b06.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(2);
    expect(outcome.results[0]?.verdict).toBe('valid');
    expect(outcome.results[0]?.duplicateOfId).toBeUndefined();
    expect(outcome.results[1]?.verdict).toBe('check');
    expect(outcome.results[1]?.duplicateOfId).toBe(1);
    expect(outcome.results[1]?.issues.map((i) => i.code)).toContain('DUPLICATE');
    expect(outcome.results[1]?.issues.map((i) => i.code)).toContain('UPPERCASED');
  });

  it('B07: 5,000 lines returns 5,000 results without capping', () => {
    const b07 = BATCH_VECTORS.find((v) => v.id === 'B07')!;
    const outcome = parseIdentifiers(b07.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(5000);
    expect(outcome.capped).toBe(false);
    expect(outcome.totalFound).toBe(5000);
  });

  it('B08: 10,000 letters on one line produces 1 result quickly without freeze', () => {
    const b08 = BATCH_VECTORS.find((v) => v.id === 'B08')!;
    const start = performance.now();
    const outcome = parseIdentifiers(b08.input, { year: TEST_YEAR });
    const elapsedMs = performance.now() - start;

    expect(outcome.results).toHaveLength(1);
    expect(outcome.results[0]?.kind).toBe('UNKNOWN');
    expect(outcome.results[0]?.verdict).toBe('invalid');
    expect(elapsedMs).toBeLessThan(250);
  });

  it('B09: CSV cell "=1+1" is neutralized and exported as text', () => {
    expect(sanitizeCsvCell('=1+1')).toBe("'=1+1");
    const outcome = parseIdentifiers('=1+1', { year: TEST_YEAR });
    const csv = resultsToCsv(outcome.results);
    const dataRow = csv.split('\r\n')[1] ?? '';
    expect(dataRow).toContain("'=1+1");
  });

  it('B10: comma-separated paste includes split notice', () => {
    const b10 = BATCH_VECTORS.find((v) => v.id === 'B10')!;
    const outcome = parseIdentifiers(b10.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(2);
    expect(outcome.notices).toContain(NOTICES.splitOnSeparators);
  });

  it('B11: more than 10,000 entries caps at 10,000 with notice', () => {
    const b11 = BATCH_VECTORS.find((v) => v.id === 'B11')!;
    const outcome = parseIdentifiers(b11.input, { year: TEST_YEAR });
    expect(outcome.results).toHaveLength(10_000);
    expect(outcome.capped).toBe(true);
    expect(outcome.totalFound).toBe(10_005);
    expect(outcome.notices).toContain(NOTICES.cappedAtLimit(10_000, 10_005));
  });
});

describe('IST year rollover and date boundaries', () => {
  it('rolls over from 2026 to 2027 exactly at midnight IST (18:30 UTC on Dec 31)', () => {
    const beforeMidnightIst = new Date('2026-12-31T18:29:59.999Z');
    const atMidnightIst = new Date('2026-12-31T18:30:00.000Z');
    expect(getCurrentIstYear(beforeMidnightIst)).toBe(2026);
    expect(getCurrentIstYear(atMidnightIst)).toBe(2027);
  });

  it('validates year boundary 1849 (invalid), 1850 (valid), 2026 (valid), 2027 (invalid in 2026, valid in 2027)', () => {
    expect(
      parseIdentifiers('L17110MH1849PLC019786', { year: 2026 }).results[0]?.verdict,
    ).toBe('invalid');
    expect(
      parseIdentifiers('L17110MH1850PLC019786', { year: 2026 }).results[0]?.verdict,
    ).toBe('valid');
    expect(
      parseIdentifiers('L17110MH2026PLC019786', { year: 2026 }).results[0]?.verdict,
    ).toBe('valid');
    expect(
      parseIdentifiers('L17110MH2027PLC019786', { year: 2026 }).results[0]?.verdict,
    ).toBe('invalid');
    expect(
      parseIdentifiers('L17110MH2027PLC019786', { year: 2027 }).results[0]?.verdict,
    ).toBe('valid');
  });
});

describe('Unicode NFKC, dashes, quotes, list markers, and zero-width characters', () => {
  it('normalizes fullwidth NFKC characters and fullwidth lowercase', () => {
    const fullwidthCin = 'Ｌ１７１１０ＭＨ１９７３ＰＬＣ０１９７８６';
    const res1 = parseIdentifiers(fullwidthCin, { year: TEST_YEAR });
    expect(res1.results[0]?.verdict).toBe('valid');
    expect(res1.results[0]?.normalized).toBe('L17110MH1973PLC019786');

    const fullwidthLlpin = 'ａａｂ１２３４';
    const res2 = parseIdentifiers(fullwidthLlpin, { year: TEST_YEAR });
    expect(res2.results[0]?.verdict).toBe('valid');
    expect(res2.results[0]?.normalized).toBe('AAB-1234');
    expect(res2.results[0]?.issues.map((i) => i.code)).toEqual([
      'UPPERCASED',
      'HYPHEN_ADDED',
    ]);
  });

  it('unifies en-dash, em-dash, mathematical minus, non-breaking hyphen, and fullwidth hyphen', () => {
    for (const dash of ['\u2010', '\u2011', '\u2013', '\u2014', '\u2212', '\uFF0D']) {
      const res = parseIdentifiers(`AAB${dash}1234`, { year: TEST_YEAR });
      expect(res.results[0]?.verdict).toBe('valid');
      expect(res.results[0]?.normalized).toBe('AAB-1234');
      expect(res.results[0]?.issues).toEqual([]);
    }
  });

  it('strips smart quotes, single quotes, and varied list markers without touching formula strings', () => {
    const inputs = [
      '“L17110MH1973PLC019786”',
      '‘L17110MH1973PLC019786’',
      "'L17110MH1973PLC019786'",
      '12) L17110MH1973PLC019786',
      '• L17110MH1973PLC019786',
      '- L17110MH1973PLC019786',
      '1. "L17110MH1973PLC019786"',
    ];

    for (const input of inputs) {
      const norm = normalizeEntry(input);
      expect(norm.normalized, input).toBe('L17110MH1973PLC019786');
      expect(norm.whitespaceRemoved, input).toBe(false);
    }

    expect(normalizeEntry('=1+1').normalized).toBe('=1+1');
    expect(normalizeEntry('-1+1').normalized).toBe('-1+1');
  });

  it('strips zero-width joiners, BOM, word joiner, and soft hyphen silently', () => {
    const res = parseIdentifiers(
      '\uFEFFL17110\u200DMH\u20601973\u00ADPLC019786\u200B',
      { year: TEST_YEAR },
    );
    expect(res.results[0]?.verdict).toBe('valid');
    expect(res.results[0]?.normalized).toBe('L17110MH1973PLC019786');
    expect(res.results[0]?.issues).toEqual([]);
  });
});

describe('Space-splitting and classification edge cases', () => {
  it('splits multiple space-separated complete LLPINs and mixed CIN+LLPIN', () => {
    const split = splitInput('AAB-1234 aab1234 U62099DC2026PTC469498');
    expect(split.items).toEqual(['AAB-1234', 'aab1234', 'U62099DC2026PTC469498']);
    expect(split.didSplitOnSeparators).toBe(true);
  });

  it('does NOT split spaced single CIN (T06), spaced single LLPIN (L04), or complete CIN + stray word', () => {
    expect(splitInput('U62099 DC2026 PTC469498').didSplitOnSeparators).toBe(false);
    expect(splitInput('AAB 1234').didSplitOnSeparators).toBe(false);
    expect(splitInput('L17110MH1973PLC019786 hello').items).toEqual([
      'L17110MH1973PLC019786 hello',
    ]);
  });

  it('does NOT emit split notice for newline-only input or single item with trailing comma', () => {
    expect(
      parseIdentifiers('L17110MH1973PLC019786\nU62013MH2023PTC411571', {
        year: TEST_YEAR,
      }).notices,
    ).toEqual([]);
    expect(
      parseIdentifiers('L17110MH1973PLC019786,', { year: TEST_YEAR }).notices,
    ).toEqual([]);
  });

  it('handles classification priority order correctly', () => {
    expect(classifyEntry('L17110MH1973PLC019786')).toEqual({ kind: 'CIN' });
    expect(classifyEntry('AAB-1234')).toEqual({ kind: 'LLPIN' });
    expect(classifyEntry('AAB1234')).toEqual({ kind: 'LLPIN' });
    expect(classifyEntry('F01234')).toEqual({ kind: 'OTHER', otherKind: 'FCRN' });
    expect(classifyEntry('AAFCF6518C')).toEqual({ kind: 'OTHER', otherKind: 'PAN' });
    expect(classifyEntry('27AAFCF6518C1ZT')).toEqual({
      kind: 'OTHER',
      otherKind: 'GSTIN',
    });
    expect(classifyEntry('12345678')).toEqual({ kind: 'OTHER', otherKind: 'DIN' });
    expect(classifyEntry('L17110MH1973PLC01978')).toEqual({
      kind: 'CIN_WRONG_LENGTH',
    });
    expect(classifyEntry('AA-1234')).toEqual({ kind: 'LLPIN_MALFORMED' });
    expect(classifyEntry('AAB-123O')).toEqual({ kind: 'LLPIN_MALFORMED' });
    expect(classifyEntry('1AB-1234')).toEqual({ kind: 'LLPIN_MALFORMED' });
    expect(classifyEntry('FOO-BAR')).toEqual({ kind: 'UNKNOWN' });
    expect(classifyEntry('123-4567')).toEqual({ kind: 'UNKNOWN' });
    expect(classifyEntry('HELLO')).toEqual({ kind: 'UNKNOWN' });
  });

  it('pinpoints O/0 and I/1 homoglyph errors inside malformed LLPINs', () => {
    const resSerial = parseIdentifiers('AAB-123O', { year: TEST_YEAR });
    expect(resSerial.results[0]?.kind).toBe('LLPIN');
    expect(resSerial.results[0]?.verdict).toBe('invalid');
    expect(resSerial.results[0]?.issues[0]?.code).toBe('LLPIN_FORMAT');
    expect(resSerial.results[0]?.issues[0]?.range).toEqual([4, 8]);
    expect(resSerial.results[0]?.issues[0]?.message).toContain('letter O');

    const resPrefix = parseIdentifiers('1AB-1234', { year: TEST_YEAR });
    expect(resPrefix.results[0]?.kind).toBe('LLPIN');
    expect(resPrefix.results[0]?.verdict).toBe('invalid');
    expect(resPrefix.results[0]?.issues[0]?.code).toBe('LLPIN_FORMAT');
    expect(resPrefix.results[0]?.issues[0]?.range).toEqual([0, 3]);
    expect(resPrefix.results[0]?.issues[0]?.message).toContain('letter I or L instead of 1');
  });
});

describe('Regulatory, homoglyph, and duplicate rules', () => {
  it('provides actionable O/0 and I/1 mix-up hints', () => {
    const nicO = parseIdentifiers('L1711OMH1973PLC019786', { year: TEST_YEAR });
    expect(nicO.results[0]?.issues[0]?.message).toContain('letter O');
    expect(nicO.results[0]?.issues[0]?.message).toContain('zero');

    const yearI = parseIdentifiers('L17110MH2I23PLC019786', { year: TEST_YEAR });
    expect(yearI.results[0]?.issues[0]?.message).toContain('letter I');
    expect(yearI.results[0]?.issues[0]?.message).toContain('one');

    const typeZero = parseIdentifiers('L17110MH19730PC019786', { year: TEST_YEAR });
    expect(typeZero.results[0]?.issues[0]?.message).toContain('letter O instead of 0');
  });

  it('flags all private-only company types marked as Listed (PTC, OPC, FTC, GAT, ULT)', () => {
    for (const typeCode of ['PTC', 'OPC', 'FTC', 'GAT', 'ULT']) {
      const res = parseIdentifiers(`L17110MH2020${typeCode}019786`, {
        year: TEST_YEAR,
      });
      expect(res.results[0]?.verdict, typeCode).toBe('check');
      expect(res.results[0]?.issues.map((i) => i.code)).toContain(
        'PRIVATE_BUT_LISTED',
      );
    }
  });

  it('flags all 2026 ROC codes (DC, UW, MR, ME, WR) when year < 2026 and accepts them in 2026', () => {
    for (const roc of ['DC', 'UW', 'MR', 'ME', 'WR']) {
      const oldRes = parseIdentifiers(`U62099${roc}2025PTC123456`, {
        year: TEST_YEAR,
      });
      expect(oldRes.results[0]?.verdict, `${roc} 2025`).toBe('check');
      expect(oldRes.results[0]?.issues.map((i) => i.code)).toContain(
        'NEW_ROC_OLD_YEAR',
      );

      const newRes = parseIdentifiers(`U62099${roc}2026PTC123456`, {
        year: TEST_YEAR,
      });
      expect(newRes.results[0]?.verdict, `${roc} 2026`).toBe('valid');
    }
  });

  it('notes SOURCES_DIFFER for FLC, GAP, GAT while keeping valid verdict (unless otherwise flagged)', () => {
    for (const typeCode of ['FLC', 'GAP', 'GAT']) {
      const res = parseIdentifiers(`U17110MH1973${typeCode}019786`, {
        year: TEST_YEAR,
      });
      expect(res.results[0]?.verdict, typeCode).toBe('valid');
      expect(res.results[0]?.issues.map((i) => i.code)).toContain('SOURCES_DIFFER');
    }
  });

  it('keeps invalid duplicates as invalid and handles prototype-pollution property names safely', () => {
    const res = parseIdentifiers(
      '__proto__\n__proto__\nconstructor\nconstructor\ntoString\nhasOwnProperty',
      { year: TEST_YEAR },
    );
    expect(res.results).toHaveLength(6);
    expect(res.results[0]?.verdict).toBe('invalid');
    expect(res.results[1]?.verdict).toBe('invalid');
    expect(res.results[1]?.duplicateOfId).toBe(1);
    expect(res.results[3]?.duplicateOfId).toBe(3);
    expect(res.results[4]?.duplicateOfId).toBeUndefined();
    expect(res.results[5]?.duplicateOfId).toBeUndefined();
  });
});

describe('OWASP CSV injection protection and RFC 4180 compliance', () => {
  it('neutralizes all formula injection triggers including whitespace-prefixed and fullwidth variants', () => {
    const payloads = [
      '=1+1',
      '+cmd|"/C calc"!A0',
      '-1+1',
      '@SUM(1+1)',
      '\t=1+1',
      '\r=1+1',
      '\n=1+1',
      ' =1+1',
      '  ＝1+1',
      '＝1+1',
      '＋1+1',
      '－1+1',
      '＠SUM(1,1)',
    ];

    for (const payload of payloads) {
      const sanitized = sanitizeCsvCell(payload);
      const unquoted =
        sanitized.startsWith('"') && sanitized.endsWith('"')
          ? sanitized.slice(1, -1).replace(/""/g, '"')
          : sanitized;
      expect(unquoted.startsWith("'"), `Payload ${JSON.stringify(payload)}`).toBe(
        true,
      );
    }
  });

  it('properly quotes and escapes commas, double quotes, and newlines per RFC 4180', () => {
    expect(sanitizeCsvCell('simple')).toBe('simple');
    expect(sanitizeCsvCell('hello, world')).toBe('"hello, world"');
    expect(sanitizeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(sanitizeCsvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(sanitizeCsvCell('=1+1,2')).toBe('"\'=1+1,2"');
  });

  it('exports all 13 expected CSV columns cleanly', () => {
    const outcome = parseIdentifiers(
      'L17110MH1973PLC019786\nAAB-1234\n=1+1',
      { year: TEST_YEAR },
    );
    const csv = resultsToCsv(outcome.results);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe(
      '#,Input,Normalized,Kind,Verdict,Summary,Listing,NIC,State,Year,Type,Registration No,Issues',
    );
    expect(lines[1]).toContain('L17110MH1973PLC019786');
    expect(lines[1]).toContain('Valid');
    expect(lines[2]).toContain('AAB-1234');
    expect(lines[3]).toContain("'=1+1");
  });
});

describe('Performance and architecture invariants', () => {
  it('handles 15,000 space-separated non-CIN tokens on a single line in linear time', () => {
    const hugeLine = 'HELLO '.repeat(15_000).trim();
    const start = performance.now();
    const outcome = parseIdentifiers(hugeLine, { year: TEST_YEAR });
    const elapsedMs = performance.now() - start;

    expect(outcome.results).toHaveLength(1);
    expect(outcome.results[0]?.kind).toBe('UNKNOWN');
    expect(elapsedMs).toBeLessThan(250);
  });

  it('keeps src/core/ completely free of React and browser globals', () => {
    const coreDir = join(process.cwd(), 'src', 'core');
    const files = readdirSync(coreDir).filter((file) => file.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = readFileSync(join(coreDir, file), 'utf8');
      expect(content, `${file} imports react`).not.toMatch(/from\s+['"]react/);
      expect(content, `${file} references window`).not.toMatch(/\bwindow\b/);
      expect(content, `${file} references document`).not.toMatch(/\bdocument\b/);
      expect(content, `${file} references navigator`).not.toMatch(/\bnavigator\b/);
    }
  });
});
