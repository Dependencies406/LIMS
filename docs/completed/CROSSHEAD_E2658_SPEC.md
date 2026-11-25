# Crosshead Speed (ASTM E2658-15) — calculation and output spec

Approved by the owner 2026-10-27; §5/§8 corrected 2026-10-31 for ruling R1 ก (k from ν_eff truncated). Source: Excel
`docs/reference/Example-Crosshead Speed.xlsb` (job SCS-CAL-26040, certificate SCS-CHS-26026) checked against
ASTM E2658-15; Excel defects corrected as below. Used by every Crosshead Speed phase (67 onward).
Unit is mm/min only. Pattern and conventions follow `docs/CROSSHEAD_E2309_SPEC.md` unless stated here.

## 1. Record inputs
- Two directions **Ascending** and **Descending**, each with its own "performed" box; both on ONE certificate,
  only performed directions print (owner 2026-10-27).
- Verification of the **speed setting** only (ASTM eq. 2/6, TMsps); no indicated-speed inputs (owner 2026-10-27).
- Per direction: start and end temperature of each of the 3 runs (6 rounds), no %RH; UUC (setting) resolution r
  and unit from the Job item, overridable per direction (as displacement).
- Per row: speed setting S (mm/min); displacement standard picked **per row, DMN category only**; for each run
  i = 1..3: start position P1_i (mm), end position P2_i (mm), time t_i (s). At most 20 rows per direction.
- Per record: stopwatch picked from **ELC** equipment (as the thermometer is picked from TMP); thermometer;
  preliminary inspection = displacement's 6 checks with item 5 "responds to the speed setting"; free Remark per direction.
- Start/stop is manual (operator presses the stopwatch watching the cable readout). No separate reaction-time
  component: its random part shows in the run-to-run scatter (u_sd) (owner 2026-10-27).

## 2. Reference standards — values held on the EQUIPMENT
- Displacement standards: the existing K1–K4 of CAL-DMN-001/002 (U_FIX, U_REL, B_FIX, B_REL), unchanged from
  the E2309 spec §2. U_std(x) = max(K1, K2/100·x); Bias_std(x) = max(K3, K4/100·x).
- Stopwatch CAL-ELC-001 (SEIKO W073-4000, S/N 2O0140) — **no constants on it yet; owner adds them**:

| Const | Meaning | Value | From IMC cert ME25-2426 (2025-10-22, traceable to NIMT) |
|---|---|---|---|
| K1 | U of the time base, % (k=2) | 0.0000018 | 0.59 mHz / 32.768 kHz |
| K2 | uncorrected time-base error, % | 0.00336 | timebase 1.0000336 s per indicated second |
| K3 | resolution, s | 0.01 | display |

- **CAL-ELC-001 shows "Overdue" in LIMS (due 22/10/2026).** It must be recalibrated (and K1–K2 updated) before a
  real record uses it. Test records may still need it to be pickable — Phase 67 checks what LIMS does with an
  overdue standard.
- Committed records keep the values they were calculated with (snapshot at commit, as displacement).

## 3. Row calculations (i = 1..3), no intermediate rounding (Excel ROUND/TRUNC to 5 dp dropped)
- ΔD_i = P2_i − P1_i (mm); v_i = ΔD_i × 60 / t_i (mm/min); v_avg = mean(v_1..v_3)
- e%_i = (S − v_i) / v_i × 100 — ASTM eq. (2), S = setting, v = reference speed
- Repeatability Rep% = max(e%_i) − min(e%_i) — algebraic difference, ASTM 11.1 / 13.1.7 (missing in Excel)
- Relative resolution Res% = r / S × 100 — shown on the data record only; NOT a class criterion when only the
  setting is verified (Table 1 note A)
- Certificate prints the error of **each run** (3 columns) plus Rep% (owner 2026-10-27, as ASTM Table X2.1).
  (Excel printed one "relative error" = signed MAX, which hid the worst run — e.g. 100 mm/min printed 0.00 %
  while run 3 was −0.34 %.)

## 4. Classification — ASTM E2658-15 Table 1, percent only
| Class | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| Error and repeatability limit (%) | 0.5 | 1.0 | 2.0 | 5.0 | 10 | 20 |
Row class = worst of (max |e%_i|) and Rep% against the limits; worse than F → "N/A" (does not comply, ASTM 11.2).
Direction class = worst row class. No lower limit (E2658 has none).

