/**
 * extensometerIso9513Template.ts
 *
 * Phase 88C: the "Extensometer ISO 9513" recorder template, as the owner
 * imports it with scripts/importRecorderTemplate.ts (export
 * EXTENSOMETER_TEMPLATE) - as a DRAFT, never published in this phase.
 * phase88cExtensometerTemplate.test.ts runs it through the real calculator on
 * job SCS-CAL-26026 and compares every number with
 * docs/EXTENSOMETER_ISO9513_SPEC.md Rev 3 §6.
 *
 * Spec references: §0 rulings X1-X22, §1 record inputs, §2 the standards
 * (DMN K1-K4 per row, K5 alpha / K6 T_std / K7 res_std, X19; the gauge-length
 * instrument once per record, X5/X17), §3 row calculations and classes
 * (ISO 9513 Table 2, Table B.1), §4 uncertainty (all %, no u_op, X22), the
 * per-range warnings (X21, Phase 62 summary-field warnings). Displacement only
 * (mm, X4). Up to 3 ranges = 3 directions (X2), each with its own gauge-length
 * sets (X10) and class (X11).
 *
 * Owner rulings for Phase 88C (2026-11-29, 88C planner chat):
 *   P1 an unused number box is typed 0 = "not used" (Le sets 2-3 and their
 *      readings, the analog values on a digital indicator and vice versa,
 *      r override 0 = use the record-head r, every Le input 0 when the gauge
 *      length is specimen-defined);
 *   P2 digital l_max,obs, l_min,obs and last digit in mm; analog b, a in mm,
 *      i in µm/div (CP 3.8.1);
 *   P3 Direct / Indirect gauge-length method: one checkbox per record;
 *   P4 ISO 9513 Table 2 and Table B.1 limits as below; relative OR absolute
 *      passes;
 *   P5 the 8 inspection labels are the Excel RawData C6-C13 texts, every
 *      check must be ticked; checks 2 and 5 are ticked when Normal or N/A;
 *   P6 "Le used" matching no used gauge-length set makes the row an error
 *      (LEM = 1 / 0, invalid-computation; commit is refused), never a value;
 *   P7 a specimen-defined record still needs a gauge-length instrument pick.
 *
 * Copied from crossheadE2658Template.ts, not imported: a later Speed edit
 * must not change the Extensometer.
 *
 * Every character outside ASCII in a template value (Thai, µ, the en dash) is
 * written with String.fromCharCode, so no editor or tool can change it
 * silently.
 */

import type {
  CustomFunction,
  DirectionInputField,
  EnvironmentRoundSetting,
  RecordColumn,
  RecordInputField,
  RecorderTemplate,
  RecordStandardSetting,
  SummaryField,
  TemplateDirection,
} from '../../../types';

/** Space-separated UTF-16 code units, hex, as one string. */
const chars = (hex: string) => String.fromCharCode(...hex.split(' ').map((h) => parseInt(h, 16)));

const MICRO = String.fromCharCode(0x00b5); // µ
const EN_DASH = String.fromCharCode(0x2013); // –

// ── Record inputs (Settings → Record inputs) ────────────────────────────────

