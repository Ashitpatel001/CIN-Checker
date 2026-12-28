import { memo, useId, useState } from 'react';
import type { Issue, IssueSeverity, Result, Verdict } from '../core/types.ts';
import {
  ISSUE_LABELS,
  MCA_MASTER_DATA_URL,
  OTHER_KIND_INFO,
} from '../data/messages.ts';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  InfoIcon,
  XCircleIcon,
} from './Icons.tsx';
import { SegmentStrip } from './SegmentStrip.tsx';

interface ResultCardProps {
  result: Result;
}

const MAX_DISPLAY_CHARS = 80;
const MAX_INPUT_PREVIEW_CHARS = 96;

function truncatePlainText(text: string, maxChars: number): string {
  if (text.length <= maxChars) {
    return text;
  }
  return `${text.slice(0, maxChars)}…`;
}

function getVerdictMeta(verdict: Verdict): {
  label: string;
  badgeClass: string;
  borderAccentClass: string;
} {
  switch (verdict) {
    case 'valid':
      return {
        label: 'Valid',
        badgeClass: 'border-valid-border bg-valid-bg text-valid',
        borderAccentClass: 'border-border',
      };
    case 'check':
      return {
        label: 'Check',
        badgeClass: 'border-check-border bg-check-bg text-check',
        borderAccentClass: 'border-check-border',
      };
    case 'invalid':
      return {
        label: 'Invalid',
        badgeClass: 'border-invalid-border bg-invalid-bg text-invalid',
        borderAccentClass: 'border-invalid-border',
      };
  }
}

function getIssueMeta(severity: IssueSeverity): {
  label: string;
  rowClass: string;
  tagClass: string;
} {
  switch (severity) {
    case 'error':
      return {
        label: 'Error',
        rowClass: 'border-invalid-border bg-invalid-bg/55 text-ink',
        tagClass: 'text-invalid',
      };
    case 'warning':
      return {
        label: 'Check',
        rowClass: 'border-check-border bg-check-bg/65 text-ink',
        tagClass: 'text-check',
      };
    case 'info':
      return {
        label: 'Note',
        rowClass: 'border-border bg-surface-subtle text-ink-muted',
        tagClass: 'text-ink-muted',
      };
  }
}

function formatRangeBadge(range: [number, number]): string {
  const [start, end] = range;
  const oneBasedStart = start + 1;
  if (end <= oneBasedStart) {
    return `Pos ${oneBasedStart}`;
  }
  return `Pos ${oneBasedStart}–${end}`;
}

function getKindBadgeLabel(result: Result): string {
  if (result.kind === 'OTHER' && result.otherKind) {
    return result.otherKind;
  }
  if (result.kind === 'UNKNOWN') {
    return 'Unknown';
  }
  return result.kind;
}

function getHumanSummary(result: Result): string | null {
  if (result.fields?.summary) {
    return result.fields.summary;
  }
  if (result.llpinFields?.summary) {
    return result.llpinFields.summary;
  }
  if (result.kind === 'OTHER' && result.otherKind) {
    return OTHER_KIND_INFO[result.otherKind].label;
  }
  return null;
}

