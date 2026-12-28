# Build Iterations Log

**Project:** CIN and LLPIN Checker (`D:\CIN-Checker`)  
**Date:** 2026-12-29 (IST)

---

## Iteration 1 — Specification Deep-Dive & Source Verification
- Read [IMPLEMENTATION.md](../IMPLEMENTATION.md) end-to-end (Sections 1–12).
- Verified external data sources and guidelines via web search:
  - **Feb 2026 MCA ROC restructuring (PIB PRID 2210213):** Confirmed `DC`, `UW`, `MR`, `ME`, `WR` administrative codes (`DC` and `UW` backed by third-party CIN listings `U62099DC2026PTC469498` and `U62099UW2026PTC252762`; `MR`, `ME`, `WR` retained at `medium` confidence pending real CIN confirmation).
  - **MCA CIN & LLPIN rules:** Confirmed 21-char CIN segment layout, 47 state/ROC codes (`AN`–`WR`), 13 company types (`PTC`–`PLN`, noting secondary-source disagreements on `FLC`, `GAP`, `GAT`), and look-alike regexes for `FCRN`, `PAN`, `GSTIN`, `DIN`.
  - **Security & Regulatory posture:** Verified OWASP CSV/Formula Injection triggers (`=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, fullwidth variants, leading-whitespace triggers) and FileSure UI aesthetic (clean developer/compliance clarity).

## Iteration 2 — Project Scaffold & Shared Type Contract
- Inspected the official `create-vite` (`react-ts`) template for Vite 8.4 / React 19.3 / TypeScript 7.1 / oxlint.
- Configured strict TypeScript (`strict: true`, `erasableSyntaxOnly: true`, `verbatimModuleSyntax: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4 (`@tailwindcss/vite`), Vitest 5.1, and design tokens in [src/index.css](../src/index.css).
- Defined the shared core contract in [src/core/types.ts](../src/core/types.ts).

## Iteration 3 — Subagent Parallelization (`data-architect`)
- **Subagent Role:** Data & Regulatory Architect (`056df91d-e6d9-49d0-ac61-0a72d0ea06e7`)
- **Work:** Created [src/data/stateCodes.ts](../src/data/stateCodes.ts) (all 47 codes with provenance and prototype-safe `Object.hasOwn`), [src/data/companyTypes.ts](../src/data/companyTypes.ts) (all 13 types with `privateOnly` and `sourcesDiffer`), and [src/data/messages.ts](../src/data/messages.ts) (Section 7.5 messages with `O`/`0` and `I`/`1` hints and MCA disclaimers).

## Iteration 4 — Subagent Parallelization (`core-engineer` & `ui-engineer`)
- **Core Parser & Security Engineer (`99859f83-a823-49d0-ac61-0a72d0ea06e7`):**
  - Built pure `src/core/` (`split.ts`, `normalize.ts`, `classify.ts`, `cin.ts`, `llpin.ts`, `parse.ts`) with zero React/browser imports and injected `Asia/Kolkata` year.
  - Built OWASP-hardened [src/lib/csv.ts](../src/lib/csv.ts).
  - Encoded Section 10.1–10.3 vectors (`T01`–`T28`, `L01`–`L07`, `O01`–`O05`, `B01`–`B11`) plus boundary/security/performance tests in [tests/vectors.ts](../tests/vectors.ts) and [tests/parse.test.ts](../tests/parse.test.ts).
- **Frontend & Accessibility Engineer (`9c1a76fb-1912-4144-a927-56454321732a`):**
  - Built [InputPanel.tsx](../src/components/InputPanel.tsx), [Summary.tsx](../src/components/Summary.tsx), [SegmentStrip.tsx](../src/components/SegmentStrip.tsx), [ResultCard.tsx](../src/components/ResultCard.tsx), [ResultList.tsx](../src/components/ResultList.tsx), [Icons.tsx](../src/components/Icons.tsx), and [App.tsx](../src/App.tsx).
  - Added UI tests in [tests/ui.test.tsx](../tests/ui.test.tsx) covering XSS plain-text rendering, stale state, 100+ pagination, and 10,000-entry capping.

## Iteration 5 — Cross-Component Audit, Risk Hardening & Documentation
- Audited edge cases across parser + UI + regulatory clarity:
  1. Enhanced [classify.ts](../src/core/classify.ts), [llpin.ts](../src/core/llpin.ts), and [messages.ts](../src/data/messages.ts) so hyphenated malformed LLPINs with `O`/`0` or `I`/`1` typos (`AAB-123O`, `1AB-1234`) highlight the exact faulty segment in `SegmentStrip` and give homoglyph hints, without false-positiving `FOO-BAR` or `123-4567`.
  2. Added explicit Section 7.3 non-encoded fields explanation on LLPIN cards and Section 11 Risk 4 MCA verification reminder on CIN cards in [ResultCard.tsx](../src/components/ResultCard.tsx).
  3. Memoized `ResultCard` and `SegmentStrip` (`React.memo`) to keep large-list pagination snappy on mobile devices.
  4. Updated [docs/DECISIONS.md](../docs/DECISIONS.md) (`D1`–`D16`), [README.md](../README.md), and mirrored [docs/IMPLEMENTATION.md](../docs/IMPLEMENTATION.md).

## Iteration 6 — Design & UX Refinements (User Feedback)
- Replaced the `"MCA Format Rules · IST 2026"` badge with `"Format check only"` in [App.tsx](../src/App.tsx) so nothing looks like an official MCA certification.
- Moved and enlarged the privacy statement (`"Your numbers never leave your browser."`) directly beneath the header subtitle in [App.tsx](../src/App.tsx).
- Improved singular/plural phrasing in [Summary.tsx](../src/components/Summary.tsx) (`"1 number passes the format check."` / `"All N numbers pass the format check."`).
- Reduced top vertical spacing and default textarea height (`rows={4}`), plus smooth scroll to the results section on check (`resultsRef.current?.scrollIntoView`) so results are not cut off below the fold.
- Increased segment caption/position labels in [SegmentStrip.tsx](../src/components/SegmentStrip.tsx) and range badges in [ResultCard.tsx](../src/components/ResultCard.tsx) to at least `12px` (`text-xs`).
- Surfaced `"Listed, state, year, and type are not applicable (not in an LLPIN)."` directly on LLPIN cards in [ResultCard.tsx](../src/components/ResultCard.tsx) without requiring expansion.
- Expanded [tests/ui.test.tsx](../tests/ui.test.tsx) to cover all four filter pills, singular/plural summary text, LLPIN non-applicable fields notice, and full CSV Blob export verification.

