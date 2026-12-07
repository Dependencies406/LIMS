/**
 * phase88aRecordNumberInput.test.ts
 *
 * Phase 88A — record inputs of type number (REC_<id>, once per record).
 *
 * Part A ("unchanged", the Task 1 gate): today's behaviour of the three shipped
 * templates' record inputs, pinned as literals taken from a run on the
 * UNCHANGED code (HEAD f78d7d6 + the owner's uncommitted work, 2026-11-29):
 *   A1 the REC_* names and values, every checkbox ticked and unticked
 *   A2 the commit issue list for a draft with every record input blank/unticked
 *   A3 one row formula value and one summary value for a fixed input
 * Uses the same entry points as the record page and commit: environmentToEnvMap,
 * recalculateRecord, and commitRecord over the fake Firestore (as
 * phase49dRecordInputs.test.ts and phase67aRecordStandards.test.ts do).
 */

import { describe, it, expect, vi } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { environmentToEnvMap, type RecordStandardEnv } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import type { StandardsById } from '../recorderTemplateMockup';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_SPEED_TEMPLATE } from './fixtures/crossheadE2658Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const FIXTURES: Array<[string, RecorderTemplate]> = [
  ['Force', FORCE_TEMPLATE],
  ['Crosshead E2309', CROSSHEAD_TEMPLATE],
  ['Crosshead E2658', CROSSHEAD_SPEED_TEMPLATE],
];

function recValues(template: RecorderTemplate, values: Record<string, boolean | string>) {
  const env = environmentToEnvMap([], null, undefined, { checkboxIds: recordCheckboxIds(template), values });
  return Object.fromEntries(Object.entries(env).filter(([key]) => key.startsWith('REC_')));
}

function allTicked(template: RecorderTemplate): Record<string, boolean> {
  return Object.fromEntries(recordCheckboxIds(template).map((id) => [id, true]));
}

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'mm',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
}

async function blankDraftIssues(template: RecorderTemplate): Promise<string[]> {
  store().clear();
  seedJob();
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQTYPE_ID } as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  if (!(error instanceof RecordNotCommittableError)) throw new Error(`expected refusal, got ${String(error)}`);
  return error.issues;
}

// ── A3 inputs ───────────────────────────────────────────────────────────────

function forceStandardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}
const FORCE_STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    forceStandardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);
const FORCE_TYPED = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;
function forceRecalc() {
  const rows: RecordRow[] = EXCEL.directions.Tension.rows.map(({ input }) => {
    const row: RecordRow = { M_STD: forceStandardKey(input.STD) };
    for (const key of FORCE_TYPED) row[`M_${key}`] = input[key];
    return row;
  });
  const environment: RoundEnvironment[] = [];
  (['Tension', 'Compression'] as const).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      environment.push({ roundIndex, temperatureC: start[run] });
      environment.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  const zeros = EXCEL.directions.Tension.residualZero;
  return recalculateRecord(
    FORCE_TEMPLATE,
    rows,
    environment,
    FORCE_STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: allTicked(FORCE_TEMPLATE) },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: 'T',
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) } },
    },
  );
}

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
const DMN_STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};
function displacementRecalc() {
  return recalculateRecord(
    CROSSHEAD_TEMPLATE,
    [{ M_PT: 25, M_STD: DMN_001, M_B1: 25.0018, M_B2: 25.0022, M_B3: 25.00232 }],
    [1, 2, 3, 4].map((roundIndex) => ({ roundIndex, temperatureC: 26.4 })),
    DMN_STANDARDS,
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(CROSSHEAD_TEMPLATE), values: allTicked(CROSSHEAD_TEMPLATE) },
    { directionIds: directionIds(CROSSHEAD_TEMPLATE), current: 'AS' },
  );
}
const PICKED: RecordStandardEnv = {
  declared: [{ id: 'SW', label: 'Stopwatch' }],
  picks: { SW: { equipmentId: 'CAL-ELC-001', constants: { k1: 0.0000018, k2: 0.00336, k3: 0.01 } } },
};
function speedRecalc() {
  return recalculateRecord(
    CROSSHEAD_SPEED_TEMPLATE,
    [{ M_S: 2, M_STD: DMN_001, M_ST1: 3.01774, M_EN1: 11.01992, M_TM1: 239.96, M_ST2: 3.014456, M_EN2: 11.01755, M_TM2: 239.94, M_ST3: 3.01482, M_EN3: 11.01823, M_TM3: 239.11 }],
    Array.from({ length: 12 }, (_, i) => ({ roundIndex: i + 1, temperatureC: 26.4 })),
    DMN_STANDARDS,
    null,
    { uucResolution: '0.01', uucUnit: 'mm/min' },
    { checkboxIds: recordCheckboxIds(CROSSHEAD_SPEED_TEMPLATE), values: allTicked(CROSSHEAD_SPEED_TEMPLATE) },
    { directionIds: directionIds(CROSSHEAD_SPEED_TEMPLATE), current: 'AS' },
    PICKED,
  );
}

