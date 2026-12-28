export interface NormalizeResult {
  normalized: string;
  whitespaceRemoved: boolean;
  uppercased: boolean;
  hyphenAdded: boolean;
}

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const DASH_RE = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const LIST_NUMBERING_RE = /^(?:\d+[.)]|[•\-*])\s+(?=[A-Za-z0-9"'“‘])/;
const LLPIN_SPACE_RE = /^[A-Za-z]{3}\s+\d{4}$/;
const LLPIN_COMPACT_RE = /^[A-Za-z]{3}\d{4}$/;

/**
 * Strip invisible zero-width and directional formatting characters.
 */
export function stripInvisibleChars(value: string): string {
  return value.replace(ZERO_WIDTH_RE, '');
}

/**
 * Unify Unicode dash/minus variants to ASCII hyphen-minus (-).
 */
export function unifyDashes(value: string): string {
  return value.replace(DASH_RE, '-');
}

/**
 * Strip symmetric or surrounding wrapping quotation marks around an entry.
 */
export function stripWrappingQuotes(value: string): string {
  let current = value.trim();
  while (current.length >= 2) {
    const first = current[0];
    const last = current[current.length - 1];
    const isDoublePair =
      (first === '"' || first === '“') && (last === '"' || last === '”');
    const isSinglePair =
      (first === "'" || first === '‘') && (last === "'" || last === '’');

    if (isDoublePair || isSinglePair) {
      current = current.slice(1, -1).trim();
    } else {
      break;
    }
  }
  return current;
}

/**
 * Normalize a single pasted identifier without losing track of what was altered.
 */
export function normalizeEntry(rawItem: string): NormalizeResult {
  let value = rawItem.normalize('NFKC');
  value = stripInvisibleChars(value);
  value = value.trim();
  value = stripWrappingQuotes(value);
  value = unifyDashes(value);

  // Strip leading list markers (e.g. "1. ", "1) ", "- ", "• ") only before alphanumeric/quoted content
  // so expressions like "=1+1" or "-1+1" remain untouched.
  const withoutListPrefix = value.replace(LIST_NUMBERING_RE, '');
  if (withoutListPrefix !== value) {
    value = stripWrappingQuotes(withoutListPrefix);
  }

  let whitespaceRemoved = false;
  let hyphenAdded = false;

  if (LLPIN_SPACE_RE.test(value)) {
    value = value.replace(/\s+/, '-');
    hyphenAdded = true;
  } else if (LLPIN_COMPACT_RE.test(value)) {
    value = `${value.slice(0, 3)}-${value.slice(3)}`;
    hyphenAdded = true;
  } else if (/\s/.test(value)) {
    value = value.replace(/\s+/g, '');
    whitespaceRemoved = true;
    if (LLPIN_COMPACT_RE.test(value)) {
      value = `${value.slice(0, 3)}-${value.slice(3)}`;
      hyphenAdded = true;
    }
  }

  let uppercased = false;
  if (/[a-z]/.test(value)) {
    value = value.replace(/[a-z]/g, (ch) => ch.toUpperCase());
    uppercased = true;
  }

  return {
    normalized: value,
    whitespaceRemoved,
    uppercased,
    hyphenAdded,
  };
}
