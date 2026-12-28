import { useId } from 'react';
import type { KeyboardEvent } from 'react';
import { NOTICES } from '../data/messages.ts';
import { InfoIcon } from './Icons.tsx';

interface InputPanelProps {
  value: string;
  onChange: (nextValue: string) => void;
  onCheck: () => void;
  onTryExamples: () => void;
  onClear: () => void;
  isStale: boolean;
  showEmptyHint: boolean;
}

function countNonEmptyLines(text: string): number {
  if (text.trim().length === 0) {
    return 0;
  }
  let count = 0;
  let inNonEmptyLine = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    if (ch === 10 || ch === 13) {
      if (inNonEmptyLine) {
        count++;
        inNonEmptyLine = false;
      }
    } else if (ch !== 32 && ch !== 9) {
      inNonEmptyLine = true;
    }
  }
  if (inNonEmptyLine) {
    count++;
  }
  return count;
}

export function InputPanel({
  value,
  onChange,
  onCheck,
  onTryExamples,
  onClear,
  isStale,
  showEmptyHint,
}: InputPanelProps) {
  const textareaId = useId();
  const hintId = useId();

  const nonEmptyLines = countNonEmptyLines(value);
  const hasInput = value.length > 0;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      onCheck();
    }
  }

  return (
    <section
      aria-labelledby={textareaId}
      className="rounded-xl border border-border bg-surface p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={textareaId} className="text-sm font-semibold text-ink">
          Paste CINs or LLPINs
        </label>
        {nonEmptyLines > 0 && (
          <span className="text-xs font-medium text-ink">
            {nonEmptyLines.toLocaleString('en-US')}{' '}
            {nonEmptyLines === 1 ? 'line entered' : 'lines entered'}
          </span>
        )}
      </div>

      <div className="mt-2">
        <textarea
          id={textareaId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={4}
          spellCheck={false}
          autoCapitalize="characters"
          autoComplete="off"
          aria-describedby={hintId}
          placeholder={`L17110MH1973PLC019786\nU62099DC2026PTC469498\nAAB-1234`}
          className="block w-full min-w-0 resize-y rounded-lg border border-border bg-surface-subtle px-3 py-2.5 font-mono text-sm leading-relaxed text-ink placeholder:text-ink-muted/60 focus:border-primary focus:bg-surface"
        />
      </div>

      <div id={hintId} className="mt-2 text-xs text-ink-muted">
        One per line, or separated by commas, semicolons, tabs, or spaces.
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onCheck}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover sm:w-auto"
        >
          Check numbers
        </button>

        <div className="flex flex-1 flex-wrap items-center gap-2.5 sm:flex-initial">
          <button
            type="button"
            onClick={onTryExamples}
            className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle sm:flex-initial"
          >
            Try examples
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!hasInput}
            className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial"
          >
            Clear
          </button>
        </div>
      </div>

      {isStale && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg border border-check-border bg-check-bg px-3.5 py-2.5 text-sm font-medium text-check"
        >
          <InfoIcon className="h-4 w-4 shrink-0" />
          <span>{NOTICES.staleInput}</span>
        </div>
      )}

      {showEmptyHint && !isStale && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink"
        >
          <InfoIcon className="h-4 w-4 shrink-0 text-primary" />
          <span>{NOTICES.emptyInput}</span>
        </div>
      )}
    </section>
  );
}
