/**
 * crossheadE2658Template.ts
 *
 * Phase 67E: the "Crosshead Speed ASTM E2658" recorder template, as the owner
 * imports it with scripts/importRecorderTemplate.ts (export
 * CROSSHEAD_SPEED_TEMPLATE) — as a DRAFT, never published in this phase.
 * phase67eCrossheadSpeedTemplate.test.ts runs it through the real calculator
 * on job SCS-CAL-26040 and compares every number with
 * docs/CROSSHEAD_E2658_SPEC.md §8.
 *
 * Spec references: §1 record inputs, §2 the standards (displacement K1-K4 per
 * row, stopwatch K1-K3 per record), §3 row calculations, §4 classification
 * (ASTM E2658-15 Table 1, % only), §5 uncertainty in % of speed, §6 the 1/3
 * warning (Phase 62 summary-field warning). mm/min only.
 *
 * Owner decisions (2026-10-27 spec, 2026-10-31 Phase 67E):
 *   - the preliminary inspection is Displacement's six checks, INS5 reworded
 *     for speed; all six must be ticked to commit;
 *   - the stopwatch is picked once per record from category ELC
 *     (`recordStandards`, read as RSTD_SW_K1..K3, Phase 67B); the displacement
 *     standard per row from DMN; the standard's equation is NOT applied (as
 *     Displacement);
 *   - CMC 0.35 % at every speed; printed U = up2(MAX(U, CMC)); k from
 *     TINV(0.0455, nu_eff), nu_eff truncated (ruling R1, 2026-10-27);
 *   - the 1/3 rule warns only; a direction of class N/A shows no 1/3 warning
 *     (the Displacement ruling, carried over);
 *   - not attached to an equipment type (`equipmentTypeId` empty; the import
 *     names "UTM - Crosshead Speed"); no direction inputs, no report blocks
 *     (Phase 67F).
 *
 * Copied from crossheadE2309Template.ts, not imported: a later Displacement
 * edit must not change Speed.
 *
 * Every character outside ASCII in a template value (Thai, ⅓) is written with
 * String.fromCharCode, so no editor or tool can change it silently.
 */

