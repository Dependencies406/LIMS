/**
 * phase69aItemIdentityLive.test.ts
 *
 * Phase 69A (owner rulings R3, R4, R7, R8): Serial, ID (assetTag) and
 * Accessory are the Job item's CURRENT values every time a draft is previewed,
 * and commitRecord freezes those current values onto the record.
 *   - a draft started while they were blank shows the typed values at preview
 *   - commit freezes the values as on the Job at commit
 *   - a committed record does not follow later Job edits
 *   - a blank value never refuses the commit
 *   - values are frozen exactly as typed, no trim
 *
 * Same fake Firestore, seeded the same way, as phase50cFreezeJobItem.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, Job, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService } from '../calibrationRecordService';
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
    name: 'Identity test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['IDN'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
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

type ItemFields = {
  serialNumber?: string;
  assetTag?: string;
  accessories?: string;
};

const BLANK: ItemFields = { serialNumber: '', assetTag: '', accessories: '' };
const TYPED: ItemFields = { serialNumber: 'SN-1', assetTag: 'TAG-1', accessories: 'Load cell, cable' };

function seedJob(item: ItemFields) {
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
          machineLocation: 'Lab A',
          equipmentTypeId: EQTYPE_ID,
          certificateNumber: 'A',
          calibrationDate: '2026-10-01',
          calibrationMethods: 'M1',
          resolution: '0.01',
          unit: 'N',
          ...item,
        },
      ],
    } as Partial<Job>,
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

async function seedActiveTemplate(): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

async function setupDraft(item: ItemFields): Promise<string> {
  seedJob(item);
  await seedActiveTemplate();
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20 }],
    environmentInstrumentId: TMP_ID,
  });
  return recordId;
}

const storedItem = (recordId: string) => store().get(`records/${recordId}`)!.data.contextSnapshot.item;

// ── a. preview ──────────────────────────────────────────────────────────────

describe('buildDraftPreview — Serial / ID / Accessory as on the Job now (R7)', () => {
  it('a draft started with blanks previews the values typed afterwards', async () => {
    const recordId = await setupDraft(BLANK);
    const draft = (await calibrationRecordService.getRecordById(recordId))!;
    expect(draft.contextSnapshot.item.serialNumber).toBe('');
    expect(draft.contextSnapshot.item.assetTag).toBe('');
    expect(draft.contextSnapshot.item.accessories).toBe('');

    editJobItem(TYPED);
    const { record } = await calibrationRecordService.buildDraftPreview(draft);

    expect(record.contextSnapshot.item.serialNumber).toBe('SN-1');
    expect(record.contextSnapshot.item.assetTag).toBe('TAG-1');
    expect(record.contextSnapshot.item.accessories).toBe('Load cell, cable');
    // A preview writes nothing: the stored draft keeps its blanks.
    expect(storedItem(recordId).serialNumber).toBe('');
  });
});

// ── b, c, d, e. commit ──────────────────────────────────────────────────────

describe('commitRecord — freezes Serial / ID / Accessory as on the Job at commit (R7, R8)', () => {
  it('b. freezes the values typed after the draft was started', async () => {
    const recordId = await setupDraft(BLANK);
    editJobItem(TYPED);
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const committed = (await calibrationRecordService.getRecordById(recordId))!;
    expect(committed.status).toBe('committed');
    expect(committed.contextSnapshot.item.serialNumber).toBe('SN-1');
    expect(committed.contextSnapshot.item.assetTag).toBe('TAG-1');
    expect(committed.contextSnapshot.item.accessories).toBe('Load cell, cable');
    expect(storedItem(recordId).serialNumber).toBe('SN-1');
    expect(storedItem(recordId).assetTag).toBe('TAG-1');
    expect(storedItem(recordId).accessories).toBe('Load cell, cable');
  });

  it('c. a committed record does not follow later Job edits', async () => {
    const recordId = await setupDraft(BLANK);
    editJobItem(TYPED);
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    editJobItem({ serialNumber: 'SN-2', assetTag: 'TAG-2', accessories: 'X' });

    const stored = storedItem(recordId);
    expect(stored.serialNumber).toBe('SN-1');
    expect(stored.assetTag).toBe('TAG-1');
    expect(stored.accessories).toBe('Load cell, cable');
    const read = (await calibrationRecordService.getRecordById(recordId))!;
    expect(read.contextSnapshot.item.serialNumber).toBe('SN-1');
  });

  it("d. blank Serial / ID / Accessory still commits, frozen as ''", async () => {
    const recordId = await setupDraft(BLANK);
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const committed = (await calibrationRecordService.getRecordById(recordId))!;
    expect(committed.status).toBe('committed');
    expect(storedItem(recordId).serialNumber).toBe('');
    expect(storedItem(recordId).assetTag).toBe('');
    expect(storedItem(recordId).accessories).toBe('');
  });

  it('e. a value with spaces is frozen exactly as typed (no trim)', async () => {
    const recordId = await setupDraft(BLANK);
    editJobItem({ serialNumber: '  SN-1  ', assetTag: ' TAG-1', accessories: 'Load cell  ' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    expect(storedItem(recordId).serialNumber).toBe('  SN-1  ');
    expect(storedItem(recordId).assetTag).toBe(' TAG-1');
    expect(storedItem(recordId).accessories).toBe('Load cell  ');
  });
});