## 5. Uncertainty per row, all in % of speed, sensitivity 1
ΔD_avg = mean(ΔD_i), t_avg = mean(t_i).

| Component | Formula (%) | Dist. |
|---|---|---|
| u_sd | s(v_1..v_3)/√3 / v_avg × 100, ν = 2 | A |
| u_cal-D | U_std(ΔD_avg)/2 / ΔD_avg × 100 | normal |
| u_drift-D | U_std(ΔD_avg)/√3 / ΔD_avg × 100 | rect |
| u_bias-D | Bias_std(ΔD_avg)/√3 / ΔD_avg × 100 | rect |
| u_cal-t | K1_t / 2 | normal |
| u_drift-t | K1_t / √3 | rect |
| u_bias-t | K2_t / √3 | rect |
| u_res-t | √2 · K3_t/(2√3) / t_avg × 100 (start and stop) | rect |
| u_res-S | r/(2√3) / S × 100 (setting resolution) | rect |
Removed from the Excel: u_rep (double-counted u_sd), u_temp (0), u_int; Excel's mix of mm/min, mm, s and %
in one sum, and its u_sd divisor √2, are corrected.
- u_c = √(Σu²); ν_eff = MIN(1 000 000, u_c⁴/(u_sd⁴/2)), 1 000 000 when u_sd = 0; k = TINV(0.0455, ν_eff): two-tailed t at 95.45 % with ν_eff
  truncated to an integer, as Excel TINV and the Force/Displacement templates (owner ruling R1 ก, 2026-10-27)
  (printed 2 decimals). With 3 runs and a dominant u_sd, k can be well above 2 (e.g. 4.53 at 100 mm/min, ν_eff 2.6 → 2) — correct
  by GUM; the Excel's k ≈ 2 came from the mixed-unit sum.
- U% = k·u_c; CMC = 0.35 % at every speed (owner 2026-10-27); **printed U% = max(U%, CMC) rounded UP to 2 s.f.**
  (Excel skipped the CMC floor and the rounding from 60 mm/min upward, e.g. 60 printed 0.27 %).

## 6. Direction checks — warnings only (record page, draft and committed; certificate prints normally)
- ASTM 5.1 ⅓ rule: U_ref% = √((U_std(ΔD_avg)/ΔD_avg·100)² + K1_t²) > ⅓ × the row class's limit → one line per
  direction naming the speeds (e.g. "Ascending: at 2, 5 mm/min the standards' U exceeds 1/3 of the allowed error").

## 7. Certificate and data record (detail settled in their phases, as displacement 64/65/66)
- Certificate per direction: Setting | Actual speed Run 1–3 | Average | Error Run 1–3 (%) | Repeatability (%) |
  k | U (%) | Class; Machine Resolution line; classification-basis table A–F (%); Mode of Calibration;
  Environmental condition "Temperature m ± v °C" (no humidity); standards table with Manufacturer, including the
  stopwatch and thermometer; "Calibrated by: <Job Staff>" name only; method SCS-CP-04 (Excel said LAB-CP-04),
  ASTM E2658-15 plus the 13.1.10 "latest published issue" sentence; U paragraph cites GLA-26 (TISI); last page
  chart X "Speed Setting (mm/min)" vs Y average actual speed (mm/min), Ascending and Descending lines.
- Data record PDF: front page + per direction Raw Data / Relative Error / Uncertainty Budget, as displacement 65B.
- LIMS equipment type exists: "UTM - Crosshead Speed", series SCS-CHS-26-000 (checked in LIMS 2026-10-27).

