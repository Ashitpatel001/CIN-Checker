import { useState } from 'react';
import type { Result } from '../core/types.ts';
import { NOTICES } from '../data/messages.ts';
import { ResultCard } from './ResultCard.tsx';
import type { VerdictFilter } from './Summary.tsx';

interface ResultListProps {
  results: readonly Result[];
  totalCount: number;
  activeFilter: VerdictFilter;
  runId: number;
  onResetFilter: () => void;
}

const PAGE_SIZE = 100;

interface PaginatedResultRowsProps {
  results: readonly Result[];
  runId: number;
}

function PaginatedResultRows({ results, runId }: PaginatedResultRowsProps) {
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const clampedVisibleCount = Math.min(visibleCount, results.length);
  const visibleResults = results.slice(0, clampedVisibleCount);
  const remainingCount = results.length - clampedVisibleCount;
  const nextBatchSize = Math.min(PAGE_SIZE, remainingCount);

  return (
    <div className="space-y-3">
      <div className="space-y-3">
        {visibleResults.map((result) => (
          <ResultCard key={`${runId}-${result.id}`} result={result} />
        ))}
      </div>

      {remainingCount > 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-center">
          <p className="text-sm text-ink-muted">
            {NOTICES.truncatedDisplay(clampedVisibleCount, results.length)}
          </p>
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle sm:w-auto"
          >
            Show {nextBatchSize.toLocaleString('en-US')} more (
            {remainingCount.toLocaleString('en-US')} remaining)
          </button>
        </div>
      )}
    </div>
  );
}

export function ResultList({
  results,
  totalCount,
  activeFilter,
  runId,
  onResetFilter,
}: ResultListProps) {
  if (totalCount === 0) {
    return null;
  }

  if (results.length === 0) {
    const filterLabel =
      activeFilter === 'valid'
        ? 'valid'
        : activeFilter === 'check'
          ? 'check'
          : activeFilter === 'invalid'
            ? 'invalid'
            : '';

    return (
      <div className="rounded-xl border border-border bg-surface-subtle p-6 text-center">
        <p className="text-sm font-medium text-ink">
          No {filterLabel} entries in this batch.
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          All {totalCount.toLocaleString('en-US')}{' '}
          {totalCount === 1 ? 'result is' : 'results are'} in other verdict categories.
        </p>
        <button
          type="button"
          onClick={onResetFilter}
          className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
        >
          Show all ({totalCount.toLocaleString('en-US')})
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Validation results">
      <PaginatedResultRows
        key={`${runId}-${activeFilter}`}
        results={results}
        runId={runId}
      />
    </section>
  );
}
