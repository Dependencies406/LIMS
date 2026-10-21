/**
 * phase49dRecordInputs.test.ts
 *
 * Phase 49D, on the services side:
 *   - R5: createDraftRecord falls back to the equipment-type NAME when the
 *     item has no stored equipmentTypeId
 *   - recordInputs survive every converter: template create/update/read,
 *     the publish snapshot, record create/update/read; old docs still load
 *   - verifyTemplate's record-input rules and the reserved 'REC' section id
 *   - environmentToEnvMap / evaluateMockup / recalculateRecord give REC_<ID>
 *   - commitRecord refuses an unticked "must be ticked" box as Abnormal
 *   - createRevision copies recordInputs
 *
 * Uses the same fake Firestore, seeded the same way, as
 * calibrationRecordService.test.ts and phase49bRecordUucVariables.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, Job, RecordInputField, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { environmentToEnvMap, tickedCheckboxKey, valuesFromTickedKey } from '../recordEnvironment';
import { evaluateMockup } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'INSP1', label: 'No cracks', type: 'checkbox', mustBeTicked: true },
  { id: 'REV', label: 'Customer requested 3′', type: 'checkbox' },
  { id: 'NOTE', label: 'Note', type: 'text' },
];

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Record inputs test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['REC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'V', label: 'Reversibility', order: 1, type: 'formula', expression: '"-" if REC_REV == 0 else 1' },
          { id: 'X', label: 'Inspection', order: 2, type: 'formula', expression: 'REC_INSP1 * 10' },
        ],
      },
    ],
    summaryFields: [{ id: 'TICKS', label: 'Ticked', type: 'number', expression: 'REC_INSP1 + REC_REV' }],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  };
}

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

function seedJob(item: { name?: string; equipmentTypeId?: string } = {}, overrides: Partial<Job> = {}) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      customerAddress: '123 Main St',
      customerContact: 'Jane Doe',
      customerEmail: 'jane@acme.test',
      customerPhone: '555-1234',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Force Gauge',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
          resolution: '0.01',
          unit: 'N',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
          ...item,
        },
      ],
      ...overrides,
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

function seedConfig(id: string, name: string, isActive = true) {
  store().set(`certificate_number_configs/${id}`, { data: { name, prefix: 'X', isActive }, version: 0 });
}

async function seedActiveTemplate(overrides: Partial<RecorderTemplate> = {}, equipmentTypeId = EQTYPE_ID) {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate({
    equipmentTypeId,
    ...overrides,
  });
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

async function setupFilledDraft(
  recordInputs?: Record<string, boolean | string>,
  templateOverrides: Partial<RecorderTemplate> = {},
): Promise<string> {
  seedJob();
  await seedActiveTemplate(templateOverrides);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20, relativeHumidity: 50 }],
    ...(recordInputs ? { recordInputs } : {}),
    environmentInstrumentId: TMP_ID,
  });
  return recordId;
}

const ABNORMAL_INSP1 = "Machine condition Abnormal: 'No cracks' is not ticked. This record cannot be committed.";

// ── R5: equipment-type fallback ─────────────────────────────────────────────

describe('createDraftRecord — R5 equipment-type fallback by name', () => {
  it('an item with no equipmentTypeId whose name matches an active config gets that config id', async () => {
    seedJob({ name: 'Force Gauge', equipmentTypeId: '' });
    seedConfig('cfgForce', 'Force Gauge');
    await seedActiveTemplate({}, 'cfgForce');

    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.equipmentTypeId).toBe('cfgForce');
  });

  it('writes nothing back to the Job', async () => {
    seedJob({ name: 'Force Gauge', equipmentTypeId: '' });
    seedConfig('cfgForce', 'Force Gauge');
    await seedActiveTemplate({}, 'cfgForce');
    const before = store().get(`jobs/${JOB_ID}`)!;

    await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    const after = store().get(`jobs/${JOB_ID}`)!;
    expect(after.version).toBe(before.version);
    expect(after.data.equipment[0].equipmentTypeId).toBe('');
  });

  it('no matching name -> the new message naming the item', async () => {
    seedJob({ name: 'Force Gauge', equipmentTypeId: '' });
    seedConfig('cfgOther', 'Torque Wrench');

    await expect(calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1')).rejects.toThrow(
      "Item 'Force Gauge' has no equipment type assigned. In the Job, choose the equipment type from the list (it must match a name in Certificate Number Manager).",
    );
  });

  it('an inactive config with the same name does not match', async () => {
    seedJob({ name: 'Force Gauge', equipmentTypeId: '' });
    seedConfig('cfgForce', 'Force Gauge', false);

    await expect(calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1')).rejects.toThrow(
      /has no equipment type assigned/,
    );
  });

  it('a name that resolves but has no active template keeps the existing message', async () => {
    seedJob({ name: 'Force Gauge', equipmentTypeId: '' });
    seedConfig('cfgForce', 'Force Gauge');

    await expect(calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1')).rejects.toThrow(
      "No active recorder template for this item's equipment type.",
    );
  });

  it('a stored equipmentTypeId is still used as-is (no name lookup)', async () => {
    seedJob({ name: 'Force Gauge', equipmentTypeId: EQTYPE_ID });
    seedConfig('cfgForce', 'Force Gauge');
    await seedActiveTemplate();

    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.equipmentTypeId).toBe(EQTYPE_ID);
  });
});

// ── Converters ──────────────────────────────────────────────────────────────

describe('recordInputs — template converters', () => {
  it('round-trips through createTemplate / getTemplateById', async () => {
    const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
    const id = await recorderTemplateService.createTemplate(input as any);
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.recordInputs).toEqual(RECORD_INPUTS);
  });

  it('round-trips through updateTemplate', async () => {
    const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate({ recordInputs: [] });
    const id = await recorderTemplateService.createTemplate(input as any);
    await recorderTemplateService.updateTemplate(id, { recordInputs: RECORD_INPUTS });
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.recordInputs).toEqual(RECORD_INPUTS);
  });

  it('is frozen into the published version snapshot', async () => {
    const id = await seedActiveTemplate();
    const version = await recorderTemplateService.getVersion(id, 1);
    expect(version!.snapshot.recordInputs).toEqual(RECORD_INPUTS);
  });

  it('a template document written before 49D (no recordInputs key) loads with []', async () => {
    const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
    const id = await recorderTemplateService.createTemplate(input as any);
    const entry = store().get(`recorderTemplates/${id}`)!;
    const { recordInputs: _ri, ...oldData } = entry.data;
    store().set(`recorderTemplates/${id}`, { data: oldData, version: entry.version });

    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.recordInputs).toEqual([]);
    expect(loaded!.sections).toEqual(baseTemplate().sections);
  });
});

describe('recordInputs — record converters and updateDraftRecord', () => {
  it('a new draft starts with recordInputs {}', async () => {
    seedJob();
    await seedActiveTemplate();
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.recordInputs).toEqual({});
  });

  it('updateDraftRecord round-trips booleans and strings', async () => {
    const recordId = await setupFilledDraft({ INSP1: true, REV: false, NOTE: 'scratch on base' });
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.recordInputs).toEqual({ INSP1: true, REV: false, NOTE: 'scratch on base' });
  });

  it('updateDraftRecord without recordInputs leaves them untouched', async () => {
    const recordId = await setupFilledDraft({ INSP1: true });
    await calibrationRecordService.updateDraftRecord(recordId, { rows: [{ CAL_NOM: 200 }] as CalibrationRecord['rows'] });
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.recordInputs).toEqual({ INSP1: true });
  });

  it('a record document written before 49D (no recordInputs key) still loads', async () => {
    const recordId = await setupFilledDraft();
    const entry = store().get(`records/${recordId}`)!;
    const { recordInputs: _ri, ...oldData } = entry.data;
    store().set(`records/${recordId}`, { data: oldData, version: entry.version });

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.recordInputs).toBeUndefined();
    expect(record!.rows).toEqual([{ CAL_NOM: 100 }]);
  });
});

// ── verifyTemplate ──────────────────────────────────────────────────────────

describe('verifyTemplate — record inputs', () => {
  const messages = (template: RecorderTemplate) => verifyTemplate(template).map((i) => i.message);

  it('the fixture template verifies clean', () => {
    expect(verifyTemplate(baseTemplate())).toEqual([]);
  });

  it('a template without recordInputs verifies exactly as before', () => {
    const template = baseTemplate({
      recordInputs: undefined,
      sections: [{ id: 'CAL', label: 'Calibration', order: 0, columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }] }],
      summaryFields: [],
    });
    expect(verifyTemplate(template)).toEqual([]);
  });

  it('an id that does not match ID_PATTERN is an issue', () => {
    const template = baseTemplate({ recordInputs: [{ id: 'insp1', label: 'No cracks', type: 'checkbox' }], sections: [], summaryFields: [] });
    expect(messages(template)).toContain(
      "Record input id 'insp1' must be uppercase letters/digits, starting with a letter (e.g. 'CAL', 'R1').",
    );
  });

  it('a duplicate id is an issue', () => {
    const template = baseTemplate({
      recordInputs: [
        { id: 'A', label: 'One', type: 'checkbox' },
        { id: 'A', label: 'Two', type: 'text' },
      ],
      sections: [],
      summaryFields: [],
    });
    expect(messages(template)).toContain("Record input id 'A' is used more than once.");
  });

  it('an empty label is an issue', () => {
    const template = baseTemplate({ recordInputs: [{ id: 'A', label: '  ', type: 'checkbox' }], sections: [], summaryFields: [] });
    expect(messages(template)).toContain("Record input 'A' has no label.");
  });

  it('mustBeTicked on a text field is an issue', () => {
    const template = baseTemplate({ recordInputs: [{ id: 'NOTE', label: 'Note', type: 'text', mustBeTicked: true }], sections: [], summaryFields: [] });
    expect(messages(template)).toContain(
      'Record input \'NOTE\' is a text field; only a checkbox can be marked "must be ticked to commit".',
    );
  });

  it("section id 'REC' is reserved", () => {
    const template = baseTemplate({
      recordInputs: [],
      sections: [{ id: 'REC', label: 'Rec', order: 0, columns: [{ id: 'REV', label: 'x', order: 0, type: 'number' }] }],
      summaryFields: [],
    });
    expect(messages(template)).toContain(
      "Section id 'REC' is reserved by the formula language and cannot be used for an author-defined section.",
    );
  });

  it('REC_ naming a TEXT field in a formula column fails verification', () => {
    const template = baseTemplate({
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'Y', label: 'y', order: 0, type: 'formula', expression: 'REC_NOTE' }] }],
      summaryFields: [],
    });
    expect(messages(template).some((m) => m.startsWith('CAL_Y:') && m.includes("'REC_NOTE' is not a record-input checkbox"))).toBe(true);
  });

  it('REC_ naming an unknown id in a summary field fails verification', () => {
    const template = baseTemplate({ summaryFields: [{ id: 'S', label: 's', type: 'number', expression: 'REC_NOPE' }] });
    expect(messages(template).some((m) => m.startsWith('SUMMARY_S:') && m.includes("'REC_NOPE'"))).toBe(true);
  });

  it('recordCheckboxIds lists checkboxes only, in template order', () => {
    expect(recordCheckboxIds(baseTemplate())).toEqual(['INSP1', 'REV']);
    expect(recordCheckboxIds({})).toEqual([]);
  });
});

// ── Env map and evaluation ──────────────────────────────────────────────────

describe('environmentToEnvMap — REC_<ID>', () => {
  it('1 for a ticked checkbox, 0 otherwise; text fields get no key', () => {
    const env = environmentToEnvMap([], null, undefined, {
      checkboxIds: ['INSP1', 'REV'],
      values: { INSP1: true, NOTE: 'x' },
    });
    expect(env.REC_INSP1).toBe(1);
    expect(env.REC_REV).toBe(0);
    expect('REC_NOTE' in env).toBe(false);
  });

  it('only === true counts as ticked', () => {
    const env = environmentToEnvMap([], null, undefined, {
      checkboxIds: ['A', 'B', 'C'],
      values: { A: false, B: 'true' },
    });
    expect(env.REC_A).toBe(0);
    expect(env.REC_B).toBe(0);
    expect(env.REC_C).toBe(0);
  });

  it('no rec argument adds no REC_ keys (every pre-49D caller unchanged)', () => {
    const env = environmentToEnvMap([], 'kN');
    expect(Object.keys(env)).toEqual(['REPORT_TO_N']);
  });

  it('tickedCheckboxKey is stable and valuesFromTickedKey inverts it', () => {
    const key = tickedCheckboxKey(['INSP1', 'REV', 'X'], { REV: true, INSP1: true, X: false, NOTE: 'n' });
    expect(key).toBe('INSP1,REV');
    expect(valuesFromTickedKey(key)).toEqual({ INSP1: true, REV: true });
    expect(tickedCheckboxKey(['INSP1'], undefined)).toBe('');
    expect(valuesFromTickedKey('')).toEqual({});
  });
});

describe('evaluateMockup / recalculateRecord — REC_ in rows and summaries', () => {
  const envWith = (values: Record<string, boolean | string>) =>
    environmentToEnvMap([], null, undefined, { checkboxIds: ['INSP1', 'REV'], values });

  it('REC_X = 1 when ticked, in a row formula and a summary field', () => {
    const result = evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], envWith({ INSP1: true, REV: true }));
    expect(result.rows[0].CAL_X.value).toBe(10);
    expect(result.summary.TICKS.value).toBe(2);
  });

  it('REC_X = 0 when unticked, in a row formula and a summary field', () => {
    const result = evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], envWith({}));
    expect(result.rows[0].CAL_X.error).toBeUndefined();
    expect(result.rows[0].CAL_X.value).toBe(0);
    expect(result.summary.TICKS.value).toBe(0);
  });

  it('"-" if REC_REV == 0 else 1 gives "-" unticked and 1 ticked', () => {
    expect(evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], envWith({})).rows[0].CAL_V.value).toBe('-');
    expect(evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], envWith({ REV: true })).rows[0].CAL_V.value).toBe(1);
  });

  it('recalculateRecord with no rec argument reads every checkbox as 0, never awaiting-input', () => {
    const result = recalculateRecord(baseTemplate(), [{ CAL_NOM: 100 }], []);
    expect(result.rowResults[0].CAL_V.value).toBe('-');
    expect(result.summary.TICKS.error).toBeUndefined();
    expect(result.summary.TICKS.value).toBe(0);
  });

  it('recalculateRecord uses the values it is given', () => {
    const result = recalculateRecord(baseTemplate(), [{ CAL_NOM: 100 }], [], {}, null, {}, {
      checkboxIds: ['INSP1', 'REV'],
      values: { REV: true },
    });
    expect(result.rowResults[0].CAL_V.value).toBe(1);
    expect(result.summary.TICKS.value).toBe(1);
  });
});

// ── Commit gate (R3) ────────────────────────────────────────────────────────

describe('commitRecord — Abnormal machine condition (R3)', () => {
  it('refuses with the Abnormal message when a mustBeTicked box is unticked', async () => {
    const recordId = await setupFilledDraft({ REV: true });
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toContain(ABNORMAL_INSP1);

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('draft');
    expect(record!.recordNumber).toBeUndefined();
  });

  it('refuses a draft that never touched its inputs (absent = unticked)', async () => {
    const recordId = await setupFilledDraft();
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect((error as RecordNotCommittableError).issues).toEqual([ABNORMAL_INSP1]);
  });

  it('commits when the box is ticked, evaluating REC_ with the record values', async () => {
    const recordId = await setupFilledDraft({ INSP1: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.rows[0].CAL_X).toBe(10);
    expect(record!.rows[0].CAL_V).toBe('-');
    expect(record!.summary.TICKS).toBe(1);
    expect(record!.recordInputs).toEqual({ INSP1: true });
  });

  it('a text field never blocks commit, blank or filled', async () => {
    const blank = await setupFilledDraft({ INSP1: true, NOTE: '' });
    await calibrationRecordService.commitRecord(blank, 'tech1');
    expect((await calibrationRecordService.getRecordById(blank))!.status).toBe('committed');
  });

  it('a non-required checkbox left unticked never blocks commit', async () => {
    const recordId = await setupFilledDraft({ INSP1: true, REV: false });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('committed');
  });

  it('a template with no record inputs commits exactly as before', async () => {
    const recordId = await setupFilledDraft(undefined, {
      recordInputs: [],
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }] }],
      summaryFields: [],
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('committed');
  });
});

// ── Revision ────────────────────────────────────────────────────────────────

describe('createRevision — copies recordInputs', () => {
  it('the revision draft carries the original values, as an independent copy', async () => {
    const recordId = await setupFilledDraft({ INSP1: true, REV: true, NOTE: 'ok' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const revisionId = await calibrationRecordService.createRevision(recordId, 'typo in note', 'tech1');
    const revision = await calibrationRecordService.getRecordById(revisionId);
    expect(revision!.status).toBe('draft');
    expect(revision!.recordInputs).toEqual({ INSP1: true, REV: true, NOTE: 'ok' });

    await calibrationRecordService.updateDraftRecord(revisionId, { recordInputs: { INSP1: true, REV: false, NOTE: 'fixed' } });
    const original = await calibrationRecordService.getRecordById(recordId);
    expect(original!.recordInputs).toEqual({ INSP1: true, REV: true, NOTE: 'ok' });
  });

  it('a revision of a pre-49D record (no recordInputs) starts with {}', async () => {
    const recordId = await setupFilledDraft({ INSP1: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const entry = store().get(`records/${recordId}`)!;
    const { recordInputs: _ri, ...oldData } = entry.data;
    store().set(`records/${recordId}`, { data: oldData, version: entry.version });

    const revisionId = await calibrationRecordService.createRevision(recordId, 'reason', 'tech1');
    expect((await calibrationRecordService.getRecordById(revisionId))!.recordInputs).toEqual({});
  });
});
