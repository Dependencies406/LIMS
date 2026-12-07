/**
 * verificationReportContent.ts
 *
 * Phase 80J1 Task 1 - the content of the Verification Report of a template
 * verification record (owner rulings V34-V46, V52, V73, V76, V78, V105-V111),
 * as plain data: one part per section of the accepted V4 layout
 * (docs/V4_REPORT_DRAFT_FORCE_REV3.html), every label in Thai / English.
 * verificationReportHtml.ts turns it into the file the user prints.
 *
 * Everything comes from the record and the data passed in: the template, the
 * inventory and the plan are JSON.parse of what the record stores
 * (snapshotJson, planJson, setsJson, generatedReportJson,
 * acceptanceCriterionJson) and buildCalculationInventory of the parsed
 * snapshot. The plan is never recomputed; the conclusion is the stored one.
 *
 * What a step shows follows the screen (V52): a step WITHOUT a hand value
 * carries no app value, no value it reads, no aggregate value and no outcome
 * (its `result` is null); the app value, hand value and comparison of a step
 * WITH a hand value are those of stepResults (handEntryModel.ts). Coverage
 * (which outcome each step took) is shown only once every step has a hand value.
 *
 * Pure: no Firebase, no React, no clock (dates only from the input), no Math.random.
 */

import type { RecorderTemplate } from '../../types';
import type {
  CpConfirmation,
  HandEntry,
  SetEdit,
  TemplateVerification,
  VerificationSignature,
} from '../../types/templateVerification';
import {
  parseExpression,
  tokenize,
  walk,
  type ExpressionNode,
  type FormulaValue,
  type TernaryNode,
} from '../../modules/recorder/formula';
import { buildCalculationInventory, type CalculationInventory, type InventoryItem } from './calculationInventory';
import { decimalsText } from './cpConfirmationModel';
import { shownValue, stepResults } from './handEntryModel';
import type { MockInputSet } from './mockupInputSet';
import { storedConclusion } from './reviewModel';
import type { SamplePlan, SampleStep, StepRead } from './samplePlan';
import { isNumericStep } from './verificationEvidence';
import { latestConfirmations } from './verificationRecord';
import { editableLeaves, planStepRows, type SetLeaf } from './verificationScreenModel';

// ── Input ────────────────────────────────────────────────────────────────────

export interface VerificationReportInput {
  record: TemplateVerification;
  /** All entries of the record. */
  entries: HandEntry[];
  /** All CP confirmations of the record. */
  confirmations: CpConfirmation[];
  userName: (uid: string | null) => string;
  company: { name: string; address: string; logoDataUrl: string | null };
  /** V111; null -> pending. */
  cpCode: string | null;
  /** V107; derived by the caller (80J2). */
  supersededBy: { id: string; correctionNo: number } | null;
  printedAt: Date;
  /** 87A: data URL of the calculator photo, by HandEntry id; only the latest entry of a step is read. */
  photoDataUrls?: Readonly<Record<string, string>>;
}

// ── Content ──────────────────────────────────────────────────────────────────

/** A labelled value; `text` null = pending ("รอกรอก / Pending"). `text` may hold "\n" (a new line). */
export interface ReportField {
  label: string;
  text: string | null;
}

/** A table; a null cell is a cell with nothing in it. */
export interface ReportTable {
  headers: string[];
  rows: Array<Array<string | null>>;
}

export interface IdentificationPart {
  heading: string;
  fields: ReportField[];
}

export interface TestSetDirection {
  title: string;
  /** One row per data row, one column per row key, the column label as header. */
  table: ReportTable;
}

export interface TestSetPart {
  setId: string;
  title: string;
  /** "ขั้นที่ใช้ชุดนี้ / Steps using this set: ..."; null before the lock. */
  stepsText: string | null;
  /** Every leaf of the set that is not a row cell: place, value. */
  values: ReportTable;
  directions: TestSetDirection[];
  /** = editableLeaves(template, set).length = values rows + filled row cells. */
  leafCount: number;
}

export interface TestDataPart {
  heading: string;
  statement: string;
  /** Set when the test data is not locked yet (the stored sets are shown). */
  notLocked: string | null;
  fields: ReportField[];
  sets: TestSetPart[];
  editsHeading: string;
  /** Every set edit; null when there is none (`editsNone`). */
  edits: ReportTable | null;
  editsNone: string;
}

export interface CpConfirmationView {
  label: string;
  conforms: string;
  clause: string;
  description: string | null;
  note: string | null;
  reason: string | null;
  by: string;
  at: string;
}

export interface CpItemPart {
  no: number;
  kind: string;
  name: string;
  formula: string;
  decimals: string;
  /** null = pending (no confirmation yet). */
  latest: CpConfirmationView | null;
  /** Earlier confirmations of the item, oldest first. */
  earlier: CpConfirmationView[];
}

export interface CpPart {
  heading: string;
  labels: {
    kind: string;
    formula: string;
    decimals: string;
    conforms: string;
    clause: string;
    description: string;
    note: string;
    reason: string;
    by: string;
    earlier: string;
  };
  items: CpItemPart[];
}

export interface StepFunctionView {
  text: string;
  description: string | null;
}

export interface StepInputView {
  name: string;
  value: string;
  source: string;
}

export interface StepAggregateView {
  /** e.g. `col_max(Cal. point)`. */
  text: string;
  values: string[];
}

/** Only for a step that has a hand value (V52). */
export interface StepResultView {
  inputs: StepInputView[];
  aggregates: StepAggregateView[];
  branches: string[];
  appValue: string;
  handValue: string;
  /** compareHandValue's; null = none (text, or a hand value of 0, or not a number). */
  relativeDifference: number | null;
  agree: boolean;
  resultText: string;
  evidence: string;
  /** 87A: the latest entry's calculator photo as a png / jpeg data URL; null = none. */
  photo: string | null;
  enteredBy: string;
  enteredAt: string;
}

export interface StepView {
  stepNo: number;
  setId: string;
  direction: string;
  row: string;
  name: string;
  formula: string;
  functions: StepFunctionView[];
  /** null = no hand value yet: nothing the app calculated is shown. */
  result: StepResultView | null;
}

export interface StepsPart {
  heading: string;
  intro: string;
  /** Set when the plan does not exist yet (test data not locked). */
  pending: string | null;
  labels: {
    step: string;
    set: string;
    formula: string;
    functions: string;
    inputs: string;
    fromColumn: string;
    branches: string;
    appValue: string;
    handValue: string;
    relativeDifference: string;
    result: string;
    evidence: string;
    enteredBy: string;
  };
  steps: StepView[];
}

export interface CoverageConditionView {
  no: number;
  text: string;
  trueSteps: number[];
  falseSteps: number[];
}

export interface CoverageItemView {
  name: string;
  steps: number[];
  conditions: CoverageConditionView[];
}

export interface CoveragePart {
  heading: string;
  totals: string;
  /** True when every plan step has a hand value: `items` is filled. */
  complete: boolean;
  /** Set when the table is not shown (a step without a hand value, or no plan). */
  pending: string | null;
  headers: string[];
  noCondition: string;
  items: CoverageItemView[];
}

export interface MismatchPart {
  heading: string;
  intro: string;
  corrections: ReportTable | null;
  disagreeText: string | null;
  /** Set when there is no correction and no disagreeing step. */
  none: string | null;
}

