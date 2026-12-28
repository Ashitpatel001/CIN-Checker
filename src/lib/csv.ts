import type { Result } from '../core/types.ts';

const CSV_HEADERS = [
  '#',
  'Input',
  'Normalized',
  'Kind',
  'Verdict',
  'Summary',
  'Listing',
  'NIC',
  'State',
  'Year',
  'Type',
  'Registration No',
  'Issues',
] as const;

/**
 * Matches OWASP CSV/Formula Injection triggers directly at index 0 or after
 * leading whitespace (including fullwidth formula characters).
 */
const FORMULA_TRIGGER_START_RE = /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/;
const LEADING_WHITESPACE_FORMULA_RE = /^\s+[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/;
const NEEDS_CSV_QUOTES_RE = /[",\r\n]/;

/**
 * Neutralize spreadsheet formula triggers per OWASP CSV Injection guidance
 * and quote/escape per RFC 4180.
 */
export function sanitizeCsvCell(value: string): string {
  const safe =
    FORMULA_TRIGGER_START_RE.test(value) ||
    LEADING_WHITESPACE_FORMULA_RE.test(value)
      ? `'${value}`
      : value;

  if (NEEDS_CSV_QUOTES_RE.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }

  return safe;
}

function formatVerdictLabel(verdict: Result['verdict']): string {
  switch (verdict) {
    case 'valid':
      return 'Valid';
    case 'check':
      return 'Check';
    case 'invalid':
      return 'Invalid';
  }
}

function formatKindLabel(result: Result): string {
  if (result.kind === 'OTHER' && result.otherKind) {
    return `OTHER (${result.otherKind})`;
  }
  return result.kind;
}

/**
 * Serialize validation results into an RFC 4180 CSV string with OWASP
 * formula injection protection on every cell.
 */
export function resultsToCsv(results: readonly Result[]): string {
  const rows: string[] = [CSV_HEADERS.map(sanitizeCsvCell).join(',')];

  for (const result of results) {
    const fields = result.fields;
    const summary = fields?.summary ?? result.llpinFields?.summary ?? '';
    const listing = fields ? `${fields.listing} (${fields.listingLabel})` : '';
    const nic = fields?.nic ?? '';
    const state = fields
      ? fields.stateName
        ? `${fields.state} (${fields.stateName})`
        : fields.state
      : '';
    const year = fields?.year ?? '';
    const type = fields
      ? fields.typeLabel
        ? `${fields.typeCode} (${fields.typeLabel})`
        : fields.typeCode
      : '';
    const regNo = fields?.regNo ?? '';
    const issues = result.issues
      .map((issue) => `[${issue.code}] ${issue.message}`)
      .join(' | ');

    const cells = [
      String(result.id),
      result.input,
      result.normalized,
      formatKindLabel(result),
      formatVerdictLabel(result.verdict),
      summary,
      listing,
      nic,
      state,
      year,
      type,
      regNo,
      issues,
    ];

    rows.push(cells.map(sanitizeCsvCell).join(','));
  }

  return rows.join('\r\n');
}

/**
 * Trigger a client-side CSV file download in the browser.
 */
export function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF', csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
