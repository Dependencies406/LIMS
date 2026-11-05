/**
 * crossheadE2309Template.ts
 *
 * Phase 63: the "Crosshead Displacement ASTM E2309" recorder template, as the
 * owner imports it with scripts/importRecorderTemplate.ts (export
 * CROSSHEAD_TEMPLATE) — as a DRAFT, never published in this phase.
 * phase63CrossheadTemplate.test.ts runs it through the real calculator on job
 * SCS-CAL-26040 and compares every number with docs/CROSSHEAD_E2309_SPEC.md §9.
 *
 * Spec references: §1 record inputs, §3 row calculations, §4 classification
 * (ASTM Table 1, the GREATER of fixed or relative), §5 uncertainty, §6 the
 * lower-limit and 1/3 warnings (Phase 62 summary-field warnings). mm only
 * (§10): no UUC_TO_N, REPORT_TO_N, STD_TO_N or STD_C* anywhere.
 *
 * Owner decisions 2026-10-24:
 *   - the preliminary inspection is Force's six checks, INS5 reworded for
 *     displacement; all six must be ticked to commit;
 *   - the standard's equation is NOT applied: B1..B3 are already mm, and the
 *     standard's own error goes into u_bias (STD_K3/K4), not corrected;
 *   - a direction of class N/A (worse than D) has no Lower Limit ("-") and
 *     shows neither warning (ruling in the Phase 63 session: T3W is guarded
 *     by SUMMARY_CLSN like LLW, which the prompt's T3W formula was not);
 *   - not attached to an equipment type (`equipmentTypeId` empty, as Force);
 *     no direction inputs, no report blocks (Phase 64).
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
  SummaryField,
  TemplateDirection,
} from '../../../types';

/** Space-separated UTF-16 code units, hex, as one string. */
const chars = (hex: string) => String.fromCharCode(...hex.split(' ').map((h) => parseInt(h, 16)));

const ONE_THIRD = String.fromCharCode(0x2153); // ⅓

// ── Record inputs (Settings → Record inputs) ────────────────────────────────

/** Thai half of each inspection label: INS1-4 and INS6 as Force, INS5 the owner's displacement text. */
const INS_THAI = [
  '0e44 0e21 0e48 0e21 0e35 0e23 0e2d 0e22 0e41 0e15 0e01 0e23 0e49 0e32 0e27 0020 0e2a 0e19 0e34 0e21 0020 0e2b 0e23 0e37 0e2d 0e01 0e32 0e23 0e2b 0e25 0e27 0e21 0e02 0e2d 0e07 0e19 0e47 0e2d 0e15 0e22 0e36 0e14 0e40 0e2a 0e32 0e41 0e25 0e30 0e04 0e32 0e19',
  '0e44 0e21 0e48 0e21 0e35 0e01 0e32 0e23 0e2a 0e36 0e01 0e2b 0e23 0e2d 0e23 0e38 0e19 0e41 0e23 0e07 0e2b 0e23 0e37 0e2d 0e23 0e2d 0e22 0e41 0e15 0e01 0e23 0e49 0e32 0e27 0e17 0e35 0e48 0e40 0e2b 0e47 0e19 0e44 0e14 0e49 0e0a 0e31 0e14 0e23 0e2d 0e1a 0e15 0e31 0e27 0e40 0e04 0e23 0e37 0e48 0e2d 0e07',
  '0e1b 0e32 0e01 0e08 0e31 0e1a 002f 0e41 0e1c 0e48 0e19 0e01 0e14 0e15 0e31 0e49 0e07 0e2d 0e22 0e39 0e48 0e15 0e23 0e07 0e28 0e39 0e19 0e22 0e4c 0e01 0e25 0e32 0e07 0e41 0e25 0e30 0e44 0e14 0e49 0e41 0e19 0e27 0e23 0e30 0e14 0e31 0e1a 0e14 0e49 0e27 0e22 0e2a 0e32 0e22 0e15 0e32',
  '0e01 0e32 0e23 0e40 0e04 0e25 0e37 0e48 0e2d 0e19 0e17 0e35 0e48 0e40 0e23 0e35 0e22 0e1a 0e2a 0e21 0e48 0e33 0e40 0e2a 0e21 0e2d 0020 0e44 0e21 0e48 0e01 0e23 0e30 0e15 0e38 0e01 0020 0e2b 0e23 0e37 0e2d 0e21 0e35 0e40 0e2a 0e35 0e22 0e07 0e14 0e31 0e07',
  '0e2b 0e19 0e49 0e32 0e08 0e2d 0e41 0e2a 0e14 0e07 0e1c 0e25 0e0a 0e31 0e14 0e40 0e08 0e19 0020 0e2d 0e48 0e32 0e19 0e07 0e48 0e32 0e22 0020 0e04 0e48 0e32 0e28 0e39 0e19 0e22 0e4c 0e19 0e34 0e48 0e07 0020 0e15 0e2d 0e1a 0e2a 0e19 0e2d 0e07 0e15 0e48 0e2d 0e01 0e32 0e23 0e40 0e04 0e25 0e37 0e48 0e2d 0e19 0e17 0e35 0e48',
  '0e2b 0e49 0e2d 0e07 0e2a 0e30 0e2d 0e32 0e14 0020 0e44 0e21 0e48 0e21 0e35 0e41 0e23 0e07 0e2a 0e31 0e48 0e19 0e2a 0e30 0e40 0e17 0e37 0e2d 0e19 0e2b 0e23 0e37 0e2d 0e2a 0e32 0e23 0e01 0e31 0e14 0e01 0e23 0e48 0e2d 0e19 0e23 0e38 0e19 0e41 0e23 0e07',
].map(chars);

