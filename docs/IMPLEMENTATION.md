# IMPLEMENTATION: CIN and LLPIN Checker

| | |
|---|---|
| **For** | FileSure take-home |
| **Status** | Ready to build |
| **Date** | 28 Dec 2026 |
| **Deadline** | 29 Dec 2026, 11:59 pm IST |

---

## 1. Product brief

**Problem.** CAs, lawyers and business owners get lists of identifiers from invoices, contracts and vendor sheets. A wrong character is hard to spot, and the number's meaning is not obvious.

**Promise.** Paste a list. See what each number says, and exactly what is wrong.

**Not the promise.** That a company exists, is active or is compliant.

| Goals | Non-goals |
|---|---|
| Understandable on first visit, no instructions | Registry lookup |
| Exact, fixable error messages | Login, backend, database |
| Works well on phone and laptop | Director or financial data |
| Honest about uncertainty | AI features in the product |

**Success looks like:** every test in section 10 passes, the page works at 360 px, and a first-time visitor gets a result within two actions (try an example, or paste and press).

## 2. Requirements

| ID | Requirement | Priority |
|---|---|---|
| R1 | Paste many CINs and LLPINs | Must |
| R2 | Verdict with exact reason | Must |
| R3 | Company or LLP, listed, state, year, type | Must |
| R4 | Empty, wrong and very long input handled | Must |
| R5 | Phone and laptop layouts | Must |
| R6 | Segment view that marks the faulty part | Should |
| R7 | Summary filters, duplicate flag | Should |
| R8 | CSV export | Could |

## 3. Design decisions

| # | Decision | Why | Rejected |
|---|---|---|---|
| D1 | Accept `AAB1234`, show `AAB-1234`, say it was formatted | Intent is unambiguous | Rejecting it |
| D2 | Remove whitespace, show original and cleaned | Copy-paste adds spaces; never change silently | Rejecting, or silent cleanup |
| D3 | Unknown 3-letter type code gives **Check** (`UNRECOGNIZED_TYPE_CODE`, "verify on MCA") | Our list may be incomplete | Calling it invalid |
| D4 | Validate on button press: **Check numbers** | No errors on half-typed input; user is in control | Live validation |
| D5 | Split on commas and say so | Common paste shape | Treating the line as one number |
| D6 | Three verdicts: Valid, Check, Invalid | "Unusual" is not "wrong" | Two states |
| D7 | Pure parser, no network | Testable, private, no running cost | API-backed checks |

**Refinements to the draft decisions**
- D3 applies only to three **letters**. `PL1` breaks the format, so it is Invalid.
- D4: "avoid API requests" is not a reason here, because the app makes none. "Validate CIN" is also the wrong label: the box takes LLPINs and whole lists.
- D5: semicolons and tabs split too. Two numbers separated only by a space are split if both are complete.

**One open trade-off.** D3's reasoning also applies to state codes, which gained new values in 2026. This spec keeps unknown states **Invalid**, so a garbage code such as `XX` is clearly rejected. The message says "not in our list". Changing it is a one-line rule.

## 4. Tech stack

The official Vite React template plus Tailwind and Vitest installed and built cleanly on Node 22 (28 Dec 2026).

| Layer | Choice | Reason |
|---|---|---|
| UI | React 19.3 | Component states are simple to explain |
| Language | TypeScript 7.1, strict | Typed result and issue codes |
| Build | Vite 8.4 (Node 22.12+) | Static output, fast |
| Styling | Tailwind CSS 4.3 (`@tailwindcss/vite`) | Small, consistent tokens |
| Tests | Vitest 5.1 | Shares the Vite config |
| Lint | oxlint (in the template) | No extra setup |
| Hosting | Vercel | Public link, deploy on push |

Left out on purpose: Next.js (no server needed), state libraries, UI kits, table libraries. Commit the lockfile.

## 5. Data sources

All rules ship as static files. The app calls nothing at runtime.