/** Thai half of each inspection label (P5: the Excel RawData C6-C13 texts). */
const INS_THAI = [
  '0e0a 0e34 0e49 0e19 0e2a 0e48 0e27 0e19 0e40 0e04 0e25 0e37 0e48 0e2d 0e19 0e17 0e35 0e48 0020 0028 0e41 0e02 0e19 002f 0e2a 0e44 0e25 0e14 0e4c 0029 0020 0e40 0e04 0e25 0e37 0e48 0e2d 0e19 0e17 0e35 0e48 0e23 0e32 0e1a 0e23 0e37 0e48 0e19 0e15 0e25 0e2d 0e14 0e0a 0e48 0e27 0e07 0020 0e44 0e21 0e48 0e15 0e34 0e14 0e02 0e31 0e14',
  '0028 0e0a 0e19 0e34 0e14 0e2a 0e31 0e21 0e1c 0e31 0e2a 0029 0020 0e04 0e21 0e21 0e35 0e14 002f 0e2b 0e21 0e38 0e14 0e44 0e21 0e48 0e2a 0e36 0e01 0020 0e44 0e21 0e48 0e1a 0e34 0e48 0e19 0020 0e44 0e21 0e48 0e07 0e2d 0020 0028 0e15 0e34 0e4a 0e01 0e2b 0e32 0e01 0e44 0e21 0e48 0e40 0e01 0e35 0e48 0e22 0e27 0e02 0e49 0e2d 0e07 0029',
  '0e2b 0e21 0e38 0e14 0e2b 0e23 0e37 0e2d 0e08 0e34 0e4a 0e01 0e15 0e31 0e49 0e07 0e23 0e30 0e22 0e30 0e40 0e01 0e08 0e41 0e19 0e48 0e19 0020 0e44 0e21 0e48 0e2b 0e25 0e27 0e21 0e04 0e25 0e2d 0e19 0020 0e44 0e21 0e48 0e2a 0e36 0e01 0e1c 0e34 0e14 0e1b 0e01 0e15 0e34',
  '0e2a 0e32 0e22 0e2a 0e31 0e0d 0e0d 0e32 0e13 0020 0e02 0e31 0e49 0e27 0e15 0e48 0e2d 0020 0e41 0e25 0e30 0e09 0e19 0e27 0e19 0e44 0e21 0e48 0e0a 0e33 0e23 0e38 0e14 0020 0e44 0e21 0e48 0e21 0e35 0e2a 0e19 0e34 0e21',
  '0028 0e0a 0e19 0e34 0e14 0e44 0e21 0e48 0e2a 0e31 0e21 0e1c 0e31 0e2a 0029 0020 0e40 0e25 0e19 0e2a 0e4c 0020 0e01 0e23 0e30 0e08 0e01 0020 0e41 0e25 0e30 0e2b 0e19 0e49 0e32 0e15 0e48 0e32 0e07 0e2a 0e30 0e2d 0e32 0e14 0020 0028 0e15 0e34 0e4a 0e01 0e2b 0e32 0e01 0e44 0e21 0e48 0e40 0e01 0e35 0e48 0e22 0e27 0e02 0e49 0e2d 0e07 0029',
  '0e2d 0e38 0e48 0e19 0e40 0e04 0e23 0e37 0e48 0e2d 0e07 0e15 0e32 0e21 0e1c 0e39 0e49 0e1c 0e25 0e34 0e15 0020 0028 0e1b 0e01 0e15 0e34 0020 0031 0035 2013 0033 0030 0020 0e19 0e32 0e17 0e35 0020 0e0a 0e19 0e34 0e14 0e2a 0e31 0e21 0e1c 0e31 0e2a 002c 0020 0033 0030 2013 0036 0030 0020 0e19 0e32 0e17 0e35 0020 0e0a 0e19 0e34 0e14 0e2d 0e2d 0e1b 0e15 0e34 0e04 0e31 0e25 0029 0020 0e04 0e48 0e32 0e41 0e2a 0e14 0e07 0e1c 0e25 0e19 0e34 0e48 0e07 0020 0e44 0e21 0e48 0e14 0e23 0e34 0e1f 0e15 0e4c 002f 0e01 0e23 0e30 0e42 0e14 0e14',
  '0e0a 0e34 0e49 0e19 0e2a 0e48 0e27 0e19 0e40 0e1b 0e25 0e35 0e48 0e22 0e19 0e44 0e14 0e49 0020 0028 0e43 0e1a 0e21 0e35 0e14 0020 0e41 0e02 0e19 0e15 0e48 0e2d 0020 0e0a 0e38 0e14 0e40 0e25 0e19 0e2a 0e4c 0029 0020 0e04 0e23 0e1a 0e15 0e32 0e21 0e17 0e30 0e40 0e1a 0e35 0e22 0e19',
  '0e15 0e31 0e27 0e40 0e04 0e23 0e37 0e48 0e2d 0e07 0e41 0e25 0e30 0e0a 0e34 0e49 0e19 0e2a 0e48 0e27 0e19 0e40 0e1b 0e25 0e35 0e48 0e22 0e19 0e44 0e14 0e49 0e21 0e35 0e1b 0e49 0e32 0e22 0e23 0e30 0e1a 0e38 0020 0049 0044 0020 002f 0020 0e2b 0e21 0e32 0e22 0e40 0e25 0e02 0e40 0e04 0e23 0e37 0e48 0e2d 0e07',
].map(chars);

const INS_ENGLISH = [
  'Moving parts (arms / slides) move smoothly over the full range, no sticking',
  '(Contact type) Knife edges / pins not worn, chipped or bent (tick if N/A)',
  'Gauge-length pins / setting jig tight, no free play, no abnormal wear',
  'Cables, connectors and insulation undamaged, no corrosion',
  '(Non-contact type) Lens / mirror / window clean (tick if N/A)',
  `Warm-up done per manufacturer (default 15${EN_DASH}30 min contact, 30${EN_DASH}60 min optical); display stable, no drift or jumps`,
  'Exchangeable parts (blades, extension arms, lens sets) complete per register',
  'Body and exchangeable parts labelled with ID / serial',
];

