# Extensometer (ISO 9513:2012) — calculation and output spec

APPROVED by the owner 2026-11-29 (planner chat, Phase 88 start). Rev 3 2026-11-29 (88B planner chat): ruling X22 removes u_op. Rev 2 2026-11-29 (88A planner chat): rulings X10–X21
from the owner's answers to 88_RESULT Q1–Q11; a_res unit fix; system class removed. Sources: lab procedure CP_Extensometer_Draft-02_With Temp.docx
(owner folder "2026-09-10_Extensometer Calibration\Draft", procedure code SCS-CP-02), Excel
Extensometer_BST.xlsm (job SCS-CAL-26026, certificate SCS-EXT-26001), ISO 9513:2012 (BS EN, incl. Cor 2013).
The Excel is NOT corrected (owner 2026-11-29); its defects are corrected here. Conventions (record page warnings,
per-row standards, snapshot at commit, k from truncated ν_eff, printed U rounded up 2 s.f.) follow
`docs/completed/CROSSHEAD_E2658_SPEC.md` and `docs/reference/CROSSHEAD_E2309_SPEC.md` unless stated here.

## 0. Owner rulings (2026-11-29)
X1 One recorder template for contact AND non-contact systems (non-contact fields as in the Excel) — non-contact fields SUPERSEDED by X23.
X2 Up to 3 ranges per record, each with its own direction (Increasing / Decreasing), ≤ 20 points per range.
X3 Work order as Crosshead: spec + read-only audit → Template Record → Certificate PDF → Data record PDF.
X4 Results reported as displacement only (mm); no strain columns.
X5 Gauge-length instrument picked per record from Equipment Control: the caliper OR CAL-DMN-001/002.
X6 No CMC yet: printed U = calculated U rounded UP to 2 significant figures (no floor).
X7 SUPERSEDED by X22 (was: inter-operator u_op as a template constant, commit refused while empty).
X8 DMN-001/002 own uncorrected error = existing equipment K3/K4 (B_FIX/B_REL); it enters the expanded bias.
X9 u_D divisor √2 (ISO A.4); digital resolution per ISO 8.5.1.3; u_L = gauge-length setting + instrument only
   (no |q_Le| term), always included (ISO 10.1 d, e) — CP Draft-02 already says this.

Rulings 2026-11-29 (88A planner chat, answers to `docs/completed/PHASE_88_RESULT.md` §3):
X10 (Q1) Every gauge-length check belongs to one range: each range holds up to 3 Le sets (3 readings each). The
    range's gauge-length class = worst of its sets; u_L uses the set whose Le = the range's "Le used". No separate
    record-level gauge-length table.
