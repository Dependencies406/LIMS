/**
 * forceIso7500Template.ts
 *
 * Phase 49I: the "Force ISO 7500-1" recorder template, as the owner will type
 * it into the Template Builder (docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md copies
 * every id, label and formula from this file). phase49iForceTemplate.test.ts
 * runs it through the real calculator on the Excel sample job
 * (forceIso7500Excel.ts) and compares every number with Excel.
 *
 * Not attached to an equipment type (owner decision 2026-10-11), so
 * `equipmentTypeId` is empty.
 */

import type {
  CustomFunction,
  DirectionInputField,
  EnvironmentRoundSetting,
  RecordColumn,
  RecordInputField,
  RecorderTemplate,
  SummaryField,
  TemplateDirection,
} from '../../../types';

// ── Record inputs (Settings → Record inputs) ────────────────────────────────

/** The six preliminary-inspection checks: RawData C4:C9 of the Excel, all must be ticked to commit (as 49D). */
export const FORCE_RECORD_INPUTS: RecordInputField[] = [
  {
    id: 'INS1',
    label: 'No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน',
    type: 'checkbox',
    mustBeTicked: true,
  },
  {
    id: 'INS2',
    label: 'Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง',
    type: 'checkbox',
    mustBeTicked: true,
  },
  {
    id: 'INS3',
    label: 'Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา',
    type: 'checkbox',
    mustBeTicked: true,
  },
  {
    id: 'INS4',
    label: 'Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง',
    type: 'checkbox',
    mustBeTicked: true,
  },
  {
    id: 'INS5',
    label: 'Legible display, stable zero, responds to force. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อแรงกด',
    type: 'checkbox',
    mustBeTicked: true,
  },
  {
    id: 'INS6',
    label: 'Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง',
    type: 'checkbox',
    mustBeTicked: true,
  },
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
  { id: 'REV', label: 'Customer requested reverse run 3′', type: 'checkbox' },
];

// ── Directions and direction inputs (Settings → Directions) ─────────────────

export const FORCE_DIRECTIONS: TemplateDirection[] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
];

export const FORCE_DIRECTION_INPUTS: DirectionInputField[] = [
  { id: 'Z1', label: 'Zero after Run 1' },
  { id: 'Z2', label: 'Zero after Run 2' },
  { id: 'Z3', label: 'Zero after Run 3' },
];

// ── Environment rounds (Settings → Round count 16, Environment rounds) ──────

/** Entry i is round i+1. A list of several ids means "required only when ALL are ticked". */
export const FORCE_ENVIRONMENT_ROUNDS: EnvironmentRoundSetting[] = [
  { label: 'Tension Run 1 start', requiredWhen: ['TENS'] },
  { label: 'Tension Run 1 end', requiredWhen: ['TENS'] },
  { label: 'Tension Run 2 start', requiredWhen: ['TENS'] },
  { label: 'Tension Run 2 end', requiredWhen: ['TENS'] },
  { label: 'Tension Run 3 start', requiredWhen: ['TENS'] },
  { label: 'Tension Run 3 end', requiredWhen: ['TENS'] },
  { label: 'Tension Run 3′ start', requiredWhen: ['TENS', 'REV'] },
  { label: 'Tension Run 3′ end', requiredWhen: ['TENS', 'REV'] },
  { label: 'Compression Run 1 start', requiredWhen: ['COMP'] },
  { label: 'Compression Run 1 end', requiredWhen: ['COMP'] },
  { label: 'Compression Run 2 start', requiredWhen: ['COMP'] },
  { label: 'Compression Run 2 end', requiredWhen: ['COMP'] },
  { label: 'Compression Run 3 start', requiredWhen: ['COMP'] },
  { label: 'Compression Run 3 end', requiredWhen: ['COMP'] },
  { label: 'Compression Run 3′ start', requiredWhen: ['COMP', 'REV'] },
  { label: 'Compression Run 3′ end', requiredWhen: ['COMP', 'REV'] },
];

// ── Custom functions (Functions tab) ────────────────────────────────────────