/** §1: the 8 inspection checks (X15), the system / range boxes, the record-head resolution (X13). */
export const EXTENSOMETER_RECORD_INPUTS: RecordInputField[] = [
  ...INS_ENGLISH.map((english, i) => ({
    id: `INS${i + 1}`,
    label: `${english} / ${INS_THAI[i]}`,
    type: 'checkbox' as const,
    mustBeTicked: true,
  })),
  { id: 'R1', label: 'Range 1 calibrated', type: 'checkbox' },
  { id: 'R2', label: 'Range 2 calibrated', type: 'checkbox' },
  { id: 'R3', label: 'Range 3 calibrated', type: 'checkbox' },
  { id: 'R1DEC', label: 'Range 1 is Decreasing (unticked = Increasing)', type: 'checkbox' },
  { id: 'R2DEC', label: 'Range 2 is Decreasing (unticked = Increasing)', type: 'checkbox' },
  { id: 'R3DEC', label: 'Range 3 is Decreasing (unticked = Increasing)', type: 'checkbox' },
  { id: 'NC', label: 'Non-contact extensometer (unticked = Contact)', type: 'checkbox' },
  { id: 'GLVAR', label: 'Variable gauge length (unticked = Fixed)', type: 'checkbox' },
  { id: 'SPEC', label: 'Gauge length defined by the specimen (no gauge-length check)', type: 'checkbox' },
  { id: 'INDIR', label: 'Gauge length checked by the Indirect method (unticked = Direct)', type: 'checkbox' },
  { id: 'ANALOG', label: 'Analog indicator (unticked = Digital)', type: 'checkbox' },
  { id: 'ASLEFT', label: 'As-left, after adjustment (unticked = As-found)', type: 'checkbox' },
  {
    id: 'LMAX',
    label:
      'Digital: highest reading l_max,obs, extensometer at rest, watched 10 s (mm; 0 if analog) / ' +
      chars('0e14 0e34 0e08 0e34 0e17 0e31 0e25 003a 0020 0e04 0e48 0e32 0e2a 0e39 0e07 0e2a 0e38 0e14 0e17 0e35 0e48 0e2d 0e48 0e32 0e19 0e44 0e14 0e49 0020 0e02 0e13 0e30 0e40 0e2d 0e47 0e01 0e0b 0e4c 0e40 0e17 0e19 0e42 0e0b 0e21 0e34 0e40 0e15 0e2d 0e23 0e4c 0e2d 0e22 0e39 0e48 0e19 0e34 0e48 0e07 0020 0e2a 0e31 0e07 0e40 0e01 0e15 0020 0031 0030 0020 0e27 0e34 0e19 0e32 0e17 0e35 0020 0028 006d 006d 003b 0020 0e43 0e2a 0e48 0020 0030 0020 0e16 0e49 0e32 0e40 0e1b 0e47 0e19 0e41 0e1a 0e1a 0e40 0e02 0e47 0e21 0029'),
    type: 'number',
  },
  {
    id: 'LMIN',
    label:
      'Digital: lowest reading l_min,obs, extensometer at rest, watched 10 s (mm; 0 if analog) / ' +
      chars('0e14 0e34 0e08 0e34 0e17 0e31 0e25 003a 0020 0e04 0e48 0e32 0e15 0e48 0e33 0e2a 0e38 0e14 0e17 0e35 0e48 0e2d 0e48 0e32 0e19 0e44 0e14 0e49 0020 0e02 0e13 0e30 0e40 0e2d 0e47 0e01 0e0b 0e4c 0e40 0e17 0e19 0e42 0e0b 0e21 0e34 0e40 0e15 0e2d 0e23 0e4c 0e2d 0e22 0e39 0e48 0e19 0e34 0e48 0e07 0020 0e2a 0e31 0e07 0e40 0e01 0e15 0020 0031 0030 0020 0e27 0e34 0e19 0e32 0e17 0e35 0020 0028 006d 006d 003b 0020 0e43 0e2a 0e48 0020 0030 0020 0e16 0e49 0e32 0e40 0e1b 0e47 0e19 0e41 0e1a 0e1a 0e40 0e02 0e47 0e21 0029'),
    type: 'number',
  },
  {
    id: 'LD',
    label:
      'Digital: one step of the last digit, used when highest = lowest (mm; 0 if analog) / ' +
      chars('0e14 0e34 0e08 0e34 0e17 0e31 0e25 003a 0020 0e04 0e48 0e32 0020 0031 0020 0e02 0e31 0e49 0e19 0e02 0e2d 0e07 0e2b 0e25 0e31 0e01 0e2a 0e38 0e14 0e17 0e49 0e32 0e22 0020 0e43 0e0a 0e49 0e40 0e21 0e37 0e48 0e2d 0e04 0e48 0e32 0e2a 0e39 0e07 0e2a 0e38 0e14 0e40 0e17 0e48 0e32 0e01 0e31 0e1a 0e04 0e48 0e32 0e15 0e48 0e33 0e2a 0e38 0e14 0020 0028 006d 006d 003b 0020 0e43 0e2a 0e48 0020 0030 0020 0e16 0e49 0e32 0e40 0e1b 0e47 0e19 0e41 0e1a 0e1a 0e40 0e02 0e47 0e21 0029'),
    type: 'number',
  },
  {
    id: 'AB',
    label:
      'Analog: pointer width b (mm; 0 if digital) / ' +
      chars('0e41 0e1a 0e1a 0e40 0e02 0e47 0e21 003a 0020 0e04 0e27 0e32 0e21 0e01 0e27 0e49 0e32 0e07 0e02 0e2d 0e07 0e40 0e02 0e47 0e21 0e0a 0e35 0e49 0020 0062 0020 0028 006d 006d 003b 0020 0e43 0e2a 0e48 0020 0030 0020 0e16 0e49 0e32 0e40 0e1b 0e47 0e19 0e14 0e34 0e08 0e34 0e17 0e31 0e25 0029'),
    type: 'number',
  },
  {
    id: 'AA',
    label:
      'Analog: scale spacing a, distance between neighbouring scale marks (mm; 0 if digital) / ' +
      chars('0e41 0e1a 0e1a 0e40 0e02 0e47 0e21 003a 0020 0e23 0e30 0e22 0e30 0e2b 0e48 0e32 0e07 0e23 0e30 0e2b 0e27 0e48 0e32 0e07 0e02 0e35 0e14 0e2a 0e40 0e01 0e25 0e17 0e35 0e48 0e2d 0e22 0e39 0e48 0e15 0e34 0e14 0e01 0e31 0e19 0020 0061 0020 0028 006d 006d 003b 0020 0e43 0e2a 0e48 0020 0030 0020 0e16 0e49 0e32 0e40 0e1b 0e47 0e19 0e14 0e34 0e08 0e34 0e17 0e31 0e25 0029'),
    type: 'number',
  },
  {
    id: 'AI',
    label:
      `Analog: value of one scale interval i (${MICRO}m/div; 0 if digital) / ` +
      chars('0e41 0e1a 0e1a 0e40 0e02 0e47 0e21 003a 0020 0e04 0e48 0e32 0e02 0e2d 0e07 0e2a 0e40 0e01 0e25 0020 0031 0020 0e0a 0e48 0e2d 0e07 0020 0069 0020 0028 00b5 006d 002f 0e0a 0e48 0e2d 0e07 003b 0020 0e43 0e2a 0e48 0020 0030 0020 0e16 0e49 0e32 0e40 0e1b 0e47 0e19 0e14 0e34 0e08 0e34 0e17 0e31 0e25 0029'),
    type: 'number',
  },
];

