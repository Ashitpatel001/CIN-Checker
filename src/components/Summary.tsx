import type { ParseOutcome, Verdict } from '../core/types.ts';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  DownloadIcon,
  InfoIcon,
  XCircleIcon,
} from './Icons.tsx';

export type VerdictFilter = 'all' | Verdict;

interface SummaryProps {
  outcome: ParseOutcome;
  activeFilter: VerdictFilter;
  onFilterChange: (filter: VerdictFilter) => void;
  onExportCsv: () => void;
  isStale: boolean;
}

export function Summary({
  outcome,
  activeFilter,
  onFilterChange,
  onExportCsv,
  isStale,
}: SummaryProps) {
  const { results, notices, capped } = outcome;

  let validCount = 0;
  let checkCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;

  for (const r of results) {
    if (r.verdict === 'valid') {
      validCount++;
    } else if (r.verdict === 'check') {
      checkCount++;
    } else {
      invalidCount++;
    }
    if (r.duplicateOfId !== undefined) {
      duplicateCount++;
    }
  }

  const totalCount = results.length;
  const allValid = totalCount > 0 && checkCount === 0 && invalidCount === 0;

  const filterOptions: readonly {
    key: VerdictFilter;
    label: string;
    count: number;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      key: 'all',
      label: 'All',
      count: totalCount,
      activeClass: 'border-ink bg-ink text-white',
      inactiveClass: 'border-border bg-surface text-ink hover:bg-surface-subtle',
    },
    {
      key: 'valid',
      label: 'Valid',
      count: validCount,
      activeClass: 'border-valid bg-valid text-white',
      inactiveClass: 'border-border bg-surface text-valid hover:bg-valid-bg',
    },
    {
      key: 'check',
      label: 'Check',
      count: checkCount,
      activeClass: 'border-check bg-check text-white',
      inactiveClass: 'border-border bg-surface text-check hover:bg-check-bg',
    },
    {
      key: 'invalid',
      label: 'Invalid',
      count: invalidCount,
      activeClass: 'border-invalid bg-invalid text-white',
      inactiveClass: 'border-border bg-surface text-invalid hover:bg-invalid-bg',
    },
  ];

  const exportLabel =
    activeFilter === 'all'
      ? `Export CSV (${totalCount.toLocaleString('en-US')})`
      : `Export all CSV (${totalCount.toLocaleString('en-US')})`;

  return (
    <section aria-label="Results summary" className="space-y-3">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter results by verdict">
          {filterOptions.map((option) => {
            const isActive = activeFilter === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(option.key)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? option.activeClass : option.inactiveClass
                }`}
              >
                {option.key === 'valid' && <CheckCircleIcon className="h-4 w-4 shrink-0" />}
                {option.key === 'check' && <AlertTriangleIcon className="h-4 w-4 shrink-0" />}
                {option.key === 'invalid' && <XCircleIcon className="h-4 w-4 shrink-0" />}
                <span>{option.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-xs ${
                    isActive ? 'bg-white/20 text-white' : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {option.count.toLocaleString('en-US')}
                </span>
              </button>
            );
          })}

          {duplicateCount > 0 && (
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-check-border bg-check-bg px-2.5 py-1 text-xs font-medium text-check">
              <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {duplicateCount.toLocaleString('en-US')}{' '}
                {duplicateCount === 1 ? 'duplicate' : 'duplicates'}
              </span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          disabled={totalCount === 0}
          className="inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
        >
          <DownloadIcon className="h-4 w-4 shrink-0" />
          <span>{exportLabel}</span>
        </button>
      </div>

      <div aria-live="polite" className="space-y-2">
        <p className="sr-only">
          {`Checked ${totalCount} ${totalCount === 1 ? 'entry' : 'entries'}: ${validCount} valid, ${checkCount} to check, ${invalidCount} invalid.${
            duplicateCount > 0 ? ` ${duplicateCount} duplicates found.` : ''
          }`}
        </p>

        {allValid && !isStale && (
          <div className="flex items-start gap-2.5 rounded-lg border border-valid-border bg-valid-bg px-3.5 py-2.5 text-sm text-valid">
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {validCount === 1
                ? '1 number passes the format check. Remember to verify live company status on MCA before relying on it.'
                : `All ${validCount.toLocaleString('en-US')} numbers pass the format check. Remember to verify live company status on MCA before relying on them.`}
            </span>
          </div>
        )}

        {notices.map((notice, idx) => {
          const isCapNotice = capped && notice.includes('Processed the first');
          return (
            <div
              key={`${idx}-${notice}`}
              className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
                isCapNotice
                  ? 'border-check-border bg-check-bg text-check'
                  : 'border-border bg-surface-subtle text-ink-muted'
              }`}
            >
              {isCapNotice ? (
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              )}
              <span>{notice}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
