# Phase 54 — status

**Phase 54 closed 2026-10-21**: 54A, 54B, 54C1, 54C2, 54C3A and 54C3 all built, verified and owner-checked. This file is in `docs/completed/`.

Phase 54 adds a backup PDF of the data record and calculation tables (the Excel RawData, RelErr and UncBudget
sheets), signed by the record's Reviewer.

| Phase | What | Status |
|---|---|---|
| 54A | "Recorded by" = the Job's Staff, frozen at commit: `contextSnapshot.job.assignedStaff` (the Job's value) and `assignedStaffName` (its printable name); a blank Staff refuses the commit. Prompt: `docs/completed/PHASE_54A_PROMPT_RECORDED_BY_STAFF.md` | **Built 2026-10-20**, after three owner rulings. 215 files / 3699 tests, all green; tsc 0. Uncommitted, undeployed (hosting only, no rules change). **Closed 2026-10-20**: verified by planner, owner screen check passed. Files in `docs/completed/` |
| 54B | The record PDF module, its button, the watermark and the layout lock. Prompt: `docs/completed/PHASE_54B_PROMPT_DATA_RECORD_PDF.md` | **Built 2026-10-20**, no STOP. Module "Calibration data record (Record)" (`calibrationDataRecords`); "Preview Data Record (Draft)" / "Print Data Record" beside the certificate button; DRAFT until Reviewed; own lock `dataRecordLayouts` / `dataRecordLayoutEvents` at Reviewed/Approved/Superseded; version reset also refuses data-record-locked templates. **Correction 2026-10-20** (owner decision): the reset refusal now reads "…used for a certificate or data record, so its versions cannot be reset…" (1 source line, 3 test constants). 218 files / 3748 tests, all green; tsc 0. Uncommitted, undeployed. **Deploy firestore.rules before or with hosting** (two new blocks); without them the first final data-record print fails. **Closed 2026-10-20** on the correction prompt's instruction. Owner screen checks (54B RESULT §11 and the reset message) **passed 2026-10-20** (owner report). Files in `docs/completed/`: `PHASE_54B_PROMPT_DATA_RECORD_PDF.md`, `PHASE_54B_RESULT.md`, `PHASE_54B_CORRECTION_RESET_MESSAGE.md`, `PHASE_54B_CORRECTION_RESULT.md` |
| 54C1 | PDF display options the data record needs: per-column number format on the record table (decimals, or Excel scientific), wording for a ticked/unticked box (e.g. Normal / Abnormal), and a RawData-style layout for the standards table. Prompt: `docs/completed/PHASE_54C1_PROMPT_PDF_DISPLAY_OPTIONS.md` | **Built 2026-10-21** after a gate STOP and 4 owner rulings: the standards select is labelled "Column layout" (the old builder test bans "Columns"); no reporting unit prints "kN → -"; "→" kept, so **54C3 must set font 'Sarabun'** on the data-record standards table; the decimals entry rides on the column plan and `dataRecordStandardsTableCells` takes `recordTemplate`. Data-record cells wrap at spaces (layoutTextToLines split coefficients at "E-"). 224 files / 3818 tests, all green, no existing test edited; tsc 0. Uncommitted, undeployed (hosting only). **Verified by planner 2026-10-21** (224 files / 3818 tests, tsc 0, only allowed files, no existing test edited). Owner screen check (`docs/completed/PHASE_54C1_RESULT.md` §9) **passed 2026-10-21**. Files in `docs/completed/` |
| 54C2 | Force recorder template Rev.3 = Rev.2 + the owner's builder decimals + 12 UncBudget columns (G,H,L,M,O,P,R,S,U,V,X,Y → SQ, HREP, ERES, MRES, UCERT, PCAL, TDRIFT, STEMP, DSTD, VDRIFT, LIN, YLIN, at the end after PTNZ) + 19 data-record value blocks (DFN, DUNIT, DRES, DDT, DTS1-4, DTE1-4, DZ1-3, DF0, DF0CLS, DWORST, DOVERALL). Import as a new template, archive Rev.2, as 50H1. Prompt: `docs/completed/PHASE_54C2_PROMPT_FORCE_RECORDER_REV3.md` | **Built 2026-10-21**, no STOP. File `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts` (export `FORCE_REV3_TEMPLATE`) + test `phase54c2ForceRev3Template.test.ts` (31 tests). 225 files / 3849 tests, all green; tsc 0; no existing file or test edited (planner checked write times). **Verified by planner 2026-10-21.** **Owner check passed 2026-10-21** (owner report: import and Test Data all passed). **Closed.** Owner steps (`docs/completed/PHASE_54C2_RESULT.md` §5):
1. import report-only, then `--apply`;
2. Test Data check: 32 entries, 12 columns after PTNZ;
3. archive Rev.2 FIRST, then publish Rev.3 (the active-template lock refuses the other order).
Files in `docs/completed/`. Note: `types/index.ts:679` says numberFormat is for 'number' columns only, but the builder and grid use it on formula columns too (comment out of date, not changed) |
| 54C3 | The Force data-record PDF template script (was "54C"). Prompt: `docs/PHASE_54C3_PROMPT_FORCE_DATA_RECORD_PDF_TEMPLATE.md` | **Stopped 2026-10-21 at the Task 1 gate**, nothing built (no script, test or package.json line). Baseline 225 files / 3849 tests green, tsc 0; only this row and `docs/PHASE_54C3_RESULT_STOPPED.md` changed. Four STOPs: (1) a record table prints the Standard column as the raw key `<equipmentId>::<equationId>`, not "CAL-FRC-003 - Tensile 2-20 kN"; (2) 20 points do not fit: RawData holds 10, RelErr 17 (18 pt minimum data row); (3) ν of "ν_eff" is not in Sarabun; (4) a blank free Remark has no key, so it is reported missing. Owner rulings needed: `docs/PHASE_54C3_RESULT_STOPPED.md` §3 (recommendations there, Thai summary §6). **Ruled 2026-10-21** (see "Owner rulings on the 54C3 gate"); re-run after 54C3A. The stopped run's RESULT is now `docs/PHASE_54C3_RESULT_STOPPED.md`. **Re-run prompt written 2026-10-21** (same prompt file, rewritten with rulings 2A, 3A, 5, 6 and the residual-row Standard "-"; 10 pages / 6 for one direction). **Re-run built 2026-10-21.** The gate found two prompt contradictions, and the owner ruled in chat before the build: Run 3′ labels print ′ (the xlsm types an apostrophe), and RawData L36 prints "-" (blank in the xlsm). Both are asserted deliberate differences. New `scripts/createForceDataRecordPdfTemplate.ts` ("Force ISO 7500-1 Data Record", `calibrationDataRecords`, A4 landscape, 10 pages, 540 elements) + `phase54c3ForceDataRecordPdfTemplate.test.ts` (52 tests; real-Sarabun metrics; real-jsPDF render; 5 mutations all caught) + `package.json` `create:force-data-record`. 227 files / 3919 tests, all green; tsc 0; temporary tsconfig 0; no existing test edited. Uncommitted, undeployed, not run against Firestore. Owner steps (rules → hosting → script report-only → `--apply` → Preview Data Record): `docs/completed/PHASE_54C3_RESULT.md` §7 (Thai §10). **Verified by planner 2026-10-21** (227 files / 3919 tests, tsc 0, only allowed files, no existing test edited). **Owner check passed 2026-10-21** (owner report). **Closed.** Files in `docs/completed/` (incl. `PHASE_54C3_RESULT_STOPPED.md`) |
| 54C3A | Code phase for rulings 1A + 4A: a record table's Standard column prints the frozen name `<equipmentCode> - <equation name>`; a blank free Remark (`record.directions.<id>.remark`) is not missing data. Prompt: `docs/PHASE_54C3A_PROMPT_STANDARD_LABEL_AND_BLANK_REMARK.md` | **Built 2026-10-21**, no STOP. New `src/services/pdf-renderers/recordStandardLabel.ts` (`recordStandardLabels`, `equationName` moved from renderStandardsTable); all four cell-text sites pass the names; `isRecordDirectionRemarkKey` exempts the remark at validateTemplate, the text path and the image path. 226 files / 3867 tests, all green (+18 in `phase54c3aStandardLabelAndRemark.test.ts`); tsc 0; no existing test edited; 10 mutations all caught. Uncommitted, undeployed (hosting only). No owner screen check now: it is part of the 54C3 re-run. RESULT: `docs/completed/PHASE_54C3A_RESULT.md`. **Verified by planner 2026-10-21.** Owner check passed with 54C3 (2026-10-21). **Closed.** Files in `docs/completed/` |