// ── Directions = ranges (Settings → Directions) ─────────────────────────────

export const EXTENSOMETER_DIRECTIONS: TemplateDirection[] = [
  { id: 'R1', label: 'Range 1', enabledBy: 'R1' },
  { id: 'R2', label: 'Range 2', enabledBy: 'R2' },
  { id: 'R3', label: 'Range 3', enabledBy: 'R3' },
];

/** X10 / X13: typed once per range - Le used, the r override, up to 3 gauge-length sets of 3 readings. */
export const EXTENSOMETER_DIRECTION_INPUTS: DirectionInputField[] = [
  { id: 'LEU', label: 'Le used (mm)' },
  { id: 'RU', label: `r override (${MICRO}m, 0 = use the record-head r)` },
  ...[1, 2, 3].flatMap((set) => [
    { id: `LE${set}`, label: `Gauge-length set ${set}: nominal Le (mm, 0 = not used)` },
    { id: `G${set}A`, label: `Gauge-length set ${set}: reading 1 (mm)` },
    { id: `G${set}B`, label: `Gauge-length set ${set}: reading 2 (mm)` },
    { id: `G${set}C`, label: `Gauge-length set ${set}: reading 3 (mm)` },
  ]),
];

// ── Environment rounds (Settings → Round count 18, Environment rounds) ──────