export interface NotCoveredPart {
  heading: string;
  items: string[];
}

export interface ConclusionPart {
  heading: string;
  /** null = pending. */
  text: string | null;
  details: string[];
  problem: string | null;
}

export interface SignatureBlock {
  title: string;
  labels: { signature: string; name: string; position: string; date: string };
  /** Present only when the record holds this signature. */
  signed: boolean;
  /** A png / jpeg data URL, else null. */
  drawing: string | null;
  name: string | null;
  position: string | null;
  date: string | null;
}

export interface SignaturesPart {
  heading: string;
  blocks: SignatureBlock[];
}

export interface VerificationReportContent {
  title: string;
  fileName: string;
  recordId: string;
  draftMark: boolean;
  draftText: string;
  watermark: string;
  supersededLine: string | null;
  printed: ReportField;
  company: { name: string; address: string; logoDataUrl: string | null };
  pendingText: string;
  identification: IdentificationPart;
  testData: TestDataPart;
  cpConfirmation: CpPart;
  formulaSteps: StepsPart;
  coverage: CoveragePart;
  mismatches: MismatchPart;
  notCovered: NotCoveredPart;
  conclusion: ConclusionPart;
  signatures: SignaturesPart;
}

// ── Fixed text ───────────────────────────────────────────────────────────────

export const PENDING_TEXT = 'รอกรอก / Pending';
export const DRAFT_MARK_TEXT = 'ร่าง — ยังไม่อนุมัติ / Draft — not approved';
const NONE_TEXT = 'ไม่มี / None';
const BLANK_TEXT = '(ว่าง / blank)';

const TEXT = {
  title: 'รายงานผลการตรวจสอบความใช้ได้ของเทมเพลต / Template Validation Record — Verification Report',
  watermark: 'ร่าง / DRAFT',
  printed: 'พิมพ์เมื่อ / Printed',
  headings: [
    '1. ข้อมูลระบุ / Identification',
    '2. ข้อมูลทดสอบ / Test data',
    '3. การยืนยันสูตรเทียบกับ CP / Formula confirmation against the CP',
    '4. ผลการคำนวณทีละสูตร / Formula-by-formula results',
    '5. ความครอบคลุม / Coverage',
    '6. ความไม่ตรงกันและการแก้ไข / Mismatches and corrections',
    '7. สิ่งที่การทวนสอบนี้ไม่ครอบคลุม / Not covered by this verification',
    '8. สรุปผล / Conclusion',
    '9. ลงนาม / Signatures',
  ],
  procedure:
    'LAB-QP-08 ข้อ 3.5.2.2 การทวนสอบไฟล์ตารางคำนวณและซอฟต์แวร์ที่ห้องปฏิบัติการพัฒนาขึ้นเอง / clause 3.5.2.2, verification of in-house spreadsheets and software',
  requirement: 'ISO/IEC 17025:2017 ข้อ 7.11.2 และ 7.11.6 / clauses 7.11.2 and 7.11.6',
  scope:
    'ทุกสูตรอย่างน้อย 1 ครั้ง และทุกผลของทุกเงื่อนไข (จริงและเท็จ) ฟังก์ชันที่ถูกเรียกตรวจในขั้นเดียวกับสูตรที่เรียก\n' +
    'Every formula at least once and both outcomes (true and false) of every condition; a function is checked in the same step as the formula that calls it.',
  mockStatement:
    'ข้อมูลทุกค่าในส่วนนี้เป็นข้อมูลสมมติที่ระบบสร้างขึ้นให้ข้ามทุกเกณฑ์ในเงื่อนไขของเทมเพลต ไม่ใช่ค่าที่วัดได้จริง รวมถึงค่าของเครื่องมาตรฐาน\n' +
    "All values in this section are mock data generated by the system to cross every criterion in the template's conditions; they are not measurements. This includes the standards' values.",
  notLocked: 'ข้อมูลทดสอบยังไม่ล็อก — แสดงชุดข้อมูลที่บันทึกไว้ขณะนี้ / Test data not locked — the sets as stored now are shown',
  stepsIntro:
    'ผู้จัดทำคำนวณด้วยเครื่องคิดเลขทีละขั้นโดยไม่เห็นค่าจากแอปของขั้นนั้นก่อนส่งผล ค่าที่มาจากขั้นก่อนหน้าใช้ค่าจากแอป ซึ่งเปิดให้เห็นหลังส่งผลขั้นนั้นแล้ว ค่าที่มาจากช่องที่ไม่อยู่ในตัวอย่างใช้ค่าจากแอปโดยไม่ต้องคำนวณ ค่าที่ใช้คำนวณแสดง 12 เลขนัยสำคัญ\n' +
    "The preparer calculates each step with a calculator without seeing that step's app value before submitting. Values from earlier steps are the app's values, shown only after that step was submitted. Values from cells not in the sample are the app's values and are not calculated by hand. Values are shown at 12 significant digits.",
  stepsPending: 'รอกรอก — ข้อมูลทดสอบยังไม่ล็อก / Pending — test data not locked',
  coveragePending: 'แสดงเมื่อกรอกครบทุกขั้น / shown once every step has a hand value',
  mismatchIntro:
    'ค่าที่ส่งแล้วไม่ถูกเขียนทับ การแก้ไขเก็บทั้งค่าเดิมและค่าใหม่ พร้อมเหตุผล ผู้แก้ และวันที่ ถ้าแอปคำนวณผิด ต้องแก้เป็นเทมเพลตเวอร์ชันใหม่แล้วทวนสอบใหม่\n' +
    'A submitted value is never overwritten; a correction keeps the original and the new value with the reason, who and when. An app error is fixed as a new template version, which is then verified again.',
  notCovered: [
    'รูปแบบการแสดงผลตัวเลข (จำนวนทศนิยม) และข้อความที่พิมพ์ลงใบรับรอง: ไม่ได้ตรวจในรายงานนี้ โค้ดจัดรูปแบบตัวเลขซึ่งใช้ร่วมกันทุกเทมเพลตตรวจในรายงานการทดสอบโปรแกรม (Platform Validation Report)\n' +
      'Number display format (decimals) and the text printed on the certificate are not checked here; the shared number-formatting code is covered by the Platform Validation Report.',
    'ทศนิยมที่ตั้งบนแบบฟอร์ม PDF และการถ่ายโอนค่าจากบันทึกไปใบรับรอง: ทวนสอบแยกต่างหาก\n' +
      'Decimals set on the PDF form and the transfer of values from the record to the certificate are verified separately.',
  ],
  preparedTitle: 'ผู้จัดทำ (คำนวณด้วยมือ) / Prepared by (hand calculation)',
  approvedTitle:
    'ผู้อนุมัติ (ยืนยันสูตรเทียบ CP และอนุมัติ) — ผู้จัดการห้องปฏิบัติการ / Approved by (formula confirmation and approval) — Laboratory manager',
} as const;

const STATUS_TEXT: Record<TemplateVerification['status'], string> = {
  draft: 'ร่าง / Draft — ยังไม่ได้ลงนาม / Not signed',
  prepared: 'จัดทำแล้ว รออนุมัติ / Prepared — awaiting approval',
  approved: 'อนุมัติแล้ว / Approved',
};

