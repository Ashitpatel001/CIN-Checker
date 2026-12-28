# Architecture & Design Decisions

This document records the core product, validation, security, regulatory, and UX decisions for **CIN and LLPIN Checker**, building upon and iterating beyond the baseline specification in [IMPLEMENTATION.md](../IMPLEMENTATION.md).

---

## 1. Baseline Specification Decisions (D1–D7)

| ID | Decision | Rationale | Rejected Alternative | Status |
|---|---|---|---|---|
| **D1** | Accept compact LLPIN `AAB1234`, normalize to `AAB-1234`, and record `HYPHEN_ADDED` | User intent is unambiguous; copy-paste from PDFs or spreadsheets often drops the hyphen. | Rejecting unhyphenated LLPINs | Implemented |
| **D2** | Strip internal whitespace, show both original input and cleaned `normalized` value, and emit `WHITESPACE_REMOVED` | Copy-paste from tables/PDFs injects spaces; silent mutation destroys auditability. | Rejecting spaced inputs or mutating silently | Implemented |
| **D3** | Treat unrecognized 3-letter CIN type codes as **Check** (`UNRECOGNIZED_TYPE_CODE`, "verify on MCA") | No official exhaustive MCA master list of 3-letter company type codes is published. | Marking unknown 3-letter codes as Invalid | Implemented (restricted to `[A-Z]{3}`; digits like `PL1` remain Invalid) |
| **D4** | Validate on explicit **Check numbers** button press (plus `Ctrl/Cmd+Enter`), never live-on-keystroke | Prevents noisy error walls while pasting or editing partial identifiers. | Live validation on every keystroke | Implemented (with calm stale banner when edited after checking) |
| **D5** | Split on newlines, commas, semicolons, tabs; split space-separated tokens only when every token is a complete CIN or LLPIN | Handles spreadsheet rows and comma-separated lists without breaking spaced single CINs (`U62099 DC2026 PTC469498`) or LLPINs (`AAB 1234`). | Splitting unconditionally on spaces or refusing comma lists | Implemented with separator-split notice |
| **D6** | Three-state verdict model: **Valid**, **Check**, **Invalid** | Distinguishes structural invalidity from unusual-but-plausible combinations (e.g. `OPC` before 2013, `L` + `PTC`, 2026 ROC with pre-2026 year, duplicates). | Binary Valid / Invalid | Implemented |
| **D7** | Pure client-side parser (`core/`), zero runtime network calls | Deterministic, zero running cost, sensitive vendor/client lists never leave the browser. | Backend or live MCA API scraping at runtime | Implemented |

---

## 2. Iterative Engineering, Security & Regulatory Decisions (D8–D16)

### D8. Pinpoint Homoglyph & Segment Diagnostics for Malformed Hyphenated LLPINs
- **Context:** In the baseline `classify.ts` pattern (`^[A-Z]{1,6}-?\d{1,6}$`), an LLPIN with an `O`/`0` or `I`/`1` typo such as `AAB-123O` or `1AB-1234` would fall through to `UNKNOWN_INPUT` instead of `LLPIN_FORMAT`, losing segment-level error highlighting.
- **Decision:** In [classify.ts](../src/core/classify.ts), recognize hyphenated alphanumeric candidates (`^[A-Z0-9]{1,6}-[A-Z0-9]{1,6}$` where the prefix has at least one letter and the serial has at least one digit) as `LLPIN_MALFORMED`. In [llpin.ts](../src/core/llpin.ts) and [messages.ts](../src/data/messages.ts), compute the exact failing range (`[0, dashIndex]` or `[dashIndex + 1, length]`) and emit `O`/`0` and `I`/`1` hints.
- **Guardrail:** Non-LLPIN hyphenated strings like `FOO-BAR` (no digits in serial) or `123-4567` (no letters in prefix) remain `UNKNOWN_INPUT` to avoid false positives.
- **Trade-off:** Slightly more classification logic, reversible in one helper function.

### D9. Prototype-Pollution-Safe Lookups Throughout Core & Data
- **Context:** User-pasted lists can contain arbitrary strings (`__proto__`, `constructor`, `toString`, `hasOwnProperty`) that collide with `Object.prototype` keys when using `obj[key]` or `key in obj`.
- **Decision:**
  - Use `Object.hasOwn(RECORD, key)` in [stateCodes.ts](../src/data/stateCodes.ts) and [companyTypes.ts](../src/data/companyTypes.ts).
  - Use `Map<string, number>` in [parse.ts](../src/core/parse.ts) for batch duplicate tracking.
- **Verification:** Dedicated prototype-key tests in [parse.test.ts](../tests/parse.test.ts) pass cleanly.

