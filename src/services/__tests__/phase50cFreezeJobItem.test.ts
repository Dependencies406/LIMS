/**
 * phase50cFreezeJobItem.test.ts
 *
 * Phase 50C: commitRecord reads the Job item's certificate number,
 * calibration date and method AS THEY ARE AT COMMIT (owner decision D4) and
 * freezes them on the record, beside the 49B resolution and unit.
 *   - a blank certificate number (D5) or calibration date (D6) refuses the
 *     commit, keeps the draft, and takes no record number
 *   - a blank method (D7) still commits, frozen as ''
 *   - a record committed before 50C reads both new keys back as ''
 *
 * Uses the same fake Firestore, seeded the same way, as
 * phase49bRecordUucVariables.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, Job, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

function baseTemplate(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Freeze test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['FRZ'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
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
    summaryFields: [],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

const CERT_ISSUE = 'Certificate number is blank on the Job item. Fill it in on the Job, then commit again.';
const DATE_ISSUE = 'Calibration date is blank on the Job item. Fill it in on the Job, then commit again.';

type ItemFields = {
  certificateNumber?: string;
  calibrationDate?: string;
  calibrationMethods?: string;
  resolution?: string;
  unit?: string;
};

const FILLED: ItemFields = {
  certificateNumber: 'A',
  calibrationDate: '2026-10-01',
  calibrationMethods: 'M1',
  resolution: '0.01',
  unit: 'N',
};

function seedJob(item: ItemFields, overrides: Partial<Job> = {}) {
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
          equipmentTypeId: EQTYPE_ID,
          ...item,
        },
      ],
      ...overrides,
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

/** Replaces fields of the job item in place, as an edit on the Job would. */
function editJobItem(item: ItemFields) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  const equipment = entry.data.equipment.map((eq: any) => (eq.id === ITEM_ID ? { ...eq, ...item } : eq));
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment }, version: entry.version + 1 });
}

/** Removes a field from the job item, as a Job saved without it would be. */
function removeJobItemField(field: keyof ItemFields) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  const equipment = entry.data.equipment.map((eq: any) => {
    if (eq.id !== ITEM_ID) return eq;
    const { [field]: _removed, ...rest } = eq;
    return rest;
  });
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment }, version: entry.version + 1 });
}

async function seedActiveTemplate(): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

async function setupFilledDraft(item: ItemFields = FILLED): Promise<{ templateId: string; recordId: string }> {
  seedJob(item);
  const templateId = await seedActiveTemplate();
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20 }],
    environmentInstrumentId: TMP_ID,
  });
  return { templateId, recordId };
}

/** Commits and expects a refusal; returns its issues. The record must be untouched. */
async function expectRefused(recordId: string, templateId: string): Promise<string[]> {
  const counterKey = `recordNumberCounters/${templateId}`;
  const counterBefore = store().get(counterKey);
  const recordBefore = store().get(`records/${recordId}`)!;

  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);

  // Nothing written: the draft is the same document, and no number was taken.
  const recordAfter = store().get(`records/${recordId}`)!;
  expect(recordAfter.version).toBe(recordBefore.version);
  expect(recordAfter.data).toBe(recordBefore.data);
  expect(store().get(counterKey)).toEqual(counterBefore);
  const still = await calibrationRecordService.getRecordById(recordId);
  expect(still!.status).toBe('draft');
  expect(still!.recordNumber).toBeUndefined();

  return (error as RecordNotCommittableError).issues;
}

// ── Proof 1 and 8: freeze as at commit, beside the 49B values ──────────────

