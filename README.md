# CIN and LLPIN Checker

A fast, client-side validator and segment decoder for Indian **Corporate Identification Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)**.

> **Format check only - not legal advice and not an MCA registry lookup.**  
> A valid format does not prove that a company or LLP exists, is active, has not shifted states, or is compliant. Always verify live entity records on the official [MCA Master Data portal](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html).

---

## Features

- **Bulk paste & smart splitting:** Accepts single entries or thousands of lines separated by newlines, commas, semicolons, tabs, or spaces (when each space-delimited token is a complete CIN or LLPIN).
- **Transparent normalization:** Strips zero-width/invisible characters, applies Unicode NFKC normalization, strips list markers (`1. `, `- `, `• `) and wrapping quotes, unifies Unicode dashes, removes internal whitespace, uppercases letters, and adds missing LLPIN hyphens (`AAB1234` → `AAB-1234`) while displaying both original and cleaned values.
- **Segment strip visualization:** Breaks every 21-character CIN into its 6 official segments (`Listing`, `NIC`, `State`, `Year`, `Type`, `Reg No`) and LLPINs into `Prefix` + `Serial`, highlighting every faulty or suspicious segment directly in place.
- **Collects every fault:** Reports all segment and cross-segment issues simultaneously rather than stopping at the first error, with actionable `O`/`0` and `I`/`1` typo hints.
- **Three-verdict clarity:** Separates **Valid**, **Check** (unusual but plausible, e.g., `OPC` before 2013, `L` + private type, 2026 ROC code with pre-2026 year, unrecognized 3-letter type code, `000000` serial, or duplicate), and **Invalid**.
- **Look-alike recognition:** Identifies `FCRN`, `PAN`, `GSTIN`, and `DIN` inputs and explains why they are not CINs or LLPINs.
- **OWASP-safe CSV export:** Exports all processed rows with RFC 4180 quoting and OWASP formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, and fullwidth equivalents).
- **100% browser-local & accessible:** Zero backend, zero runtime network calls, works at `360px` mobile width, keyboard-accessible, `aria-live` status updates, and `100`-row DOM pagination (capped safely at `10,000` entries).

---

## End-to-End Trace: One Number from Paste to Result

Tracing `l85110ka1981plc013115` (lowercase CIN) through the pipeline:

1. **Input (`InputPanel`):** User pastes `l85110ka1981plc013115` and presses **Check numbers** (or `Ctrl/Cmd+Enter`). `App.tsx` injects the current `Asia/Kolkata` (IST) calendar year via `getCurrentIstYear()`.
2. **Split (`src/core/split.ts`):** `splitInput()` separates lines/delimiters (`\n`, `,`, `;`, `\t`, and complete space-separated tokens), dropping blanks and capping at `10,000` items.
3. **Normalize (`src/core/normalize.ts`):** `normalizeEntry()` applies Unicode NFKC, strips zero-width characters/quotes/list markers, unifies dashes, uppercases to `L85110KA1981PLC013115`, and records `uppercased = true`.
4. **Classify (`src/core/classify.ts`):** `classifyEntry()` checks classification rules in order and matches length `21` → `CIN`.
5. **Validate (`src/core/cin.ts`):** `validateCin()` slices the 6 segments and checks each against `src/data/stateCodes.ts`, `src/data/companyTypes.ts`, and the injected IST year:
   - `[0, 1)` `L` → Listed (`LISTING_INVALID` not triggered)
   - `[1, 6)` `85110` → 5 digits (`NIC_NOT_DIGITS` not triggered; NIC description intentionally omitted)
   - `[6, 8)` `KA` → Karnataka (`ROC Bangalore`)
   - `[8, 12)` `1981` → 4 digits in `1850..currentYear`
   - `[12, 15)` `PLC` → Public Limited Company
   - `[15, 21)` `013115` → 6 digits, non-zero