const KIND_TEXT: Record<InventoryItem['kind'], string> = {
  column: 'คอลัมน์สูตร / Formula column',
  summary: 'ค่าสรุป / Summary field',
  function: 'ฟังก์ชัน / Function',
};

// ── Dates and names ──────────────────────────────────────────────────────────

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bangkok',
  calendar: 'gregory',
  numberingSystem: 'latn',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Thai time, `YYYY-MM-DD HH:mm`, the same on every PC. Refuses an invalid date. */
export function reportDate(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new Error('A date of the record cannot be read.');
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    DATE_FORMAT.formatToParts(date).find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}`;
}

function dateOrNull(date: Date | null): string | null {
  return date === null ? null : reportDate(date);
}

/**
 * The short Thai / English name of a value a formula reads that is not a
 * column or summary field (it has no label), worded after the variable docs
 * (modules/recorder/formula/variableDocs.ts). ONE table: fixed names, then
 * name patterns ({n} a number, {ID} an id of the template). The template gives
 * the labels a pattern needs. Null when the name fits no entry.
 */
const FIXED_READ_NAMES: Record<string, string> = {
  STD_C0: 'สัมประสิทธิ์เครื่องมาตรฐาน C0 / Std coefficient C0',
  STD_C1: 'สัมประสิทธิ์เครื่องมาตรฐาน C1 / Std coefficient C1',
  STD_C2: 'สัมประสิทธิ์เครื่องมาตรฐาน C2 / Std coefficient C2',
  STD_C3: 'สัมประสิทธิ์เครื่องมาตรฐาน C3 / Std coefficient C3',
  STD_C4: 'สัมประสิทธิ์เครื่องมาตรฐาน C4 / Std coefficient C4',
  STD_C5: 'สัมประสิทธิ์เครื่องมาตรฐาน C5 / Std coefficient C5',
  STD_TO_N: 'ตัวแปลงหน่วยของเครื่องมาตรฐานเป็นนิวตัน / Std unit to N',
  STD_UCAL: 'ความไม่แน่นอนจากการสอบเทียบของเครื่องมาตรฐาน / Std calibration uncertainty',
  STD_RESOLUTION: 'ความละเอียดของเครื่องมาตรฐาน / Std resolution',
  REPORT_TO_N: 'ตัวแปลงหน่วยรายงานผลเป็นนิวตัน / Report unit to N',
  UUC_RES: 'ความละเอียดของเครื่องที่สอบเทียบ / UUC resolution',
  UUC_TO_N: 'ตัวแปลงหน่วยของเครื่องที่สอบเทียบเป็นนิวตัน / UUC unit to N',
  UUC_UNIT: 'หน่วยของเครื่องที่สอบเทียบ / UUC unit',
  DIR_NAME: 'ชื่อทิศทาง / Direction name',
  DIR_UNIT: 'หน่วยรายงานผลของทิศทาง / Direction report unit',
  REMARK: 'หมายเหตุ / Remark',
};

const PATTERN_READ_NAMES: Array<{ pattern: RegExp; name: (match: RegExpMatchArray, template: RecorderTemplate) => string }> = [
  { pattern: /^STD_K(\d+)$/, name: ([, n]) => `ค่าคงที่ของเครื่องมาตรฐาน k${n} / Std constant k${n}` },
  {
    pattern: /^ENV_TEMP_R(\d+)$/,
    name: ([, n], template) => {
      const label = template.environmentRounds?.[Number(n) - 1]?.label?.trim();
      return label ? `อุณหภูมิ ${label} / Temperature, ${label}` : `อุณหภูมิรอบที่ ${n} / Temperature, round ${n}`;
    },
  },
  {
    pattern: /^REC_([A-Z][A-Z0-9]*)$/,
    name: ([, id], template) => {
      const label = template.recordInputs?.find((input) => input.id === id)?.label?.trim() || id;
      return `ข้อมูลประจำใบบันทึก ${label} (ติ๊ก = 1) / Record input ${label} (ticked = 1)`;
    },
  },
  {
    pattern: /^DIR_IS_([A-Z][A-Z0-9]*)$/,
    name: ([, id], template) => {
      const label = template.directions?.find((direction) => direction.id === id)?.label?.trim() || id;
      return `กำลังคำนวณทิศทาง ${label} (ใช่ = 1) / Direction is ${label} (yes = 1)`;
    },
  },
  {
    pattern: /^DIR_IN_([A-Z][A-Z0-9]*)$/,
    name: ([, id], template) => {
      const label = template.directionInputs?.find((input) => input.id === id)?.label?.trim() || id;
      return `ค่าที่กรอกของทิศทาง ${label} / Direction input ${label}`;
    },
  },
  {
    pattern: /^RSTD_([A-Z][A-Z0-9]*)_K(\d+)$/,
    name: ([, id, n], template) => {
      const label = template.recordStandards?.find((standard) => standard.id === id)?.label?.trim() || id;
      return `ค่าคงที่ k${n} ของ ${label} / ${label} constant k${n}`;
    },
  },
];

/** The table name of `name` (see above), or null when no entry fits. */
export function readNameOf(name: string, template: RecorderTemplate): string | null {
  if (Object.prototype.hasOwnProperty.call(FIXED_READ_NAMES, name)) return FIXED_READ_NAMES[name];
  for (const entry of PATTERN_READ_NAMES) {
    const match = name.match(entry.pattern);
    if (match) return entry.name(match, template);
  }
  return null;
}

const SOURCE_TEXT: Record<string, string> = {
  local: 'ค่าพารามิเตอร์ของฟังก์ชัน / Function parameter',
  env: 'อุณหภูมิที่บันทึก (ข้อมูลทดสอบ) / Recorded temperature (test data)',
  report: 'ค่าแปลงหน่วย / Unit conversion',
  uuc: 'ข้อมูลเครื่องที่สอบเทียบ (ข้อมูลทดสอบ) / Unit under calibration (test data)',
  rec: 'ข้อมูลประจำใบบันทึก (ข้อมูลทดสอบ) / Record input (test data)',
  dir: 'ข้อมูลของทิศทาง (ข้อมูลทดสอบ) / Direction value (test data)',
  rstd: 'ค่าของเครื่องมาตรฐานประจำใบบันทึก (ข้อมูลทดสอบ) / Record standard value (test data)',
  std: 'ค่าของเครื่องมาตรฐาน (ข้อมูลทดสอบ) / Standard value (test data)',
  summary: 'ค่าจากแอป (ค่าสรุป) / App value (summary field)',
  'block-column': 'ค่าจากแอป (ตาราง) / App value (table)',
};
const APP_VALUE_SOURCE = 'ค่าจากแอป / App value';
const TEST_DATA_SOURCE = 'ข้อมูลทดสอบ / Test data';
const UNIT_SOURCE = 'ค่าแปลงหน่วย / Unit conversion';

/** A read's source in plain words. */
function sourceText(read: StepRead, appItemKeys: Set<string>): string {
  if (/_TO_N$/.test(read.name) && (read.source === 'uuc' || read.source === 'std' || read.source === 'report')) return UNIT_SOURCE;
  if (read.source === 'row-column') return appItemKeys.has(read.name) ? APP_VALUE_SOURCE : TEST_DATA_SOURCE;
  return SOURCE_TEXT[read.source] ?? read.source;
}

// ── Condition texts ──────────────────────────────────────────────────────────

/** Offset of a lexer position in `source` (lines split on '\n', columns in UTF-16 units). */
function offsetOf(source: string, line: number, column: number): number {
  let offset = 0;
  for (let l = 1; l < line; l += 1) {
    const next = source.indexOf('\n', offset);
    if (next < 0) return -1;
    offset = next + 1;
  }
  return offset + column - 1;
}

/** One condition of an item: the stored source between its `if` and `else`, as written and readable. */
export interface ConditionText {
  /** 0-based, walk() pre-order (the inventory's ternary index). */
  index: number;
  /** As stored, with the template's names. */
  source: string;
  /** Column / summary names replaced by `[label]`. */
  readable: string;
}

/** Column and summary names -> label, as the inventory's readable form uses them. */
export function formulaNameLabels(template: RecorderTemplate): Map<string, string> {
  const labels = new Map<string, string>();
  for (const section of template.sections) {
    for (const column of section.columns) labels.set(`${section.id}_${column.id}`, column.label);
  }
  for (const field of template.summaryFields) labels.set(`SUMMARY_${field.id}`, field.label);
  return labels;
}

function readableText(text: string, labels: Map<string, string>): string {
  const cuts: Array<{ start: number; end: number; label: string }> = [];
  for (const token of tokenize(text)) {
    if (token.type !== 'identifier') continue;
    const label = labels.get(token.value);
    if (label === undefined) continue;
    const start = offsetOf(text, token.position.line, token.position.column);
    if (start < 0 || text.slice(start, start + token.value.length) !== token.value) continue;
    cuts.push({ start, end: start + token.value.length, label });
  }
  cuts.sort((a, b) => b.start - a.start);
  let readable = text;
  for (const cut of cuts) readable = `${readable.slice(0, cut.start)}[${cut.label}]${readable.slice(cut.end)}`;
  return readable;
}

/**
 * The conditions of `item`, in the inventory's ternary order. The item's stored
 * expression is parsed (a function's body as an expression); each Ternary's
 * condition is found in the token list (its `if` is the last `if` before the
 * condition starts: the Ternary's own position is its whenTrue's), and its
 * text runs to the `else` at the same bracket depth. Refuses (throws) when the
 * expression does not parse or the count differs from the inventory's.
 */
export function conditionTexts(item: InventoryItem, labels: Map<string, string>): ConditionText[] {
  if (item.ternaries.length === 0) return [];
  const source = item.expression;
  const ast: ExpressionNode = parseExpression(source);
  const ternaries: TernaryNode[] = [];
  walk(ast, (node) => {
    if (node.type === 'Ternary') ternaries.push(node);
  });
  if (ternaries.length !== item.ternaries.length) {
    throw new Error(
      `${item.label}: ${ternaries.length} conditions were found in the formula, the inventory lists ${item.ternaries.length}.`,
    );
  }
  const tokens = tokenize(source).map((token) => ({ ...token, offset: offsetOf(source, token.position.line, token.position.column) }));
  return ternaries.map((ternary, index) => {
    const start = offsetOf(source, ternary.condition.position.line, ternary.condition.position.column);
    let ifIndex = -1;
    tokens.forEach((token, i) => {
      if (token.type === 'keyword' && token.value === 'if' && token.offset < start) ifIndex = i;
    });
    if (ifIndex < 0) throw new Error(`${item.label}: the 'if' of condition ${index + 1} was not found.`);
    let depth = 0;
    let elseIndex = -1;
    for (let i = ifIndex + 1; i < tokens.length; i += 1) {
      const token = tokens[i];
      if (token.type === 'punctuation' && token.value === '(') depth += 1;
      else if (token.type === 'punctuation' && token.value === ')') depth -= 1;
      else if (depth === 0 && token.type === 'keyword' && token.value === 'else') {
        elseIndex = i;
        break;
      }
    }
    if (elseIndex < 0) throw new Error(`${item.label}: the 'else' of condition ${index + 1} was not found.`);
    const text = source.slice(tokens[ifIndex].offset + 'if'.length, tokens[elseIndex].offset).trim();
    return { index, source: text, readable: readableText(text, labels) };
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseJson<T>(json: string, what: string): T {
  try {
    return JSON.parse(json) as T;
  } catch (error) {
    throw new Error(`The record's ${what} cannot be read: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** The formula as the report prints it: a function as `name(params) = body`. */