describe('commitRecord — freezes the Job item as it is at commit (D1, D2, D4)', () => {
  it('a draft shows the values as at creation; commit freezes the edited values', async () => {
    const { recordId } = await setupFilledDraft();
    const draft = await calibrationRecordService.getRecordById(recordId);
    expect(draft!.contextSnapshot.item.certificateNumber).toBe('A');
    expect(draft!.contextSnapshot.item.calibrationDate).toBe('2026-10-01');
    expect(draft!.contextSnapshot.item.calibrationMethods).toBe('M1');

    editJobItem({ certificateNumber: 'B', calibrationDate: '2026-10-05', calibrationMethods: 'M2' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(committed!.contextSnapshot.item.certificateNumber).toBe('B');
    expect(committed!.contextSnapshot.item.calibrationDate).toBe('2026-10-05');
    expect(committed!.contextSnapshot.item.calibrationMethods).toBe('M2');
    // The stored document itself, not only the read.
    const stored = store().get(`records/${recordId}`)!.data.contextSnapshot.item;
    expect(stored.certificateNumber).toBe('B');
    expect(stored.calibrationDate).toBe('2026-10-05');
    expect(stored.calibrationMethods).toBe('M2');
  });

  it('trims the three values before freezing them', async () => {
    const { recordId } = await setupFilledDraft();
    editJobItem({ certificateNumber: '  B  ', calibrationDate: ' 2026-10-05 ', calibrationMethods: ' M2 ' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.contextSnapshot.item.certificateNumber).toBe('B');
    expect(committed!.contextSnapshot.item.calibrationDate).toBe('2026-10-05');
    expect(committed!.contextSnapshot.item.calibrationMethods).toBe('M2');
  });

  it('still freezes resolution and unit exactly as 49B did, and changes nothing else', async () => {
    const { recordId } = await setupFilledDraft();
    const draft = await calibrationRecordService.getRecordById(recordId);
    editJobItem({
      certificateNumber: 'B', calibrationDate: '2026-10-05', calibrationMethods: 'M2', resolution: '0.02', unit: 'kN',
    });
    // Phase 69A (R7, owner ruling 2026-11-04): Serial is now re-read at commit
    // too, so an edit reaches the record. A field still NOT re-read (name)
    // must stay as captured.
    editJobItem({ serialNumber: 'SN-EDITED' } as ItemFields);

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);

    expect(committed!.rows[0].CAL_RESN).toBe(20);
    // Phase 54A (owner ruling 2026-10-20)
    expect(committed!.contextSnapshot.job).toEqual({ ...draft!.contextSnapshot.job, assignedStaffName: 'Tech One' });
    expect(committed!.contextSnapshot.capturedAt.getTime()).toBe(draft!.contextSnapshot.capturedAt.getTime());
    expect(committed!.contextSnapshot.item).toEqual({
      ...draft!.contextSnapshot.item,
      resolution: '0.02',
      unit: 'kN',
      certificateNumber: 'B',
      calibrationDate: '2026-10-05',
      calibrationMethods: 'M2',
      serialNumber: 'SN-EDITED',
    });
    expect(committed!.contextSnapshot.item.serialNumber).toBe('SN-EDITED');
    expect(committed!.contextSnapshot.item.name).toBe('Load cell');
  });
});

// ── Proofs 2–4: a blank certificate number or calibration date blocks ──────

describe('commitRecord — a blank certificate number or calibration date blocks commit (D5, D6)', () => {
  it.each([
    ['blank', ''],
    ['whitespace only', '   '],
  ])('certificate number %s: refused, naming the certificate number', async (_label, value) => {
    const { templateId, recordId } = await setupFilledDraft();
    editJobItem({ certificateNumber: value });

    const issues = await expectRefused(recordId, templateId);
    expect(issues).toEqual([CERT_ISSUE]);
    expect(issues[0]).toMatch(/certificate number/i);
    expect(issues[0]).toMatch(/on the Job/);
  });

  it('certificate number absent from the Job item: refused the same way', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    removeJobItemField('certificateNumber');

    expect(await expectRefused(recordId, templateId)).toEqual([CERT_ISSUE]);
  });

  it('a draft created with a good number is refused when the Job number became blank', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    const draft = await calibrationRecordService.getRecordById(recordId);
    expect(draft!.contextSnapshot.item.certificateNumber).toBe('A');
    editJobItem({ certificateNumber: '' });

    expect(await expectRefused(recordId, templateId)).toEqual([CERT_ISSUE]);
  });

  it.each([
    ['blank', ''],
    ['whitespace only', '  '],
  ])('calibration date %s: refused, naming the calibration date', async (_label, value) => {
    const { templateId, recordId } = await setupFilledDraft();
    editJobItem({ calibrationDate: value });

    const issues = await expectRefused(recordId, templateId);
    expect(issues).toEqual([DATE_ISSUE]);
    expect(issues[0]).toMatch(/calibration date/i);
    expect(issues[0]).toMatch(/on the Job/);
  });

  it('calibration date absent from the Job item: refused the same way', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    removeJobItemField('calibrationDate');

    expect(await expectRefused(recordId, templateId)).toEqual([DATE_ISSUE]);
  });

  it('both blank: one refusal listing both', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    editJobItem({ certificateNumber: '', calibrationDate: '' });

    expect(await expectRefused(recordId, templateId)).toEqual([CERT_ISSUE, DATE_ISSUE]);
  });

  it('a revision is held to the same rule, and the counter keeps its number', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    const first = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(first.recordNumber).toBe('FRZ-001');
    const counterAfterFirst = store().get(`recordNumberCounters/${templateId}`)!.data;
    expect(counterAfterFirst.currentNumber).toBe(1);

    const revisionId = await calibrationRecordService.createRevision(recordId, 'reissue', 'tech1');
    editJobItem({ certificateNumber: '' });

    expect(await expectRefused(revisionId, templateId)).toEqual([CERT_ISSUE]);
    expect(store().get(`recordNumberCounters/${templateId}`)!.data.currentNumber).toBe(1);
  });
});

