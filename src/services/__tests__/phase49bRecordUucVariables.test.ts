/**
 * phase49bRecordUucVariables.test.ts
 *
 * Phase 49B, on the services side:
 *   - verifyTemplate refuses a second `standard` column and a section id 'UUC'
 *   - environmentToEnvMap adds UUC_RES / UUC_TO_N from the Job item's text
 *   - evaluateMockup / recalculateRecord resolve them in rows and summaries,
 *     null -> awaiting-input
 *   - commitRecord evaluates with the CURRENT Job item, not the draft's
 *     stale contextSnapshot, and freezes those two values into the record
 *
 * Uses the same fake Firestore, seeded the same way, as
 * calibrationRecordService.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, Job, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, ContextChoiceRequiredError, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { verifyTemplate } from '../recorderTemplateValidation';
import { environmentToEnvMap, parseUucResolution } from '../recordEnvironment';
import { evaluateMockup } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'UUC test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['UUC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'RESN', label: 'Resolution in N', order: 1, type: 'formula', expression: 'UUC_RES * UUC_TO_N' },
        ],
      },
    ],
    summaryFields: [{ id: 'RESN', label: 'Resolution in N', type: 'number', expression: 'UUC_RES * UUC_TO_N' }],
    customFunctions: [],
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

function seedJob(item: { resolution?: string; unit?: string }, overrides: Partial<Job> = {}) {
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
          name: 'Load cell',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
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

/** Replaces the job item's resolution/unit in place, as an edit on the Job would. */
function editJobItem(item: { resolution?: string; unit?: string }) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  const equipment = entry.data.equipment.map((eq: any) => (eq.id === ITEM_ID ? { ...eq, ...item } : eq));
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment }, version: entry.version + 1 });
}

async function seedActiveTemplate() {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

async function setupFilledDraft(item: { resolution?: string; unit?: string }): Promise<string> {
  seedJob(item);
  await seedActiveTemplate();
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20, relativeHumidity: 50 }],
    environmentInstrumentId: TMP_ID,
  });
  return recordId;
}

// ── Task 1 / 3f: verifyTemplate ─────────────────────────────────────────────

describe('verifyTemplate — one standard column per template', () => {
  const standardColumn = (id: string, order: number) => ({ id, label: id, order, type: 'standard' as const });
  const numberColumn = (id: string, order: number) => ({ id, label: id, order, type: 'number' as const });

  it('passes with exactly one standard column', () => {
    const template = baseTemplate({
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [standardColumn('STD', 0), numberColumn('NOM', 1)] }],
      summaryFields: [],
    });
    expect(verifyTemplate(template)).toEqual([]);
  });

  it('fails with two in the same section, naming both', () => {
    const template = baseTemplate({
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [standardColumn('STD', 0), standardColumn('STD2', 1)] }],
      summaryFields: [],
    });
    const messages = verifyTemplate(template).map((i) => i.message);
    expect(messages).toContain("Only one 'standard' column is allowed per template; found CAL.STD and CAL.STD2.");
  });

  it('fails with two in different sections, naming both', () => {
    const template = baseTemplate({
      sections: [
        { id: 'CAL', label: 'C', order: 0, columns: [standardColumn('STD', 0)] },
        { id: 'RUN', label: 'R', order: 1, columns: [standardColumn('STD2', 0)] },
      ],
      summaryFields: [],
    });
    const messages = verifyTemplate(template).map((i) => i.message);
    expect(messages).toContain("Only one 'standard' column is allowed per template; found CAL.STD and RUN.STD2.");
  });

  it('names every one when there are three', () => {
    const template = baseTemplate({
      sections: [
        { id: 'CAL', label: 'C', order: 0, columns: [standardColumn('A', 0), standardColumn('B', 1)] },
        { id: 'RUN', label: 'R', order: 1, columns: [standardColumn('C', 0)] },
      ],
      summaryFields: [],
    });
    const messages = verifyTemplate(template).map((i) => i.message);
    expect(messages).toContain("Only one 'standard' column is allowed per template; found CAL.A, CAL.B and RUN.C.");
  });

  it('publishTemplate refuses a template with two standard columns', async () => {
    const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate({
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [standardColumn('STD', 0), standardColumn('STD2', 1)] }],
      summaryFields: [],
    });
    const id = await recorderTemplateService.createTemplate(input as any);
    await expect(recorderTemplateService.publishTemplate(id, 'admin1')).rejects.toMatchObject({
      issues: [{ message: "Only one 'standard' column is allowed per template; found CAL.STD and CAL.STD2." }],
    });
  });
});