export const FORCE_CUSTOM_FUNCTIONS: CustomFunction[] = [
  {
    name: 'poly',
    params: ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'x'],
    expression: 'c0 + c1*x + c2*x**2 + c3*x**3 + c4*x**4 + c5*x**5',
  },
  {
    // ISO 7500-1 Table 2: q relative indication error, b repeatability,
    // v reversibility ("-" when Run 3′ was not measured), a relative resolution.
    name: 'cls',
    params: ['q', 'b', 'v', 'a'],
    expression:
      '0.5 if ABS(q) <= 0.5 and ABS(b) <= 0.5 and (v == "-" or ABS(v) <= 0.75) and ABS(a) <= 0.25 else ' +
      '(1 if ABS(q) <= 1 and ABS(b) <= 1 and (v == "-" or ABS(v) <= 1.5) and ABS(a) <= 0.5 else ' +
      '(2 if ABS(q) <= 2 and ABS(b) <= 2 and (v == "-" or ABS(v) <= 3) and ABS(a) <= 1 else ' +
      '(3 if ABS(q) <= 3 and ABS(b) <= 3 and (v == "-" or ABS(v) <= 4.5) and ABS(a) <= 1.5 else "N/A")))',
  },
  {
    // The lab's CMC (CMC sheet A5:D10), % of the force in newtons; t is 1 for tension.
    name: 'cmc',
    params: ['t', 'fn'],
    expression:
      '"-" if fn < 1 or fn > 247000 else (0.26 if fn <= 100 else ' +
      '((0.21 if t == 1 else 0.59) if fn <= 2000 else (0.26 if t == 1 else 0.29)))',
  },
  {
    // Two significant figures, as Excel ROUND(x, 1-INT(LOG10(ABS(x)))).
    name: 'sig2',
    params: ['x'],
    expression: 'ROUND(x, 1 - INT(LOG10(ABS(x))))',
  },
  {
    // ISO 7500-1 Table 2, relative zero error f0 (99 = no class).
    name: 'f0cls',
    params: ['f'],
    expression: '0.5 if ABS(f) <= 0.05 else (1 if ABS(f) <= 0.1 else (2 if ABS(f) <= 0.2 else (3 if ABS(f) <= 0.3 else 99)))',
  },
  {
    // Lower limit of verification: multiples of the resolution per class (owner decision 2026-10-11).
    name: 'llv',
    params: ['c'],
    expression: '400 if c == 0.5 else (200 if c == 1 else (100 if c == 2 else 67))',
  },
];

// ── Section M (Columns tab) ─────────────────────────────────────────────────

/** `"-" if M_PT == 0 else ` — the zero row shows a dash, as in the Excel. */
const X = '"-" if M_PT == 0 else ';

const POLY_STD = 'poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, ';
const R = (n: number) => `ENV_TEMP_R${n}`;
const rounds = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => R(from + i)).join(', ');
const spread = (from: number, to: number) => `MAX(${rounds(from, to)}) - MIN(${rounds(from, to)})`;

const TYPED: Array<Pick<RecordColumn, 'id' | 'label' | 'type'>> = [
  { id: 'PT', label: 'Cal. point', type: 'number' },
  { id: 'STD', label: 'Standard', type: 'standard' },
  { id: 'U1', label: 'UUC Run 1', type: 'number' },
  { id: 'S1', label: 'Std Run 1 (mV/V)', type: 'number' },
  { id: 'U2', label: 'UUC Run 2', type: 'number' },
  { id: 'S2', label: 'Std Run 2 (mV/V)', type: 'number' },
  { id: 'U3', label: 'UUC Run 3', type: 'number' },
  { id: 'S3', label: 'Std Run 3 (mV/V)', type: 'number' },
  { id: 'U3R', label: 'UUC Run 3′', type: 'number' },
  { id: 'S3R', label: 'Std Run 3′ (mV/V)', type: 'number' },
];

