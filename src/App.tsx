import { useMemo, useRef, useState } from 'react';
import { ExternalLinkIcon } from './components/Icons.tsx';
import { InputPanel } from './components/InputPanel.tsx';
import { ResultList } from './components/ResultList.tsx';
import { Summary } from './components/Summary.tsx';
import type { VerdictFilter } from './components/Summary.tsx';
import { getCurrentIstYear, parseIdentifiers } from './core/parse.ts';
import type { ParseOutcome } from './core/types.ts';
import {
  FORMAT_DISCLAIMER,
  MCA_MASTER_DATA_URL,
  MCA_PORTAL_URL,
} from './data/messages.ts';
import { downloadCsv, resultsToCsv } from './lib/csv.ts';

const EXAMPLE_INPUT = [
  'L17110MH1973PLC019786',
  'U62099DC2026PTC469498',
  'AAB-1234',
  'L17110MH1973PTC019786',
  'L17110MH2O23PLC019786',
].join('\n');

export function App() {
  const [rawInput, setRawInput] = useState<string>('');
  const [outcome, setOutcome] = useState<ParseOutcome | null>(null);
  const [lastCheckedInput, setLastCheckedInput] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<VerdictFilter>('all');
  const [showEmptyHint, setShowEmptyHint] = useState<boolean>(false);
  const [runId, setRunId] = useState<number>(0);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const currentIstYear = useMemo(() => getCurrentIstYear(), []);

  const isStale =
    outcome !== null && lastCheckedInput !== null && rawInput !== lastCheckedInput;

  const filteredResults = useMemo(() => {
    if (!outcome) {
      return [];
    }
    if (activeFilter === 'all') {
      return outcome.results;
    }
    return outcome.results.filter((result) => result.verdict === activeFilter);
  }, [outcome, activeFilter]);

  function runCheck(inputText: string) {
    if (inputText.trim().length === 0) {
      setOutcome(null);
      setLastCheckedInput(null);
      setActiveFilter('all');
      setShowEmptyHint(true);
      return;
    }

    const year = getCurrentIstYear();
    const parsed = parseIdentifiers(inputText, { year });

    if (parsed.results.length === 0) {
      setOutcome(null);
      setLastCheckedInput(null);
      setActiveFilter('all');
      setShowEmptyHint(true);
      return;
    }

    setOutcome(parsed);
    setLastCheckedInput(inputText);
    setActiveFilter('all');
    setShowEmptyHint(false);
    setRunId((prev) => prev + 1);

    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }

  function handleInputChange(nextValue: string) {
    setRawInput(nextValue);
    if (showEmptyHint && nextValue.trim().length > 0) {
      setShowEmptyHint(false);
    }
  }

  function handleCheck() {
    runCheck(rawInput);
  }

  function handleTryExamples() {
    setRawInput(EXAMPLE_INPUT);
    runCheck(EXAMPLE_INPUT);
  }

  function handleClear() {
    setRawInput('');
    setOutcome(null);
    setLastCheckedInput(null);
    setActiveFilter('all');
    setShowEmptyHint(false);
  }

  function handleExportCsv() {
    if (!outcome || outcome.results.length === 0) {
      return;
    }
    const csv = resultsToCsv(outcome.results);
    downloadCsv('cin-llpin-check-results.csv', csv);
  }

  const displayedYear = outcome?.checkedYear ?? currentIstYear;

  return (
    <div className="min-h-screen overflow-x-hidden bg-surface text-ink">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-4 sm:py-6">
        <header className="mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              CIN and LLPIN checker
            </h1>
            <span className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-muted">
              Format check only
            </span>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
            Paste one or more Indian company CINs or LLPINs to decode each segment and spot exact
            character errors.
          </p>
          <p className="mt-1 text-sm font-medium text-ink">
            Your numbers never leave your browser.
          </p>
        </header>

        <main className="flex-1 space-y-4">
          <InputPanel
            value={rawInput}
            onChange={handleInputChange}
            onCheck={handleCheck}
            onTryExamples={handleTryExamples}
            onClear={handleClear}
            isStale={isStale}
            showEmptyHint={showEmptyHint}
          />

          {outcome === null ? (
            <section
              aria-label="Identifier format overview"
              className="rounded-xl border border-border bg-surface-subtle p-4 sm:p-5"
            >
              <h2 className="text-sm font-semibold text-ink">
                What this checks
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Paste a single number or a bulk list from an invoice, contract, or spreadsheet — or
                select <strong className="font-semibold text-ink">Try examples</strong> above to see
                how segments and faults are highlighted.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    21-character CIN
                  </p>
                  <p className="mt-1 break-all font-mono text-sm font-semibold text-ink">
                    L 17110 MH 1973 PLC 019786
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Listing · NIC · State/ROC · Year · Type · Reg No
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    8-character LLPIN
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">
                    AAB - 1234
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    3-letter prefix and 4-digit serial (hyphens added if missing)
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <div ref={resultsRef} className="scroll-mt-4 space-y-4">
              <Summary
                outcome={outcome}
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                onExportCsv={handleExportCsv}
                isStale={isStale}
              />

              <ResultList
                results={filteredResults}
                totalCount={outcome.results.length}
                activeFilter={activeFilter}
                runId={runId}
                onResetFilter={() => setActiveFilter('all')}
              />
            </div>
          )}
        </main>

        <footer className="mt-10 border-t border-border pt-6 text-xs leading-relaxed text-ink-muted">
          <p>{FORMAT_DISCLAIMER}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <span>
              Checking incorporation years 1850–{displayedYear} (Asia/Kolkata IST).
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={MCA_MASTER_DATA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-medium text-primary hover:underline"
              >
                <span>MCA Master Data</span>
                <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
              </a>
              <a
                href={MCA_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-medium text-primary hover:underline"
              >
                <span>MCA Portal</span>
                <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