// ── Part A — unchanged (Task 1 gate) ──────────────────────────────────────

describe('Part A — A1 REC_* names and values', () => {
  it('Force: every checkbox ticked', () => {
    expect(recValues(FORCE_TEMPLATE, allTicked(FORCE_TEMPLATE))).toEqual({
      "REC_INS1": 1,
      "REC_INS2": 1,
      "REC_INS3": 1,
      "REC_INS4": 1,
      "REC_INS5": 1,
      "REC_INS6": 1,
      "REC_TENS": 1,
      "REC_COMP": 1,
      "REC_REV": 1
    });
  });
  it('Force: every checkbox unticked', () => {
    expect(recValues(FORCE_TEMPLATE, {})).toEqual({
      "REC_INS1": 0,
      "REC_INS2": 0,
      "REC_INS3": 0,
      "REC_INS4": 0,
      "REC_INS5": 0,
      "REC_INS6": 0,
      "REC_TENS": 0,
      "REC_COMP": 0,
      "REC_REV": 0
    });
  });
  it('Crosshead E2309: every checkbox ticked', () => {
    expect(recValues(CROSSHEAD_TEMPLATE, allTicked(CROSSHEAD_TEMPLATE))).toEqual({
      "REC_INS1": 1,
      "REC_INS2": 1,
      "REC_INS3": 1,
      "REC_INS4": 1,
      "REC_INS5": 1,
      "REC_INS6": 1,
      "REC_ASC": 1,
      "REC_DES": 1
    });
  });
  it('Crosshead E2309: every checkbox unticked', () => {
    expect(recValues(CROSSHEAD_TEMPLATE, {})).toEqual({
      "REC_INS1": 0,
      "REC_INS2": 0,
      "REC_INS3": 0,
      "REC_INS4": 0,
      "REC_INS5": 0,
      "REC_INS6": 0,
      "REC_ASC": 0,
      "REC_DES": 0
    });
  });
  it('Crosshead E2658: every checkbox ticked', () => {
    expect(recValues(CROSSHEAD_SPEED_TEMPLATE, allTicked(CROSSHEAD_SPEED_TEMPLATE))).toEqual({
      "REC_INS1": 1,
      "REC_INS2": 1,
      "REC_INS3": 1,
      "REC_INS4": 1,
      "REC_INS5": 1,
      "REC_INS6": 1,
      "REC_ASC": 1,
      "REC_DES": 1
    });
  });
  it('Crosshead E2658: every checkbox unticked', () => {
    expect(recValues(CROSSHEAD_SPEED_TEMPLATE, {})).toEqual({
      "REC_INS1": 0,
      "REC_INS2": 0,
      "REC_INS3": 0,
      "REC_INS4": 0,
      "REC_INS5": 0,
      "REC_INS6": 0,
      "REC_ASC": 0,
      "REC_DES": 0
    });
  });
});