/** Entry i is round i+1. Start and end temperature of each of the 3 runs per range; no %RH (§1). */
export const EXTENSOMETER_ENVIRONMENT_ROUNDS: EnvironmentRoundSetting[] = [1, 2, 3].flatMap((range) =>
  [1, 2, 3].flatMap((run) => [
    { label: `Range ${range} Run ${run} start`, requiredWhen: [`R${range}`] },
    { label: `Range ${range} Run ${run} end`, requiredWhen: [`R${range}`] },
  ]),
);

// ── Per-record standards (fixture only; the Builder shows nothing for it) ────

/** X5 / X17: the caliper or CAL-DMN-001/002, picked once per record; read as RSTD_GL_K1, RSTD_GL_K2. */
export const EXTENSOMETER_RECORD_STANDARDS: RecordStandardSetting[] = [
  { id: 'GL', label: 'Gauge-length instrument', categories: ['DMN'] },
];

// ── Custom functions (Functions tab) ────────────────────────────────────────

/** Class codes: 1 = class 0.2, 2 = 0.5, 3 = 1, 4 = 2, 99 = out of class; the worst is the MAX. */
export const EXTENSOMETER_CUSTOM_FUNCTIONS: CustomFunction[] = [
  {
    // ISO 9513 Table 2, bias: relative q (%) OR absolute qb (µm) within the limit (P4).
    name: 'clsq',
    params: ['q', 'qb'],
    expression:
      '1 if ABS(q) <= 0.2 or ABS(qb) <= 0.6 else (2 if ABS(q) <= 0.5 or ABS(qb) <= 1.5 else ' +
      '(3 if ABS(q) <= 1.0 or ABS(qb) <= 3.0 else (4 if ABS(q) <= 2.0 or ABS(qb) <= 6.0 else 99)))',
  },
  {
    // ISO 9513 Table 2, resolution: relative a_res (%) OR r (µm).
    name: 'clsr',
    params: ['a', 'r'],
    expression:
      '1 if a <= 0.10 or r <= 0.2 else (2 if a <= 0.25 or r <= 0.5 else (3 if a <= 0.50 or r <= 1.0 else ' +
      '(4 if a <= 1.0 or r <= 2.0 else 99)))',
  },
  {
    // ISO 9513 Table B.1, the calibration apparatus: expanded bias EB/x (%) OR EB (µm).
    name: 'clsa',
    params: ['e', 'b'],
    expression:
      '1 if e <= 0.08 or b <= 0.27 else (2 if e <= 0.20 or b <= 0.67 else (3 if e <= 0.40 or b <= 1.3 else ' +
      '(4 if e <= 0.80 or b <= 2.7 else 99)))',
  },
  {
    // ISO 9513 Table 2, gauge length: relative q_Le (%) only.
    name: 'clsle',
    params: ['q'],
    expression: '1 if ABS(q) <= 0.2 else (2 if ABS(q) <= 0.5 else (3 if ABS(q) <= 1.0 else (4 if ABS(q) <= 2.0 else 99)))',
  },
  {
    name: 'clsname',
    params: ['c'],
    expression: '"0.2" if c == 1 else ("0.5" if c == 2 else ("1" if c == 3 else ("2" if c == 4 else "Out of class")))',
  },
  {
    // §5 round UP to 2 significant figures. The inner ROUND(…, 9) stops 0.14*100 = 14.000000000000002
    // from rounding up to 15 (PHASE_60_RESULT §1 B).
    name: 'up2',
    params: ['x'],
    expression: '-INT(-ROUND(x * 10**(1 - INT(LOG10(ABS(x)))), 9)) / 10**(1 - INT(LOG10(ABS(x))))',
  },
];

// ── Section M (Columns tab) ─────────────────────────────────────────────────

const TYPED: Array<Pick<RecordColumn, 'id' | 'label' | 'type'>> = [
  { id: 'NOM', label: 'Nominal (mm)', type: 'number' },
  { id: 'STD', label: 'Standard', type: 'standard' },
  ...[1, 2, 3].flatMap((run) => [
    { id: `LI${run}`, label: `Run ${run} extensometer li (mm)`, type: 'number' as const },
    { id: `LT${run}`, label: `Run ${run} standard lt (mm)`, type: 'number' as const },
  ]),
];

type Formula = [string, string, string];

/** One [id, label, expression] per n in `ns`. */
const each = (ns: number[], make: (n: number) => Formula): Formula[] => ns.map(make);