### D10. OWASP CSV / Formula Injection Neutralization in Browser Exports
- **Context:** Exporting unvalidated user input directly to `.csv` enables CSV/Formula Injection (CWE-1236) when opened in Microsoft Excel, LibreOffice Calc, or Google Sheets (e.g., `=1+1`, `+cmd|...`, `-1+1`, `@SUM(...)`).
- **Decision:** In [csv.ts](../src/lib/csv.ts), `sanitizeCsvCell()` prefixes a neutralizing single quote (`'`) whenever a cell begins with `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, their fullwidth Unicode variants (`＝`, `＋`, `－`, `＠`), or leading whitespace followed by any formula trigger, then applies strict RFC 4180 quoting/escaping. Browser downloads prepend a UTF-8 BOM (`\uFEFF`) for reliable Excel UTF-8 decoding.
- **Rejected:** Shipping a heavy `.xlsx` workbook library (`SheetJS`/etc.), which violates the minimal-dependency architecture.
- **Residual Risk:** If a user opens the CSV in Excel, edits a neutralized cell, removes the leading `'`, and saves it back, Excel may evaluate it. We keep the `Input` column sanitized and recommend treating CSVs as read-only exports.

### D11. Injected `Asia/Kolkata` (IST) Calendar Year & Pure `core/` Isolation
- **Context:** A company incorporated on 1 January IST would appear "in the future" for 5.5 hours if validated against UTC or a browser in an earlier timezone, or if rules read `new Date()` internally.
- **Decision:** `src/core/` imports nothing from React or DOM/browser APIs. `parseIdentifiers(rawText, { year })` accepts an explicit `year` parameter; when omitted, [parse.ts](../src/core/parse.ts) resolves the current year using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric' })`.
- **Verification:** Tested across the exact UTC-to-IST year boundary (`2026-12-31T18:29:59.999Z` -> `2026` vs `2026-12-31T18:30:00.000Z` -> `2027`).

### D12. Explicit Source Provenance & Confidence Ratings for Disputed / New Codes
- **Context:** MCA restructured high-load ROC offices in February 2026 (PIB PRID 2210213), introducing `DC`, `UW`, `MR`, `ME`, and `WR`. Meanwhile, secondary guides disagree on `FLC`, `GAP`, and `GAT`.
- **Decision:** Every entry in [stateCodes.ts](../src/data/stateCodes.ts) and [companyTypes.ts](../src/data/companyTypes.ts) carries `source`, `confidence`, and `checkedOn`.
  - `DC` and `UW` have `confidence: 'high'` (corroborated by real third-party CINs `U62099DC2026PTC469498` and `U62099UW2026PTC252762`).
  - `MR`, `ME`, and `WR` are included with `confidence: 'medium'` and explicit notes that real MCA CIN samples are still pending confirmation.
  - `FLC`, `GAP`, and `GAT` carry `sourcesDiffer: true` and emit an informational `SOURCES_DIFFER` note without marking valid numbers invalid.

### D13. Keeping Unknown State Codes `Invalid` (Reversible Trade-off)
- **Context:** Section 3 highlights an open trade-off: unknown 3-letter type codes yield **Check** (`D3`), whereas unknown 2-letter state codes yield **Invalid** (`STATE_UNKNOWN`).
- **Decision:** Keep unknown state codes **Invalid** so clear typos like `XX` or `ZZ` are rejected unambiguously, while writing the diagnostic message (`stateUnknownMessage`) honestly ("not in our state or ROC code list... verify on the MCA Master Data portal if it is a newly introduced ROC code").
- **Reversibility:** Switching `STATE_UNKNOWN` to a warning (`Check`) is a one-line severity change in [cin.ts](../src/core/cin.ts).

### D14. Regulatory Accuracy & Non-Existence Boundaries
- **Context:** A syntactically valid CIN/LLPIN does not prove the entity exists, is active, has not converted/shifted states, or is compliant under the Companies Act, 2013 / LLP Act, 2008.
- **Decision:**
  - Persistent `FORMAT_DISCLAIMER` in the footer alongside direct links to the official MCA Master Data (`MDS.html`) and MCA Portal.
  - Explicit note inside expanded CIN cards: *"This is what the identifier encodes — verify current state, listing status, and active status on the MCA portal."*
  - Explicit note inside expanded LLPIN cards: *"Listing status, state, incorporation year, and company type are not part of an LLPIN."* (Section 7.3).
  - Never display NIC industry descriptions from unofficial lookup guesses (Section 7.2: "5 digits, no description shown").

### D15. Linear-Time Input Handling, Pagination & XSS Prevention
- **Context:** Pasting 10,000+ entries, 10,000-character gibberish lines, or HTML/script payloads (`<img src=x onerror=alert(1)>`) can freeze tabs or trigger XSS.
- **Decision:**
  - `splitInput()` uses linear string splitting (`O(N)`) with zero backtracking regexes and caps processing at `10,000` entries with a clear notice (`B11`).
  - `ResultList` paginates rendered DOM cards at `100` rows per page with a **Show more** control while `Export CSV` exports all processed rows.
  - `ResultCard` truncates normalized display at 80 chars and original input previews at 96 chars, rendering strictly via React text nodes (no `dangerouslySetInnerHTML`).

### D16. Repository Documentation Alignment
- **Decision:** Keep [IMPLEMENTATION.md](../IMPLEMENTATION.md) at the repository root (preserving existing references) while placing this decisions log at `docs/DECISIONS.md` and mirroring the specification at `docs/IMPLEMENTATION.md` to satisfy the Section 8 directory layout.