describe('Part A — A2 commit issues, every record input blank/unticked', () => {
  it('Force', async () => {
    expect(await blankDraftIssues(FORCE_TEMPLATE)).toEqual([
      "Machine condition Abnormal: 'No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Legible display, stable zero, responds to force. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อแรงกด' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง' is not ticked. This record cannot be committed.",
      "No direction is ticked. Tick at least one of: 'Tension performed', 'Compression performed'."
    ]);
  });
  it('Crosshead E2309', async () => {
    expect(await blankDraftIssues(CROSSHEAD_TEMPLATE)).toEqual([
      "Machine condition Abnormal: 'No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Legible display, stable zero, responds to displacement. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อการเคลื่อนที่' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง' is not ticked. This record cannot be committed.",
      "No direction is ticked. Tick at least one of: 'Ascending performed', 'Descending performed'."
    ]);
  });
  it('Crosshead E2658', async () => {
    expect(await blankDraftIssues(CROSSHEAD_SPEED_TEMPLATE)).toEqual([
      "Select the Stopwatch before committing.",
      "Machine condition Abnormal: 'No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Legible display, stable zero, responds to the speed setting. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อการตั้งค่าความเร็ว' is not ticked. This record cannot be committed.",
      "Machine condition Abnormal: 'Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง' is not ticked. This record cannot be committed.",
      "No direction is ticked. Tick at least one of: 'Ascending performed', 'Descending performed'."
    ]);
  });
});

describe('Part A — A3 one row formula and one summary value', () => {
  it('Force, Tension, the Excel sample, every box ticked: row 2 M_V and SUMMARY_CLS', () => {
    const result = forceRecalc();
    expect(result.rowResults[0].M_V).toEqual({ value: '-' });
    expect(result.rowResults[1].M_V).toEqual({ value: 0.05990277746756952 });
    expect(result.summary.CLS).toEqual({ value: 2 });
  });
  it('Crosshead E2309, Ascending, the 25 mm row: M_EP and SUMMARY_CLS', () => {
    const result = displacementRecalc();
    expect(result.rowResults[0].M_EP).toEqual({ value: -0.009279138895914411 });
    expect(result.summary.CLS).toEqual({ value: 'A' });
  });
  it('Crosshead E2658, Ascending, the 2 mm/min row: M_VAVG and SUMMARY_CLS', () => {
    const result = speedRecalc();
    expect(result.rowResults[0].M_VAVG).toEqual({ value: 2.003484081277652 });
    expect(result.summary.CLS).toEqual({ value: 'A' });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Part B — number record inputs (Phase 88A). Written after Part A passed on the
// unchanged code; Part A above is left exactly as it was.
//   B1 blank → REC_<id> awaiting-input (never 0) in a row formula and a summary;
//      commit refused with the named issue
//   B2 "abc" → commit refused with the named issue
//   B3 "1.5" → REC_<id> = 1.5 in a row formula, a summary and a text
//      placeholder; commit stores 1.5 as a number
//   B4 validator rules
//   B5 a template mixing checkbox, text and number inputs: the checkbox REC_
//      values equal Part A's
//   B6 the helpers (parse, key) and the record page's block (static render)
// ════════════════════════════════════════════════════════════════════════════

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CalibrationRecord, RecordInputField, ReportBlock } from '../../types';
import { recordNumberInputIds, verifyTemplate } from '../recorderTemplateValidation';
import {
  parseRecordNumberInput,
  recordNumberInputsFromKey,
  recordNumberInputsKey,
  tickedCheckboxKey,
  withRecordNumberInputs,
} from '../recordEnvironment';
import { evaluateMockup } from '../recorderTemplateMockup';
import { RecordInputsBlock } from '../../modules/recorder/components/RecordInputsBlock';
import { FORCE_RECORD_INPUTS } from './fixtures/forceIso7500Template';

const NUMBER_INPUTS: RecordInputField[] = [
  { id: 'INSP1', label: 'No cracks', type: 'checkbox', mustBeTicked: true },
  { id: 'RES', label: 'Resolution', type: 'number' },
  { id: 'NOTE', label: 'Note', type: 'text' },
];

const NEEDS_A_NUMBER = "Record input 'Resolution' needs a number.";
/** Commit's full list for a blank or non-number RES: the named issue, then the row and summary waiting on it (never a 0). */
const REFUSED = [NEEDS_A_NUMBER, 'Row 1, CAL_Y: REC_RES has no value yet.', 'Summary SUMMARY_S: REC_RES has no value yet.'];

function numberTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl88a',
    name: 'Number record input test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['NUM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CAL',
        label: 'Calibration',
        order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'Y', label: 'Nominal times resolution', order: 1, type: 'formula', expression: 'CAL_NOM * REC_RES' },
        ],
      },
    ],
    summaryFields: [{ id: 'S', label: 'Twice the resolution', type: 'number', expression: 'REC_RES * 2' }],
    customFunctions: [],
    recordInputs: NUMBER_INPUTS,
    reportBlocks: [
      { id: 'TXT', label: 'Sentence', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text: 'r = {FIXED(REC_RES, 1)}' } as ReportBlock,
    ],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  };
}