/**
 * X10 / P6: the value of the gauge-length set whose Le = "Le used" (set 1, 2,
 * then 3; a set with Le 0 is not used), 0 when specimen-defined. No match is
 * 1 / 0 - an invalid-computation cell, so commit is refused.
 */
const leUsed = (perSet: (set: number) => string): string =>
  '0 if REC_SPEC == 1 else ' +
  `(${perSet(1)} if DIR_IN_LEU == DIR_IN_LE1 and DIR_IN_LE1 > 0 else ` +
  `(${perSet(2)} if DIR_IN_LEU == DIR_IN_LE2 and DIR_IN_LE2 > 0 else ` +
  `(${perSet(3)} if DIR_IN_LEU == DIR_IN_LE3 and DIR_IN_LE3 > 0 else 1 / 0)))`;

/** id, label, expression - in the order they appear in the section. */
const FORMULAS: Formula[] = [
  // §3 bias per run, li and lt in mm
  ...each([1, 2, 3], (n) => [`Q${n}`, `Relative bias run ${n} (%)`, `(M_LI${n} - M_LT${n}) / M_LT${n} * 100`]),
  ...each([1, 2, 3], (n) => [`QB${n}`, `Absolute bias run ${n} (${MICRO}m)`, `(M_LI${n} - M_LT${n}) * 1000`]),
  ['QAVG', 'Mean relative bias (%)', 'AVERAGE(M_Q1, M_Q2, M_Q3)'],
  ['DQ', 'Spread of relative bias (%)', 'MAX(M_Q1, M_Q2, M_Q3) - MIN(M_Q1, M_Q2, M_Q3)'],
  [
    'QBP',
    `Largest absolute bias (${MICRO}m)`,
    'M_QB1 if ABS(M_QB1) >= ABS(M_QB2) and ABS(M_QB1) >= ABS(M_QB3) else (M_QB2 if ABS(M_QB2) >= ABS(M_QB3) else M_QB3)',
  ],
  ['LIAVG', 'Mean li (mm)', 'AVERAGE(M_LI1, M_LI2, M_LI3)'],
  ['X', 'Mean lt (mm)', 'AVERAGE(M_LT1, M_LT2, M_LT3)'],
  // §3 resolution (X13, P2): analog b / a * i; digital half the 10 s spread, or the last digit when steady
  [
    'RREC',
    `Record-head resolution (${MICRO}m)`,
    'REC_AB / REC_AA * REC_AI if REC_ANALOG == 1 else ' +
      '(REC_LD * 1000 if REC_LMAX == REC_LMIN else ABS(REC_LMAX - REC_LMIN) / 2 * 1000)',
  ],
  ['R', `Resolution used r (${MICRO}m)`, 'DIR_IN_RU if DIR_IN_RU > 0 else M_RREC'],
  ['ARES', 'Relative resolution (%)', 'M_R / 1000 / ABS(M_LIAVG) * 100'],
  // §2 the row standard at x = mean lt (mm); X8 its own error enters the expanded bias
  ['USTD', 'U standard at x (mm)', 'MAX(STD_K1, STD_K2 / 100 * M_X)'],
  ['BSTD', 'Bias standard at x (mm)', 'MAX(STD_K3, STD_K4 / 100 * M_X)'],
  ['EB', 'Expanded bias of apparatus (mm)', 'M_BSTD + M_USTD'],
  // §3 classes (codes)
  ...each([1, 2, 3], (n) => [`CB${n}`, `Bias class run ${n} (code)`, `clsq(M_Q${n}, M_QB${n})`]),
  ['CR', 'Resolution class (code)', 'clsr(M_ARES, M_R)'],
  ['CA', 'Apparatus class (code)', 'clsa(M_EB / M_X * 100, M_EB * 1000)'],
  ['CP', 'Point class (code)', 'MAX(M_CB1, M_CB2, M_CB3, M_CR, M_CA)'],
  ['CPT', 'Point class', 'clsname(M_CP)'],
  ['CAT', 'Apparatus class', 'clsname(M_CA)'],
  // §3 / X10 gauge length, per range
  ...each([1, 2, 3], (m) => [`GM${m}`, `Gauge-length set ${m} mean (mm)`, `AVERAGE(DIR_IN_G${m}A, DIR_IN_G${m}B, DIR_IN_G${m}C)`]),
  ...each([1, 2, 3], (m) => [
    `QL${m}`,
    `Gauge-length set ${m} error (%)`,
    `0 if DIR_IN_LE${m} == 0 else (M_GM${m} - DIR_IN_LE${m}) / DIR_IN_LE${m} * 100`,
  ]),
  ...each([1, 2, 3], (m) => [
    `CG${m}`,
    `Gauge-length set ${m} class (code)`,
    `0 if REC_SPEC == 1 or DIR_IN_LE${m} == 0 else clsle(M_QL${m})`,
  ]),
  ['CG', 'Gauge-length class (code)', 'MAX(M_CG1, M_CG2, M_CG3)'],
  ['LEM', 'Le used: mean reading (mm)', leUsed((m) => `M_GM${m}`)],
  ['LES', 'Le used: s of 3 readings (mm)', leUsed((m) => `STDEV(DIR_IN_G${m}A, DIR_IN_G${m}B, DIR_IN_G${m}C)`)],
  // §4 u_L (X9: setting + instrument, no |q_Le| term; 0 if specimen-defined)
  [
    'UGLC',
    'u gauge-length instrument (%)',
    '0 if REC_SPEC == 1 else MAX(RSTD_GL_K1, RSTD_GL_K2 / 100 * M_LEM) / 2 / M_LEM * 100',
  ],
  ['UGLR', 'u gauge-length repeatability (%)', '0 if REC_SPEC == 1 else M_LES / SQRT(3) / M_LEM * 100'],
  ['UL', 'u_L gauge length (%)', 'RSS(M_UGLC, M_UGLR)'],
  // §1 / X21 the range's six temperatures; an unticked range's rounds are absent, read only in the lazy branch
  ...each([1, 2, 3, 4, 5, 6], (j) => [
    `T${j}`,
    `Range temperature ${j} (deg C)`,
    `ENV_TEMP_R${j} if DIR_IS_R1 == 1 else (ENV_TEMP_R${j + 6} if DIR_IS_R2 == 1 else ENV_TEMP_R${j + 12})`,
  ]),
  ['TAVG', 'Mean temperature (deg C)', 'AVERAGE(M_T1, M_T2, M_T3, M_T4, M_T5, M_T6)'],
  ['TMAX', 'Highest temperature (deg C)', 'MAX(M_T1, M_T2, M_T3, M_T4, M_T5, M_T6)'],
  ['TMIN', 'Lowest temperature (deg C)', 'MIN(M_T1, M_T2, M_T3, M_T4, M_T5, M_T6)'],
  ['TW', 'Temperature out of limits', '1 if M_TMIN < 18 or M_TMAX > 28 or M_TMAX - M_TMIN > 2 else 0'],
  // §4 uncertainty, all %, sensitivity 1 (X22: no u_op)
  ['UB', 'u_b repeatability (%)', 'STDEV(M_Q1, M_Q2, M_Q3) / SQRT(3)'],
  ['UCAL', 'u_cal standard (%)', 'M_EB / 2 / M_X * 100'],
  ['UA', 'u_A temperature (%)', 'STD_K5 * ABS(M_TAVG - STD_K6) / SQRT(3)'],
  ['UBS', 'u_B standard (%)', 'M_USTD / M_X * 100 / SQRT(3)'],
  ['UD', 'u_D (0: lt used as read)', '0'],
  ['URS', 'u_r,std standard resolution (%)', 'STD_K7 / 1000 / M_X * 100 / (2 * SQRT(3))'],
  ['USTDC', 'u_std combined standard (%)', 'RSS(M_UCAL, M_UA, M_UBS, M_UD, M_URS)'],
  ['UR', 'u_r resolution (%)', 'M_ARES / (2 * SQRT(3))'],
  ['UAL', 'u_al alignment (%)', '(0.0175**2 / 2 - 0.0175**4 / 24) * 100 / SQRT(3)'],
  ['UQ', 'u_q combined (%)', 'RSS(M_UR, M_UB, M_USTDC, M_UL, M_UAL)'],
  [
    'NU',
    'Effective DoF',
    '1000000 if M_UB**4 / 2 + M_UGLR**4 / 2 == 0 else MIN(1000000, M_UQ**4 / (M_UB**4 / 2 + M_UGLR**4 / 2))',
  ],
  // TINV truncates the degrees of freedom itself (studentT.ts tinv: Math.trunc).
  ['K', 'Coverage factor k', 'TINV(0.0455, M_NU)'],
  ['UP', 'U expanded (%)', 'M_K * M_UQ'],
  ['UUM', `U expanded (${MICRO}m)`, 'M_UP * ABS(M_X) / 100 * 1000'],
  // X6: no CMC; printed U = U rounded UP to 2 significant figures
  ['REPU', 'Reported U (%)', 'up2(M_UP)'],
];