// ── Proof 5: a blank method still commits ──────────────────────────────────

describe('commitRecord — a blank method does not block (D7)', () => {
  it("method '': commits, frozen as ''", async () => {
    const { recordId } = await setupFilledDraft();
    editJobItem({ calibrationMethods: '' });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(committed!.contextSnapshot.item.calibrationMethods).toBe('');
    expect(store().get(`records/${recordId}`)!.data.contextSnapshot.item.calibrationMethods).toBe('');
  });

  it("method absent from the Job item: commits, frozen as ''", async () => {
    const { recordId } = await setupFilledDraft();
    removeJobItemField('calibrationMethods');

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(store().get(`records/${recordId}`)!.data.contextSnapshot.item.calibrationMethods).toBe('');
  });
});

// ── Proof 6: the idempotent retry ──────────────────────────────────────────

describe('commitRecord — idempotent retry', () => {
  it('does not read the Job again and returns the same number', async () => {
    const { recordId } = await setupFilledDraft();
    const first = await calibrationRecordService.commitRecord(recordId, 'tech1');
    const storedAfterFirst = store().get(`records/${recordId}`)!;

    // With the Job gone, any read of it would throw.
    store().delete(`jobs/${JOB_ID}`);
    const retry = await calibrationRecordService.commitRecord(recordId, 'tech1');

    expect(retry.recordNumber).toBe(first.recordNumber);
    expect(store().get(`records/${recordId}`)!.data).toBe(storedAfterFirst.data);
  });
});

// ── Proof 7: a record committed before 50C ─────────────────────────────────

describe('getRecordById — a record committed before 50C', () => {
  it("reads calibrationDate and calibrationMethods as '' and every other field unchanged", async () => {
    const { recordId } = await setupFilledDraft();
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const asCommitted = await calibrationRecordService.getRecordById(recordId);

    // Strip the two keys from the stored document, as a pre-50C commit wrote it.
    const key = `records/${recordId}`;
    const entry = store().get(key)!;
    const { calibrationDate: _d, calibrationMethods: _m, ...oldItem } = entry.data.contextSnapshot.item;
    store().set(key, {
      data: { ...entry.data, contextSnapshot: { ...entry.data.contextSnapshot, item: oldItem } },
      version: entry.version + 1,
    });
    expect('calibrationDate' in store().get(key)!.data.contextSnapshot.item).toBe(false);
    expect('calibrationMethods' in store().get(key)!.data.contextSnapshot.item).toBe(false);

    const old = await calibrationRecordService.getRecordById(recordId);
    expect(old!.contextSnapshot.item.calibrationDate).toBe('');
    expect(old!.contextSnapshot.item.calibrationMethods).toBe('');
    // committedAt is compared on the stored document: the fake resolves
    // serverTimestamp() to a Timestamp whose toDate() is a fresh `new Date()`
    // on every read, so two reads of the same value can differ by 1 ms.
    expect(store().get(key)!.data.committedAt).toBe(entry.data.committedAt);
    expect(old!.committedAt).toBeInstanceOf(Date);
    const { committedAt: _oldAt, ...oldRest } = old!;
    const { committedAt: _asAt, ...asCommittedRest } = asCommitted!;
    expect(oldRest).toEqual({
      ...asCommittedRest,
      contextSnapshot: {
        ...asCommitted!.contextSnapshot,
        item: { ...asCommitted!.contextSnapshot.item, calibrationDate: '', calibrationMethods: '' },
      },
    });
  });
});
