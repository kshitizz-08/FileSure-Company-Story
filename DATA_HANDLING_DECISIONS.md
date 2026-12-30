# Data-Handling Decisions & Forensic Processing Policy

**Dataset:** `public/filings.json` (`Tarangini Packaging Private Limited`)  
**Source Integrity Rule:** The original JSON file is strictly read-only and never mutated on disk or in memory.

---

## 1. Safe Loading & Structural Validation (`src/services/filingService.js`, `src/utils/dataValidation.js`)
- **Decision:** Every loaded JSON payload is validated by `validateDatasetStructure()` and frozen via `deepFreeze(structuredClone(payload))` prior to processing.
- **Missing Numeric Values:** Missing numeric fields (`revenue`, `profit`, `capital_inr`, `amount_inr`, `raised_inr`, `shares`, `shareholders`) are never coerced to `0`. Missing `Accounts` entries raise validation errors or are preserved as `null` in missing years.

## 2. Date Normalization (`src/utils/dateUtils.js`)
- **Decision:** `parseFilingDate()` explicitly supports ISO `YYYY-MM-DD` and Indian `DD/MM/YYYY` (observed on index `6` of `S1081`: `"29/10/2019"`), validating calendar boundaries (`Date.UTC`) to reject invalid rollover dates.
- **Warning Policy:** Non-ISO formats emit a `NON_ISO_DATE_FORMAT` warning while retaining the verbatim `rawFiled` string for provenance inspection.
- **Financial Year Derivation:** Event filings with `financial_year: null` (`S1001`, `S1077`, `S1102`, `S1130`, `S1131`, `S1190`) preserve `declaredFy: null` and derive `effectiveFy` using the Indian April 1 – March 31 fiscal calendar.

## 3. Financial Unit Normalization & Deterministic Calculations (`src/utils/financialUtils.js`)
- **Decision:** Unit multipliers are hardcoded deterministically: `rupees = ×1`, `lakhs = ×100,000`, `crores = ×10,000,000`.
- **Floating-Point Precision:** `normalizeToInr()` computes `Number((value * multiplier).toFixed(2))` so binary floating-point values like `402.9 * 100000` remain exact integers without IEEE-754 noise.
- **Period-over-Period Growth:** `calculatePeriodChange()` uses `Math.abs(previousValue)` in the denominator so negative-to-positive and positive-to-negative profit swings remain directionally consistent.
- **Indian Grouping:** All display formatting uses `en-IN` grouping (`₹11,24,60,000`) with scale options (`auto`, `crores`, `lakhs`, `exact`).

## 4. Duplicate Detection (`S1081`)
- **Decision:** `detectDuplicates()` checks both duplicate filing `id`s and normalized content signatures.
- **Handling `S1081`:** Indices `6` (`"29/10/2019"`) and `7` (`"2019-10-29"`) carry identical FY `2018-19` financials (`214.7 L` revenue, `18.2 L` profit). Index `7` (ISO format) is retained as canonical; index `6` is marked `DUPLICATE_EXCLUDED` and recorded in `auditTrail` and `detectedAnomalies` (`DUPLICATE_FILING_AND_DATE_FORMAT`).

## 5. Revised Financial Statements (`S1166` → `S1171`)
- **Decision:** When multiple `Accounts` filings exist for the same `financial_year`, records tagged `note: "Revised"` (or latest filing date/ID) become canonical (`S1171`: `₹4,12,90,000` rev / `₹29,80,000` profit).
- **Audit Retention:** `S1166` (`₹4,02,90,000` rev / `₹31,50,000` profit) is retained in `rawRecords`, `normalizedFilings` disposition metadata, and `auditTrail` with step `SUPERSEDED` and exact delta (`+₹10,00,000` revenue, `-₹1,70,000` profit, `-60 bps` margin, `+49 days`).

## 6. Missing Financial Years & Missing Annual Returns (`FY 2020-21` & 6 ARs)
- **Decision:** `annualFinancialRecords` enumerates every FY from incorporation (`2016-17`) through the latest FY (`2024-25`).
- **No Zero-Fill / No Interpolation:** `FY 2020-21` is emitted with `status: "MISSING"` and `revenueInr: null`, `profitInr: null`, `marginPct: null`, `yoyRevenuePct: null`. YoY change for `FY 2021-22` is strictly `null` (`N/A`), with a separate `bridgeNote` documenting the 2-year span (`+108.22%`, `44.30%` CAGR).
- **Annual Return Gaps:** Missing `Annual return` filings for `2018-19`, `2019-20`, `2020-21`, `2021-22`, `2023-24`, and `2024-25` are flagged under `MISSING_ANNUAL_RETURNS`.

## 7. Chronological & Loan Contradictions (`S1102` vs. `S1190`)
- **Decision:** Timelines sort by parsed `filedIso` date rather than raw JSON array order, flagging out-of-order entries (`S1129`, `S1130`/`S1131`, `S1190`) and ID-to-date inversions.
- **Loan Conflict Policy:** `S1190` (`Loan repaid`, `2019-06-30`) precedes `S1102` (`Loan registered`, `2020-01-20`) by `204` days while sitting sequentially between Dec 2022 and Oct 2023 IDs. Dates are **never altered**; debt status is reported as `INDETERMINATE_DATE_CONFLICT`.

## 8. Suspected 100× Unit Anomaly (`S1239`, FY 2023-24)
- **Decision:** `S1239` reports `8.91` revenue and `0.77` profit tagged `"lakhs"` (`₹8,91,000` / `₹77,000`), creating an apparent `-98.60%` drop and `+12,521.77%` rebound while net margin stays flat at `8.64%`.
- **Non-Mutation Guarantee:** Canonical totals and default displays strictly report `₹8,91,000` and `₹77,000` as filed. A critical `SUSPECTED_UNIT_MISMATCH` anomaly is raised, and any `crores` calculation (`₹8.91 Cr` / `₹0.77 Cr`) is isolated solely inside an explicit opt-in diagnostic field (`hypotheticalCroresRevenueInr`).