describe("verifyTemplate — section id 'UUC' is reserved", () => {
  it("fails for a section 'UUC', whose column RES would otherwise be UUC_RES", () => {
    const template = baseTemplate({
      sections: [{ id: 'UUC', label: 'U', order: 0, columns: [{ id: 'RES', label: 'r', order: 0, type: 'number' }] }],
      summaryFields: [],
    });
    const messages = verifyTemplate(template).map((i) => i.message);
    expect(messages).toContain(
      "Section id 'UUC' is reserved by the formula language and cannot be used for an author-defined section.",
    );
  });

  it('a template whose formulas use UUC_RES and UUC_TO_N verifies clean', () => {
    expect(verifyTemplate(baseTemplate())).toEqual([]);
  });

  it('an unknown UUC_ name in a formula column fails verification', () => {
    const template = baseTemplate({
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'X', label: 'x', order: 0, type: 'formula', expression: 'UUC_FOO * 2' }] }],
      summaryFields: [],
    });
    expect(verifyTemplate(template).some((i) => i.message.includes("'UUC_FOO' is not a valid unit-under-calibration value."))).toBe(true);
  });
});

// ── Task 3b: environmentToEnvMap ────────────────────────────────────────────

describe('environmentToEnvMap — UUC_RES / UUC_TO_N', () => {
  it("'0.01' + 'kN' -> UUC_RES 0.01, UUC_TO_N 1000", () => {
    const env = environmentToEnvMap([], null, { uucResolution: '0.01', uucUnit: 'kN' });
    expect(env.UUC_RES).toBe(0.01);
    expect(env.UUC_TO_N).toBe(1000);
  });

  it('trims the resolution text before parsing', () => {
    expect(environmentToEnvMap([], null, { uucResolution: '  0.5 ', uucUnit: 'N' }).UUC_RES).toBe(0.5);
  });

  it.each(['', 'abc', '0', '-1', '0.01N', '   '])('resolution %j -> UUC_RES null', (resolution) => {
    const env = environmentToEnvMap([], null, { resolution, unit: 'kN' });
    expect(env).toHaveProperty('UUC_RES', null);
  });

  it('an undefined resolution or unit -> null, with both keys still present', () => {
    const env = environmentToEnvMap([], null, {});
    expect(env).toHaveProperty('UUC_RES', null);
    expect(env).toHaveProperty('UUC_TO_N', null);
  });

  it("unit 'kgf' (lower-case f) -> UUC_TO_N null; 'kgF' is known", () => {
    expect(environmentToEnvMap([], null, { uucResolution: '1', uucUnit: 'kgf' }).UUC_TO_N).toBeNull();
    expect(environmentToEnvMap([], null, { uucResolution: '1', uucUnit: 'kgF' }).UUC_TO_N).toBe(9.80665);
  });

  it('leaves ENV_* and REPORT_TO_N exactly as before', () => {
    const env = environmentToEnvMap([{ roundIndex: 1, temperatureC: 20, relativeHumidity: 50 }], 'kN', { uucResolution: '0.01', uucUnit: 'N' });
    expect(env).toEqual({ ENV_TEMP_R1: 20, REPORT_TO_N: 1000, UUC_RES: 0.01, UUC_TO_N: 1 });
  });

  it('parseUucResolution is the same parse the builder preview uses', () => {
    expect(parseUucResolution('0.01')).toBe(0.01);
    expect(parseUucResolution(undefined)).toBeNull();
    expect(parseUucResolution('Infinity')).toBeNull();
  });
});

// ── Task 3a/3b: evaluateMockup and recalculateRecord ────────────────────────

describe('evaluateMockup — UUC_RES * UUC_TO_N', () => {
  it('gives the value in a row formula and in a summary field', () => {
    const env = environmentToEnvMap([], null, { uucResolution: '0.01', uucUnit: 'kN' });
    const result = evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], env);
    expect(result.rows[0].CAL_RESN.error).toBeUndefined();
    expect(result.rows[0].CAL_RESN.value).toBe(10);
    expect(result.summary.RESN.error).toBeUndefined();
    expect(result.summary.RESN.value).toBe(10);
  });

  it('a null resolution is awaiting-input in both, not 0', () => {
    const env = environmentToEnvMap([], null, { uucResolution: '', uucUnit: 'kN' });
    const result = evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], env);
    expect(result.rows[0].CAL_RESN.error?.kind).toBe('awaiting-input');
    expect(result.rows[0].CAL_RESN.value).toBeNull();
    expect(result.summary.RESN.error?.kind).toBe('awaiting-input');
    expect(result.summary.RESN.value).toBeNull();
  });

  it('a null unit is awaiting-input in both, not 1', () => {
    const env = environmentToEnvMap([], null, { uucResolution: '0.01', uucUnit: 'kgf' });
    const result = evaluateMockup(baseTemplate(), [{ CAL_NOM: 100 }], env);
    expect(result.rows[0].CAL_RESN.error?.kind).toBe('awaiting-input');
    expect(result.summary.RESN.error?.kind).toBe('awaiting-input');
  });
});