X11 (Q3) The certificate prints a class PER RANGE only (range class includes that range's gauge-length class).
    No system class. (Replaces the system class of §3/§5/§6.)
X12 (Q11) Non-contact fields of a Contact system: the technician types "-"; LIMS does not fill it. SUPERSEDED by X23.
X13 (Resolution) The resolution inputs (Digital l_max,obs, l_min,obs, last digit; Analog b, a, i) are entered ONCE
    per record, at the record head, as numbers; per-range override r stays.
X14 (Q2) Adjusted extensometer = two records (one As-found, one As-left), each with its own certificate.
X15 (Q4) Any of the 8 inspection checks Abnormal → the record cannot be committed (as Crosshead).
X16 SUPERSEDED by X22 (was: no record committed until u_op has a value).
X17 (Q5) Caliper U is always at k = 2 with correction 0: caliper constants K1 = U (mm), K2 = 0, same meaning as DMN.
X18 (Q6) The same DMN listed twice in the standards table (gauge-length instrument + row standard) is accepted.
X19 (Q7) On CAL-DMN-001/002, after K4: K5 = α, K6 = T_std, K7 = res_std.
X20 (Q8) Equipment type name "Extensometer", prefix EXT; the first LIMS certificate is SCS-EXT-26002.
X21 (Q9, 8.3.3) Warnings are per range: spacing = largest gap between neighbouring points sorted by nominal >
    1/3 of the range width; temperature of the range's 6 values outside 18–28 °C or max − min > 2 °C; ISO 8.3.3
    checked per range as "largest ÷ smallest nominal of the range > 10 → split the range".

Ruling 2026-11-29 (88B planner chat):
X22 u_op (inter-operator, ISO 10.1 c) is REMOVED entirely: not in u_q, no template constant, no commit block.
    Phase 88B is therefore only the largest-neighbour-gap column aggregate (X21).

Rulings 2026-12-01 / 2026-12-02 (88D2): X23 The record head has no non-contact text fields (FOV, WD, camera /
lens, marker, FOV limits, user settings), no calibration factor and no note — ISO 9513:2012 12.1 does not require
them; CP-02 3.11 is revised to match (owner). The Contact / Non-contact checkbox stays. X24 The 6 resolution inputs
carry English / Thai labels explaining ISO 9513 8.5.1.2 / 8.5.1.3 (digital: watch 10 s at rest, r = (max − min)/2,
last digit if equal; analog: r = b / a × i; unused = 0).

## 1. Record inputs
- System block: extensometer type Contact / Non-contact; gauge-length type Fixed / Variable / Specimen-defined;
  indicator Digital / Analog.
- Preliminary inspection: the 8 checks of CP 3.2 (Normal / Abnormal; Abnormal blocks commit, X15);
  condition As-found / As-left (one per record; adjusted = two records, X14).
- Resolution (record head, numbers, X13): Digital — l_max,obs and l_min,obs over 10 s, unit, last digit;
  Analog — b, a, i. Per-range override r.
- Gauge length (per range, X10): up to 3 sets — Le nominal (mm), method Direct / Indirect, 3 readings L′e (mm);
  one gauge-length instrument per record (X5).
- Per range (1–3): direction, Le used (mm), r used; rows: nominal (mm), standard picked per row (DMN category only),
  li and lt for runs 1–3 (mm). Temperature: start and end of each run (6 values per range), no %RH (as CP 3.3 and
  Crosshead — the Excel's humidity row is dropped). Thermometer picked per record (TMP).

## 2. Values held on EQUIPMENT (snapshot at commit)
- DMN-001/002: existing K1–K4 (E2309 spec §2): U_std(x) = max(K1, K2/100·x), Bias_std(x) = max(K3, K4/100·x), mm.
- NEW per DMN standard (from the Excel RefStd sheet): α (%/°C), the standard's calibration temperature T_std (°C),
  res_std (µm). Excel values: DMN-001 0.0023 / 21.2 / 0.01; DMN-002 0.00001 / 20.7 / 0.01. Where they are stored
  as K5 = α, K6 = T_std, K7 = res_std (X19); 88_RESULT item E: no effect on the Crosshead templates.
- Caliper: U_GL (mm, k=2), k, resolution, correction — entered as K1 = U_GL, K2 = 0 (X17). Excel values: Mitutoyo CD-12"ASX, cert ML26-4021,
  U 0.0063 mm, k 2, resolution 0.01 mm, correction 0. CP Table 1 shows its ID as "CAL-DMN-___": the caliper is
  probably not yet in Equipment Control (unverified — audit checks).

## 3. Calculations (per range, per point; no intermediate rounding)
- q_i = (li_i − lt_i)/lt_i ×100 (%); qb_i = (li_i − lt_i)·1000 (µm); q̄ = mean q_i; Δq = max q_i − min q_i;
  qb printed = the run value with the largest |qb|.
- r: Digital r = (l_max,obs − l_min,obs)/2, = last digit if equal; Analog r = b/a × i; µm. a_res = (r/1000) / |mean li| ×100 (r µm, li mm).
- Gauge length: L′e = mean of 3 readings (corrected by the instrument's correction, 0 for the caliper and DMN);
  q_Le = (L′e − Le)/Le ×100. Specimen-defined → exempt.
- Point class = worst of: each run's bias (|q_i| ≤ rel OR |qb_i| ≤ abs, ISO Table 2), resolution (a_res ≤ rel OR
  r ≤ abs), and the APPARATUS class at that point: expanded bias EB = Bias_std(x)+U_std(x), x = mean lt;
  class from ISO Table B.1 (EB/x·100 ≤ rel OR EB·1000 ≤ abs µm): 0.2 0.08 %/0.27 µm; 0.5 0.20/0.67; 1 0.40/1.3;
  2 0.80/2.7 (NEW — missing in the Excel). Range class = worst of its points and its gauge-length class (worst
  of its Le sets, X10). No system class (X11). "Out of class" if any value exceeds class 2.
- Record-page warnings, all per range (X21; draft and committed; certificate prints normally): fewer than 5 points;
  more than 20 points; largest gap between neighbouring points (sorted by nominal) > 1/3 of range width;
  largest ÷ smallest nominal > 10 (ISO 8.3.3 — NEW, missing in the Excel); the range's 6 temperatures outside
  18–28 °C or max − min > 2 °C.

## 4. Uncertainty per point, all relative (%), sensitivity 1
| Component | Formula (%) | Dist. / ν |
|---|---|---|
| u_b | s(q_1..q_3)/√3 | A, ν = 2 |
| u_cal | (Bias_std(x)+U_std(x))/2 / x ×100 | normal |
| u_A | α · abs(T̄ − T_std)/√3, T̄ = mean of the range's 6 temperatures | rect |
| u_B | (U_std(x)/x ×100)/√3 | rect |
| u_D | 0 — lt used as read, no linear fit (the standard's error is in u_cal) | — |
| u_r,std | (res_std/1000/x ×100)/(2√3) | rect |
| u_std | √(u_cal² + u_A² + u_B² + u_D² + u_r,std²) | |
| u_r | a_res/(2√3) | rect |
| u_al | (1 − cos 0.0175)×100/√3 = 0.0088405 | rect |
| u_L | √(u_GL,cal² + u_GL,rep²); u_GL,cal = (U_GL/k)/L′e ×100 (U_GL of the picked instrument; for DMN U_std(L′e)); u_GL,rep = s(3 readings)/√3/L′e ×100 (ν = 2); Le row = the range's "Le used"; 0 if specimen-defined | |
u_q = √(u_r² + u_b² + u_std² + u_L² + u_al²); ν_eff = min(10⁶, u_q⁴/(u_b⁴/2 + u_GL,rep⁴/2)), 10⁶ when
the denominator is 0; k = TINV(0.0455, trunc ν_eff); U% = k·u_q; U µm = U%·|x|/100·1000; printed U% = U% rounded
UP to 2 s.f. (no CMC, X6). Excel defects corrected: u_cal ignored the standard's error; a_dev 0.10236 % had no
source (u_D now 0); u_D divisor; no apparatus class; no l_max/l_min check.

## 5. Certificate and data record — detail settled in their phases
Certificate content per CP 3.11.1–3.11.3 (ISO 12.1), one condition per certificate (as-found and as-left are two
records, X14), direction per range, class per range (no system class, X11), U with k and confidence level; method SCS-CP-02. Data record PDF as Crosshead 65B.
LIMS equipment type "Extensometer", prefix EXT, first number SCS-EXT-26002 (X20); created by the owner (88_RESULT I).

## 6. Expected values — SCS-CAL-26026, Range 1 Increasing, all rows CAL-DMN-001, r = 1 µm
Inputs (nominal: li run1, lt run1 | li run2, lt run2 | li run3, lt run3, mm):
50: 50.002, 49.9723 | 49.995, 49.974 | 49.995, 49.973 · 100: 100.008, 99.9021 | 99.993, 99.9 | 99.997, 99.904 ·
200: 200.008, 199.90516 | 199.98, 199.903 | 199.992, 199.909 · 300: 300.026, 299.846 | 299.976, 299.846 | 299.999, 299.847 ·
400: 400.064, 399.79732 | 400.007, 399.799 | 400.015, 399.789 · 500: 499.997, 499.79462 | 499.94, 499.809 | 499.941, 499.799 ·
600: 599.952, 599.736 | 599.912, 599.754 | 599.91, 599.762 · 700: 699.973, 699.68942 | 699.944, 699.705 | 699.952, 699.73.
Temperatures 21.7 / 22.4, 22.0 / 22.3, 22.4 / 22.1 (T̄ 22.15, |ΔT| 0.95). Gauge length Le 25 (owner: nominal is 25;
the Excel's 25.188 was a standard reading), readings 25.208 / 25.207 / 25.205 with CAL-DMN-001.

| Nom | q1 % | q2 % | q3 % | q̄ % | u_b | u_cal | u_std | u_q | ν_eff | k | U % | Printed U % | Point class | App. class |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 50  | 0.0594 | 0.0420 | 0.0440 | 0.0485 | 0.00550 | 0.03602 | 0.03650 | 0.03871 | 4216  | 2.00 | 0.0774 | 0.078 | 0.2 | 0.2 |
| 100 | 0.1060 | 0.0931 | 0.0931 | 0.0974 | 0.00430 | 0.03600 | 0.03648 | 0.03854 | 8950  | 2.00 | 0.0771 | 0.078 | 0.2 | 0.2 |
| 200 | 0.0514 | 0.0385 | 0.0415 | 0.0438 | 0.00391 | 0.03600 | 0.03648 | 0.03850 | 11483 | 2.00 | 0.0770 | 0.078 | 0.2 | 0.2 |
| 300 | 0.0600 | 0.0434 | 0.0507 | 0.0514 | 0.00483 | 0.03600 | 0.03648 | 0.03860 | 6417  | 2.00 | 0.0772 | 0.078 | 0.2 | 0.2 |
| 400 | 0.0667 | 0.0520 | 0.0565 | 0.0584 | 0.00434 | 0.03600 | 0.03648 | 0.03854 | 8741  | 2.00 | 0.0771 | 0.078 | 0.2 | 0.2 |
| 500 | 0.0405 | 0.0262 | 0.0284 | 0.0317 | 0.00444 | 0.03600 | 0.03648 | 0.03856 | 8209  | 2.00 | 0.0771 | 0.078 | 0.2 | 0.2 |
| 600 | 0.0360 | 0.0263 | 0.0247 | 0.0290 | 0.00353 | 0.03600 | 0.03648 | 0.03846 | 14304 | 2.00 | 0.0769 | 0.077 | 0.2 | 0.2 |
| 700 | 0.0405 | 0.0342 | 0.0317 | 0.0355 | 0.00262 | 0.03600 | 0.03648 | 0.03839 | 22014 | 2.00 | 0.0768 | 0.077 | 0.2 | 0.2 |
Common: u_A 0.0012615, u_B 0.0057735, u_al 0.0088405, u_L 0.0075977 (u_GL,cal 0.006744, u_GL,rep 0.003499).
q_Le = +0.8267 % → gauge-length class 1 → RANGE 1 CLASS 1 (X11; the issued SCS-EXT-26001 says 0.2).
Warning expected: Range 1 largest ÷ smallest nominal = 700/50 = 14 > 10 (ISO 8.3.3, X21).

## 7. Not in scope
Strain reporting; CMC; correcting the Excel; any change to Force, Crosshead Displacement or Crosshead Speed
templates, records or certificates; dynamic calibration; ASTM E83.