const INS_ENGLISH = [
  'No cracks, severe rust, or loose mounting bolts.',
  'Free of pronounced wear or cracks.',
  'Grips/platens visually centered and aligned',
  'Smooth, uniform travel without jerking or noise.',
  'Legible display, stable zero, responds to displacement.',
  'Clean, stable room, no severe vibration/corrosion.',
];

/** The six preliminary-inspection checks (owner decision 2026-10-24), then the two "performed" boxes (§1). */
export const CROSSHEAD_RECORD_INPUTS: RecordInputField[] = [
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

export const CROSSHEAD_DIRECTIONS: TemplateDirection[] = [
  { id: 'AS', label: 'Ascending', enabledBy: 'ASC' },
  { id: 'DS', label: 'Descending', enabledBy: 'DES' },
];

// ── Environment rounds (Settings → Round count 12, Environment rounds) ──────

/** Entry i is round i+1. Start and end temperature of each of the 3 runs per direction, as Force; no %RH (§1). */
export const CROSSHEAD_ENVIRONMENT_ROUNDS: EnvironmentRoundSetting[] = [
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

// ── Custom functions (Functions tab) ────────────────────────────────────────

/**
 * clsres / clserr: ASTM E2309 Table 1 (2020) — a criterion passes class c if
 * |mm| <= fixed OR |%| <= relative (§4); 1..4 = A..D, 99 = worse than D.
 */
export const CROSSHEAD_CUSTOM_FUNCTIONS: CustomFunction[] = [
  {
    // §4 Resolution: mm / % of reading for classes A..D.
    name: 'clsres',
    params: ['mm', 'p'],
    expression:
      '1 if ABS(mm) <= 0.013 or ABS(p) <= 0.25 else (2 if ABS(mm) <= 0.038 or ABS(p) <= 0.5 else ' +
      '(3 if ABS(mm) <= 0.064 or ABS(p) <= 1.0 else (4 if ABS(mm) <= 0.13 or ABS(p) <= 1.5 else 99)))',
  },
  {
    // §4 Error and Repeatability (the same limits for both).
    name: 'clserr',
    params: ['mm', 'p'],
    expression:
      '1 if ABS(mm) <= 0.025 or ABS(p) <= 0.5 else (2 if ABS(mm) <= 0.075 or ABS(p) <= 1.0 else ' +
      '(3 if ABS(mm) <= 0.125 or ABS(p) <= 2.0 else (4 if ABS(mm) <= 0.25 or ABS(p) <= 3.0 else 99)))',
  },
  {
    name: 'letter',
    params: ['n'],
    expression: '"A" if n == 1 else ("B" if n == 2 else ("C" if n == 3 else ("D" if n == 4 else "N/A")))',
  },
  {
    // §6 ASTM 5.1: the allowed error of class c at displacement a (the greater of fixed or relative), mm.
    name: 'allow',
    params: ['c', 'a'],
    expression:
      'MAX(0.025, 0.005*a) if c == 1 else (MAX(0.075, 0.01*a) if c == 2 else ' +
      '(MAX(0.125, 0.02*a) if c == 3 else (MAX(0.25, 0.03*a) if c == 4 else "-")))',
  },
  {
    // §6 ASTM 8.2 / 11.2: the lower limit is this many resolutions for class c.
    name: 'llm',
    params: ['c'],
    expression: '400 if c == 1 else (200 if c == 2 else (100 if c == 3 else 67))',
  },
  {
    // §5 the lab's CMC, % of displacement; a shared edge takes the lower band.
    name: 'cmcd',
    params: ['a'],
    expression: '"-" if a > 1000 else (1.3 if a <= 2.5 else (0.36 if a <= 50 else 0.21))',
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
  { id: 'PT', label: 'Machine reading A (mm)', type: 'number' },
  { id: 'STD', label: 'Standard', type: 'standard' },
  { id: 'B1', label: 'Standard reading 1 (mm)', type: 'number' },
  { id: 'B2', label: 'Standard reading 2 (mm)', type: 'number' },
  { id: 'B3', label: 'Standard reading 3 (mm)', type: 'number' },
];

/** `1 if M_PT < m * UUC_RES else 0`: the point is below the lower limit of class A..D (§6). */
const below = (m: number) => `1 if M_PT < ${m} * UUC_RES else 0`;

/** id, label, expression — in the order they appear in the section. */
const FORMULAS: Array<[string, string, string]> = [
  // §3 row calculations
  ['BAVG', 'Average standard reading (mm)', 'AVERAGE(M_B1, M_B2, M_B3)'],
  ['E1P', 'Error run 1 (%)', '(M_PT - M_B1) / M_B1 * 100'],
  ['E2P', 'Error run 2 (%)', '(M_PT - M_B2) / M_B2 * 100'],
  ['E3P', 'Error run 3 (%)', '(M_PT - M_B3) / M_B3 * 100'],
  [
    'RUN',
    'Run with the largest |error %|',
    '1 if ABS(M_E1P) >= ABS(M_E2P) and ABS(M_E1P) >= ABS(M_E3P) else (2 if ABS(M_E2P) >= ABS(M_E3P) else 3)',
  ],
  ['EP', 'Relative error (%)', 'M_E1P if M_RUN == 1 else (M_E2P if M_RUN == 2 else M_E3P)'],
  ['EMM', 'Error (mm)', 'M_PT - (M_B1 if M_RUN == 1 else (M_B2 if M_RUN == 2 else M_B3))'],
  ['RMM', 'Repeatability (mm)', 'MAX(M_B1, M_B2, M_B3) - MIN(M_B1, M_B2, M_B3)'],
  ['RP', 'Relative repeatability (%)', 'M_RMM / M_BAVG * 100'],
  ['RESP', 'Relative resolution (%)', 'UUC_RES / M_PT * 100'],
  // §4 classification
  ['CLSN', 'Class (number)', 'MAX(clsres(UUC_RES, M_RESP), clserr(M_EMM, M_EP), clserr(M_RMM, M_RP))'],
  ['CLS', 'Class', 'letter(M_CLSN)'],
  // §5 uncertainty, mm
  ['USTD', 'U standard at A (mm)', 'MAX(STD_K1, STD_K2 / 100 * M_PT)'],
  ['BSTD', 'Bias standard at A (mm)', 'MAX(STD_K3, STD_K4 / 100 * M_PT)'],
  ['USD', 'u repeatability (mm)', 'STDEV(M_B1, M_B2, M_B3) / SQRT(3)'],
  ['UCAL', 'u calibration (mm)', 'M_USTD / 2'],
  ['UDRIFT', 'u drift (mm)', 'M_USTD / SQRT(3)'],
  ['UBIAS', 'u bias (mm)', 'M_BSTD / SQRT(3)'],
  ['URES', 'u resolution (mm)', 'SQRT(2) * UUC_RES / (2 * SQRT(3))'],
  ['UC', 'u combined (mm)', 'RSS(M_USD, M_UCAL, M_UDRIFT, M_UBIAS, M_URES)'],
  ['NU', 'Effective DoF', '1000000 if M_USD == 0 else MIN(1000000, M_UC**4 / (M_USD**4 / 2))'],
  ['K', 'Coverage factor k', 'TINV(0.0455, M_NU)'],
  ['UMM', 'U expanded (mm)', 'M_K * M_UC'],
  ['UP', 'U expanded (%)', 'M_UMM / M_PT * 100'],
  ['CMC', 'CMC (%)', 'cmcd(M_PT)'],
  ['REPU', 'Reported U (%)', 'up2(M_UP if M_CMC == "-" else MAX(M_UP, M_CMC))'],
  // §6 checks (warnings only)
  ['ALLOW', 'Allowed error of the row class (mm)', 'allow(M_CLSN, M_PT)'],
  ['T3', `Standard U > ${ONE_THIRD} allowed error`, '0 if M_CLSN >= 99 else (1 if M_USTD > M_ALLOW / 3 else 0)'],
  ['LLA', 'Below Lower Limit class A', below(400)],
  ['LLB', 'Below Lower Limit class B', below(200)],
  ['LLC', 'Below Lower Limit class C', below(100)],
  ['LLD', 'Below Lower Limit class D', below(67)],
];

export const CROSSHEAD_COLUMNS: RecordColumn[] = [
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

/** `<a> if SUMMARY_CLSN == 1 else (<b> if … == 2 else (<c> if … == 3 else <d>))`, one per class A..D. */
const byClass = (perClass: (flag: string) => string) =>
  `${perClass('M_LLA')} if SUMMARY_CLSN == 1 else (${perClass('M_LLB')} if SUMMARY_CLSN == 2 else ` +
  `(${perClass('M_LLC')} if SUMMARY_CLSN == 3 else ${perClass('M_LLD')}))`;

export const CROSSHEAD_SUMMARY_FIELDS: SummaryField[] = [
  { id: 'CLSN', label: 'Direction class (number)', type: 'number', expression: 'col_max(M_CLSN)' },
  { id: 'CLS', label: 'Direction class', type: 'text', expression: 'letter(SUMMARY_CLSN)' },
  {
    id: 'LL',
    label: 'Lower Limit of Verification (mm)',
    type: 'number',
    expression: '"-" if SUMMARY_CLSN >= 99 else llm(SUMMARY_CLSN) * UUC_RES',
  },
  {
    id: 'LLW',
    label: 'Points below the Lower Limit',
    type: 'number',
    expression: `0 if SUMMARY_CLSN >= 99 else (${byClass((flag) => `col_max(${flag})`)})`,
    warning: `{${byClass((flag) => `POINTS_WHERE(M_PT, ${flag})`)}} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm`,
  },
  {
    id: 'T3W',
    label: `Standard U over ${ONE_THIRD} of the allowed error`,
    type: 'number',
    // Owner ruling 2026-10-24: a direction of class N/A shows no 1/3 warning, as it shows no LL.
    expression: '0 if SUMMARY_CLSN >= 99 else col_max(M_T3)',
    warning: "at {POINTS_WHERE(M_PT, M_T3)} mm the standard's U exceeds 1/3 of the allowed error",
  },
];

export const CROSSHEAD_TEMPLATE: RecorderTemplate = {
  id: 'crosshead-astm-e2309',
  name: 'Crosshead Displacement ASTM E2309',
  equipmentTypeId: '',
  roundCount: 12,
  defaultRowCount: 10,
  allowRowAdd: true,
  recordNumberFormat: {
    parts: ['CHD'],
    separator: '-',
    includeYear: false,
    yearDigits: 2,
    numberPadding: 3,
    resetPolicy: 'never',
  },
  sections: [{ id: 'M', label: 'Measurement', order: 0, columns: CROSSHEAD_COLUMNS }],
  summaryFields: CROSSHEAD_SUMMARY_FIELDS,
  customFunctions: CROSSHEAD_CUSTOM_FUNCTIONS,
  recordInputs: CROSSHEAD_RECORD_INPUTS,
  environmentRounds: CROSSHEAD_ENVIRONMENT_ROUNDS,
  directions: CROSSHEAD_DIRECTIONS,
  standardCategories: ['DMN'],
  status: 'draft',
  version: 0,
  createdAt: new Date('2026-10-24T00:00:00Z'),
  updatedAt: new Date('2026-10-24T00:00:00Z'),
  createdBy: 'phase63',
  updatedBy: 'phase63',
};