function formulaOf(item: InventoryItem): string {
  return item.kind === 'function' ? `${item.key}(${item.params.join(', ')}) = ${item.readable}` : item.readable;
}

/** stepNos as text: runs of 3+ consecutive numbers as `a–b`. */
export function stepListText(stepNos: readonly number[]): string {
  const sorted = [...new Set(stepNos)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j += 1;
    if (j - i >= 2) parts.push(`${sorted[i]}–${sorted[j]}`);
    else for (let k = i; k <= j; k += 1) parts.push(String(sorted[k]));
    i = j + 1;
  }
  return parts.join(', ');
}

/** "1 × 10^−8" for 1e-8 (the HTML raises the exponent). */
function powerText(value: number): string {
  if (value === 0) return '0';
  const exponent = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = Number((value / 10 ** exponent).toPrecision(12));
  return `${mantissa} × 10^${exponent < 0 ? '−' : ''}${Math.abs(exponent)}`;
}

const SAFE_DRAWING = /^data:image\/(png|jpeg);base64,/;

/** The drawing when it is a png / jpeg data URL, else null. */
export function safeDrawing(dataUrl: string | null | undefined): string | null {
  return typeof dataUrl === 'string' && SAFE_DRAWING.test(dataUrl) ? dataUrl : null;
}

// ── Mock standards (never printed by id) ─────────────────────────────────────

const MOCK_PREFIX = 'MOCK-';
const MOCK_ANYWHERE = /MOCK-[A-Za-z0-9_:.\-]*/g;

interface MockNames {
  /** Mock id -> printed name, longest id first. */
  names: Array<[string, string]>;
}

function directionLabelOf(template: RecorderTemplate, id: string): string {
  return template.directions?.find((direction) => direction.id === id)?.label?.trim() || id;
}

/** The mock standards of `set`, each named "Mock standard n (distinction)". */
function mockNamesOf(template: RecorderTemplate, set: MockInputSet): MockNames {
  const found: Array<{ id: string; distinction: string | null }> = [];
  const add = (id: string, distinction: string | null) => {
    if (id.startsWith(MOCK_PREFIX) && !found.some((entry) => entry.id === id)) found.push({ id, distinction });
  };
  for (const key of Object.keys(set.standards ?? {})) {
    const directions = Object.entries(set.directions ?? {})
      .filter(([, data]) => (data.rows ?? []).some((row) => Object.values(row).includes(key)))
      .map(([id]) => directionLabelOf(template, id));
    add(key, directions.length > 0 ? directions.join(', ') : null);
  }
  for (const [id, pick] of Object.entries(set.recordStandards?.picks ?? {})) {
    if (!pick) continue;
    const label = set.recordStandards?.declared.find((declared) => declared.id === id)?.label?.trim() || id;
    add(pick.equipmentId, label);
  }
  const names = found.map(({ id, distinction }, i): [string, string] => {
    const suffix = distinction ? ` (${distinction})` : '';
    return [id, `เครื่องมาตรฐานสมมติ ${i + 1}${suffix} / Mock standard ${i + 1}${suffix}`];
  });
  names.sort((a, b) => b[0].length - a[0].length);
  return { names };
}

