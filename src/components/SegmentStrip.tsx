import { Fragment, memo } from 'react';
import type { Issue, Result } from '../core/types.ts';

interface SegmentStripProps {
  result: Result;
  className?: string;
}

type SegmentStatus = 'normal' | 'warning' | 'error';

interface SegmentSpec {
  key: string;
  label: string;
  posLabel: string;
  value: string;
  start: number;
  end: number;
}

const CIN_SEGMENT_DEFS: readonly Omit<SegmentSpec, 'value'>[] = [
  { key: 'listing', label: 'Listing', posLabel: '1', start: 0, end: 1 },
  { key: 'nic', label: 'NIC', posLabel: '2–6', start: 1, end: 6 },
  { key: 'state', label: 'State', posLabel: '7–8', start: 6, end: 8 },
  { key: 'year', label: 'Year', posLabel: '9–12', start: 8, end: 12 },
  { key: 'type', label: 'Type', posLabel: '13–15', start: 12, end: 15 },
  { key: 'regno', label: 'Reg No', posLabel: '16–21', start: 15, end: 21 },
];

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function formatPositionRange(startOneBased: number, endOneBased: number): string {
  return startOneBased === endOneBased ? `${startOneBased}` : `${startOneBased}–${endOneBased}`;
}

function buildSegments(result: Result): { segments: SegmentSpec[]; hasHyphenSeparator: boolean } | null {
  if (result.kind === 'CIN' && result.normalized.length === 21) {
    return {
      hasHyphenSeparator: false,
      segments: CIN_SEGMENT_DEFS.map((def) => ({
        ...def,
        value: result.normalized.slice(def.start, def.end),
      })),
    };
  }

  if (result.kind === 'LLPIN') {
    if (result.llpinFields) {
      return {
        hasHyphenSeparator: true,
        segments: [
          {
            key: 'prefix',
            label: 'Prefix',
            posLabel: '1–3',
            value: result.llpinFields.prefix,
            start: 0,
            end: 3,
          },
          {
            key: 'serial',
            label: 'Serial',
            posLabel: '5–8',
            value: result.llpinFields.number,
            start: 4,
            end: 8,
          },
        ],
      };
    }

    const firstDash = result.normalized.indexOf('-');
    const lastDash = result.normalized.lastIndexOf('-');
    if (firstDash > 0 && firstDash === lastDash && firstDash < result.normalized.length - 1) {
      const prefix = result.normalized.slice(0, firstDash);
      const serial = result.normalized.slice(firstDash + 1);
      return {
        hasHyphenSeparator: true,
        segments: [
          {
            key: 'prefix',
            label: 'Prefix',
            posLabel: formatPositionRange(1, firstDash),
            value: prefix,
            start: 0,
            end: firstDash,
          },
          {
            key: 'serial',
            label: 'Serial',
            posLabel: formatPositionRange(firstDash + 2, result.normalized.length),
            value: serial,
            start: firstDash + 1,
            end: result.normalized.length,
          },
        ],
      };
    }
  }

  return null;
}

function getSegmentState(
  issues: readonly Issue[],
  start: number,
  end: number,
): { status: SegmentStatus; messages: string[] } {
  let status: SegmentStatus = 'normal';
  const messages: string[] = [];

  for (const issue of issues) {
    if (!issue.range) {
      continue;
    }
    const [rStart, rEnd] = issue.range;
    if (!rangesOverlap(start, end, rStart, rEnd)) {
      continue;
    }
    if (issue.severity === 'error') {
      status = 'error';
      messages.push(issue.message);
    } else if (issue.severity === 'warning') {
      if (status !== 'error') {
        status = 'warning';
      }
      messages.push(issue.message);
    }
  }

  return { status, messages };
}

function getSegmentStyle(status: SegmentStatus): {
  container: string;
  value: string;
  caption: string;
  markerText: string | null;
  markerStyle: string;
} {
  switch (status) {
    case 'error':
      return {
        container: 'border-invalid bg-invalid-bg text-invalid',
        value: 'text-invalid',
        caption: 'text-invalid',
        markerText: '!',
        markerStyle: 'bg-invalid text-white',
      };
    case 'warning':
      return {
        container: 'border-check bg-check-bg text-check',
        value: 'text-check',
        caption: 'text-check',
        markerText: '?',
        markerStyle: 'bg-check text-white',
      };
    case 'normal':
      return {
        container: 'border-border bg-surface-subtle text-ink',
        value: 'text-ink',
        caption: 'text-ink-muted',
        markerText: null,
        markerStyle: '',
      };
  }
}

export const SegmentStrip = memo(function SegmentStrip({
  result,
  className = '',
}: SegmentStripProps) {
  const built = buildSegments(result);
  if (!built) {
    return null;
  }

  const { segments, hasHyphenSeparator } = built;

  return (
    <div
      className={`min-w-0 max-w-full flex flex-wrap items-stretch gap-1.5 ${className}`.trim()}
      role="group"
      aria-label={`${result.kind} segment breakdown`}
    >
      {segments.map((seg, index) => {
        const { status, messages } = getSegmentState(result.issues, seg.start, seg.end);
        const styles = getSegmentStyle(status);
        const statusWord = status === 'error' ? ', error' : status === 'warning' ? ', check' : '';
        const ariaLabel = `${seg.label}, position ${seg.posLabel}, value ${seg.value}${statusWord}`;
        const tooltip =
          messages.length > 0
            ? `${seg.label} (pos ${seg.posLabel}): ${messages.join(' ')}`
            : `${seg.label} (pos ${seg.posLabel})`;

        return (
          <Fragment key={seg.key}>
            {hasHyphenSeparator && index > 0 && (
              <span
                className="self-center px-0.5 font-mono text-sm font-semibold text-ink-muted select-none"
                aria-hidden="true"
              >
                -
              </span>
            )}
            <div
              className={`relative min-w-0 rounded-md border px-2 py-1.5 transition-colors ${styles.container}`}
              aria-label={ariaLabel}
              title={tooltip}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`font-mono text-sm font-semibold tracking-wider ${styles.value}`}>
                  {seg.value}
                </span>
                {styles.markerText !== null && (
                  <span
                    className={`inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full font-sans text-xs font-bold leading-none ${styles.markerStyle}`}
                    aria-hidden="true"
                  >
                    {styles.markerText}
                  </span>
                )}
              </div>
              <div className={`mt-1 flex items-baseline gap-1 text-xs leading-tight ${styles.caption}`}>
                <span className="font-medium">{seg.label}</span>
                <span className="font-mono text-xs opacity-85">({seg.posLabel})</span>
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
});