export const EXTENSOMETER_COLUMNS: RecordColumn[] = [
  ...TYPED.map((column, order) => ({ ...column, order })),
  ...FORMULAS.map(([id, label, expression], i) => ({
    id,
    label,
    order: TYPED.length + i,
    type: 'formula' as const,
    expression,
  })),
];

// ── Summary fields (Summary tab), per range ─────────────────────────────────

export const EXTENSOMETER_SUMMARY_FIELDS: SummaryField[] = [
  // X11: the range class = worst of its points and its gauge-length class.
  { id: 'CLSN', label: 'Range class (code)', type: 'number', expression: 'MAX(col_max(M_CP), col_max(M_CG))' },
  { id: 'CLS', label: 'Range class', type: 'text', expression: 'clsname(SUMMARY_CLSN)' },
  // X21 warnings (Phase 62: shown when the field is exactly 1; never block).
  {
    id: 'W5',
    label: 'Fewer than 5 points',
    type: 'number',
    expression: '1 if col_count(M_NOM) < 5 else 0',
    warning: 'fewer than 5 points in this range',
  },
  {
    id: 'W20',
    label: 'More than 20 points',
    type: 'number',
    expression: '1 if col_count(M_NOM) > 20 else 0',
    warning: 'more than 20 points in this range',
  },
  {
    id: 'WGAP',
    label: 'Point spacing',
    type: 'number',
    expression:
      '0 if col_count(M_NOM) < 2 else (1 if col_maxgap(M_NOM) > (col_max(M_NOM) - col_min(M_NOM)) / 3 else 0)',
    warning: 'a gap between neighbouring points is more than 1/3 of the range width',
  },
  {
    id: 'W10',
    label: 'Range ratio',
    type: 'number',
    expression: '0 if col_min(M_NOM) <= 0 else (1 if col_max(M_NOM) / col_min(M_NOM) > 10 else 0)',
    warning: 'largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3)',
  },
  {
    id: 'WT',
    label: 'Temperature',
    type: 'number',
    expression: 'col_max(M_TW)',
    warning: 'temperature outside 18-28 deg C, or max - min more than 2 deg C',
  },
];