import type {
  CustomFunction,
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

const ONE_THIRD = String.fromCharCode(0x2153); // ⅓

// ── Record inputs (Settings → Record inputs) ────────────────────────────────

/** Thai half of each inspection label: INS1-4 and INS6 as Displacement, INS5 the owner's speed text. */
const INS_THAI = [
  '0e44 0e21 0e48 0e21 0e35 0e23 0e2d 0e22 0e41 0e15 0e01 0e23 0e49 0e32 0e27 0020 0e2a 0e19 0e34 0e21 0020 0e2b 0e23 0e37 0e2d 0e01 0e32 0e23 0e2b 0e25 0e27 0e21 0e02 0e2d 0e07 0e19 0e47 0e2d 0e15 0e22 0e36 0e14 0e40 0e2a 0e32 0e41 0e25 0e30 0e04 0e32 0e19',
  '0e44 0e21 0e48 0e21 0e35 0e01 0e32 0e23 0e2a 0e36 0e01 0e2b 0e23 0e2d 0e23 0e38 0e19 0e41 0e23 0e07 0e2b 0e23 0e37 0e2d 0e23 0e2d 0e22 0e41 0e15 0e01 0e23 0e49 0e32 0e27 0e17 0e35 0e48 0e40 0e2b 0e47 0e19 0e44 0e14 0e49 0e0a 0e31 0e14 0e23 0e2d 0e1a 0e15 0e31 0e27 0e40 0e04 0e23 0e37 0e48 0e2d 0e07',
  '0e1b 0e32 0e01 0e08 0e31 0e1a 002f 0e41 0e1c 0e48 0e19 0e01 0e14 0e15 0e31 0e49 0e07 0e2d 0e22 0e39 0e48 0e15 0e23 0e07 0e28 0e39 0e19 0e22 0e4c 0e01 0e25 0e32 0e07 0e41 0e25 0e30 0e44 0e14 0e49 0e41 0e19 0e27 0e23 0e30 0e14 0e31 0e1a 0e14 0e49 0e27 0e22 0e2a 0e32 0e22 0e15 0e32',
  '0e01 0e32 0e23 0e40 0e04 0e25 0e37 0e48 0e2d 0e19 0e17 0e35 0e48 0e40 0e23 0e35 0e22 0e1a 0e2a 0e21 0e48 0e33 0e40 0e2a 0e21 0e2d 0020 0e44 0e21 0e48 0e01 0e23 0e30 0e15 0e38 0e01 0020 0e2b 0e23 0e37 0e2d 0e21 0e35 0e40 0e2a 0e35 0e22 0e07 0e14 0e31 0e07',
  '0e2b 0e19 0e49 0e32 0e08 0e2d 0e41 0e2a 0e14 0e07 0e1c 0e25 0e0a 0e31 0e14 0e40 0e08 0e19 0020 0e2d 0e48 0e32 0e19 0e07 0e48 0e32 0e22 0020 0e04 0e48 0e32 0e28 0e39 0e19 0e22 0e4c 0e19 0e34 0e48 0e07 0020 0e15 0e2d 0e1a 0e2a 0e19 0e2d 0e07 0e15 0e48 0e2d 0e01 0e32 0e23 0e15 0e31 0e49 0e07 0e04 0e48 0e32 0e04 0e27 0e32 0e21 0e40 0e23 0e47 0e27',
  '0e2b 0e49 0e2d 0e07 0e2a 0e30 0e2d 0e32 0e14 0020 0e44 0e21 0e48 0e21 0e35 0e41 0e23 0e07 0e2a 0e31 0e48 0e19 0e2a 0e30 0e40 0e17 0e37 0e2d 0e19 0e2b 0e23 0e37 0e2d 0e2a 0e32 0e23 0e01 0e31 0e14 0e01 0e23 0e48 0e2d 0e19 0e23 0e38 0e19 0e41 0e23 0e07',
].map(chars);

const INS_ENGLISH = [
  'No cracks, severe rust, or loose mounting bolts.',
  'Free of pronounced wear or cracks.',
  'Grips/platens visually centered and aligned',
  'Smooth, uniform travel without jerking or noise.',
  'Legible display, stable zero, responds to the speed setting.',
  'Clean, stable room, no severe vibration/corrosion.',
];

/** The six preliminary-inspection checks, then the two "performed" boxes (§1). */
export const CROSSHEAD_SPEED_RECORD_INPUTS: RecordInputField[] = [
  ...INS_ENGLISH.map((english, i) => ({
    id: `INS${i + 1}`,
    label: `${english} / ${INS_THAI[i]}`,
    type: 'checkbox' as const,
    mustBeTicked: true,
  })),
  { id: 'ASC', label: 'Ascending performed', type: 'checkbox' },
  { id: 'DES', label: 'Descending performed', type: 'checkbox' },
];

// ── Directions (Settings → Directions) ──────────────────────────────────────

export const CROSSHEAD_SPEED_DIRECTIONS: TemplateDirection[] = [
  { id: 'AS', label: 'Ascending', enabledBy: 'ASC' },
  { id: 'DS', label: 'Descending', enabledBy: 'DES' },
];

// ── Environment rounds (Settings → Round count 12, Environment rounds) ──────

/** Entry i is round i+1. Start and end temperature of each of the 3 runs per direction; no %RH (§1). */
export const CROSSHEAD_SPEED_ENVIRONMENT_ROUNDS: EnvironmentRoundSetting[] = [
  { label: 'Ascending Run 1 start', requiredWhen: ['ASC'] },
  { label: 'Ascending Run 1 end', requiredWhen: ['ASC'] },
  { label: 'Ascending Run 2 start', requiredWhen: ['ASC'] },
  { label: 'Ascending Run 2 end', requiredWhen: ['ASC'] },
  { label: 'Ascending Run 3 start', requiredWhen: ['ASC'] },
  { label: 'Ascending Run 3 end', requiredWhen: ['ASC'] },
  { label: 'Descending Run 1 start', requiredWhen: ['DES'] },
  { label: 'Descending Run 1 end', requiredWhen: ['DES'] },
  { label: 'Descending Run 2 start', requiredWhen: ['DES'] },
  { label: 'Descending Run 2 end', requiredWhen: ['DES'] },
  { label: 'Descending Run 3 start', requiredWhen: ['DES'] },
  { label: 'Descending Run 3 end', requiredWhen: ['DES'] },
];

// ── Per-record standards (fixture only; the Builder shows nothing for it) ────

/** §1/§2: the stopwatch, picked once per record from category ELC; read as RSTD_SW_K1..K3. */
export const CROSSHEAD_SPEED_RECORD_STANDARDS: RecordStandardSetting[] = [
  { id: 'SW', label: 'Stopwatch', categories: ['ELC'] },
];

// ── Custom functions (Functions tab) ────────────────────────────────────────

/**
 * clsspd / letter6 / limspd: ASTM E2658-15 Table 1 (§4), percent only — a row
 * passes class c if both max |e%| and Rep% are within its limit; 1..6 = A..F,
 * 99 = worse than F.
 */
export const CROSSHEAD_SPEED_CUSTOM_FUNCTIONS: CustomFunction[] = [
  {
    // §4 the error and repeatability limit (%) of classes A..F.
    name: 'clsspd',
    params: ['e', 'r'],
    expression:
      '1 if e <= 0.5 and r <= 0.5 else (2 if e <= 1.0 and r <= 1.0 else (3 if e <= 2.0 and r <= 2.0 else ' +
      '(4 if e <= 5.0 and r <= 5.0 else (5 if e <= 10 and r <= 10 else (6 if e <= 20 and r <= 20 else 99)))))',
  },
  {
    name: 'letter6',
    params: ['n'],
    expression:
      '"A" if n == 1 else ("B" if n == 2 else ("C" if n == 3 else ("D" if n == 4 else ("E" if n == 5 else ' +
      '("F" if n == 6 else "N/A")))))',
  },
  {
    // §6 ASTM 5.1: the allowed error (%) of class c.
    name: 'limspd',
    params: ['c'],
    expression: '0.5 if c == 1 else (1.0 if c == 2 else (2.0 if c == 3 else (5.0 if c == 4 else (10 if c == 5 else 20))))',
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
  { id: 'S', label: 'Speed setting (mm/min)', type: 'number' },
  { id: 'STD', label: 'Standard', type: 'standard' },
  ...[1, 2, 3].flatMap((run) => [
    { id: `ST${run}`, label: `Run ${run} start position (mm)`, type: 'number' as const },
    { id: `EN${run}`, label: `Run ${run} end position (mm)`, type: 'number' as const },
    { id: `TM${run}`, label: `Run ${run} time (s)`, type: 'number' as const },
  ]),
];

/** One [id, label, expression] per run 1..3. */
const perRun = (make: (run: number) => [string, string, string]) => [1, 2, 3].map(make);

/** id, label, expression — in the order they appear in the section. */
const FORMULAS: Array<[string, string, string]> = [
  // §3 row calculations
  ...perRun((run): [string, string, string] => [`D${run}`, `Travel run ${run} (mm)`, `M_EN${run} - M_ST${run}`]),
  ...perRun((run): [string, string, string] => [`V${run}`, `Actual speed run ${run} (mm/min)`, `M_D${run} * 60 / M_TM${run}`]),
  ['VAVG', 'Average actual speed (mm/min)', 'AVERAGE(M_V1, M_V2, M_V3)'],
  ...perRun((run): [string, string, string] => [`E${run}P`, `Error run ${run} (%)`, `(M_S - M_V${run}) / M_V${run} * 100`]),
  ['EMAX', 'Largest |error| (%)', 'MAX(ABS(M_E1P), ABS(M_E2P), ABS(M_E3P))'],
  ['REP', 'Repeatability (%)', 'MAX(M_E1P, M_E2P, M_E3P) - MIN(M_E1P, M_E2P, M_E3P)'],
  // §4 classification
  ['CLSN', 'Class (number)', 'clsspd(M_EMAX, M_REP)'],
  ['CLS', 'Class', 'letter6(M_CLSN)'],
  // §5 uncertainty, % of speed
  ['DAVG', 'Average travel (mm)', 'AVERAGE(M_D1, M_D2, M_D3)'],
  ['TAVG', 'Average time (s)', 'AVERAGE(M_TM1, M_TM2, M_TM3)'],
  ['USTD', 'U standard at travel (mm)', 'MAX(STD_K1, STD_K2 / 100 * M_DAVG)'],
  ['BSTD', 'Bias standard at travel (mm)', 'MAX(STD_K3, STD_K4 / 100 * M_DAVG)'],
  ['USD', 'u repeatability (%)', 'STDEV(M_V1, M_V2, M_V3) / SQRT(3) / M_VAVG * 100'],
  ['UCALD', 'u cal. displacement std (%)', 'M_USTD / 2 / M_DAVG * 100'],
  ['UDRD', 'u drift displacement std (%)', 'M_USTD / SQRT(3) / M_DAVG * 100'],
  ['UBSD', 'u bias displacement std (%)', 'M_BSTD / SQRT(3) / M_DAVG * 100'],
  ['UCALT', 'u cal. stopwatch (%)', 'RSTD_SW_K1 / 2'],
  ['UDRT', 'u drift stopwatch (%)', 'RSTD_SW_K1 / SQRT(3)'],
  ['UBST', 'u bias stopwatch (%)', 'RSTD_SW_K2 / SQRT(3)'],
  ['URST', 'u resolution stopwatch (%)', 'SQRT(2) * RSTD_SW_K3 / (2 * SQRT(3)) / M_TAVG * 100'],
  ['URSS', 'u resolution setting (%)', 'UUC_RES / (2 * SQRT(3)) / M_S * 100'],
  ['UC', 'u combined (%)', 'RSS(M_USD, M_UCALD, M_UDRD, M_UBSD, M_UCALT, M_UDRT, M_UBST, M_URST, M_URSS)'],
  ['NU', 'Effective DoF', '1000000 if M_USD == 0 else MIN(1000000, M_UC**4 / (M_USD**4 / 2))'],
  ['K', 'Coverage factor k', 'TINV(0.0455, M_NU)'],
  ['UP', 'U expanded (%)', 'M_K * M_UC'],
  ['CMC', 'CMC (%)', '0.35'],
  ['REPU', 'Reported U (%)', 'up2(MAX(M_UP, M_CMC))'],
  // §6 check (warning only)
  ['UREF', 'U of the standards (%)', 'SQRT((M_USTD / M_DAVG * 100)**2 + RSTD_SW_K1**2)'],
  ['T3', `Standards U > ${ONE_THIRD} allowed error`, '0 if M_CLSN >= 99 else (1 if M_UREF > limspd(M_CLSN) / 3 else 0)'],
];

export const CROSSHEAD_SPEED_COLUMNS: RecordColumn[] = [
  ...TYPED.map((column, order) => ({ ...column, order })),
  ...FORMULAS.map(([id, label, expression], i) => ({
    id,
    label,
    order: TYPED.length + i,
    type: 'formula' as const,
    expression,
  })),
];

// ── Summary fields (Summary tab), per direction ─────────────────────────────

export const CROSSHEAD_SPEED_SUMMARY_FIELDS: SummaryField[] = [
  { id: 'CLSN', label: 'Direction class (number)', type: 'number', expression: 'col_max(M_CLSN)' },
  { id: 'CLS', label: 'Direction class', type: 'text', expression: 'letter6(SUMMARY_CLSN)' },
  {
    id: 'T3W',
    label: `Standards U over ${ONE_THIRD} of the allowed error`,
    type: 'number',
    // A direction of class N/A shows no 1/3 warning (the Displacement ruling, carried over).
    expression: '0 if SUMMARY_CLSN >= 99 else col_max(M_T3)',
    warning: "at {POINTS_WHERE(M_S, M_T3)} mm/min the standards' U exceeds 1/3 of the allowed error",
  },
];

export const CROSSHEAD_SPEED_TEMPLATE: RecorderTemplate = {
  id: 'crosshead-astm-e2658',
  name: 'Crosshead Speed ASTM E2658',
  equipmentTypeId: '',
  roundCount: 12,
  defaultRowCount: 10,
  allowRowAdd: true,
  recordNumberFormat: {
    parts: ['CHS'],
    separator: '-',
    includeYear: false,
    yearDigits: 2,
    numberPadding: 3,
    resetPolicy: 'never',
  },
  sections: [{ id: 'M', label: 'Measurement', order: 0, columns: CROSSHEAD_SPEED_COLUMNS }],
  summaryFields: CROSSHEAD_SPEED_SUMMARY_FIELDS,
  customFunctions: CROSSHEAD_SPEED_CUSTOM_FUNCTIONS,
  recordInputs: CROSSHEAD_SPEED_RECORD_INPUTS,
  environmentRounds: CROSSHEAD_SPEED_ENVIRONMENT_ROUNDS,
  directions: CROSSHEAD_SPEED_DIRECTIONS,
  standardCategories: ['DMN'],
  recordStandards: CROSSHEAD_SPEED_RECORD_STANDARDS,
  status: 'draft',
  version: 0,
  createdAt: new Date('2026-10-31T00:00:00Z'),
  updatedAt: new Date('2026-10-31T00:00:00Z'),
  createdBy: 'phase67e',
  updatedBy: 'phase67e',
};
