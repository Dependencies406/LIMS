# Excel Guide: Force Calibration Record (ISO 7500-1:2018)
File: "New_Force Record (For manual making).xlsm"

## Purpose
This workbook produces a force-calibration certificate for Universal Testing
Machines (UTM) / force-testing machines, per ISO 7500-1:2018. A technician
enters raw job/equipment data and raw mV/V readings; everything downstream
(unit conversion, relative error, class determination, uncertainty budget,
final certificate) is calculated automatically by formulas.

## Sheet map & data flow (work top to bottom)

1. **JobSetup** — single entry point for job/customer/equipment metadata.
   - Column B (rows 2-33) are the ONLY manually-typed cells in this sheet.
   - Sourced by copy/pasting "Job Information" from the lab's LIMS
     (https://scs-lims.web.app): Jobs tab > select job > Equipments >
     Copy icon > paste into the highlighted "Job Information" block here.
   - Named ranges point at these cells and are used everywhere else in the
     workbook: JobID(B2), Customer(B12), UUC(B20), Manufacturer(B21),
     Model(B22), SerialNumber(B23), ID(B24), CalDate(B26), Accs(B30),
     CerNumber(B33).
   - If equipment info changes (load cell added, serial changed, cert
     number added), re-copy from LIMS and paste again — do not hand-edit.

2. **RefStd** — master register of reference standards (load cells,
   thermo-hygrometers, stopwatches, etc.) with calibration equations
   (Constant + Coeff x^1..x^5), k-values for temp drift/linearity/etc.,
   and next-due dates. Columns AA-AI auto-select which standards are
   actually used in THIS job by matching against RawData columns B
   (which standard ID was typed into each measurement row).
   - Only add/edit rows here when a NEW reference standard is
     commissioned or an existing one is re-calibrated (update Last Cal /
     Next Cal / coefficients). Do not touch columns X, Y, AA-AI — those
     are all formulas.

3. **CMC** — static table of the lab's accredited Calibration and
   Measurement Capability (%), by direction (Tension/Compression) and
   force range, taken from the accreditation scope document. Rarely
   changes; only update if the lab's scope certificate is reissued.

4. **RawData** — where the calibration is actually recorded.
   - Row 13: direction 1 metadata (Tension), which reference standard ID
     to use, force unit.
   - Rows 16-36: 1st-direction calibration points. Manual entry (purple
     cells) = calibration point (col A), standard ID (col B), UUC reading
     for run 1/2/3 (cols C/F/I), standard's raw mV/V signal for run 1/2/3
     (cols D/G/J), and an optional reverse-run signal (col M).
   - Columns E/H/K/N auto-compute the reference force from the standard's
     mV/V signal using the polynomial stored in RefStd, then convert
     units via the little lookup table at P1:R7 (N/kN/kgF/lbf/gF).
   - Row 39 onward: same structure repeated for the 2nd direction
     (Compression), rows 42-62.
   - Only fill in the purple/white input cells (Cal. Point, Standard ID,
     UUC readings, STD mV/V signals). Everything else is a formula —
     never overwrite columns E, H, K, N or the header formulas in row 2.

5. **RelErr** — computes, per ISO 7500-1 §6.5:
   - q1, q2, q3 = relative indication error for each of the 3 runs
   - q̄ = mean relative error, b = repeatability, v = reversibility,
     a = relative resolution, f0 = zero error
   - Point Class (column P) against the Table 2 maximum permissible
     values stored in rows 15-18.
   - Rows 21-53 = 1st direction, rows ~55-83 = 2nd direction (mirrors
     RawData's two blocks). Entirely formula-driven from RawData — no
     manual entry here.

6. **UncBudget** — full GUM-style uncertainty budget: Type A repeatability
   (u_rep), resolution (u_res), and Type B standard uncertainty (u_std,
   combining calibration uncertainty of the reference, temperature drift,
   standard's own drift, and linearization error), combined uncertainty
   u_c, effective degrees of freedom, coverage factor k, expanded
   uncertainty U, comparison against the lab's CMC (from the CMC sheet),
   and the final "Report U" (whichever of U or CMC is larger, rounded).
   Rows 4-25 = 1st direction, 26-51 = 2nd direction. Entirely formulas.

7. **รายงาน V&V** (Verification & Validation Report, Thai) — a narrative
   document that traces every formula in RawData/RelErr/UncBudget back
   to its ISO 7500-1 clause and confirms the calculated example values
   match. This is documentation/audit trail, not a working calculation
   sheet — only regenerate if formulas change.

8. **Report** — the final Certificate of Calibration. Pulls customer,
   equipment, dates, and calibration range automatically from JobSetup /
   RawData / RefStd via the named ranges. This is the client-facing
   deliverable.

## Recommended workflow for a new calibration job

1. Open **JobSetup**, paste new Job Information into column B (rows 2-33)
   from the LIMS site.
2. Open **RefStd**; confirm the reference standards to be used are listed
   and in-date. Add a row only if a standard is missing.
3. Open **RawData**; enter calibration points and raw mV/V readings for
   both directions in the purple/white cells only.
4. Check **RelErr** — confirm Point Class column (P) resolves per point
   and no "#N/A"/"N/A" appears unexpectedly.
5. Check **UncBudget** — confirm "Report U" (col AG) populates for every
   calibration point.
6. Review **รายงาน V&V** if auditing the calculation logic itself.
7. Open **Report**, verify all fields populated correctly, then print/
   issue as the Certificate of Calibration.

## Rules for editing this file
- Only type into cells that are already white/purple-filled data-entry
  cells in JobSetup and RawData. Every other cell across RelErr,
  UncBudget, CMC, RefStd (columns X onward), and Report is a formula —
  do not hardcode over them.
- Never duplicate a value that should instead be a formula reference
  (e.g., don't retype the customer name in Report — it's already linked
  via the `Customer` named range).
- If a reference standard's calibration certificate is renewed, update
  ONLY its row in RefStd (Last Cal., Next Cal., coefficients, k-values).
- The 1st Direction (Tension) and 2nd Direction (Compression) blocks are
  structurally identical, offset by ~26 rows in each sheet — apply any
  edit pattern to both blocks.