function numberEnv(template: RecorderTemplate, values: Record<string, boolean | string | number>) {
  return environmentToEnvMap(
    [],
    null,
    undefined,
    withRecordNumberInputs({ checkboxIds: recordCheckboxIds(template), values }, recordNumberInputIds(template)),
  );
}

const TMP_ID = 'CAL-TMP-001';

async function numberDraft(recordInputs: Record<string, boolean | string>): Promise<string> {
  store().clear();
  seedJob();
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = numberTemplate();
  const templateId = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20 }],
    recordInputs,
    environmentInstrumentId: TMP_ID,
  });
  return recordId;
}

async function commitIssues(recordId: string): Promise<string[]> {
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);
  return (error as RecordNotCommittableError).issues;
}

describe('Part B — B1 a blank number input', () => {
  it('REC_RES is null in the map, never 0', () => {
    expect(numberEnv(numberTemplate(), { INSP1: true }).REC_RES).toBeNull();
    expect(numberEnv(numberTemplate(), { INSP1: true, RES: '' }).REC_RES).toBeNull();
    expect(numberEnv(numberTemplate(), { INSP1: true, RES: '   ' }).REC_RES).toBeNull();
  });

  it('a row formula and a summary read awaiting-input, not 0', () => {
    const result = evaluateMockup(numberTemplate(), [{ CAL_NOM: 100 }], numberEnv(numberTemplate(), { INSP1: true, RES: '' }));
    expect(result.rows[0].CAL_Y.error?.kind).toBe('awaiting-input');
    expect(result.rows[0].CAL_Y.value).toBeNull();
    expect(result.summary.S.error?.kind).toBe('awaiting-input');
    expect(result.summary.S.value).toBeNull();
  });

  it('commit is refused with the named issue (box never touched, and box cleared)', async () => {
    expect(await commitIssues(await numberDraft({ INSP1: true }))).toEqual(REFUSED);
    expect(await commitIssues(await numberDraft({ INSP1: true, RES: '' }))).toEqual(REFUSED);
  });
});

describe('Part B — B2 "abc"', () => {
  it('REC_RES is null and commit is refused with the named issue', async () => {
    expect(numberEnv(numberTemplate(), { RES: 'abc' }).REC_RES).toBeNull();
    const recordId = await numberDraft({ INSP1: true, RES: 'abc' });
    expect(await commitIssues(recordId)).toEqual(REFUSED);
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('draft');
  });
});

describe('Part B — B3 "1.5"', () => {
  it('REC_RES = 1.5 in a row formula, a summary and a text placeholder', () => {
    const env = numberEnv(numberTemplate(), { INSP1: true, RES: '1.5' });
    expect(env.REC_RES).toBe(1.5);
    const result = evaluateMockup(numberTemplate(), [{ CAL_NOM: 100 }], env);
    expect(result.rows[0].CAL_Y).toEqual({ value: 150 });
    expect(result.summary.S).toEqual({ value: 3 });
    expect(result.texts).toEqual({ TXT: { text: 'r = 1.5', unresolved: [] } });
  });

  it('commit stores 1.5 as a number, frozen with the other record inputs', async () => {
    const recordId = await numberDraft({ INSP1: true, RES: ' 1.5 ', NOTE: 'ok' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.status).toBe('committed');
    expect(record.recordInputs).toEqual({ INSP1: true, RES: 1.5, NOTE: 'ok' });
    expect(typeof record.recordInputs!.RES).toBe('number');
    expect(store().get(`records/${recordId}`)!.data.recordInputs.RES).toBe(1.5);
    expect(record.rows[0].CAL_Y).toBe(150);
    expect(record.summary.S).toBe(3);
    // Frozen: a Draft write to a committed record is refused, and the number stays.
    await expect(calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { INSP1: true, RES: '9' } })).rejects.toThrow();
    expect((await calibrationRecordService.getRecordById(recordId))!.recordInputs!.RES).toBe(1.5);
  });

  it('the committed number reads back as REC_RES = 1.5 (a committed record on the record page)', () => {
    expect(numberEnv(numberTemplate(), { INSP1: true, RES: 1.5 }).REC_RES).toBe(1.5);
  });

  it("'0' is a real 0 and negatives are kept", () => {
    expect(numberEnv(numberTemplate(), { RES: '0' }).REC_RES).toBe(0);
    expect(numberEnv(numberTemplate(), { RES: '-0.25' }).REC_RES).toBe(-0.25);
  });
});