function hideMock(text: string, mock: MockNames): string {
  let out = text;
  for (const [id, name] of mock.names) out = out.split(id).join(name);
  return out.replace(MOCK_ANYWHERE, 'เครื่องมาตรฐานสมมติ / Mock standard');
}

const BRANCH_KEY = /^(.*)#(\d+):(true|false)$/;

function branchText(key: string, labelOf: Map<string, string>): string {
  const match = key.match(BRANCH_KEY);
  if (!match) return key;
  const [, itemKey, index, outcome] = match;
  const label = labelOf.get(itemKey) ?? itemKey;
  const no = Number(index) + 1;
  return outcome === 'true'
    ? `${label} · เงื่อนไข ${no}: จริง / condition ${no}: true`
    : `${label} · เงื่อนไข ${no}: เท็จ / condition ${no}: false`;
}

/** A leaf value of a set as printed. */
function leafValueText(leaf: Pick<SetLeaf, 'keys' | 'value'>, mock: MockNames, labelOf: Map<string, string>): string {
  const { value, keys } = leaf;
  if (value === null) return BLANK_TEXT;
  if (typeof value === 'boolean') return value ? 'ติ๊ก / Ticked' : 'ไม่ติ๊ก / Not ticked';
  if (typeof value === 'number') return String(value);
  if (keys[0] === 'addedRowsFor') return branchText(value, labelOf);
  return hideMock(value, mock);
}

/** Where a leaf is; a standard by its printed name, never its id. */
function leafPlace(leaf: SetLeaf, mock: MockNames): string {
  if (leaf.keys[0] === 'standards' && leaf.keys.length >= 3) {
    return hideMock(`เครื่องมาตรฐาน / Standard ${leaf.keys[1]}, ${leaf.keys.slice(2).join('.')}`, mock);
  }
  return hideMock(leaf.where, mock);
}

const isRowCell = (keys: string[]): boolean =>
  keys.length === 5 && keys[0] === 'directions' && keys[2] === 'rows' && /^\d+$/.test(keys[3]);

function setPart(
  template: RecorderTemplate,
  set: MockInputSet,
  stepNos: number[] | null,
  columnLabels: Map<string, string>,
  labelOf: Map<string, string>,
): TestSetPart {
  const leaves = editableLeaves(template, set);
  const mock = mockNamesOf(template, set);
  const values: Array<Array<string | null>> = [];
  const directions = new Map<string, { columns: string[]; rows: Map<number, Map<string, string>> }>();
  for (const leaf of leaves) {
    if (!isRowCell(leaf.keys)) {
      values.push([leafPlace(leaf, mock), leafValueText(leaf, mock, labelOf)]);
      continue;
    }
    const [, directionId, , rowText, column] = leaf.keys;
    let direction = directions.get(directionId);
    if (!direction) {
      direction = { columns: [], rows: new Map() };
      directions.set(directionId, direction);
    }
    if (!direction.columns.includes(column)) direction.columns.push(column);
    const rowIndex = Number(rowText);
    if (!direction.rows.has(rowIndex)) direction.rows.set(rowIndex, new Map());
    (direction.rows.get(rowIndex) as Map<string, string>).set(column, leafValueText(leaf, mock, labelOf));
  }
  return {
    setId: set.setId,
    title: `ชุด / Set ${set.setId}`,
    stepsText:
      stepNos === null
        ? null
        : `ขั้นที่ใช้ชุดนี้ / Steps using this set: ${stepNos.length} (${stepNos.length > 0 ? stepListText(stepNos) : '—'})`,
    values: { headers: ['ตำแหน่ง / Place', 'ค่า / Value'], rows: values },
    directions: [...directions].map(([directionId, data]) => ({
      title: `ทิศทาง / Direction: ${directionLabelOf(template, directionId)}`,
      table: {
        headers: ['แถว / Row', ...data.columns.map((column) => columnLabels.get(column)?.trim() || column)],
        rows: [...data.rows.keys()]
          .sort((a, b) => a - b)
          .map((rowIndex) => {
            const cells = data.rows.get(rowIndex) as Map<string, string>;
            return [String(rowIndex + 1), ...data.columns.map((column) => cells.get(column) ?? null)];
          }),
      },
    })),
    leafCount: leaves.length,
  };
}

function confirmationView(confirmation: CpConfirmation, userName: (uid: string | null) => string): CpConfirmationView {
  return {
    label: `ครั้งที่ / No. ${confirmation.n}`,
    conforms: confirmation.conforms ? 'เป็นไปตาม CP / Conforms' : 'ไม่เป็นไปตาม CP / Does not conform',
    clause: confirmation.cpClause,
    description: confirmation.description,
    note: confirmation.note,
    reason: confirmation.reason,
    by: userName(confirmation.confirmedBy),
    at: reportDate(confirmation.confirmedAt),
  };
}

function decimalsBilingual(numberFormat: InventoryItem['numberFormat']): string {
  if (numberFormat === null) return `ไม่ได้ตั้งบนเทมเพลต / ${decimalsText(null)}`;
  const thai = numberFormat.notation === 'scientific' ? 'วิทยาศาสตร์' : 'ทศนิยมคงที่';
  return `${thai} ${numberFormat.decimals} ตำแหน่ง / ${decimalsText(numberFormat)}`;
}

function signatureBlock(
  title: string,
  signature: VerificationSignature | null,
  userName: (uid: string | null) => string,
): SignatureBlock {
  const labels = { signature: 'ลายมือชื่อ / Signature', name: 'ชื่อ / Name', position: 'ตำแหน่ง / Position', date: 'วันที่ / Date' };
  if (signature === null) return { title, labels, signed: false, drawing: null, name: null, position: null, date: null };
  return {
    title,
    labels,
    signed: true,
    drawing: safeDrawing(signature.signatureData),
    name: signature.signerName?.trim() || userName(signature.signedByUid),
    position: signature.signerPosition?.trim() || '—',
    date: reportDate(signature.signedDate),
  };
}

// ── The content ──────────────────────────────────────────────────────────────

export function verificationReportFileName(record: TemplateVerification): string {
  return `${record.id}_verification-report.html`;
}

interface StoredCriterion {
  relativeLimit?: unknown;
  zeroHandAbsoluteLimit?: unknown;
  text?: unknown;
  calculatorMinDigits?: unknown;
}