6. **Cross-check & Verdict (`src/core/parse.ts`):** Checks for `DUPLICATE` across the batch via `Map`, attaches `UPPERCASED` (`severity: 'info'`), computes verdict (`'valid'` because there are no `error` or `warning` issues), and formats `summary`: `Listed public company · Karnataka · 1981`.
7. **Render & Export (`ResultCard`, `SegmentStrip`, `src/lib/csv.ts`):** Renders the `Valid` badge, `SegmentStrip` (`[L][85110][KA][1981][PLC][013115]`), original vs normalized comparison, and sanitized CSV output.

---

## Rule Sources & Known Data Gaps

All static rule tables live in `src/data/` and carry per-entry `source`, `confidence`, and `checkedOn` metadata.

| Rule / Dataset | Source | Confidence / Notes |
|---|---|---|
| 21-character CIN structure (`L/U` + 5 NIC + 2 State + 4 Year + 3 Type + 6 RegNo) | [MCA Portal](https://www.mca.gov.in/content/mca/global.html) & [Falcon Ebiz CIN guide](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html) | Standard MCA21 format; NIC text descriptions intentionally omitted. |
| 42 traditional state/ROC codes (`AN`..`WB`) | [Falcon Ebiz CIN guide](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html) & MCA ROC nomenclature | High confidence; includes legacy pairs (`OR`/`OD`, `UR`/`UT`, `TG`/`TS`, `DN`/`DD`, `PN`, `TZ`). |
| New 2026 ROC offices (`DC`, `UW`, `MR`, `ME`, `WR`) | [PIB Press Release PRID 2210213 (Feb 2026)](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213&reg=3&lang=1) | `DC` (`U62099DC2026PTC469498`, Planet Exim) and `UW` (`U62099UW2026PTC252762`, Fundraksha) confirmed in third-party listings (**high**). **`MR`, `ME`, `WR` are still pending confirmation against real CIN records (medium).** |
| 13 company type codes (`PTC`, `PLC`, `OPC`, `NPL`, `GOI`, `SGC`, `FTC`, `FLC`, `GAP`, `GAT`, `ULL`, `ULT`, `PLN`) | [Falcon Ebiz CIN guide](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html) & secondary CA/tax guides | **Gap:** No official MCA master table of 3-letter type codes was found. **Sources disagree on `FLC`, `GAP`, and `GAT`** (flagged with `SOURCES_DIFFER` info notes). Unrecognized 3-letter codes trigger **Check** (`UNRECOGNIZED_TYPE_CODE`), not **Invalid**. |
| LLPIN format (`AAA-1234`) | [MCA LLP Act / Master Data](https://www.mca.gov.in/content/mca/global.html) | Listing, state, year, and type are not encoded in an LLPIN. |
| Look-alike identifiers (`FCRN`, `PAN`, `GSTIN`, `DIN`) | MCA (`F` + 5 digits; 8-digit DIN), Income Tax PAN, GSTN GSTIN | Used solely to explain why an entry is not a CIN or LLPIN. |
| Cross-checks (`OPC_BEFORE_2013`, `PRIVATE_BUT_LISTED`, `NEW_ROC_OLD_YEAR`, `REGNO_ZERO`) | Companies Act, 2013 (OPC introduction) & Feb 2026 ROC launch | Emitted as **Check** warnings so unusual records prompt MCA verification rather than false rejection. |
| CSV formula neutralization | [OWASP CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection) | Neutralizes `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, and fullwidth triggers (`＝`, `＋`, `－`, `＠`) including after leading whitespace. |

---

## Development & Verification

```bash
npm install
npm test       # Vitest suite (Section 10 vectors, edge cases, OWASP CSV, React UI)
npm run lint   # oxlint static analysis
npm run build  # Strict TypeScript 7 (tsc -b) + Vite 8 production build
npm run dev    # Local Vite dev server
```

### Architecture & Documentation

- [IMPLEMENTATION.md](./IMPLEMENTATION.md) (mirrored at [docs/IMPLEMENTATION.md](./docs/IMPLEMENTATION.md)) — Full product brief, validation spec, and test vectors.
- [docs/DECISIONS.md](./docs/DECISIONS.md) — Product, security, regulatory, and engineering decisions (`D1`–`D16`).
- [ai-chats/](./ai-chats/README.md) — Iteration log and transcript notes.
