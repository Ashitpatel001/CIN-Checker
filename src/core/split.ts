import {
  stripInvisibleChars,
  stripWrappingQuotes,
  unifyDashes,
} from './normalize.ts';

export const DEFAULT_MAX_ENTRIES = 10_000;

export interface SplitResult {
  items: string[];
  totalFound: number;
  capped: boolean;
  didSplitOnSeparators: boolean;
}

const COMPLETE_LLPIN_TOKEN_RE = /^[A-Z]{3}-?\d{4}$/;

/**
 * Checks whether a single whitespace-delimited token normalizes to a complete
 * 21-char CIN or complete 7/8-char LLPIN, per Decision D5 refinement.
 */
function isCompleteIdentifierToken(token: string): boolean {
  let cleaned = token.normalize('NFKC');
  cleaned = stripInvisibleChars(cleaned);
  cleaned = stripWrappingQuotes(cleaned);
  cleaned = unifyDashes(cleaned);
  cleaned = cleaned.replace(/[a-z]/g, (ch) => ch.toUpperCase());

  return cleaned.length === 21 || COMPLETE_LLPIN_TOKEN_RE.test(cleaned);
}

/**
 * Split raw pasted text into candidate entries in linear time without ReDoS risk.
 * Splits unconditionally on newlines, commas, semicolons, and tabs.
 * Splits on spaces only when every whitespace-delimited token in the segment is
 * a complete CIN or LLPIN.
 */
export function splitInput(
  rawText: string,
  maxEntries: number = DEFAULT_MAX_ENTRIES,
): SplitResult {
  const limit = Math.max(0, Math.floor(maxEntries));
  const items: string[] = [];
  let totalFound = 0;
  let splitOnNonNewlineSeparator = false;
  let splitOnSpace = false;

  if (rawText.length === 0) {
    return {
      items,
      totalFound: 0,
      capped: false,
      didSplitOnSeparators: false,
    };
  }

  const lines = rawText.split(/\r\n|\r|\n/);

  for (const line of lines) {
    const rawSegments = line.split(/[,;\t]/);
    const nonBlankSegments: string[] = [];

    for (const segment of rawSegments) {
      if (stripInvisibleChars(segment).trim().length > 0) {
        nonBlankSegments.push(segment);
      }
    }

    if (nonBlankSegments.length >= 2) {
      splitOnNonNewlineSeparator = true;
    }

    for (const segment of nonBlankSegments) {
      const trimmed = segment.trim();

      if (/\s/.test(trimmed)) {
        const tokens = trimmed.split(/\s+/);
        if (tokens.length >= 2 && tokens.every(isCompleteIdentifierToken)) {
          splitOnSpace = true;
          for (const token of tokens) {
            totalFound += 1;
            if (items.length < limit) {
              items.push(token);
            }
          }
          continue;
        }
      }

      totalFound += 1;
      if (items.length < limit) {
        items.push(trimmed);
      }
    }
  }

  return {
    items,
    totalFound,
    capped: totalFound > limit,
    didSplitOnSeparators: splitOnNonNewlineSeparator || splitOnSpace,
  };
}