function criterionText(json: string): string {
  let parsed: StoredCriterion;
  try {
    parsed = JSON.parse(json) as StoredCriterion;
  } catch {
    return `เกณฑ์ที่บันทึกไว้อ่านไม่ได้ / The stored criterion cannot be read: ${json}`;
  }
  const relative = typeof parsed.relativeLimit === 'number' ? powerText(parsed.relativeLimit) : '—';
  const zero = typeof parsed.zeroHandAbsoluteLimit === 'number' ? powerText(parsed.zeroHandAbsoluteLimit) : '—';
  const digits = typeof parsed.calculatorMinDigits === 'number' ? String(parsed.calculatorMinDigits) : '—';
  const sigDigits =
    typeof parsed.relativeLimit === 'number' && parsed.relativeLimit > 0 ? String(Math.round(-Math.log10(parsed.relativeLimit))) : '—';
  const textRule =
    parsed.text === 'identical'
      ? 'ค่าข้อความ ("-", "N/A"): ต้องตรงกันทุกตัวอักษร / Text values ("-", "N/A"): must be identical'
      : `ค่าข้อความ / Text values: ${String(parsed.text)}`;
  return [
    `ค่าตัวเลข: |ค่าจากแอป − ค่าที่คำนวณด้วยมือ| ÷ |ค่าที่คำนวณด้วยมือ| ≤ ${relative} (ตรงกันอย่างน้อย ${sigDigits} เลขนัยสำคัญ); ถ้าค่าที่คำนวณด้วยมือเท่ากับ 0: |ค่าจากแอป| ≤ ${zero}`,
    `Numbers: |app value − hand value| ÷ |hand value| ≤ ${relative} (at least ${sigDigits} significant digits agree); when the hand value is 0: |app value| ≤ ${zero}`,
    textRule,
    `เครื่องคิดเลขต้องแสดงผลได้อย่างน้อย ${digits} หลัก / The calculator must display at least ${digits} digits`,
  ].join('\n');
}

