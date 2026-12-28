import {
  NOTICES,
  duplicateMessage,
  hyphenAddedMessage,
  lengthMessage,
  notCinOrLlpinMessage,
  unknownInputMessage,
  uppercasedMessage,
  whitespaceRemovedMessage,
} from '../data/messages.ts';
import { validateCin } from './cin.ts';
import { classifyEntry } from './classify.ts';
import { validateLlpin } from './llpin.ts';
import { normalizeEntry } from './normalize.ts';
import { DEFAULT_MAX_ENTRIES, splitInput } from './split.ts';
import type {
  Issue,
  OtherKind,
  ParseOptions,
  ParseOutcome,
  Result,
  ResultKind,
  Verdict,
} from './types.ts';

/**
 * Resolve the calendar year in IST (Asia/Kolkata) so incorporation-year
 * checks roll over cleanly at midnight IST on 1 January.
 */
export function getCurrentIstYear(now: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).format(now);
  return Number.parseInt(formatted, 10);
}

function computeVerdict(issues: readonly Issue[]): Verdict {
  if (issues.some((issue) => issue.severity === 'error')) {
    return 'invalid';
  }
  if (issues.some((issue) => issue.severity === 'warning')) {
    return 'check';
  }
  return 'valid';
}

/**
 * Parse, normalize, classify, validate, and cross-check a batch of
 * pasted CINs and LLPINs without any React or browser dependencies.
 */
export function parseIdentifiers(
  rawText: string,
  options: ParseOptions = {},
): ParseOutcome {
  const checkedYear =
    options.year !== undefined && Number.isFinite(options.year)
      ? Math.trunc(options.year)
      : getCurrentIstYear();

  const maxEntries =
    options.maxEntries !== undefined && Number.isFinite(options.maxEntries)
      ? Math.max(0, Math.floor(options.maxEntries))
      : DEFAULT_MAX_ENTRIES;

  const split = splitInput(rawText, maxEntries);
  const notices: string[] = [];

  if (split.didSplitOnSeparators) {
    notices.push(NOTICES.splitOnSeparators);
  }
  if (split.capped) {
    notices.push(NOTICES.cappedAtLimit(maxEntries, split.totalFound));
  }

  const seenByNormalized = new Map<string, number>();
  const results: Result[] = [];

  for (let index = 0; index < split.items.length; index += 1) {
    const rawItem = split.items[index] ?? '';
    const id = index + 1;
    const norm = normalizeEntry(rawItem);
    const classification = classifyEntry(norm.normalized);

    let kind: ResultKind;
    let otherKind: OtherKind | undefined;
    const issues: Issue[] = [];
    let fields: Result['fields'];
    let llpinFields: Result['llpinFields'];

    switch (classification.kind) {
      case 'CIN': {
        kind = 'CIN';
        const validated = validateCin(norm.normalized, checkedYear);
        issues.push(...validated.issues);
        fields = validated.fields;
        break;
      }
      case 'LLPIN': {
        kind = 'LLPIN';
        const validated = validateLlpin(norm.normalized);
        issues.push(...validated.issues);
        llpinFields = validated.llpinFields;
        break;
      }
      case 'OTHER': {
        kind = 'OTHER';
        otherKind = classification.otherKind;
        issues.push({
          code: 'NOT_CIN_OR_LLPIN',
          severity: 'error',
          message: notCinOrLlpinMessage(classification.otherKind),
          range: [0, norm.normalized.length],
        });
        break;
      }
      case 'CIN_WRONG_LENGTH': {
        kind = 'CIN';
        issues.push({
          code: 'LENGTH',
          severity: 'error',
          message: lengthMessage(norm.normalized.length, 'CIN'),
          range: [0, norm.normalized.length],
        });
        break;
      }
      case 'LLPIN_MALFORMED': {
        kind = 'LLPIN';
        const validated = validateLlpin(norm.normalized);
        issues.push(...validated.issues);
        break;
      }
      case 'UNKNOWN': {
        kind = 'UNKNOWN';
        issues.push({
          code: 'UNKNOWN_INPUT',
          severity: 'error',
          message: unknownInputMessage(norm.normalized),
          range: [0, norm.normalized.length],
        });
        break;
      }
    }

    let duplicateOfId: number | undefined;
    const firstId = seenByNormalized.get(norm.normalized);
    if (firstId !== undefined) {
      duplicateOfId = firstId;
      issues.push({
        code: 'DUPLICATE',
        severity: 'warning',
        message: duplicateMessage(firstId),
      });
    } else {
      seenByNormalized.set(norm.normalized, id);
    }

    if (kind === 'CIN' || kind === 'LLPIN') {
      if (norm.whitespaceRemoved) {
        issues.push({
          code: 'WHITESPACE_REMOVED',
          severity: 'info',
          message: whitespaceRemovedMessage(),
        });
      }
      if (norm.uppercased) {
        issues.push({
          code: 'UPPERCASED',
          severity: 'info',
          message: uppercasedMessage(),
        });
      }
      if (norm.hyphenAdded) {
        issues.push({
          code: 'HYPHEN_ADDED',
          severity: 'info',
          message: hyphenAddedMessage(),
        });
      }
    }

    const verdict = computeVerdict(issues);

    const result: Result = {
      id,
      input: rawItem,
      normalized: norm.normalized,
      kind,
      verdict,
      issues,
      ...(otherKind !== undefined ? { otherKind } : {}),
      ...(fields !== undefined ? { fields } : {}),
      ...(llpinFields !== undefined ? { llpinFields } : {}),
      ...(duplicateOfId !== undefined ? { duplicateOfId } : {}),
    };

    results.push(result);
  }

  return {
    results,
    notices,
    checkedYear,
    totalFound: split.totalFound,
    capped: split.capped,
  };
}