describe('Part B — B4 validator', () => {
  const messages = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);

  it('a template whose formula, summary and text read REC_<number id> verifies clean', () => {
    expect(verifyTemplate(numberTemplate())).toEqual([]);
  });

  it('mustBeTicked on a number input is an error', () => {
    const template = numberTemplate({
      recordInputs: [{ id: 'RES', label: 'Resolution', type: 'number', mustBeTicked: true }],
      sections: [],
      summaryFields: [],
      reportBlocks: [],
    });
    expect(messages(template)).toContain(
      'Record input \'RES\' is a number field; only a checkbox can be marked "must be ticked to commit".',
    );
  });

  it('a number id equal to a checkbox id is an error', () => {
    const template = numberTemplate({
      recordInputs: [
        { id: 'RES', label: 'Box', type: 'checkbox' },
        { id: 'RES', label: 'Resolution', type: 'number' },
      ],
      sections: [],
      summaryFields: [],
      reportBlocks: [],
    });
    expect(messages(template)).toContain("Record input id 'RES' is used more than once.");
  });

  it('a number id that is not a valid formula name is an error', () => {
    const template = numberTemplate({
      recordInputs: [{ id: 'res', label: 'Resolution', type: 'number' }],
      sections: [],
      summaryFields: [],
      reportBlocks: [],
    });
    expect(messages(template)).toContain(
      "Record input id 'res' must be uppercase letters/digits, starting with a letter (e.g. 'CAL', 'R1').",
    );
  });

  it('REC_ naming a TEXT input still fails verification', () => {
    const template = numberTemplate({ summaryFields: [{ id: 'S', label: 's', type: 'number', expression: 'REC_NOTE' }] });
    expect(messages(template).some((m) => m.startsWith('SUMMARY_S:') && m.includes("'REC_NOTE'"))).toBe(true);
  });

  it('a number input cannot open a round ("needed only when ticked" stays checkbox-only)', () => {
    const template = numberTemplate({ environmentRounds: [{ requiredWhen: ['RES'] }] });
    expect(messages(template)).toContain("Round 1: 'RES' is not a checkbox record input.");
  });

  it('recordNumberInputIds lists number inputs only; recordCheckboxIds is unchanged', () => {
    expect(recordNumberInputIds(numberTemplate())).toEqual(['RES']);
    expect(recordCheckboxIds(numberTemplate())).toEqual(['INSP1']);
    expect(recordNumberInputIds(FORCE_TEMPLATE)).toEqual([]);
  });
});

describe('Part B — B5 checkbox, text and number inputs together', () => {
  const MIXED: RecorderTemplate = {
    ...FORCE_TEMPLATE,
    recordInputs: [
      ...FORCE_RECORD_INPUTS,
      { id: 'RES', label: 'Resolution', type: 'number' },
      { id: 'NOTE', label: 'Note', type: 'text' },
    ],
  };
  const checkboxKeys = (env: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(env).filter(([key]) => key.startsWith('REC_') && key !== 'REC_RES'));

  it("the checkbox REC_ values equal Part A's, ticked and unticked; the number is added; the text is not", () => {
    const ticked = numberEnv(MIXED, { ...allTicked(MIXED), RES: '0.5', NOTE: 'x' });
    expect(checkboxKeys(ticked)).toEqual({
      REC_INS1: 1, REC_INS2: 1, REC_INS3: 1, REC_INS4: 1, REC_INS5: 1, REC_INS6: 1, REC_TENS: 1, REC_COMP: 1, REC_REV: 1,
    });
    expect(ticked.REC_RES).toBe(0.5);
    expect('REC_NOTE' in ticked).toBe(false);
    const unticked = numberEnv(MIXED, {});
    expect(checkboxKeys(unticked)).toEqual({
      REC_INS1: 0, REC_INS2: 0, REC_INS3: 0, REC_INS4: 0, REC_INS5: 0, REC_INS6: 0, REC_TENS: 0, REC_COMP: 0, REC_REV: 0,
    });
    expect(unticked.REC_RES).toBeNull();
  });

  it('the ticked-checkbox key ignores number and text values', () => {
    expect(tickedCheckboxKey(recordCheckboxIds(MIXED), { ...allTicked(MIXED), RES: '0.5', NOTE: 'x' })).toBe(
      'INS1,INS2,INS3,INS4,INS5,INS6,TENS,COMP,REV',
    );
  });

  it('withRecordNumberInputs returns the same object for a template without number inputs', () => {
    const rec = { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: {} };
    expect(withRecordNumberInputs(rec, recordNumberInputIds(FORCE_TEMPLATE))).toBe(rec);
  });
});