function renderIssueItem(issue: Issue, index: number) {
  const meta = getIssueMeta(issue.severity);
  const label = ISSUE_LABELS[issue.code] ?? issue.code;

  return (
    <li
      key={`${issue.code}-${index}`}
      className={`rounded-lg border px-3 py-2 text-sm ${meta.rowClass}`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.tagClass}`}>
          {issue.severity === 'error' && <XCircleIcon className="h-3.5 w-3.5 shrink-0" />}
          {issue.severity === 'warning' && <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />}
          {issue.severity === 'info' && <InfoIcon className="h-3.5 w-3.5 shrink-0" />}
          <span>{meta.label}:</span>
          <span>{label}</span>
        </span>
        {issue.range && (
          <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs font-medium text-ink-muted ring-1 ring-border">
            {formatRangeBadge(issue.range)}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm leading-snug text-ink">{issue.message}</p>
    </li>
  );
}

export const ResultCard = memo(function ResultCard({ result }: ResultCardProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(() => result.verdict !== 'valid');
  const detailsId = useId();

  const verdictMeta = getVerdictMeta(result.verdict);
  const humanSummary = getHumanSummary(result);
  const kindLabel = getKindBadgeLabel(result);

  const normalizedDisplay = truncatePlainText(result.normalized, MAX_DISPLAY_CHARS);
  const isLongNormalized = result.normalized.length > MAX_DISPLAY_CHARS;

  const trimmedInput = result.input.trim();
  const showOriginalInput = trimmedInput !== result.normalized;
  const inputPreview = truncatePlainText(trimmedInput, MAX_INPUT_PREVIEW_CHARS);

  const hasDetailsContent =
    result.issues.length > 0 || result.fields !== undefined || result.llpinFields !== undefined;

  const showMcaLink = result.verdict === 'valid' || result.verdict === 'check';

  const noteCount = result.issues.filter((issue) => issue.severity === 'info').length;
  const issueCount = result.issues.length;

  let toggleLabel = 'Details';
  if (isExpanded) {
    toggleLabel = 'Hide details';
  } else if (result.verdict === 'valid' && noteCount > 0) {
    toggleLabel = `Details (${noteCount} ${noteCount === 1 ? 'note' : 'notes'})`;
  } else if (issueCount > 0) {
    toggleLabel = `Details (${issueCount})`;
  }

  return (
    <article
      className={`min-w-0 rounded-xl border bg-surface p-4 shadow-xs ${verdictMeta.borderAccentClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${verdictMeta.badgeClass}`}
            >
              {result.verdict === 'valid' && <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />}
              {result.verdict === 'check' && <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />}
              {result.verdict === 'invalid' && <XCircleIcon className="h-3.5 w-3.5 shrink-0" />}
              <span>{verdictMeta.label}</span>
            </span>

            <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-muted">
              {kindLabel}
            </span>

            {result.duplicateOfId !== undefined && (
              <span className="rounded-md border border-check-border bg-check-bg px-2 py-0.5 text-xs font-medium text-check">
                Duplicate of #{result.duplicateOfId}
              </span>
            )}

            <span className="font-mono text-xs text-ink-muted">#{result.id}</span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p className="min-w-0 break-all font-mono text-base font-semibold tracking-tight text-ink sm:text-lg">
              {normalizedDisplay || '(blank)'}
            </p>
            {isLongNormalized && (
              <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs text-ink-muted ring-1 ring-border">
                {result.normalized.length.toLocaleString('en-US')} chars
              </span>
            )}
          </div>

          {showOriginalInput && (
            <p className="min-w-0 break-all text-xs text-ink-muted">
              <span>Original input: </span>
              <span className="font-mono text-ink">{inputPreview}</span>
            </p>
          )}

          {humanSummary && <p className="text-sm font-medium text-ink">{humanSummary}</p>}

          {result.kind === 'LLPIN' && (
            <p className="text-xs text-ink-muted">
              Listed, state, year, and type are not applicable (not in an LLPIN).
            </p>
          )}
        </div>
      </div>

      <SegmentStrip result={result} className="mt-3" />

      {(hasDetailsContent || showMcaLink) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          {hasDetailsContent ? (
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={detailsId}
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <span>{toggleLabel}</span>
              <ChevronDownIcon
                className={`h-4 w-4 shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              />
            </button>
          ) : (
            <span />
          )}

          {showMcaLink && (
            <a
              href={MCA_MASTER_DATA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-surface-subtle hover:underline"
            >
              <span>Verify on MCA</span>
              <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}
        </div>
      )}

      {hasDetailsContent && isExpanded && (
        <div id={detailsId} className="mt-3 space-y-3 border-t border-border/70 pt-3">
          {result.issues.length > 0 && (
            <ul className="space-y-2" aria-label="Validation findings">
              {result.issues.map((issue, idx) => renderIssueItem(issue, idx))}
            </ul>
          )}

          {result.fields && (
            <div className="space-y-2">
              <dl className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-ink-muted">Listing status</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    <span className="font-mono">{result.fields.listing}</span> —{' '}
                    {result.fields.listingLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">State / ROC code</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    <span className="font-mono">{result.fields.state}</span>
                    {result.fields.stateName ? ` — ${result.fields.stateName}` : ' — Unknown'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Company type</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    <span className="font-mono">{result.fields.typeCode}</span>
                    {result.fields.typeLabel ? ` — ${result.fields.typeLabel}` : ' — Unrecognized'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Incorporation year</dt>
                  <dd className="mt-0.5 font-mono font-medium text-ink">{result.fields.year}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">NIC industry code (pos 2–6)</dt>
                  <dd className="mt-0.5 font-mono font-medium text-ink">{result.fields.nic}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">ROC registration no. (pos 16–21)</dt>
                  <dd className="mt-0.5 font-mono font-medium text-ink">{result.fields.regNo}</dd>
                </div>
              </dl>
              <p className="text-xs text-ink-muted">
                This is what the identifier encodes — verify current state, listing status, and
                active status on the MCA portal.
              </p>
            </div>
          )}

          {result.llpinFields && (
            <dl className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-ink-muted">Entity type</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  Limited Liability Partnership (LLP)
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Encoded segments</dt>
                <dd className="mt-0.5 font-mono font-medium text-ink">
                  {result.llpinFields.prefix}-{result.llpinFields.number}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-muted">Not encoded in LLPIN</dt>
                <dd className="mt-0.5 text-ink-muted">
                  Listing status, state, incorporation year, and company type are not part of an
                  LLPIN.
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </article>
  );
});
