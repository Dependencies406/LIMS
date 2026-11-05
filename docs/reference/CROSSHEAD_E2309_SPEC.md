# Crosshead Displacement (ASTM E2309/E2309M-20) — calculation and output spec

Owner-approved 2026-10-22. Source: Excel `Example-Crosshead_Displacement.xlsb` (job SCS-CAL-26040,
certificate SCS-CHD-26023) checked against ASTM E2309/E2309M-20; Excel defects corrected as below.
Used by every Crosshead phase (60 onward). Unit is mm only.

## 1. Record inputs (same pattern as Force)
- Two directions: **Ascending** and **Descending**, each with its own "performed" box. Both on ONE certificate.
- Per direction: start and end temperature of each of the 3 runs, 6 rounds per direction, no %RH
  (owner 2026-10-26, as Force; was start and end of the direction only); UUC resolution r and unit from the Job item,
  overridable per direction (as Force 49B/49F).
- Per row: nominal displacement A (machine reading, mm); reference standard picked **per row** (as Force),
  **only DMN-category equipment may be picked** (owner 2026-10-22);
  three standard readings B1, B2, B3 (mm). At most 20 rows per direction.
- Per record: thermometer picked from TMP equipment (as Force 49H); preliminary inspection (as Force 49D);
  free Remark per direction (as Force 50D3).

## 2. Reference standards — values held on the EQUIPMENT, not in the template
Each displacement standard carries four numbers, updated on the equipment when it is recalibrated:

| Value | Meaning | CAL-DMN-001 cable MFTM1500 S/N 24218 | CAL-DMN-002 Heidenhain CT 6002 S/N 329 352-02 |
|---|---|---|---|
| U_FIX (mm) | floor of the cert's expanded U (k=2) | 0.0034 | 0.0014 |
| U_REL (%)  | cert's expanded U as % of displacement | 0.01 | 0 |
| B_FIX (mm) | floor of the standard's own uncorrected error | 0.031 | 0.0038 |
| B_REL (%)  | standard's own uncorrected error as % of displacement | 0.062 | 0 |

U_std(A) = max(U_FIX, U_REL/100·A); Bias_std(A) = max(B_FIX, B_REL/100·A).
Derived from Kögel/DAkkS cert 78847 (2024-12-12, going out and going in, worst of the two) and
NIMT cert IN-0014-25 (2025-03-25). Traceability text: DMN-001 "DAkkS", DMN-002 "NIMT".
A committed record must keep the values it was calculated with when the equipment is later updated.
In LIMS (Phase 60): K1 = U_FIX, K2 = U_REL, K3 = B_FIX, K4 = B_REL (equipment constants, read as STD_K1–K4);
conversion equation degree 1, C1 = 1, C0 = 0, output unit mm. Snapshot at commit already freezes them.

