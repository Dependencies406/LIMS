/**
 * phase49f2EmptyDirection.test.ts
 *
 * Phase 49F2 Task 1a (owner decision F5): a TICKED direction with no
 * calibration point entered must not commit. Message:
 * "<label>: no calibration point entered." Its summary is not evaluated, so
 * a `col_*` summary field adds no second issue for it. A direction with one
 * point is not refused by F5, and an unticked empty direction is not checked.
 *
 * Same fake Firestore and fixture shape as phase49fDirections.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { RecordDirectionData, RecordInputField, RecorderTemplate, TemplateDirection } from '../../types';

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

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
];

const DIRECTIONS: TemplateDirection[] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
];

function templateInput(): Omit<RecorderTemplate, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'> {
  return {
    name: 'Empty direction test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['FRC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'R', label: 'Reading', order: 1, type: 'number' },
          { id: 'D', label: 'Direction code', order: 2, type: 'formula', expression: '1 if DIR_IS_T == 1 else 2' },
        ],
      },
    ],
    // col_max over zero rows is itself an issue — proves the summary of an
    // empty direction is not evaluated (F5 is its only issue).
    summaryFields: [{ id: 'RMAX', label: 'Max reading', type: 'number', expression: 'col_max(M_R)' }],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
    createdBy: 'u1',
    updatedBy: 'u1',
  } as any;
}

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Directions Job',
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
          name: 'Compression Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
          resolution: '0.01',
          unit: 'kN',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

async function setupDraft(
  recordInputs: Record<string, boolean>,
  directions: Record<string, RecordDirectionData>,
): Promise<string> {
  seedJob();
  const id = await recorderTemplateService.createTemplate(templateInput() as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions,
    environment: [{ roundIndex: 1, temperatureC: 21.5 }],
    recordInputs,
    environmentInstrumentId: TMP_ID,
  });
  return recordId;
}

const BLANK_ROWS = [{}, { M_NOM: null, M_R: null }, { M_NOM: '' }];

describe('F5 — a ticked direction with no calibration point does not commit', () => {
  it('is refused with "<label>: no calibration point entered." and nothing else for it', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: BLANK_ROWS }, C: { rows: [{}] } });
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toEqual(['Tension: no calibration point entered.']);
    expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
  });

  it('is refused for the empty direction only, when the other ticked direction has points', async () => {
    const recordId = await setupDraft(
      { TENS: true, COMP: true },
      { T: { rows: [{ M_NOM: 10, M_R: 10.1 }] }, C: { rows: BLANK_ROWS } },
    );
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect((error as RecordNotCommittableError).issues).toEqual(['Compression: no calibration point entered.']);
  });

  it('a direction with one point is not refused by F5, and commits', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: [{}, { M_NOM: 10, M_R: 10.1 }, {}] }, C: { rows: [] } });
    const { recordNumber } = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(recordNumber).toBe('FRC-001');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.directions!.T.rows).toEqual([{ M_NOM: 10, M_R: 10.1, M_D: 1 }]);
    expect(record!.directions!.T.summary).toEqual({ RMAX: 10.1 });
    expect(Object.keys(record!.directions!)).toEqual(['T']);
  });

  it('an empty direction that is not ticked is not checked (F4 still leaves it out)', async () => {
    const recordId = await setupDraft({ TENS: false, COMP: true }, { T: { rows: BLANK_ROWS }, C: { rows: [{ M_NOM: 5, M_R: 5 }] } });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.directions!.C.rows).toEqual([{ M_NOM: 5, M_R: 5, M_D: 2 }]);
  });
});