"Recorded Date" is the Job item's calibration date, which commit already freezes (Phase 50C). 54A has nothing to
add for it.

## Carry-over for 54B
- Records committed before 54A have no `assignedStaffName` (PHASE_54A_RESULT §14.4); 54B must decide what "Recorded by" prints for them.
  **Closed by owner decision 6 (2026-10-20):** no real record was committed before 54A; the existing missing-data warning is enough.

## Owner rulings on the 54C3 gate (2026-10-21)
All recommendations of `docs/PHASE_54C3_RESULT_STOPPED.md` §3 accepted:
- 1A: code phase 54C3A first — the record table prints a standard as `<equipmentCode> - <equation name>` (the Excel's "CAL-FRC-003 - Tensile 2-20 kN"). The RawData residual row's standard prints "-" (deliberate).
- 2A: the repeated top parts get their own front pages (RawData: Preliminary inspection + Usage Standard Reference; RelErr: Tables 1, 2 and the A19 note) → 10 pages, 6 for one direction; every point stays on its direction's page.
- 3A: the UncBudget header prints "v_eff" (Sarabun has no ν), a deliberate difference like ₙ → n.
- 4A: in 54C3A, a blank free Remark is not missing data and prints nothing.
- 5: zero row Run 3′ prints "-" where the Excel is blank (RawData N16, RelErr M24) — accepted.
- 6: the Start Temp. row sits directly above the RawData table header — accepted.

## Owner decisions for 54C3 (2026-10-21)
- Page order as the Excel prints the sheets: RawData T, RawData C, RelErr T, RelErr C, UncBudget T left, T right, C left, C right (8 pages; 4 for one direction).
- UncBudget splits where the Excel splits: left page columns A–S (ends at "Dist. Factor" after Temp.Drift×ΔT), right page A, B, T–AG (owner's print preview).
- RelErr static texts corrected: D9 ends "When the reverse run was recorded, v is included in the point class."; A19 keeps only its first sentence; D10/D11 lose the Excel cell references.
- Planner choices told to the owner, not objected: direction name instead of "1st/2nd Direction"; RawData STD-Force with 5 decimals (Excel General); standard side of the residual row "-"; units: the direction's unit instead of Excel's fixed "N"; Condition of Machine static "Normal".

## Owner decisions for 54C2 (2026-10-21)
- Rev.2's only builder change after import: Fixed decimals F1-F3R 2, QM/B/V 3, A 4, K/REPU 2. Rev.3 carries them, so certificate numbers stay the same.
- No real records on Rev.2, only test records.
- The 12 new columns go at the end of section M. Printed order is set by the PDF element, not by the template.
- The data-record header values go into Rev.3 as text blocks (19 value-only blocks). Approved differences from the Excel:
  - the reporting unit, not UncBudget's fixed "N";
  - r as recorded ("0.01 N"), not RawData's 5-decimal kN;
  - residual zeros as typed, not RelErr's 5 decimals;
  - class "2", not "2.0".
- The standard's mV/V at residual zero (Excel RawData row 36) is not recorded in LIMS; the data record prints "-" for it.
- Asked, not part of 54C2: automatic wrapping of a too-wide PDF table onto the next band with Cal. Point repeated, and freezing the first column on the technician's grid. Both would be separate code phases. 54C3 meets the 2-pages-per-direction decision with two record-table elements per direction.

## Carry-over for 54C
- The Force data-record template must use scope `calibrationDataRecords`, or it will not appear in the data-record picker.
- From 54C1 (`docs/completed/PHASE_54C1_RESULT.md` §10): `font: 'Sarabun'` on the data-record standards table; `booleanText` Normal/Abnormal on INS1–INS6 (and check that commit stores `false` for an unticked box); `columnNumberFormat` for the Excel decimals.
- From the owner's 54C1 preview (2026-10-21, a Helvetica test template): the RawData standards table garbles "→" (header, equation unit, Unit Conversion Used) and the header letter-spaces, which Sarabun fixes; and two-line cells were clipped at the bottom (Name / Serial No. / Capacity of the thermometer, the equation's last line). 54C3 must size the element so every golden row fits without clipping, and its test must prove it on the real jsPDF with Sarabun.
- Open owner point from 54B (`docs/completed/PHASE_54B_RESULT.md` §10): the "four modules" test title (`templateModules.test.ts:9`). The version-reset message point is closed by the 54B correction.

## Owner decisions for 54C (2026-10-20)
- Header/footer as the certificate: logo, address, phone, website from Company settings; Page x of y; plus the Excel's job-info rows (Request No., UUC, Recorded by/Date, Reviewed By/Date) on every page. Form No.: none yet; leave the footer text empty for the owner to type in the builder later.
- Numbers print with the Excel's decimals (RawData/RelErr/UncBudget), separately from the certificate's. No thousands comma (standing rule). Halves round like Excel ROUND.
- Uncertainty budget: all 33 Excel columns (missing ones added in 54C2); printed across 2 pages per direction as the Excel, Cal. Point and Standard repeated.
- The Reviewer's signature image prints on every page, in the header rows beside Reviewed By / Reviewed Date.
- Excel "Note/Remark" = each direction's free Remark (50D3); "Note (if any)" is not printed.
- Preliminary inspection (INS1-INS6): ticked prints "Normal", unticked "Abnormal".
- RawData standards table with the Excel's columns: Standard ID | Name / Serial No. / Capacity | Conversion Equation Coefficient (Input→Output Unit) | Unit Conversion Used | Due Date (Next Cal.). Capacity: a force standard prints the range(s) used (e.g. 2–20 kN), because the record does not freeze a load cell's capacity; the thermometer prints its Capacity.
- Tables print the measured points only (no "-" padding rows to 20), as the certificate does.
- A4 landscape, as the Excel prints these sheets.
