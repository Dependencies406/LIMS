# Phase 78 - printed values and UncBudget values from the fixed Force Excel

Extracted by the planner on 2026-11-11 from `docs/reference/FORCE_RECORD_FINAL.xlsm` (275,266 bytes, the same file as
`docs/completed/PHASE_49I_EXCEL_VALUES.md`). Values are Excel's own cached results, read cell by cell with openpyxl 3.1.5.
This file adds to the Phase 49I data; it does not replace it. Together they are **Reference Case no. 1** for
"Force ISO 7500-1 Rev.3" (owner rulings R6, R7, R8 in `docs/PHASE_78_STATUS.md`).

The sample job is the Phase 49I one: 10 calibration points per direction (0, 2, 5, 10, 15, 20, 25, 30, 40, 50 kN), Tension
then Compression, Run 3' measured. Row i of every list below is row i of `EXCEL.directions[<direction>].rows`
(`src/services/__tests__/fixtures/forceIso7500Excel.ts`).

## How the JSON maps to the workbook

- `printedTables` = sheet **Report**, the text each cell holds (every one of these cells is a text cell; nothing was
  formatted by the planner). Tension rows 82-91 and 131-140; Compression rows 170-179 and 220-229.
  - Results table: PT = C, F1 = E, F2 = G, F3 = I, F3R = K, K = P, REPU = S.
  - Classification table: PT = C (the same text as in the results table), QM = F, B = I, V = L, A = O, CLS = R.
  - Not taken: column A ("% of Fn") and column M ("Mean"). LIMS does not print them (`docs/completed/PHASE_50H2_RESULT.md`).
  - These 12 columns are the ones the Force certificate prints (`scripts/createForceCertificatePdfTemplate.ts:82-83`).
- `uncBudget` = sheet **UncBudget**, Tension rows 7-16, Compression rows 32-41:
  SQ = G, HREP = H, ERES = L, MRES = M, UCERT = O, PCAL = P, TDRIFT = R, STEMP = S, DSTD = U, VDRIFT = V, LIN = X, YLIN = Y.
  - `"-"` means Excel shows a dash (the zero row of SQ, HREP, ERES, MRES): the app must give `"-"`.
  - UCERT, DSTD and LIN are **text cells** in the workbook ("0.13", "0.11", "0.02"). They are written here as numbers.
    This is the only place where the planner changed the type of a workbook value.
- `texts` = the 32 report text blocks of Rev.3, per direction, as LIMS must print them. They are the expected strings of
  `phase50h1ForceCertificateText.test.ts` (:68-86, used in :290-311) and `phase54c2ForceRev3Template.test.ts` (:423-438),
  produced by running those source lines, not retyped. Every character outside ASCII is written as a `\uXXXX` escape.