## 8. Expected values — SCS-CAL-26040 speed, Ascending, all rows CAL-DMN-001, CAL-ELC-001, r = 0.01 mm/min
Inputs (S: P1, P2, t for runs 1 | 2 | 3):
2: 3.01774, 11.01992, 239.96 | 3.014456, 11.01755, 239.94 | 3.01482, 11.01823, 239.11 ·
5: 2.0392, 7.07658, 60.18 | 2.03551, 7.08992, 60.44 | 2.03499, 7.06692, 60.1 ·
10: 3.07234, 13.10254, 59.98 | 3.07781, 13.0081, 59.29 | 3.08899, 13.09822, 60.01 ·
20: 10.13618, 30.15438, 60.08 | 10.11121, 30.19982, 60.01 | 10.23445, 30.29981, 60.11 ·
30: 10.13558, 40.21818, 60.1 | 10.14482, 40.182, 59.98 | 10.14802, 40.22833, 60.12 ·
40: 20.04398, 60.24241, 60.41 | 20.042221, 60.29928, 60.32 | 20.059821, 60.11022, 60.22 ·
60: 20.40928, 80.44776, 60.01 | 20.5221, 80.27731, 59.71 | 20.279, 80.8727, 60.44 ·
100: 34.13596, 134.65808, 60.31 | 34.12228, 135.0001, 60.44 | 34.0018, 134.5582, 60.13 ·
150: 50.28044, 200.4994, 60.09 | 50.281111, 200.99811, 60.16 | 50.44822, 200.11332, 59.89 ·
200: 80.08182, 280.37382, 60.11 | 80.088111, 280.11822, 59.99 | 80.08621, 281.0011, 60.25 ·
250: 80.66004, 330.4241, 59.96 | 80.23492, 331.4422, 60.2 | 80.49111, 330.1103, 59.99.
Temperatures: Excel has 26.7, 26.1, 26.1 °C; in LIMS enter 26.7 / 26.1 / 26.1 / 26.1 / 26.1 / 26.1 (start/end
of runs 1–3) → certificate "Temperature 26.2 ± 0.5 °C" (to be confirmed by the certificate phase).

| S | v_avg | e1 % | e2 % | e3 % | Rep % | Class | u_c % | ν_eff | k (ν truncated) | U % | Printed U % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2   | 2.00348   | −0.0439 | −0.0637 | −0.4133 | 0.3694 | A | 0.29392 | 71.2    | 2.04 | 0.5984 | 0.60 |
| 5   | 5.02116   | −0.4443 | −0.3510 | −0.4689 | 0.1179 | A | 0.36521 | 21086.7 | 2.00 | 0.7305 | 0.74 |
| 10  | 10.03010  | −0.3343 | −0.4896 | −0.0756 | 0.4141 | A | 0.21981 | 21.7    | 2.13 | 0.4674 | 0.47 |
| 20  | 20.03515  | +0.0423 | −0.4245 | −0.1430 | 0.4668 | A | 0.16397 | 4.2     | 2.87 | 0.4705 | 0.48 |
| 30  | 30.03334  | −0.1084 | −0.1571 | −0.0675 | 0.0896 | A | 0.06657 | 87.1    | 2.03 | 0.1351 | 0.35 |
| 40  | 39.95773  | +0.1863 | −0.1086 | +0.2404 | 0.3490 | A | 0.11792 | 2.8     | 4.53 | 0.5338 | 0.54 |
| 60  | 60.07550  | −0.0474 | −0.0757 | −0.2537 | 0.2062 | A | 0.07480 | 3.6     | 3.31 | 0.2474 | 0.35 |
| 100 | 100.16262 | −0.0054 | −0.1432 | −0.3379 | 0.3324 | A | 0.10359 | 2.6     | 4.53 | 0.4689 | 0.47 |
| 150 | 150.08337 | +0.0040 | −0.2103 | +0.0400 | 0.2503 | A | 0.08669 | 3.0     | 3.31 | 0.2867 | 0.35 |
| 200 | 200.02338 | +0.0373 | −0.0317 | −0.0406 | 0.0779 | A | 0.04469 | 21.8    | 2.13 | 0.0950 | 0.35 |
| 250 | 249.98806 | +0.0277 | −0.1489 | +0.1359 | 0.2847 | A | 0.09100 | 2.9     | 4.53 | 0.4119 | 0.42 |
Direction class A; no ⅓ warning (largest U_ref 0.067 % at 5 mm/min vs limit 0.167 %).
Largest components: u_bias-D at short travel (0.355 % at 5 mm/min, ΔD ≈ 5 mm, B_FIX 0.031 mm) and u_sd.

## 9. Not in scope
Indicated-speed verification; in/min; ASTM 4.3 ramp-to-speed assessment; reaction-time component; any change to
Force or Crosshead Displacement templates, records or certificates.