export function buildVerificationReportContent(input: VerificationReportInput): VerificationReportContent {
  const { record, entries, confirmations, userName, company, cpCode, supersededBy, printedAt } = input;
  const template = parseJson<RecorderTemplate>(record.snapshotJson, 'template snapshot');
  const inventory: CalculationInventory = buildCalculationInventory(template);
  const plan: SamplePlan | null = record.planJson === null ? null : parseJson<SamplePlan>(record.planJson, 'plan');
  const storedSets = parseJson<MockInputSet[]>(record.setsJson, 'test data');
  const labels = formulaNameLabels(template);
  const labelOf = new Map(inventory.items.map((item) => [item.key, item.label]));
  const columnLabels = new Map<string, string>();
  for (const section of template.sections) {
    for (const column of section.columns) columnLabels.set(`${section.id}_${column.id}`, column.label);
  }
  const itemOf = new Map(inventory.items.map((item) => [item.key, item]));
  const latestConfirmation = latestConfirmations(confirmations);
  const counts = inventory.counts;
  const conditionsTotal = counts.ternariesInFormulas + counts.ternariesInFunctions;
  const stepsInOrder = plan === null ? [] : [...plan.steps].sort((a, b) => a.stepNo - b.stepNo);
  const results = plan === null ? [] : stepResults(plan, entries);
  const resultOf = new Map(results.map((result) => [result.stepNo, result]));
  const everyStepEntered = plan !== null && plan.steps.length > 0 && plan.steps.every((step) => resultOf.has(step.stepNo));

  // ── 1. Identification ──
  const issueText =
    record.correctionNo === 1
      ? 'ฉบับแรก / First issue'
      : [
          `แก้ไขครั้งที่ ${record.correctionNo - 1} / Correction ${record.correctionNo - 1}`,
          `เหตุผล / Reason: ${record.correctionReason ?? '—'}`,
          `แทนบันทึก / Supersedes: ${record.supersedes ?? '—'}`,
        ].join('\n');
  const setsCount = plan === null ? storedSets.length : plan.sets.length;
  const stepsCountThai = plan === null ? 'ขั้นคำนวณด้วยมือ: รอล็อกข้อมูลทดสอบ' : `ขั้นคำนวณด้วยมือ ${plan.steps.length} ขั้น`;
  const stepsCountEnglish = plan === null ? 'hand-calculation steps: once the test data is locked' : `${plan.steps.length} hand-calculation steps`;
  const totalsText = [
    `สูตร ${inventory.items.length} รายการ (คอลัมน์ ${counts.formulaColumns}, ค่าสรุป ${counts.summaryFields}, ฟังก์ชัน ${counts.customFunctions}) · ` +
      `เงื่อนไข ${conditionsTotal} ข้อ = ${counts.branchOutcomes} ผล · ${stepsCountThai} · ชุดข้อมูลทดสอบ ${setsCount} ชุด`,
    `${inventory.items.length} formulas (${counts.formulaColumns} columns, ${counts.summaryFields} summary fields, ${counts.customFunctions} functions) · ` +
      `${conditionsTotal} conditions = ${counts.branchOutcomes} outcomes · ${stepsCountEnglish} · ${setsCount} test data sets`,
  ].join('\n');
  const identification: IdentificationPart = {
    heading: TEXT.headings[0],
    fields: [
      { label: 'เลขที่บันทึก / Record no.', text: record.id },
      { label: 'เทมเพลต / Template', text: record.templateName },
      { label: 'เวอร์ชัน / Version', text: String(record.version) },
      { label: 'ฉบับ / Issue', text: issueText },
      { label: 'ขั้นตอนการปฏิบัติงาน / Procedure', text: TEXT.procedure },
      { label: 'วิธีสอบเทียบที่ใช้ยืนยันสูตร / Calibration procedure for the formulas', text: cpCode?.trim() ? cpCode.trim() : null },
      { label: 'ข้อกำหนด / Requirement', text: TEXT.requirement },
      {
        label: 'เกณฑ์ยอมรับ (กำหนดก่อนเห็นผล) / Acceptance criterion (set before any result is seen)',
        text: criterionText(record.acceptanceCriterionJson),
      },
      { label: 'เครื่องคิดเลขที่ใช้ / Calculator used', text: record.calculatorUsed?.trim() ? record.calculatorUsed : null },
      { label: 'ขอบเขตการตรวจ / Scope', text: TEXT.scope },
      { label: 'จำนวน / Totals', text: totalsText },
      {
        label: 'รายงานการทดสอบโปรแกรม / Platform Validation Report',
        text: record.platformValidationReport?.trim() ? record.platformValidationReport : null,
      },
      { label: 'สถานะ / Status', text: STATUS_TEXT[record.status] },
    ],
  };

  // ── 2. Test data ──
  const shownSets = plan === null ? storedSets : plan.sets;
  const stepNosOfSet = (setId: string): number[] | null =>
    plan === null ? null : stepsInOrder.filter((step) => step.setId === setId).map((step) => step.stepNo);
  const editRow = (edit: SetEdit): Array<string | null> => {
    const set = storedSets.find((candidate) => candidate.setId === edit.setId);
    const mock = set ? mockNamesOf(template, set) : { names: [] };
    const leaf = set ? editableLeaves(template, set).find((candidate) => candidate.path === edit.path) : undefined;
    const keys = edit.path.split('.');
    const value = (json: string): string => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(json);
      } catch {
        return hideMock(json, mock);
      }
      if (parsed === null || typeof parsed === 'number' || typeof parsed === 'boolean' || typeof parsed === 'string') {
        return leafValueText({ keys, value: parsed }, mock, labelOf);
      }
      return hideMock(json, mock);
    };
    return [
      `${edit.setId} · ${leaf ? leafPlace(leaf, mock) : hideMock(edit.path, mock)}`,
      value(edit.originalJson),
      value(edit.valueJson),
      userName(edit.editedBy),
      reportDate(edit.editedAt),
    ];
  };
  const testData: TestDataPart = {
    heading: TEXT.headings[1],
    statement: TEXT.mockStatement,
    notLocked: plan === null ? TEXT.notLocked : null,
    fields: [
      { label: 'ล็อกข้อมูลเมื่อ / Locked at', text: dateOrNull(record.setsLockedAt) },
      { label: 'ล็อกโดย / Locked by', text: record.setsLockedBy === null ? null : userName(record.setsLockedBy) },
      { label: 'ยืนยันตัวอย่างเมื่อ / Sample confirmed at', text: dateOrNull(record.sampleConfirmedAt) },
      { label: 'ยืนยันตัวอย่างโดย / Sample confirmed by', text: record.sampleConfirmedBy === null ? null : userName(record.sampleConfirmedBy) },
      {
        label: 'ชุดที่ไม่มีขั้นคำนวณ (ไม่ใช้) / Sets with no step (not used)',
        text: plan === null ? null : plan.droppedSetIds.length > 0 ? plan.droppedSetIds.join(', ') : NONE_TEXT,
      },
    ],
    sets: shownSets.map((set) => setPart(template, set, stepNosOfSet(set.setId), columnLabels, labelOf)),
    editsHeading: 'แก้ไขโดยผู้ใช้ / Edited by user',
    edits:
      record.setEdits.length === 0
        ? null
        : {
            headers: ['ตำแหน่ง / Place', 'ค่าเดิม / Original', 'ค่าใหม่ / New', 'ผู้แก้ / By', 'วันที่ / Date'],
            rows: record.setEdits.map(editRow),
          },
    editsNone: NONE_TEXT,
  };

  // ── 3. CP confirmation ──
  const byItem = new Map<string, CpConfirmation[]>();
  for (const confirmation of confirmations) {
    const list = byItem.get(confirmation.itemKey) ?? [];
    list.push(confirmation);
    byItem.set(confirmation.itemKey, list);
  }
  const cpConfirmation: CpPart = {
    heading: TEXT.headings[2],
    labels: {
      kind: 'ประเภท / Kind',
      formula: 'สูตร / Formula',
      decimals: 'ทศนิยมบนเทมเพลต / Template decimals',
      conforms: 'ผล / Result',
      clause: 'ข้อของ CP / CP clause',
      description: 'คำอธิบาย / Description',
      note: 'หมายเหตุ / Note',
      reason: 'เหตุผลที่ยืนยันใหม่ / Reason for the new confirmation',
      by: 'ผู้ยืนยัน / วันที่ · Confirmed by / date',
      earlier: 'การยืนยันก่อนหน้า / Earlier confirmations',
    },
    items: inventory.items.map((item, i) => {
      const all = [...(byItem.get(item.key) ?? [])].sort((a, b) => a.n - b.n);
      const latest = latestConfirmation.get(item.key) ?? null;
      return {
        no: i + 1,
        kind: KIND_TEXT[item.kind],
        name: item.label,
        formula: formulaOf(item),
        decimals: decimalsBilingual(item.numberFormat),
        latest: latest === null ? null : confirmationView(latest, userName),
        earlier: all.filter((confirmation) => latest === null || confirmation.n !== latest.n).map((c) => confirmationView(c, userName)),
      };
    }),
  };

  // ── 4. Formula by formula ──
  const appItemKeys = new Set(inventory.items.filter((item) => item.kind !== 'function').map((item) => item.key));
  const rowsOfPlan = plan === null ? [] : planStepRows(template, { ...plan, steps: stepsInOrder });
  const functionView = (name: string): StepFunctionView => {
    const item = itemOf.get(name);
    return {
      text: item ? formulaOf(item) : name,
      description: latestConfirmation.get(name)?.description ?? null,
    };
  };
  const stepResultView = (step: SampleStep): StepResultView | null => {
    const result = resultOf.get(step.stepNo);
    if (result === undefined) return null;
    const evidence = result.latest.evidence;
    return {
      inputs: step.reads.map((read) => ({
        name: read.label ?? readNameOf(read.name, template) ?? read.name,
        value: shownValue(read.value as FormulaValue),
        source: sourceText(read, appItemKeys),
      })),
      aggregates: step.aggregates.map((aggregate) => ({
        text: `${aggregate.functionName}(${columnLabels.get(aggregate.column) ?? labelOf.get(aggregate.column) ?? aggregate.column})`,
        values: aggregate.values.map((value) => shownValue(value)),
      })),
      branches: step.outcomes.map((key) => branchText(key, labelOf)),
      appValue: result.appShown,
      handValue: result.latest.valueText,
      relativeDifference: result.comparison.relativeDifference,
      agree: result.comparison.agree,
      resultText: result.comparison.agree ? 'ตรงกัน / Agree' : 'ไม่ตรงกัน / Do not agree',
      evidence:
        evidence !== null
          ? `${evidence.fileName} · SHA-256 ${evidence.sha256}`
          : isNumericStep(step)
            ? NONE_TEXT
            : 'ไม่มี (ขั้นข้อความ) / none (text step)',
      photo: evidence === null ? null : safeDrawing(input.photoDataUrls?.[result.latest.id]),
      enteredBy: userName(result.latest.enteredBy),
      enteredAt: reportDate(result.latest.enteredAt),
    };
  };
  const formulaSteps: StepsPart = {
    heading: TEXT.headings[3],
    intro: TEXT.stepsIntro,
    pending: plan === null ? TEXT.stepsPending : null,
    labels: {
      step: 'ขั้นที่ / Step',
      set: 'ชุด / Set',
      formula: 'สูตร / Formula',
      functions: 'ฟังก์ชันที่ใช้ / Functions used',
      inputs: 'ค่าที่แทนในสูตร / Values put in',
      fromColumn: 'จากค่าในคอลัมน์ / from the column values',
      branches: 'ผลของเงื่อนไขที่ผ่าน / Condition outcomes taken',
      appValue: 'ค่าจากแอป / App value',
      handValue: 'ค่าที่คำนวณด้วยมือ / Hand value',
      relativeDifference: 'ผลต่างสัมพัทธ์ / Relative difference',
      result: 'ผล / Result',
      evidence: 'หลักฐาน / Evidence',
      enteredBy: 'ผู้กรอก / วันที่ · Entered by / date',
    },
    steps: stepsInOrder.map((step, i) => {
      const row = rowsOfPlan[i];
      return {
        stepNo: step.stepNo,
        setId: step.setId,
        direction: row.direction,
        row: row.row === 'Direction summary' ? 'ค่าสรุปของทิศทาง / Direction summary' : row.row.replace(/^Row (\d+)$/, 'แถว $1 / Row $1'),
        name: step.label,
        formula: step.readable,
        functions: step.functionsCalled.map(functionView),
        result: stepResultView(step),
      };
    }),
  };

  // ── 5. Coverage ──
  const stepsCovering = (key: string): number[] =>
    stepsInOrder.filter((step) => step.covers.includes(key)).map((step) => step.stepNo);
  const coveredKeys = new Set(stepsInOrder.flatMap((step) => step.covers));
  const itemsChecked = inventory.items.filter((item) => coveredKeys.has(item.key)).length;
  const outcomesChecked = inventory.items.reduce(
    (sum, item) =>
      sum + item.ternaries.reduce((n, t) => n + (coveredKeys.has(`${item.key}#${t.index}:true`) ? 1 : 0) + (coveredKeys.has(`${item.key}#${t.index}:false`) ? 1 : 0), 0),
    0,
  );
  const coverageTotals =
    plan === null
      ? `สูตร ${inventory.items.length} รายการ · เงื่อนไข ${conditionsTotal} ข้อ = ${counts.branchOutcomes} ผล\n` +
        `${inventory.items.length} formulas · ${conditionsTotal} conditions = ${counts.branchOutcomes} outcomes`
      : everyStepEntered
        ? `สูตรที่ตรวจ ${itemsChecked} / ${inventory.items.length} · ผลของเงื่อนไขที่ตรวจ ${outcomesChecked} / ${counts.branchOutcomes} · ` +
          `ที่ยังไม่ครอบคลุม: ${itemsChecked === inventory.items.length && outcomesChecked === counts.branchOutcomes ? 'ไม่มี' : `${inventory.items.length - itemsChecked + counts.branchOutcomes - outcomesChecked}`}\n` +
          `Formulas checked ${itemsChecked} / ${inventory.items.length} · condition outcomes checked ${outcomesChecked} / ${counts.branchOutcomes} · ` +
          `not covered: ${itemsChecked === inventory.items.length && outcomesChecked === counts.branchOutcomes ? 'none' : `${inventory.items.length - itemsChecked + counts.branchOutcomes - outcomesChecked}`}`
        : `สูตร ${inventory.items.length} รายการ · เงื่อนไข ${conditionsTotal} ข้อ = ${counts.branchOutcomes} ผล · ขั้นคำนวณด้วยมือ ${plan.steps.length} ขั้น · กรอกแล้ว ${results.length} / ${plan.steps.length}\n` +
          `${inventory.items.length} formulas · ${conditionsTotal} conditions = ${counts.branchOutcomes} outcomes · ${plan.steps.length} hand-calculation steps · entered ${results.length} / ${plan.steps.length}`;
  const coverage: CoveragePart = {
    heading: TEXT.headings[4],
    totals: coverageTotals,
    complete: everyStepEntered,
    pending: plan === null ? TEXT.stepsPending : everyStepEntered ? null : TEXT.coveragePending,
    headers: [
      'ชื่อ / Name',
      'ตรวจในขั้นที่ / Checked in step',
      'เงื่อนไข / Condition',
      'จริง: ขั้นที่ / True: step',
      'เท็จ: ขั้นที่ / False: step',
    ],
    noCondition: 'ไม่มีเงื่อนไข / no condition',
    items: everyStepEntered
      ? inventory.items.map((item) => ({
          name: item.label,
          steps: stepsCovering(item.key),
          conditions: conditionTexts(item, labels).map((condition) => ({
            no: condition.index + 1,
            text: condition.readable,
            trueSteps: stepsCovering(`${item.key}#${condition.index}:true`),
            falseSteps: stepsCovering(`${item.key}#${condition.index}:false`),
          })),
        }))
      : [],
  };

  // ── 6. Mismatches and corrections ──
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const corrections = [...entries]
    .filter((entry) => entry.kind === 'correction')
    .sort((a, b) => a.stepNo - b.stepNo || a.n - b.n)
    .map((entry): Array<string | null> => {
      const original = entry.correctsEntryId === null ? undefined : entryById.get(entry.correctsEntryId);
      return [
        String(entry.stepNo),
        original ? original.valueText : '—',
        entry.valueText,
        entry.reason ?? '—',
        `${userName(entry.enteredBy)} · ${reportDate(entry.enteredAt)}`,
      ];
    });
  const disagree = results.filter((result) => !result.comparison.agree).map((result) => result.stepNo);
  const mismatches: MismatchPart = {
    heading: TEXT.headings[5],
    intro: TEXT.mismatchIntro,
    corrections:
      corrections.length === 0
        ? null
        : {
            headers: ['ขั้นที่ / Step', 'ค่าเดิม / Original', 'ค่าใหม่ / New', 'เหตุผล / Reason', 'ผู้แก้ / วันที่ · By / date'],
            rows: corrections,
          },
    disagreeText:
      disagree.length === 0 ? null : `ขั้นที่ค่าล่าสุดไม่ตรงกัน / Steps whose latest value does not agree: ${disagree.join(', ')}`,
    none: corrections.length === 0 && disagree.length === 0 ? NONE_TEXT : null,
  };

  // ── 8. Conclusion ──
  let conclusion: ConclusionPart = { heading: TEXT.headings[7], text: null, details: [], problem: null };
  if (record.status === 'approved') {
    const stored = storedConclusion(record);
    if (stored.conclusion === null) {
      conclusion = { ...conclusion, problem: stored.problem };
    } else {
      const c = stored.conclusion;
      const itemNames = c.itemsNotConforming.map((key) => labelOf.get(key) ?? key);
      conclusion = {
        ...conclusion,
        text: c.allAgree ? 'ตรงกันทุกขั้น / All steps agree' : 'ไม่ตรงกัน / Do not agree',
        details: [
          `ขั้นทั้งหมด ${c.stepsTotal} · ขั้นที่ไม่ตรงกัน: ${c.stepsDisagree.length > 0 ? c.stepsDisagree.join(', ') : 'ไม่มี'} / ` +
            `${c.stepsTotal} steps · steps that do not agree: ${c.stepsDisagree.length > 0 ? c.stepsDisagree.join(', ') : 'none'}`,
          `สูตรทั้งหมด ${c.itemsTotal} · สูตรที่ไม่เป็นไปตาม CP: ${itemNames.length > 0 ? itemNames.join(', ') : 'ไม่มี'} / ` +
            `${c.itemsTotal} formulas · not conforming to the CP: ${itemNames.length > 0 ? itemNames.join(', ') : 'none'}`,
        ],
        problem: stored.problem,
      };
    }
  }

  return {
    title: TEXT.title,
    fileName: verificationReportFileName(record),
    recordId: record.id,
    draftMark: record.status !== 'approved',
    draftText: DRAFT_MARK_TEXT,
    watermark: TEXT.watermark,
    supersededLine:
      supersededBy === null
        ? null
        : `ถูกแทนที่โดยการแก้ไขครั้งที่ ${supersededBy.correctionNo - 1} (${supersededBy.id}) / ` +
          `Superseded by correction ${supersededBy.correctionNo - 1} (${supersededBy.id})`,
    printed: { label: TEXT.printed, text: reportDate(printedAt) },
    company: { name: company.name, address: company.address, logoDataUrl: company.logoDataUrl },
    pendingText: PENDING_TEXT,
    identification,
    testData,
    cpConfirmation,
    formulaSteps,
    coverage,
    mismatches,
    notCovered: { heading: TEXT.headings[6], items: [...TEXT.notCovered] },
    conclusion,
    signatures: {
      heading: TEXT.headings[8],
      blocks: [
        signatureBlock(TEXT.preparedTitle, record.preparedSignature, userName),
        signatureBlock(TEXT.approvedTitle, record.approvedSignature, userName),
      ],
    },
  };
}
