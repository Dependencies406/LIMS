/**
 * phase54aRecordedByStaff.test.ts
 *
 * Phase 54A: the record's "Recorded by" is the Job's Staff, frozen at commit
 * (owner decisions 1-2, 2026-10-20). Commit re-reads Job.assignedStaff and
 * writes both contextSnapshot.job.assignedStaff (the Job's value) and
 * contextSnapshot.job.assignedStaffName (its printable name, JobCardView's
 * rule: displayName, else "first last", else email, else the value as typed).
 *   1. Staff = a user's uid → that user's displayName; none → "first last"
 *   2. Staff = a typed legacy name matching no user → the text as typed
 *   3. Staff set on the Job after the draft was opened → preview and commit hold it
 *   4. blank Staff → commit refused; the record stays Draft
 *   5. blank Staff → Draft preview lists the issue and still returns a record
 *   6. a revision picks up the Job's current Staff at its own commit
 *
 * Same fake Firestore, seeded the same way, as phase50h3ReceivedDate.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, RecorderTemplate } from '../../types';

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

// ── Fixtures (as phase50h3ReceivedDate.test.ts) ─────────────────────────────

function baseTemplate(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Recorded by test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['RBS'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }],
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
const TMP_ID = 'CAL-TMP-001';

const STAFF_ISSUE = 'Staff is blank on the Job. Choose the Staff on the Job, save, then commit again.';

/** A Job with every field commit needs except the Staff, which comes from `assignedStaff`. */
function seedJob(assignedStaff?: string) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      ...(assignedStaff === undefined ? {} : { assignedStaff }),
      equipment: [
        {
          id: ITEM_ID,
          name: 'Load cell',
          serialNumber: 'SN-1',
          equipmentTypeId: 'eqtype1',
          resolution: '0.01',
          unit: 'N',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          calibrationMethods: 'M1',
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

/** A users/{uid} document, as the Staff page stores it. */
function seedUser(uid: string, data: Record<string, unknown>) {
  store().set(`users/${uid}`, { data: { role: 'staff', isActive: true, ...data }, version: 0 });
}

/** Sets the Job's Staff, as a Save of the Job form would. */
function setJobStaff(assignedStaff: string) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, assignedStaff }, version: entry.version + 1 });
}

async function setupDraft(assignedStaff?: string): Promise<{ templateId: string; recordId: string }> {
  seedJob(assignedStaff);
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
  const templateId = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20 }],
    environmentInstrumentId: TMP_ID,
  });
  return { templateId, recordId };
}

async function getRecord(recordId: string): Promise<CalibrationRecord> {
  return (await calibrationRecordService.getRecordById(recordId))!;
}

async function commitAndRead(recordId: string): Promise<CalibrationRecord> {
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  return getRecord(recordId);
}

// ── 1. A uid ────────────────────────────────────────────────────────────────

describe("1. the Job's Staff is a user's uid", () => {
  it("commit stores the uid and that user's displayName", async () => {
    seedUser('uid-somchai', { email: 'somchai@lab.test', firstName: 'Somchai', lastName: 'Jaidee', displayName: 'Somchai J.' });
    const { recordId } = await setupDraft('uid-somchai');

    const committed = await commitAndRead(recordId);
    expect(committed.status).toBe('committed');
    expect(committed.contextSnapshot.job.assignedStaff).toBe('uid-somchai');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Somchai J.');
    // As stored, not only as read back.
    expect(store().get(`records/${recordId}`)!.data.contextSnapshot.job.assignedStaffName).toBe('Somchai J.');
  });

  it('a user with no displayName → "first last"', async () => {
    seedUser('uid-anong', { email: 'anong@lab.test', firstName: 'Anong', lastName: 'Srisuk' });
    const { recordId } = await setupDraft('uid-anong');

    const committed = await commitAndRead(recordId);
    expect(committed.contextSnapshot.job.assignedStaff).toBe('uid-anong');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Anong Srisuk');
  });

  it('a user with neither displayName nor names → the email', async () => {
    seedUser('uid-mail', { email: 'only@lab.test', firstName: '', lastName: '' });
    const { recordId } = await setupDraft('uid-mail');
    expect((await commitAndRead(recordId)).contextSnapshot.job.assignedStaffName).toBe('only@lab.test');
  });

  it('a value with spaces around the uid is trimmed, and still resolves', async () => {
    seedUser('uid-somchai', { email: 'somchai@lab.test', firstName: 'Somchai', lastName: 'Jaidee', displayName: 'Somchai J.' });
    const { recordId } = await setupDraft('  uid-somchai  ');
    const committed = await commitAndRead(recordId);
    expect(committed.contextSnapshot.job.assignedStaff).toBe('uid-somchai');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Somchai J.');
  });
});

// ── 2. A legacy value ───────────────────────────────────────────────────────

describe('2. a legacy value (an older Job)', () => {
  it('a typed name that matches no user → assignedStaffName is that text', async () => {
    seedUser('uid-somchai', { email: 'somchai@lab.test', firstName: 'Somchai', lastName: 'Jaidee', displayName: 'Somchai J.' });
    const { recordId } = await setupDraft('Khun Wichai (old staff)');

    const committed = await commitAndRead(recordId);
    expect(committed.contextSnapshot.job.assignedStaff).toBe('Khun Wichai (old staff)');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Khun Wichai (old staff)');
  });

  it('a typed name that cannot be a document id ("/") → printed as typed', async () => {
    const { recordId } = await setupDraft('Wichai / Team A');
    expect((await commitAndRead(recordId)).contextSnapshot.job.assignedStaffName).toBe('Wichai / Team A');
  });

  it("an email, or a user's full name, resolves through the user list", async () => {
    seedUser('uid-anong', { email: 'Anong@Lab.test', firstName: 'Anong', lastName: 'Srisuk', displayName: 'Anong S.' });
    const byEmail = await setupDraft('anong@lab.test');
    expect((await commitAndRead(byEmail.recordId)).contextSnapshot.job.assignedStaffName).toBe('Anong S.');

    store().clear();
    seedUser('uid-anong', { email: 'Anong@Lab.test', firstName: 'Anong', lastName: 'Srisuk', displayName: 'Anong S.' });
    const byName = await setupDraft('anong srisuk');
    const committed = await commitAndRead(byName.recordId);
    // The Job's own value is kept as it is; only the name is resolved.
    expect(committed.contextSnapshot.job.assignedStaff).toBe('anong srisuk');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Anong S.');
  });
});