export const EXTENSOMETER_TEMPLATE: RecorderTemplate = {
  id: 'extensometer-iso-9513',
  name: 'Extensometer ISO 9513',
  equipmentTypeId: '',
  roundCount: 18,
  defaultRowCount: 10,
  allowRowAdd: true,
  recordNumberFormat: {
    parts: ['EXT'],
    separator: '-',
    includeYear: false,
    yearDigits: 2,
    numberPadding: 3,
    resetPolicy: 'never',
  },
  sections: [{ id: 'M', label: 'Measurement', order: 0, columns: EXTENSOMETER_COLUMNS }],
  summaryFields: EXTENSOMETER_SUMMARY_FIELDS,
  customFunctions: EXTENSOMETER_CUSTOM_FUNCTIONS,
  recordInputs: EXTENSOMETER_RECORD_INPUTS,
  environmentRounds: EXTENSOMETER_ENVIRONMENT_ROUNDS,
  directions: EXTENSOMETER_DIRECTIONS,
  directionInputs: EXTENSOMETER_DIRECTION_INPUTS,
  // Phase 88C2 (owner rulings R1 / R2, 2026-11-30): record-page layout only.
  // The gauge-length sets as a table under LEU / RU, and no per-range
  // Resolution / Unit boxes (this template never reads UUC_RES / UUC_TO_N).
  hideDirectionUucBoxes: true,
  directionInputTable: {
    columns: ['Nominal Le (mm, 0 = not used)', 'Reading 1 (mm)', 'Reading 2 (mm)', 'Reading 3 (mm)'],
    rows: [
      { label: 'Set 1', inputIds: ['LE1', 'G1A', 'G1B', 'G1C'] },
      { label: 'Set 2', inputIds: ['LE2', 'G2A', 'G2B', 'G2C'] },
      { label: 'Set 3', inputIds: ['LE3', 'G3A', 'G3B', 'G3C'] },
    ],
  },
  standardCategories: ['DMN'],
  recordStandards: EXTENSOMETER_RECORD_STANDARDS,
  status: 'draft',
  version: 0,
  createdAt: new Date('2026-11-29T00:00:00Z'),
  updatedAt: new Date('2026-11-29T00:00:00Z'),
  createdBy: 'phase88c',
  updatedBy: 'phase88c',
};