| Data | Source | Trust |
|---|---|---|
| New ROC offices, Feb 2026 | [PIB press release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213&reg=3&lang=1) | Official (offices, not code letters) |
| State and type codes | [Falcon Ebiz guide](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html) | Secondary |
| New code `DC` in a real CIN | [Planet Exim listing](https://www.planetexim.net/indian-company/pure-solutions-private-limited/cin/U62099DC2026PTC469498.html) | Third party |
| New code `UW` in a real CIN | [Fundraksha listing](https://www.trust.fundraksha.com/company/tendr-technology-solutions-private-limited-u62099uw2026ptc252762) | Third party |
| Manual verification | [MCA portal](https://www.mca.gov.in/content/mca/global.html): master data, Find CIN, Find LLPIN | Official |

**Gaps to state in the README**
- No official MCA table of type codes was found.
- Sources disagree on `FLC`, `GAP` and `GAT`.
- `MR`, `ME`, `WR` still need confirming against real records.

Each entry in `stateCodes.ts` and `companyTypes.ts` carries `source`, `confidence` and `checkedOn`.

## 6. Architecture

```
  textarea
     |  text + current year (IST)
     v
  split  ->  normalize  ->  classify  ->  validate  ->  cross-check
     |                                                     |
     +----------------  core/ (pure TypeScript) -----------+
                                |
                     { results, notices }
                                |
          summary  |  result list  |  segment strip  |  CSV
```

**Rules of the house**
1. `core/` imports nothing from React or the browser.
2. The current year is passed in, never read inside the rules. Use the `Asia/Kolkata` year, so 2027 numbers work from 1 Jan.
3. The UI renders issue codes; it never decides validity.
4. Every fault is collected, not only the first.

### Contract

```ts
type Verdict = "valid" | "check" | "invalid";

interface Issue {
  code: IssueCode;
  severity: "error" | "warning" | "info";
  message: string;
  range?: [number, number];
}

interface Result {
  id: number;
  input: string;       // exactly as pasted
  normalized: string;
  kind: "CIN" | "LLPIN" | "OTHER" | "UNKNOWN";
  verdict: Verdict;    // any error: invalid; else any warning: check
  issues: Issue[];
  fields?: CinFields;
}

interface ParseOutcome { results: Result[]; notices: string[] }
```

A future registry service plugs in after `Result`. The parser does not change.

## 7. Validation specification

### 7.1 Pipeline
1. **Split** on new lines, commas, semicolons, tabs. Drop blank items.
2. **Normalize:** Unicode NFKC, remove zero-width characters, unify dashes, drop list numbering (`1. `) and wrapping quotes, remove whitespace, uppercase.
3. **Classify**, in this order:

| Test on cleaned value | Kind |
|---|---|
| 21 characters | CIN |
| `^[A-Z]{3}-?\d{4}$` | LLPIN |
| Shaped like FCRN, PAN, GSTIN or DIN | Other (say which) |
| Starts `L`/`U` + digit, 15 to 30 long | CIN with wrong length |
| Letters then digits, short | Malformed LLPIN |
| Anything else | Unknown |

4. **Wrong length:** report the length only. Position checks would be misaligned.

### 7.2 CIN segments

`L 17110 MH 1973 PLC 019786`

| Positions | Field | Rule | Failure code |
|---|---|---|---|
| 1 | Listing | `L` or `U` | `LISTING_INVALID` |
| 2-6 | NIC code | 5 digits, no description shown | `NIC_NOT_DIGITS` |
| 7-8 | State | In list | `STATE_UNKNOWN` |
| 9-12 | Year | Digits, 1850 to current | `YEAR_NOT_DIGITS`, `YEAR_OUT_OF_RANGE` |
| 13-15 | Type | 3 letters | `TYPE_CODE_NOT_LETTERS` |
| 16-21 | Registration | 6 digits | `REGNO_NOT_DIGITS` |

**States:** AN AP AR AS BR CH CT DN DD DL DC GA GJ HR HP JK JH KA KL LH LD MP MH PN MR ME MN ML MZ NL OD OR PY PB RJ SK TN TZ TS TG TR UP UW UT UR WB WR

**Types:** PTC PLC OPC NPL GOI SGC FTC FLC GAP GAT ULL ULT PLN

### 7.3 LLPIN
Company or LLP: LLP. Listing: not applicable. State, year, type: not encoded.

### 7.4 Warnings and notes

| Code | When | Effect |
|---|---|---|
| `UNRECOGNIZED_TYPE_CODE` | Type not in list | Check |
| `PRIVATE_BUT_LISTED` | `L` with PTC, OPC, FTC, GAT, ULT | Check |
| `OPC_BEFORE_2013` | OPC dated before 2013 | Check |
| `NEW_ROC_OLD_YEAR` | DC, UW, MR, ME, WR before 2026 | Check |
| `REGNO_ZERO` | `000000` | Check |
| `DUPLICATE` | Seen earlier in the list | Check, unless already Invalid |
| `SOURCES_DIFFER` | FLC, GAP, GAT | Note only |
| `WHITESPACE_REMOVED`, `UPPERCASED`, `HYPHEN_ADDED` | Input was changed | Note only |

### 7.5 Message style
Say what, where and what to do: *"Positions 9-12 should be a year, but contain the letter O. Did you mean zero?"*

## 8. Repository structure

```
cin-checker/
├── src/
│   ├── core/              # pure logic
│   │   ├── split.ts
│   │   ├── normalize.ts
│   │   ├── classify.ts
│   │   ├── cin.ts
│   │   ├── llpin.ts
│   │   ├── parse.ts       # public entry
│   │   └── types.ts
│   ├── data/
│   │   ├── stateCodes.ts
│   │   ├── companyTypes.ts
│   │   └── messages.ts
│   ├── components/
│   │   ├── InputPanel.tsx
│   │   ├── Summary.tsx
│   │   ├── ResultList.tsx
│   │   ├── ResultCard.tsx
│   │   └── SegmentStrip.tsx
│   ├── lib/csv.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css          # design tokens
├── tests/
│   ├── vectors.ts         # the tables in section 10
│   └── parse.test.ts
├── ai-chats/
├── docs/
│   ├── IMPLEMENTATION.md
│   └── DECISIONS.md
├── README.md
├── package.json
└── vite.config.ts
```

## 9. Experience design

**Principle:** one column, one primary button, one memorable element (the segment strip).

```
+----------------------------------------------------+
|  CIN and LLPIN checker                             |
|  Format check only. Nothing leaves your browser.   |
|  [ paste here, one per line                      ] |
|  [ Check numbers ]   Try examples   Clear          |
|                                                    |
|  All 5 · Valid 3 · Check 1 · Invalid 1       CSV   |
|                                                    |
|  Valid    L17110MH1973PLC019786                    |
|  Listed public company · Maharashtra · 1973        |
|  [L][17110][MH][1973][PLC][019786]                 |
+----------------------------------------------------+
```

| Token | Value |
|---|---|
| Text / background | `#14213D` / `#FFFFFF` |
| Primary | `#1F4FD8` |
| Valid / Check / Invalid | `#146C43` / `#8A5A00` / `#B42318` |
| Fonts | IBM Plex Sans; IBM Plex Mono for numbers |
| Spacing | 4 px base scale |

Compare with filesure.in first and match its brand where clear.

| State | Behaviour |
|---|---|
| Empty | Short hint and "Try examples" |
| Results stale | "Input changed. Check again." |
| All valid | Calm summary |
| Errors | Invalid rows open by default |
| 100+ rows | Show 100, "Show more", CSV has all |
| Over 10,000 entries | Process 10,000 and say so |

**Accessibility:** verdicts always have words, not colour alone; visible focus; labelled textarea; results count announced with `aria-live`; 44 px touch targets.

## 10. Test plan

Rows T, L, O and B01 to B09 were run against a throwaway reference version of these rules, and all passed. That checks the expected results, not your code. Numbers built by editing the example are synthetic. Tests pass `year = 2026` unless stated.

### 10.1 CIN

| ID | Input | Verdict | Code |
|---|---|---|---|
| T01 | `L17110MH1973PLC019786` | Valid | |
| T02 | `l85110ka1981plc013115` | Valid | `UPPERCASED` |
| T03 | `U62013MH2023PTC411571` | Valid | |
| T04 | `U62099DC2026PTC469498` | Valid | |
| T05 | `U62099UW2026PTC252762` | Valid | |
| T06 | `U62099 DC2026 PTC469498` | Valid | `WHITESPACE_REMOVED` |
| T07 | zero-width space + T01 | Valid | |
| T08 | `1. L17110MH1973PLC019786` | Valid | |
| T09 | `"L17110MH1973PLC019786"` | Valid | |
| T10 | `L17110MH1973PLC01978` | Invalid | `LENGTH` (20) |
| T11 | `L17110MH1973PLC0197861` | Invalid | `LENGTH` (22) |
| T12 | `X17110MH1973PLC019786` | Invalid | `LISTING_INVALID` |
| T13 | `L17110XX1973PLC019786` | Invalid | `STATE_UNKNOWN` |
| T14 | `L17110MH2O23PLC019786` | Invalid | `YEAR_NOT_DIGITS` |
| T15 | `L17110MH2027PLC019786` | Invalid | `YEAR_OUT_OF_RANGE` |
| T16 | `L17110MH1849PLC019786` | Invalid | `YEAR_OUT_OF_RANGE` |
| T17 | `L17110MH1850PLC019786` | Valid | |
| T18 | T15 with `year = 2027` | Valid | |
| T19 | `L17110MH1973PLX019786` | Check | `UNRECOGNIZED_TYPE_CODE` |
| T20 | `L17110MH1973PL1019786` | Invalid | `TYPE_CODE_NOT_LETTERS` |
| T21 | `L1711OMH1973PLC019786` | Invalid | `NIC_NOT_DIGITS` |
| T22 | `L17110MH1973PLC01978A` | Invalid | `REGNO_NOT_DIGITS` |
| T23 | `L17110MH1973PLC000000` | Check | `REGNO_ZERO` |
| T24 | `L17110MH1973PTC019786` | Check | `PRIVATE_BUT_LISTED` |
| T25 | `U74999MH2010OPC123456` | Check | `OPC_BEFORE_2013` |
| T26 | `U62099DC2019PTC123456` | Check | `NEW_ROC_OLD_YEAR` |
| T27 | `X17110XX2O23PL1019786` | Invalid | four faults, all listed |
| T28 | `U17110MH1973FLC019786` | Valid | `SOURCES_DIFFER` |

### 10.2 LLPIN and look-alikes

| ID | Input | Verdict | Code |
|---|---|---|---|
| L01 | `AAB-1234` | Valid | |
| L02 | `aab1234` | Valid | `HYPHEN_ADDED`, `UPPERCASED` |
| L03 | `AAB–1234` (en dash) | Valid | |
| L04 | `AAB 1234` | Valid | `HYPHEN_ADDED` |
| L05 | `AA-1234` | Invalid | `LLPIN_FORMAT` |
| L06 | `AAB-123` | Invalid | `LLPIN_FORMAT` |
| L07 | `AAB-12345` | Invalid | `LLPIN_FORMAT` |
| O01 | `F01234` | Invalid | `NOT_CIN_OR_LLPIN` (FCRN) |
| O02 | `AAFCF6518C` | Invalid | `NOT_CIN_OR_LLPIN` (PAN) |
| O03 | `27AAFCF6518C1ZT` | Invalid | `NOT_CIN_OR_LLPIN` (GSTIN) |
| O04 | `12345678` | Invalid | `NOT_CIN_OR_LLPIN` (DIN) |
| O05 | `hello` | Invalid | `UNKNOWN_INPUT` |

### 10.3 Batch and safety

| ID | Input | Expected |
|---|---|---|
| B01 | T04 `,` T05 | 2 results |
| B02 | T04, space, T05 | 2 results |
| B03 | empty | 0 results |
| B04 | only spaces, new lines, commas | 0 results |
| B05 | CRLF, `;` and tab mixed, 4 numbers | 4 results |
| B06 | T01 twice, different case | second has `DUPLICATE` |
| B07 | 5,000 lines | 5,000 results |
| B08 | 10,000 letters on one line | 1 result, no freeze |
| B09 | CSV cell `=1+1` | exported as text |
| B10 | comma-separated paste | notice that numbers were split |
| B11 | more than 10,000 entries | capped, with notice |

### 10.4 Manual UI checks

| ID | Check | Pass when |
|---|---|---|
| U01 | First visit | Purpose and next action are obvious |
| U02 | 360 px phone | No sideways scroll |
| U03 | Keyboard only | Every control reachable |
| U04 | Press button with empty box | Helpful hint, no error wall |
| U05 | Edit after checking | Stale notice appears |
| U06 | `<img src=x onerror=alert(1)>` | Shown as plain text |
| U07 | 5,000 lines on a phone | Page stays usable |
| U08 | Live link in incognito | Loads with no sign-in |
| U09 | CSV opened in a spreadsheet | Columns correct, no formulas run |

## 11. Risks and odds

| Risk | Impact | Mitigation |
|---|---|---|
| Code list is incomplete | Real company rejected or flagged | D3, dated source file, honest wording |
| New ROC codes missed | New companies rejected | T04, T05 |
| Year rolls to 2027 during review | Valid numbers rejected | Injected IST year, T18 |
| Old CIN after conversion or move | User trusts stale facts | "This is what the number says" |
| Right format, no such company | False trust | Disclaimer and MCA link |
| `O`/`0`, `I`/`1` mix-ups | Confusing error | Hint in message |
| Company names pasted alongside | Extra invalid rows | Clear "not a CIN or LLPIN" |
| Huge paste | Frozen tab | Cap, paging, long-text truncation |
| Script or formula in input | Injection | React escaping, CSV guard |
| AI invents a rule | Wrong results | Tests written before code |
| Running out of time | Unfinished submission | Deploy early; cut R8, then R7 |

## 12. Delivery plan

| Milestone | Exit criteria |
|---|---|
| M1 Skeleton | Public URL live |
| M2 Parser | Sections 10.1 to 10.3 pass |
| M3 Interface | All states, phone and laptop |
| M4 Hardening | 10.4 passes |
| M5 Submission | README, `ai-chats/`, video, form sent |

**Definition of done:** tests green, `npm run build` clean, live link checked in incognito, every rule in the README has a source, every chat exported unedited, and you can trace one number from paste to result without notes.