## 3. Row calculations (i = 1..3)
- B_avg = mean(B1..B3) (no TRUNC — Excel's TRUNC to 5 dp dropped)
- e%_i = (A − B_i)/B_i × 100 ; e_i = A − B_i (mm)  — ASTM 3.2.7, A = machine, B = standard
- **Reported error** = the run with the largest |e%_i|, sign kept: E% and E_mm from the same run
  (Excel used signed MAX — wrong).
- Repeatability: R_mm = max(B) − min(B); R% = R_mm / B_avg × 100
- Relative resolution: Res% = r / A × 100

## 4. Classification — ASTM Table 1 (2020), "not to exceed the GREATER of" fixed or relative
| Class | Resolution mm / % of reading | Error mm / % | Repeatability mm / % |
|---|---|---|---|
| A | 0.013 / 0.25 | 0.025 / 0.5 | 0.025 / 0.5 |
| B | 0.038 / 0.5  | 0.075 / 1.0 | 0.075 / 1.0 |
| C | 0.064 / 1.0  | 0.125 / 2.0 | 0.125 / 2.0 |
| D | 0.13 / 1.5   | 0.25 / 3.0  | 0.25 / 3.0  |
A criterion passes class c if |value_mm| ≤ fixed_c OR |value_%| ≤ rel_c (Excel used % only).
Row class = worst of resolution, error, repeatability; worse than D → "N/A".
Direction class = worst row class of that direction.

## 5. Uncertainty per row (mm), all with sensitivity 1
| Component | Formula | Dist. |
|---|---|---|
| u_sd  | s(B1..B3)/√3, ν = 2 | A |
| u_cal | U_std(A)/2 | normal |
| u_drift | U_std(A)/√3 (no drift history yet: half-width = cert U at that displacement) | rect |
| u_bias | Bias_std(A)/√3 (standard's error not corrected, carried here instead) | rect |
| u_res | √2 · r/(2√3) (reading and zero, ASTM X2.2.2.3) | rect |
Removed from the Excel: u_int (origin unknown), u_rep (double-counted u_sd, and was in % not mm), u_temp (0).
- u_c = √(Σu²); ν_eff = MIN(1 000 000, u_c⁴ / (u_sd⁴/2)), and 1 000 000 when u_sd = 0 (cap as Force); k = two-tailed t for 95.45 % at ν_eff (Excel TINV(0.0455, ν));
  k printed to 2 decimals. Round-up to 2 significant figures is a template function (no new built-in).
- U_mm = k·u_c ; U% = U_mm / A × 100
- CMC (% of displacement): A ≤ 2.5 → 1.3; ≤ 50 → 0.36; ≤ 1000 → 0.21; > 1000 → none. Shared edge takes the lower band.
- **Printed U%** = max(U%, CMC), rounded UP to 2 significant figures (Excel truncated). No CMC → U%.

## 6. Direction checks — warnings only (shown on the record page, draft AND committed, so reviewer/approver see them; certificate prints normally)
Mechanism (Phase 62): a summary field with a "Warning on record page" text, shown amber when its value is 1, one line per direction prefixed with the direction name (owner 2026-10-24).
- ASTM 5.1: U_std(A) > ⅓ · max(fixed_err, rel_err/100·A) of the row's class → one line per direction naming those points
  (e.g. "Ascending: at 25, 50 mm the standard's U exceeds 1/3 of the allowed error"; owner 2026-10-24).
- ASTM 8.2 / 11.2: lower limit LL = m × r, m = 400 / 200 / 100 / 67 for direction class A / B / C / D;
  any row with A < LL → warn at direction level, **naming the points** below LL
  (e.g. "Ascending: 2, 3 mm are below the Lower Limit 4 mm"; owner 2026-10-22, list format accepted 2026-10-24). Certificate prints "Lower Limit of Verification = LL mm for class X".

## 7. Certificate (layout follows Excel Report sheet, Force conventions 50C–50H apply)
Per direction: results table Machine reading | Standard reading 1–3 | Average | k | U (%);
classification table Machine reading | Error (mm) | Relative Error (%) | Rel. Resolution (%) |
Rel. Repeatability (%) | Class. Front page Mode of Calibration per directions performed.
Environmental condition: "Temperature m ± v °C", as Force: m = mean of the direction's 6 rounds to 0.1 °C,
v = the larger distance from m to the highest or lowest round, to 0.1 °C; no humidity
(owner 2026-10-26, replaces the fixed "± 2 °C").
Standards table adds Manufacturer (ASTM 15.1.5). Method text: SCS-CP-03 (Excel said LAB-CP-03), ASTM E2309/E2309M-20.

## 8. Data record PDF
As Force Phase 54: pages per Excel sheet (Raw Data, Relative Error, Uncertainty Budget) per direction,
using the corrected calculations above.

## 9. Expected values — SCS-CAL-26040, Ascending, all rows CAL-DMN-001, r = 0.01 mm
Row 175 reading 2 (174.974749) is kept as in the Excel; it looks like a typing error in the original record.

| A | B_avg | E_mm | E% | R% | Res% | Class | u_c mm | k | U mm | U% calc | Printed U% |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 25  | 25.00211  | −0.00232 | −0.0093 | 0.00208 | 0.0400 | A | 0.01854 | 2.00 | 0.0371 | 0.148 | 0.36 |
| 50  | 49.99766  | +0.00264 | +0.0053 | 0.00096 | 0.0200 | A | 0.01875 | 2.00 | 0.0375 | 0.075 | 0.36 |
| 75  | 74.96100  | +0.03918 | +0.0523 | 0.00051 | 0.0133 | A | 0.02775 | 2.00 | 0.0555 | 0.074 | 0.21 |
| 100 | 99.92842  | +0.07191 | +0.0720 | 0.00057 | 0.0100 | A | 0.03683 | 2.00 | 0.0737 | 0.074 | 0.21 |
| 125 | 124.91826 | +0.08221 | +0.0658 | 0.00070 | 0.0080 | A | 0.04593 | 2.00 | 0.0919 | 0.073 | 0.21 |
| 150 | 149.93102 | +0.06989 | +0.0466 | 0.00095 | 0.0067 | A | 0.05506 | 2.00 | 0.1101 | 0.073 | 0.21 |
| 175 | 174.95659 | +0.05285 | +0.0302 | 0.01577 | 0.0057 | A | 0.06482 | 2.00 | 0.1297 | 0.074 | 0.21 |
| 200 | 199.94422 | +0.05640 | +0.0282 | 0.00051 | 0.0050 | A | 0.07332 | 2.00 | 0.1466 | 0.073 | 0.21 |
| 225 | 224.91591 | +0.08426 | +0.0375 | 0.00015 | 0.0044 | A | 0.08245 | 2.00 | 0.1649 | 0.073 | 0.21 |
| 275 | 274.86768 | +0.13264 | +0.0483 | 0.00019 | 0.0036 | A | 0.10074 | 2.00 | 0.2015 | 0.073 | 0.21 |
| 300 | 299.88266 | +0.11772 | +0.0393 | 0.00033 | 0.0033 | A | 0.10988 | 2.00 | 0.2198 | 0.073 | 0.21 |
Direction class A; LL = 4 mm; no ⅓ warning; no lower-limit warning.
Row inputs (A: B1, B2, B3): 25: 25.0018, 25.0022, 25.00232 · 50: 49.99736, 49.99778, 49.99784 ·
75: 74.96082, 74.96098, 74.9612 · 100: 99.92809, 99.92852, 99.92866 · 125: 124.91779, 124.91833, 124.91866 ·
150: 149.93011, 149.93142, 149.93154 · 175: 174.94715, 174.974749, 174.94786 · 200: 199.9436, 199.94444, 199.94462 ·
225: 224.91574, 224.9159, 224.91608 · 275: 274.86736, 274.86789, 274.8678 · 300: 299.88228, 299.88244, 299.88326.
Temperatures: start 26.4 °C, end 26.4 °C (Excel rounds 1 and 3); in LIMS all 6 rounds of the direction = 26.4 °C.

## 10. Not in scope
Unit conversion (mm only); ASTM 8.2.1 decade groups (lab uses customer-requested points); temperature
correction; any change to Force templates, records or certificates — ONE approved exception:
the Force recorder template's standard picker is restricted to FRC-category equipment (owner 2026-10-22).
Second approved exception: new commits (Force included) also freeze the equipment's manufacturer in the
standard and thermometer snapshots; nothing printed on Force changes (owner 2026-10-23, Phase 61A). Chart: last phase, only after Phase 60
shows what the existing chart element can draw.