/** id, label, expression — in the order they appear in the section. */
const FORMULAS: Array<[string, string, string]> = [
  ['F1', 'Ref. force Run 1', `${POLY_STD}M_S1) * STD_TO_N / REPORT_TO_N`],
  ['F2', 'Ref. force Run 2', `${POLY_STD}M_S2) * STD_TO_N / REPORT_TO_N`],
  ['F3', 'Ref. force Run 3', `${POLY_STD}M_S3) * STD_TO_N / REPORT_TO_N`],
  ['F3R', 'Ref. force Run 3′', `"-" if M_PT == 0 or REC_REV == 0 else ${POLY_STD}M_S3R) * STD_TO_N / REPORT_TO_N`],
  ['Q1', 'q Run 1 (%)', `${X}(M_U1 - M_F1) / M_F1 * 100`],
  ['Q2', 'q Run 2 (%)', `${X}(M_U2 - M_F2) / M_F2 * 100`],
  ['Q3', 'q Run 3 (%)', `${X}(M_U3 - M_F3) / M_F3 * 100`],
  ['QM', 'q mean (%)', `${X}AVERAGE(M_Q1, M_Q2, M_Q3)`],
  ['B', 'b repeatability (%)', `${X}MAX(M_Q1, M_Q2, M_Q3) - MIN(M_Q1, M_Q2, M_Q3)`],
  ['V', 'v reversibility (%)', `"-" if M_PT == 0 or REC_REV == 0 else (AVERAGE(M_F1, M_F2, M_F3) - M_F3R) / AVERAGE(M_F1, M_F2, M_F3) * 100`],
  ['A', 'a resolution (%)', `${X}UUC_RES * UUC_TO_N / REPORT_TO_N / M_PT * 100`],
  ['CLS', 'Class', `${X}cls(M_QM, M_B, M_V, M_A)`],
  ['CLSN', 'Class (number)', '0 if M_PT == 0 else (99 if M_CLS == "N/A" else M_CLS)'],
  ['UREP', 'u repeatability (%)', `${X}STDEV(M_Q1, M_Q2, M_Q3) / SQRT(3)`],
  ['AZ', 'a at zero (%)', `${X}UUC_RES * UUC_TO_N / REPORT_TO_N / SUMMARY_FN * 100`],
  ['AF', 'a at force (%)', `${X}UUC_RES * UUC_TO_N / REPORT_TO_N / M_PT * 100`],
  ['URES', 'u resolution (%)', `${X}RSS(M_AZ, M_AF) / SQRT(3)`],
  [
    'DT',
    'Temperature change (°C)',
    `(${spread(1, 8)} if REC_REV == 1 else ${spread(1, 6)}) if DIR_IS_T == 1 else ` +
      `(${spread(9, 16)} if REC_REV == 1 else ${spread(9, 14)})`,
  ],
  ['UCAL', 'u calibration (%)', 'STD_K4 / 2'],
  ['UTEMP', 'u temperature (%)', 'M_DT * STD_K1 / SQRT(3)'],
  ['UDRIFT', 'u drift (%)', 'STD_K2 / SQRT(3)'],
  ['ULIN', 'u interpolation (%)', 'STD_K3 / SQRT(3)'],
  ['USTD', 'u standard (%)', 'RSS(M_UCAL, M_UTEMP, M_UDRIFT, M_ULIN)'],
  ['UC', 'u combined (%)', `${X}RSS(M_UREP, M_URES, M_USTD)`],
  ['NU', 'Effective DoF', `${X}(1000000 if M_UREP == 0 else MIN(1000000, M_UC**4 / (M_UREP**4 / 2)))`],
  ['K', 'Coverage factor k', `${X}TINV(0.0455, M_NU)`],
  ['U', 'U expanded (%)', `${X}M_K * M_UC`],
  ['CMC', 'CMC (%)', `${X}cmc(DIR_IS_T, M_PT * REPORT_TO_N)`],
  ['REPU', 'Reported U (%)', `${X}sig2(M_U if M_CMC == "-" else MAX(M_U, M_CMC))`],
];

export const FORCE_COLUMNS: RecordColumn[] = [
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

const ZEROS = 'DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3';

export const FORCE_SUMMARY_FIELDS: SummaryField[] = [
  { id: 'FN', label: 'Highest point F_N', type: 'number', expression: 'col_max(M_PT)' },
  {
    id: 'F0',
    label: 'Relative zero error f0 (%)',
    type: 'number',
    expression: `(MAX(${ZEROS}) if MAX(${ZEROS}) >= -MIN(${ZEROS}) else MIN(${ZEROS})) / SUMMARY_FN * 100`,
  },
  { id: 'F0CLSN', label: 'Class from f0', type: 'number', expression: 'f0cls(SUMMARY_F0)' },
  { id: 'WORSTN', label: 'Worst point class', type: 'number', expression: 'col_max(M_CLSN)' },
  { id: 'CLSN', label: 'Direction class (number)', type: 'number', expression: 'MAX(SUMMARY_WORSTN, SUMMARY_F0CLSN)' },
  { id: 'CLS', label: 'Direction class', type: 'text', expression: '"N/A" if SUMMARY_CLSN >= 99 else SUMMARY_CLSN' },
  {
    id: 'LLV',
    label: 'Lower limit of verification',
    type: 'number',
    expression: '"-" if SUMMARY_CLSN >= 99 else llv(SUMMARY_CLSN) * UUC_RES * UUC_TO_N / REPORT_TO_N',
  },
];

export const FORCE_TEMPLATE: RecorderTemplate = {
  id: 'force-iso-7500-1',
  name: 'Force ISO 7500-1',
  equipmentTypeId: '',
  roundCount: 16,
  defaultRowCount: 10,
  allowRowAdd: true,
  recordNumberFormat: {
    parts: ['FRC'],
    separator: '-',
    includeYear: false,
    yearDigits: 2,
    numberPadding: 3,
    resetPolicy: 'never',
  },
  sections: [{ id: 'M', label: 'Measurement', order: 0, columns: FORCE_COLUMNS }],
  summaryFields: FORCE_SUMMARY_FIELDS,
  customFunctions: FORCE_CUSTOM_FUNCTIONS,
  recordInputs: FORCE_RECORD_INPUTS,
  environmentRounds: FORCE_ENVIRONMENT_ROUNDS,
  directions: FORCE_DIRECTIONS,
  directionInputs: FORCE_DIRECTION_INPUTS,
  status: 'draft',
  version: 0,
  createdAt: new Date('2026-10-11T00:00:00Z'),
  updatedAt: new Date('2026-10-11T00:00:00Z'),
  createdBy: 'phase49i',
  updatedBy: 'phase49i',
};