- `textBasis` = where each expected text comes from:
  - `workbook`: the planner compared it with the named workbook cell on 2026-11-11 and it is the same
    (for a number cell: the value shown under the cell's number format).
  - `owner-decision`: LIMS prints something different from the workbook on purpose. The note names the cell and the decision.

## What the planner checked (2026-11-11)

- All 240 `printedTables` strings equal the Phase 49I fixture value of the same cell, rounded to the decimals of
  `forceIso7500Rev3Template.ts:39` (F1, F2, F3, F3R, K, REPU = 2; QM, B, V = 3; A = 4), PT and CLS as plain numbers.
  Checked in Python, not in the app. 0 differences.
- All 240 `uncBudget` values fit the relations `phase54c2ForceRev3Template.test.ts:364-395` already tests
  (SQ = UREP x sqrt(3), ERES = URES x sqrt(3), UCERT/DSTD/LIN = the row standard's K4/K2/K3, TDRIFT = DT x K1, PCAL = 2,
  the rest sqrt(3)), within relative 1e-9. 0 differences. The 8 spot values of that test (:407-415) are in the list.
- 12 of the 13 certificate sentences were compared with the Report sheet: 6 are identical (F0, REV, WORST, F0CLS, OVERALL,
  REM), 6 differ on purpose (RANGE, ENV, RES, LLV, FN, RESID). MODE: the Tension text equals Report G18.
- NOT checked by the planner: that the app gives these values. That is Task 1 of the Phase 78 prompt.

```json
{
 "source": "docs/reference/FORCE_RECORD_FINAL.xlsm (275,266 bytes, saved 2026-10-11, the 4 fixes applied) - cached values read cell by cell by the planner on 2026-11-11",
 "printedTables": {
  "Tension": [
   {
    "PT": "0",
    "F1": "0.00",
    "F2": "0.00",
    "F3": "0.00",
    "F3R": "-",
    "K": "-",
    "REPU": "-",
    "QM": "-",
    "B": "-",
    "V": "-",
    "A": "-",
    "CLS": "-"
   },
   {
    "PT": "2",
    "F1": "2.00",
    "F2": "2.00",
    "F3": "2.00",
    "F3R": "2.00",
    "K": "2.00",
    "REPU": "0.21",
    "QM": "-0.001",
    "B": "0.040",
    "V": "0.060",
    "A": "0.0005",
    "CLS": "0.5"
   },
   {
    "PT": "5",
    "F1": "5.00",
    "F2": "5.00",
    "F3": "5.00",
    "F3R": "5.00",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.199",
    "B": "0.040",
    "V": "0.060",
    "A": "0.0002",
    "CLS": "0.5"
   },
   {
    "PT": "10",
    "F1": "10.00",
    "F2": "10.00",
    "F3": "10.00",
    "F3R": "9.99",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.233",
    "B": "0.080",
    "V": "0.060",
    "A": "0.0001",
    "CLS": "0.5"
   },
   {
    "PT": "15",
    "F1": "15.00",
    "F2": "15.00",
    "F3": "15.00",
    "F3R": "14.99",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.355",
    "B": "0.047",
    "V": "0.060",
    "A": "0.0001",
    "CLS": "0.5"
   },
   {
    "PT": "20",
    "F1": "20.00",
    "F2": "20.00",
    "F3": "20.00",
    "F3R": "19.99",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.451",
    "B": "0.038",
    "V": "0.056",
    "A": "0.0001",
    "CLS": "0.5"
   },
   {
    "PT": "25",
    "F1": "25.00",
    "F2": "25.00",
    "F3": "25.01",
    "F3R": "24.99",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.545",
    "B": "0.020",
    "V": "0.060",
    "A": "0.0000",
    "CLS": "1"
   },
   {
    "PT": "30",
    "F1": "29.99",
    "F2": "30.00",
    "F3": "30.01",
    "F3R": "29.98",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.744",
    "B": "0.017",
    "V": "0.060",
    "A": "0.0000",
    "CLS": "1"
   },
   {
    "PT": "40",
    "F1": "39.99",
    "F2": "40.00",
    "F3": "40.01",
    "F3R": "39.98",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "0.950",
    "B": "0.009",
    "V": "0.061",
    "A": "0.0000",
    "CLS": "1"
   },
   {
    "PT": "50",
    "F1": "49.99",
    "F2": "50.00",
    "F3": "50.01",
    "F3R": "49.97",
    "K": "2.00",
    "REPU": "0.26",
    "QM": "1.600",
    "B": "0.001",
    "V": "0.060",
    "A": "0.0000",
    "CLS": "2"
   }
  ],
  "Compression": [
   {
    "PT": "0",
    "F1": "0.00",
    "F2": "0.00",
    "F3": "0.00",
    "F3R": "-",
    "K": "-",
    "REPU": "-",
    "QM": "-",
    "B": "-",
    "V": "-",
    "A": "-",
    "CLS": "-"
   },
   {
    "PT": "2",
    "F1": "2.00",
    "F2": "2.00",
    "F3": "2.00",
    "F3R": "2.00",
    "K": "2.00",
    "REPU": "0.59",
    "QM": "0.002",
    "B": "0.040",
    "V": "0.060",
    "A": "0.0005",
    "CLS": "0.5"
   },
   {
    "PT": "5",
    "F1": "5.00",
    "F2": "5.00",
    "F3": "5.00",
    "F3R": "5.00",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.201",
    "B": "0.040",
    "V": "0.060",
    "A": "0.0002",
    "CLS": "0.5"
   },
   {
    "PT": "10",
    "F1": "10.00",
    "F2": "10.00",
    "F3": "10.00",
    "F3R": "9.99",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.233",
    "B": "0.080",
    "V": "0.060",
    "A": "0.0001",
    "CLS": "0.5"
   },
   {
    "PT": "15",
    "F1": "15.00",
    "F2": "15.00",
    "F3": "15.00",
    "F3R": "14.99",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.356",
    "B": "0.047",
    "V": "0.060",
    "A": "0.0001",
    "CLS": "0.5"
   },
   {
    "PT": "20",
    "F1": "20.00",
    "F2": "20.00",
    "F3": "20.00",
    "F3R": "19.99",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.452",
    "B": "0.038",
    "V": "0.056",
    "A": "0.0001",
    "CLS": "0.5"
   },
   {
    "PT": "25",
    "F1": "25.00",
    "F2": "25.00",
    "F3": "25.01",
    "F3R": "24.99",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.544",
    "B": "0.020",
    "V": "0.060",
    "A": "0.0000",
    "CLS": "1"
   },
   {
    "PT": "30",
    "F1": "29.99",
    "F2": "30.00",
    "F3": "30.01",
    "F3R": "29.98",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.743",
    "B": "0.021",
    "V": "0.063",
    "A": "0.0000",
    "CLS": "1"
   },
   {
    "PT": "40",
    "F1": "39.99",
    "F2": "40.00",
    "F3": "40.01",
    "F3R": "39.98",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "0.950",
    "B": "0.009",
    "V": "0.060",
    "A": "0.0000",
    "CLS": "1"
   },
   {
    "PT": "50",
    "F1": "49.99",
    "F2": "50.00",
    "F3": "50.01",
    "F3R": "49.97",
    "K": "2.00",
    "REPU": "0.29",
    "QM": "1.600",
    "B": "0.001",
    "V": "0.060",
    "A": "0.0000",
    "CLS": "2"
   }
  ]
 },
 "uncBudget": {
  "Tension": [
   {
    "SQ": "-",
    "HREP": "-",
    "ERES": "-",
    "MRES": "-",
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.019967421705580104,
    "HREP": 1.7320508075688772,
    "ERES": 0.0005003998401278721,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.020007110493159314,
    "HREP": 1.7320508075688772,
    "ERES": 0.00020099751242241783,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.04161655807579722,
    "HREP": 1.7320508075688772,
    "ERES": 0.00010198039027185571,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.02338299402566909,
    "HREP": 1.7320508075688772,
    "ERES": 6.960204339273701e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.01883676046644368,
    "HREP": 1.7320508075688772,
    "ERES": 5.385164807134505e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.011547353199252576,
    "HREP": 1.7320508075688772,
    "ERES": 4.47213595499958e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.008700396511059031,
    "HREP": 1.7320508075688772,
    "ERES": 3.887301263230201e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.004584114752237602,
    "HREP": 1.7320508075688772,
    "ERES": 3.2015621187164245e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.00032122579000943825,
    "HREP": 1.7320508075688772,
    "ERES": 2.8284271247461902e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   }
  ],
  "Compression": [
   {
    "SQ": "-",
    "HREP": "-",
    "ERES": "-",
    "MRES": "-",
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.01996591151585382,
    "HREP": 1.7320508075688772,
    "ERES": 0.0005003998401278721,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.02000465526015466,
    "HREP": 1.7320508075688772,
    "ERES": 0.00020099751242241783,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.04161987816465446,
    "HREP": 1.7320508075688772,
    "ERES": 0.00010198039027185571,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.02338711116548106,
    "HREP": 1.7320508075688772,
    "ERES": 6.960204339273701e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.13,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.13,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.018838495900268093,
    "HREP": 1.7320508075688772,
    "ERES": 5.385164807134505e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.011547241744555478,
    "HREP": 1.7320508075688772,
    "ERES": 4.47213595499958e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.010550844495782889,
    "HREP": 1.7320508075688772,
    "ERES": 3.887301263230201e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.004582471230287283,
    "HREP": 1.7320508075688772,
    "ERES": 3.2015621187164245e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   },
   {
    "SQ": 0.0003232478790197235,
    "HREP": 1.7320508075688772,
    "ERES": 2.8284271247461902e-05,
    "MRES": 1.7320508075688772,
    "UCERT": 0.11,
    "PCAL": 2,
    "TDRIFT": 0.003999999999999986,
    "STEMP": 1.7320508075688772,
    "DSTD": 0.11,
    "VDRIFT": 1.7320508075688772,
    "LIN": 0.02,
    "YLIN": 1.7320508075688772
   }
  ]
 },
 "texts": {
  "Tension": {
   "MODE": "Tension and Compression",
   "RANGE": "Tension: 2-50 kN",
   "ENV": "Tension: Temperature 25.2 \u00b1 0.2 \u00b0C",
   "RES": "Machine Resolution, r:   0.01 N",
   "LLV": "The Lower Limit of Verification = r \u00d7 100 = 0.001 kN for class 2",
   "FN": "F\u2099 = maximum force of the calibrated range = 50 kN.",
   "RESID": "Residual force after unloading (mean of machine readings) = 0.02333 kN",
   "F0": "Relative zero error, f\u2080 = 0.0600 % (maximum permissible for class 1 = \u00b10.1 %)  \u2192  Class 1",
   "REV": "Reversibility error, v:  determined from the decreasing-force series (Run 3\u2032); values listed in the table above.",
   "WORST": "Worst-case point class (q\u0304, b, v, a) = 2",
   "F0CLS": "Zero error class (f\u2080) = 1",
   "OVERALL": "Overall class of the calibrated range (Tension) = 2",
   "REM": "Remark:  Points within 20\u2013100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.",
   "DFN": "50",
   "DUNIT": "kN",
   "DRES": "0.01 N",
   "DDT": "0.4",
   "DTS1": "25",
   "DTS2": "25",
   "DTS3": "25.1",
   "DTS4": "25.1",
   "DTE1": "25.3",
   "DTE2": "25.3",
   "DTE3": "25.4",
   "DTE4": "25.4",
   "DZ1": "0.02",
   "DZ2": "0.02",
   "DZ3": "0.03",
   "DF0": "0.060",
   "DF0CLS": "1",
   "DWORST": "2",
   "DOVERALL": "2"
  },
  "Compression": {
   "MODE": "",
   "RANGE": "Compression: 2-50 kN",
   "ENV": "Compression: Temperature 25.5 \u00b1 0.2 \u00b0C",
   "RES": "Machine Resolution, r:   0.01 N",
   "LLV": "The Lower Limit of Verification = r \u00d7 100 = 0.001 kN for class 2",
   "FN": "F\u2099 = maximum force of the calibrated range = 50 kN.",
   "RESID": "Residual force after unloading (mean of machine readings) = 0.02333 kN",
   "F0": "Relative zero error, f\u2080 = 0.0600 % (maximum permissible for class 1 = \u00b10.1 %)  \u2192  Class 1",
   "REV": "Reversibility error, v:  determined from the decreasing-force series (Run 3\u2032); values listed in the table above.",
   "WORST": "Worst-case point class (q\u0304, b, v, a) = 2",
   "F0CLS": "Zero error class (f\u2080) = 1",
   "OVERALL": "Overall class of the calibrated range (Compression) = 2",
   "REM": "Remark:  Points within 20\u2013100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.",
   "DFN": "50",
   "DUNIT": "kN",
   "DRES": "0.01 N",
   "DDT": "0.4",
   "DTS1": "25.3",
   "DTS2": "25.3",
   "DTS3": "25.4",
   "DTS4": "25.4",
   "DTE1": "25.6",
   "DTE2": "25.6",
   "DTE3": "25.7",
   "DTE4": "25.7",
   "DZ1": "0.02",
   "DZ2": "0.02",
   "DZ3": "0.03",
   "DF0": "0.060",
   "DF0CLS": "1",
   "DWORST": "2",
   "DOVERALL": "2"
  }
 },
 "textBasis": {
  "MODE": {
   "basis": "owner-decision",
   "note": "Both directions ticked: one phrase, on the Tension sentence; Compression is empty (forceIso7500CertificateTemplate.ts:101). The Tension text equals Report G18."
  },
  "RANGE": {
   "basis": "owner-decision",
   "note": "Report G19 is one cell for both directions ('2-50 kN'); LIMS prints one sentence per direction with its name (Phase 50D2/50D2B)."
  },
  "ENV": {
   "basis": "owner-decision",
   "note": "Report G27 is one cell for both directions ('Temperature 25.4 +/- 0.4 degC'); LIMS prints one sentence per direction (Phase 50D2/50D2B)."
  },
  "RES": {
   "basis": "owner-decision",
   "note": "Report A76/A164 print '0.01 kN'; LIMS prints the unit as recorded, '0.01 N'."
  },
  "LLV": {
   "basis": "owner-decision",
   "note": "Report A77/A165 print '= 1 kN'; LIMS converts r to the reporting unit, '= 0.001 kN' (owner decision 2026-10-11)."
  },
  "FN": {
   "basis": "owner-decision",
   "note": "Report A103/A191 have a second sentence; removed (owner 2026-10-18)."
  },
  "RESID": {
   "basis": "owner-decision",
   "note": "Report A152/A241 print '(mean of reference readings) = 0.01 kN'; LIMS prints the mean of Z1-Z3 in the reporting unit (Phase 50H1 correction)."
  },
  "F0": {
   "basis": "workbook",
   "note": "Identical to Report A153 / A242."
  },
  "REV": {
   "basis": "workbook",
   "note": "Identical to Report A154 / A243."
  },
  "WORST": {
   "basis": "workbook",
   "note": "Identical to Report A155 / A244."
  },
  "F0CLS": {
   "basis": "workbook",
   "note": "Identical to Report A156 / A245."
  },
  "OVERALL": {
   "basis": "workbook",
   "note": "Identical to Report A157 / A246."
  },
  "REM": {
   "basis": "workbook",
   "note": "Identical to Report A158 / A247."
  },
  "DFN": {
   "basis": "workbook",
   "note": "RelErr D46 / D78 = 50, format General."
  },
  "DUNIT": {
   "basis": "owner-decision",
   "note": "UncBudget E4 / E29 print a fixed 'N'; LIMS prints the reporting unit (owner 2026-10-21)."
  },
  "DRES": {
   "basis": "owner-decision",
   "note": "RawData H13 / H39 print r converted, '0.00001'; LIMS prints r as recorded (owner 2026-10-21)."
  },
  "DDT": {
   "basis": "workbook",
   "note": "UncBudget I4 / I29 = 0.3999999999999986, format 0.0."
  },
  "DTS1": {
   "basis": "workbook",
   "note": "RawData C15 / C41, format General."
  },
  "DTS2": {
   "basis": "workbook",
   "note": "RawData F15 / F41, format General."
  },
  "DTS3": {
   "basis": "workbook",
   "note": "RawData I15 / I41, format General."
  },
  "DTS4": {
   "basis": "workbook",
   "note": "RawData L15 / L41, format General."
  },
  "DTE1": {
   "basis": "workbook",
   "note": "RawData C37 / C63, format General."
  },
  "DTE2": {
   "basis": "workbook",
   "note": "RawData F37 / F63, format General."
  },
  "DTE3": {
   "basis": "workbook",
   "note": "RawData I37 / I63, format General."
  },
  "DTE4": {
   "basis": "workbook",
   "note": "RawData L37 / L63, format General."
  },
  "DZ1": {
   "basis": "owner-decision",
   "note": "RelErr B44 / B76 print 5 decimals ('0.02000'); LIMS prints as typed (owner 2026-10-21)."
  },
  "DZ2": {
   "basis": "owner-decision",
   "note": "RelErr E44 / E76 print 5 decimals; LIMS prints as typed (owner 2026-10-21)."
  },
  "DZ3": {
   "basis": "owner-decision",
   "note": "RelErr H44 / H76 print 5 decimals; LIMS prints as typed (owner 2026-10-21)."
  },
  "DF0": {
   "basis": "workbook",
   "note": "RelErr F46 / F78 = 0.06, format 0.000."
  },
  "DF0CLS": {
   "basis": "owner-decision",
   "note": "RelErr D50 / D82 print '1.0'; LIMS prints '1', as on the certificate (owner 2026-10-21)."
  },
  "DWORST": {
   "basis": "owner-decision",
   "note": "RelErr D49 / D81 print '2.0'; LIMS prints '2' (owner 2026-10-21)."
  },
  "DOVERALL": {
   "basis": "owner-decision",
   "note": "RelErr D51 / D83 print '2.0'; LIMS prints '2' (owner 2026-10-21)."
  }
 }
}
```