// ── 3. Set after the draft was opened ───────────────────────────────────────

describe('3. Staff chosen on the Job after the draft was opened', () => {
  it('the Draft preview shows the name first, and commit freezes the same', async () => {
    seedUser('uid-somchai', { email: 'somchai@lab.test', firstName: 'Somchai', lastName: 'Jaidee', displayName: 'Somchai J.' });
    const { recordId } = await setupDraft();
    expect((await getRecord(recordId)).contextSnapshot.job.assignedStaff).toBe('');

    setJobStaff('uid-somchai');

    const preview = await calibrationRecordService.buildDraftPreview(await getRecord(recordId));
    expect(preview.issues).toEqual([]);
    expect(preview.record.contextSnapshot.job.assignedStaff).toBe('uid-somchai');
    expect(preview.record.contextSnapshot.job.assignedStaffName).toBe('Somchai J.');

    const committed = await commitAndRead(recordId);
    expect(committed.status).toBe('committed');
    expect(committed.contextSnapshot.job.assignedStaff).toBe('uid-somchai');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Somchai J.');
  });

  it('a Staff changed after the draft replaces the one captured at creation', async () => {
    seedUser('uid-anong', { email: 'anong@lab.test', firstName: 'Anong', lastName: 'Srisuk' });
    const { recordId } = await setupDraft('Tech One');
    expect((await getRecord(recordId)).contextSnapshot.job.assignedStaff).toBe('Tech One');

    setJobStaff('uid-anong');
    const committed = await commitAndRead(recordId);
    expect(committed.contextSnapshot.job.assignedStaff).toBe('uid-anong');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Anong Srisuk');
  });
});

// ── 4. Blank Staff refuses the commit ───────────────────────────────────────

describe('4. a blank Staff', () => {
  it('refuses the commit with the 54A message; the record stays Draft and takes no number', async () => {
    const { templateId, recordId } = await setupDraft();
    const before = store().get(`records/${recordId}`)!;

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toEqual([STAFF_ISSUE]);

    const after = store().get(`records/${recordId}`)!;
    expect(after.version).toBe(before.version);
    expect(store().get(`recordNumberCounters/${templateId}`)).toBeUndefined();
    const still = await getRecord(recordId);
    expect(still.status).toBe('draft');
    expect(still.recordNumber).toBeUndefined();
  });

  it('a Staff of spaces only counts as blank', async () => {
    const { recordId } = await setupDraft('   ');
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect((error as RecordNotCommittableError).issues).toEqual([STAFF_ISSUE]);
  });

  it('choosing the Staff on the Job then lets the same draft commit', async () => {
    const { recordId } = await setupDraft('');
    await calibrationRecordService.commitRecord(recordId, 'tech1').catch(() => undefined);

    setJobStaff('Tech One');
    const committed = await commitAndRead(recordId);
    expect(committed.status).toBe('committed');
    expect(committed.contextSnapshot.job.assignedStaffName).toBe('Tech One');
  });
});

// ── 5. Blank Staff in the Draft preview ─────────────────────────────────────

describe('5. the Draft preview with a blank Staff', () => {
  it('lists the issue and still returns a record, the Staff blank', async () => {
    const { recordId } = await setupDraft();
    const preview = await calibrationRecordService.buildDraftPreview(await getRecord(recordId));
    expect(preview.issues).toEqual([STAFF_ISSUE]);
    expect(preview.record.status).toBe('draft');
    expect(preview.record.contextSnapshot.job.assignedStaff).toBe('');
    expect(preview.record.contextSnapshot.job.assignedStaffName).toBe('');
    expect(preview.record.rows).toEqual([{ CAL_NOM: 100 }]);
  });
});

// ── 6. Revision ─────────────────────────────────────────────────────────────

describe('6. a revision', () => {
  it("picks up the Job's current Staff at its own commit; the original keeps its own", async () => {
    seedUser('uid-somchai', { email: 'somchai@lab.test', firstName: 'Somchai', lastName: 'Jaidee', displayName: 'Somchai J.' });
    seedUser('uid-anong', { email: 'anong@lab.test', firstName: 'Anong', lastName: 'Srisuk' });
    const { recordId } = await setupDraft('uid-somchai');
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    setJobStaff('uid-anong');
    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong staff', 'tech2');
    const revision = await commitAndRead(revisionId);

    expect(revision.status).toBe('committed');
    expect(revision.contextSnapshot.job.assignedStaff).toBe('uid-anong');
    expect(revision.contextSnapshot.job.assignedStaffName).toBe('Anong Srisuk');
    // The superseded original keeps what it froze.
    const original = await getRecord(recordId);
    expect(original.contextSnapshot.job.assignedStaff).toBe('uid-somchai');
    expect(original.contextSnapshot.job.assignedStaffName).toBe('Somchai J.');
  });
});