describe('Part B — B6 helpers and the record page block', () => {
  it('parseRecordNumberInput', () => {
    expect(parseRecordNumberInput('1.5')).toBe(1.5);
    expect(parseRecordNumberInput(1.5)).toBe(1.5);
    expect(parseRecordNumberInput('0')).toBe(0);
    expect(parseRecordNumberInput('')).toBeNull();
    expect(parseRecordNumberInput('abc')).toBeNull();
    expect(parseRecordNumberInput('0.01N')).toBeNull();
    expect(parseRecordNumberInput(true)).toBeNull();
    expect(parseRecordNumberInput(Number.NaN)).toBeNull();
    expect(parseRecordNumberInput(undefined)).toBeNull();
  });

  it('recordNumberInputsKey is stable, empty without ids, and inverted by recordNumberInputsFromKey', () => {
    expect(recordNumberInputsKey([], { RES: '1' })).toBe('');
    expect(recordNumberInputsFromKey('')).toBeUndefined();
    const key = recordNumberInputsKey(['RES', 'B'], { RES: 1.5, B: 'x', INSP1: true });
    expect(key).toBe('[["RES","1.5"],["B","x"]]');
    expect(recordNumberInputsFromKey(key)).toEqual({ ids: ['RES', 'B'], values: { RES: '1.5', B: 'x' } });
    expect(recordNumberInputsKey(['RES'], {})).toBe('[["RES",""]]');
  });

  const block = (values: Record<string, boolean | string | number>, isReadOnly: boolean, showVariableNames = false) =>
    renderToStaticMarkup(
      React.createElement(RecordInputsBlock, {
        fields: NUMBER_INPUTS,
        values,
        isReadOnly,
        onChange: () => {},
        onTextBlur: () => {},
        showVariableNames,
      }),
    );

  it('a Draft shows a typed box for the number input, in its own group', () => {
    const html = block({ RES: '1.5' }, false);
    expect(html).toContain('data-testid="record-inputs-group-numbers"');
    expect(html).toContain('inputMode="decimal"');
    expect(html).toContain('aria-label="Resolution"');
    expect(html).toContain('value="1.5"');
    expect(html).not.toContain('not a number');
  });

  it('a box that does not parse is marked "not a number"', () => {
    const html = block({ RES: 'abc' }, false);
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('not a number');
  });

  it('read-only shows the frozen number, or a dash when blank', () => {
    expect(block({ RES: 1.5 }, true)).toContain('data-testid="frozen-record-input-RES">1.5</span>');
    expect(block({}, true)).toContain('data-testid="frozen-record-input-RES">—</span>');
  });

  it('Test Data (showVariableNames) shows the formula name REC_RES', () => {
    expect(block({}, false, true).replace(/<!-- -->/g, '')).toContain('REC_RES');
    expect(block({}, false).replace(/<!-- -->/g, '')).not.toContain('REC_RES');
  });

  it('a template without number inputs has no numbers group', () => {
    const html = renderToStaticMarkup(
      React.createElement(RecordInputsBlock, {
        fields: FORCE_RECORD_INPUTS,
        values: {},
        isReadOnly: false,
        onChange: () => {},
        onTextBlur: () => {},
      }),
    );
    expect(html).not.toContain('record-inputs-group-numbers');
  });
});