describe('recalculateRecord — UUC values reach live display', () => {
  it('uses the item text it is given', () => {
    const result = recalculateRecord(baseTemplate(), [{ CAL_NOM: 100 }], [], {}, null, { uucResolution: '0.01', uucUnit: 'kN' });
    expect(result.rowResults[0].CAL_RESN.value).toBe(10);
    expect(result.summary.RESN.value).toBe(10);
  });

  it('reads awaiting-input, never a default, when no item text is passed', () => {
    const result = recalculateRecord(baseTemplate(), [{ CAL_NOM: 100 }], []);
    expect(result.rowResults[0].CAL_RESN.error?.kind).toBe('awaiting-input');
    expect(result.summary.RESN.error?.kind).toBe('awaiting-input');
  });
});

// ── Task 3d: commitRecord ───────────────────────────────────────────────────

describe('commitRecord — evaluates with the CURRENT Job item (owner decision D1)', () => {
  it("uses the Job's corrected values, not the draft's stale snapshot, and freezes them", async () => {
    // The draft's snapshot captures an unparsable '0.01N' and 'N' ...
    const recordId = await setupFilledDraft({ resolution: '0.01N', unit: 'N' });
    const draft = await calibrationRecordService.getRecordById(recordId);
    expect(draft!.contextSnapshot.item.resolution).toBe('0.01N');

    // ... then the person receiving the job corrects both on the Job.
    editJobItem({ resolution: '0.02', unit: 'kN' });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);

    expect(committed!.status).toBe('committed');
    expect(committed!.rows[0].CAL_RESN).toBe(20);
    expect(committed!.summary.RESN).toBe(20);
    expect(committed!.contextSnapshot.item.resolution).toBe('0.02');
    expect(committed!.contextSnapshot.item.unit).toBe('kN');
  });

  it('changes nothing else in contextSnapshot', async () => {
    const recordId = await setupFilledDraft({ resolution: '0.01', unit: 'N' });
    const draft = await calibrationRecordService.getRecordById(recordId);
    editJobItem({ resolution: '0.05', unit: 'kN' });
    // Also edit a field that is NOT re-read at commit. App fix 8 (owner, 2026-12-16): commit now
    // refuses until a value is chosen; choosing the Draft keeps it as captured.
    const entry = store().get(`jobs/${JOB_ID}`)!;
    store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, customerName: 'Renamed Co' }, version: entry.version + 1 });

    const refused = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(refused).toBeInstanceOf(ContextChoiceRequiredError);
    expect(refused.differences.map((d: { id: string }) => d.id)).toEqual(['job.customerName']);
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('draft');

    await calibrationRecordService.commitRecord(recordId, 'tech1', { 'job.customerName': 'draft' });
    const committed = await calibrationRecordService.getRecordById(recordId);

    // Phase 54A (owner ruling 2026-10-20)
    expect(committed!.contextSnapshot.job).toEqual({ ...draft!.contextSnapshot.job, assignedStaffName: 'Tech One' });
    expect(committed!.contextSnapshot.capturedAt.getTime()).toBe(draft!.contextSnapshot.capturedAt.getTime());
    expect(committed!.contextSnapshot.item).toEqual({ ...draft!.contextSnapshot.item, resolution: '0.05', unit: 'kN' });
  });

  it('app fix 8: choosing "Job now" puts the Job value on the record', async () => {
    const recordId = await setupFilledDraft({ resolution: '0.01', unit: 'N' });
    const entry = store().get(`jobs/${JOB_ID}`)!;
    store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, customerName: '  Renamed Co ' }, version: entry.version + 1 });
    await calibrationRecordService.commitRecord(recordId, 'tech1', { 'job.customerName': 'job' });
    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(committed!.contextSnapshot.job.customerName).toBe('Renamed Co');
  });

  it('refuses to commit when the Job value became blank, even though the draft snapshot had a good one', async () => {
    const recordId = await setupFilledDraft({ resolution: '0.01', unit: 'kN' });
    editJobItem({ resolution: '' });

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect(String(error.issues ?? error.message)).toMatch(/UUC_RES has no value yet/);

    const still = await calibrationRecordService.getRecordById(recordId);
    expect(still!.status).toBe('draft');
  });

  it('refuses with a clear message when the item is gone from the Job', async () => {
    const recordId = await setupFilledDraft({ resolution: '0.01', unit: 'kN' });
    const entry = store().get(`jobs/${JOB_ID}`)!;
    store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment: [] }, version: entry.version + 1 });

    await expect(calibrationRecordService.commitRecord(recordId, 'tech1')).rejects.toThrow(
      /item is no longer on job job1/,
    );
    const still = await calibrationRecordService.getRecordById(recordId);
    expect(still!.status).toBe('draft');
  });

  it('an idempotent retry of a committed record does not read the Job at all', async () => {
    const recordId = await setupFilledDraft({ resolution: '0.01', unit: 'kN' });
    const first = await calibrationRecordService.commitRecord(recordId, 'tech1');

    store().delete(`jobs/${JOB_ID}`);
    const retry = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(retry.recordNumber).toBe(first.recordNumber);
  });
});
