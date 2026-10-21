/**
 * phase50h3ReceivedDate.test.ts
 *
 * Phase 50H3: the certificate's "Received Date" is the Job's Start Date
 * (owner decisions 1-6, 2026-10-19).
 *   2-3. a draft's contextSnapshot.job.receivedDate = job.startDate, else the
 *        old job.receivedDate, else '' (startDate wins when both are set)
 *   4.   a draft made before the date was entered gets it at commit, and the
 *        Draft preview shows the same date first
 *   5.   a blank date refuses the commit; the record stays Draft. The preview
 *        still opens and lists it under "Not yet complete"
 *   6.   a revision picks up the Job's current date
 *   7.   the Force certificate prints the date from the Draft preview record
 *        as DD/MM/YYYY on page 1, and missingData does not list it
 *   8.   the builder's lists show "Received Date" and "Job Date (not used)"
 *
 * Same fake Firestore, seeded the same way, as phase50cFreezeJobItem.test.ts.
 * The print harness (fake jsPDF, fetch and Image stubs) is the one in
 * phase50h2ForceCertificatePdfTemplate.test.ts, cut down to page 1.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { CalibrationRecord, Job, RecorderTemplate } from '../../types';

const hoisted = vi.hoisted(() => {
  const state = { page: 0, texts: [] as Array<{ s: string; page: number; el: string | null }>, inText: null as string | null };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page, el: state.inText });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      addImage: vi.fn(),
      rect: vi.fn(),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
      internal: { pageSize: { width: 595, height: 842 } },
    } as any;
  }
  return { state, makePdf };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => hoisted.makePdf()),
}));

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { getDataSourceDiscovery } from '../dataSourceDiscoveryService';
import { jobInformationSectionDataSources } from '../../modules/pdf-template-builder/components/sections/JobInformationSection';
import { ADD_PANEL_CATEGORIES, buildAddPanelPayload } from '../../modules/pdf-template-builder/addPanelCatalog';
import { FORCE_CERT_TEMPLATE } from './fixtures/forceIso7500CertificateTemplate';
import { buildForceCertificatePdfTemplate } from '../../../scripts/createForceCertificatePdfTemplate';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const renderer = pdfTemplateRenderer as any;
const originalRenderText = renderer.renderTextElement;
let textSpy: { mockRestore(): void } | undefined;

beforeEach(() => {
  store().clear();
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 300;
    naturalHeight = 100;
    set src(_value: string) { queueMicrotask(() => this.onload?.()); }
  });
  textSpy = vi.spyOn(renderer, 'renderTextElement').mockImplementation((...args: any[]) => {
    hoisted.state.inText = args[1].id;
    try {
      return originalRenderText.apply(renderer, args);
    } finally {
      hoisted.state.inText = null;
    }
  });
  hoisted.state.page = 0;
  hoisted.state.texts = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  textSpy?.mockRestore();
});

// ── Fixtures (as phase50cFreezeJobItem.test.ts) ─────────────────────────────

function baseTemplate(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Received date test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['RCV'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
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

const RECEIVED_ISSUE = 'Received Date on the Job is blank. Enter it on the Job, save, then commit again.';

/** A Job with every item field commit needs; the dates come from `dates`. */
function seedJob(dates: Partial<Pick<Job, 'startDate' | 'receivedDate'>>) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
      ...dates,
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

/** Sets the Job's Start Date, as a Save of the Job form would. */
function setJobStartDate(startDate: string) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, startDate }, version: entry.version + 1 });
}

async function setupDraft(dates: Partial<Pick<Job, 'startDate' | 'receivedDate'>>): Promise<{ templateId: string; recordId: string }> {
  seedJob(dates);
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

// ── 2-3. The snapshot at draft creation ─────────────────────────────────────

describe('2-3. draft creation: contextSnapshot.job.receivedDate', () => {
  it("a Job with startDate '2026-09-11' → the snapshot holds '2026-09-11'", async () => {
    const { recordId } = await setupDraft({ startDate: '2026-09-11' });
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('2026-09-11');
  });

  it('a Job with only the old receivedDate → the snapshot uses it', async () => {
    const { recordId } = await setupDraft({ receivedDate: '2026-01-01' });
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('2026-01-01');
  });

  it('a Job with both → startDate wins', async () => {
    const { recordId } = await setupDraft({ startDate: '2026-09-11', receivedDate: '2026-01-01' });
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('2026-09-11');
  });

  it("a Job with neither → ''", async () => {
    const { recordId } = await setupDraft({});
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('');
  });
});

// ── 4. Entered after the draft: preview, then commit ────────────────────────

describe('4. a date entered on the Job after the draft was created', () => {
  it('the Draft preview shows it, and commit freezes it', async () => {
    const { recordId } = await setupDraft({});
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('');

    setJobStartDate('2026-09-11');

    const preview = await calibrationRecordService.buildDraftPreview(await getRecord(recordId));
    expect(preview.issues).toEqual([]);
    expect(preview.record.contextSnapshot.job.receivedDate).toBe('2026-09-11');
    // Only receivedDate changes on the job snapshot.
    // Phase 54A (owner ruling 2026-10-20)
    expect(preview.record.contextSnapshot.job).toEqual({
      ...(await getRecord(recordId)).contextSnapshot.job,
      receivedDate: '2026-09-11',
      assignedStaffName: 'Tech One',
    });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await getRecord(recordId);
    expect(committed.status).toBe('committed');
    expect(committed.contextSnapshot.job.receivedDate).toBe('2026-09-11');
    expect(committed.contextSnapshot.job.jobId).toBe(JOB_ID);
    expect(committed.contextSnapshot.job.customerName).toBe('Acme Labs');
  });

  it('a startDate changed after the draft replaces the one captured at creation', async () => {
    const { recordId } = await setupDraft({ startDate: '2026-09-01' });
    setJobStartDate('2026-09-11');

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('2026-09-11');
  });
});

// ── 5. Blank at commit ──────────────────────────────────────────────────────

describe('5. a blank Received Date', () => {
  it('refuses the commit with the 50H3 message; the record stays Draft and takes no number', async () => {
    const { templateId, recordId } = await setupDraft({});
    const before = store().get(`records/${recordId}`)!;

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toEqual([RECEIVED_ISSUE]);

    const after = store().get(`records/${recordId}`)!;
    expect(after.version).toBe(before.version);
    expect(store().get(`recordNumberCounters/${templateId}`)).toBeUndefined();
    const still = await getRecord(recordId);
    expect(still.status).toBe('draft');
    expect(still.recordNumber).toBeUndefined();
  });

  it('a startDate of spaces only counts as blank', async () => {
    const { recordId } = await setupDraft({ startDate: '   ' });
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect((error as RecordNotCommittableError).issues).toEqual([RECEIVED_ISSUE]);
  });

  it('the Draft preview still opens: the message is listed, the date is blank', async () => {
    const { recordId } = await setupDraft({});
    const preview = await calibrationRecordService.buildDraftPreview(await getRecord(recordId));
    expect(preview.issues).toEqual([RECEIVED_ISSUE]);
    expect(preview.record.contextSnapshot.job.receivedDate).toBe('');
    expect(preview.record.status).toBe('draft');
  });

  it('entering the date on the Job then lets the same draft commit', async () => {
    const { recordId } = await setupDraft({});
    await calibrationRecordService.commitRecord(recordId, 'tech1').catch(() => undefined);

    setJobStartDate('2026-09-11');
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await getRecord(recordId);
    expect(committed.status).toBe('committed');
    expect(committed.contextSnapshot.job.receivedDate).toBe('2026-09-11');
  });
});

// ── 6. Revision ─────────────────────────────────────────────────────────────

describe('6. a revision', () => {
  it("picks up the Job's current startDate", async () => {
    const { recordId } = await setupDraft({ startDate: '2026-09-01' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    setJobStartDate('2026-09-11');
    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong received date', 'tech2');

    expect((await getRecord(revisionId)).contextSnapshot.job.receivedDate).toBe('2026-09-11');
    // The committed original keeps what it froze.
    expect((await getRecord(recordId)).contextSnapshot.job.receivedDate).toBe('2026-09-01');
  });
});

// ── 7. The Force certificate prints it ──────────────────────────────────────

const FORCE = { id: 'force-iso-7500-1-rev2', name: 'Force ISO 7500-1 Rev.2', directions: FORCE_CERT_TEMPLATE.directions };
const CERTIFICATE = buildForceCertificatePdfTemplate(FORCE);

/** Page 1 (as phase50h2's pageTexts): a text element's wrapped lines joined back into one string. */
function page1Texts(): string[] {
  const out: string[] = [];
  let last: string | null = null;
  for (const t of hoisted.state.texts.filter((x) => x.page === 0)) {
    if (t.el !== null && t.el === last) out[out.length - 1] += t.s;
    else out.push(t.s);
    last = t.el;
  }
  return out;
}

describe('7. the Force certificate (Draft preview)', () => {
  it("prints '11/09/2026' after 'Received Date:' on page 1, and missingData does not list it", async () => {
    const { recordId } = await setupDraft({});
    setJobStartDate('2026-09-11');
    const preview = await calibrationRecordService.buildDraftPreview(await getRecord(recordId));

    const context = {
      record: preview.record,
      recordTemplate: FORCE_CERT_TEMPLATE,
      conversionRules: [],
      company: { name: 'Test Co' },
      footer: { text: '', page_number: 1, total_pages: 1 },
    };
    const result = await pdfTemplateRenderer.renderTemplateWithContext(CERTIFICATE as PdfTemplate, context as any);

    const texts = page1Texts();
    const at = texts.indexOf('Received Date:');
    expect(at).toBeGreaterThanOrEqual(0);
    expect(texts[at + 1]).toBe('11/09/2026');
    expect(result.missingData.map((m) => m.dataSource)).not.toContain('record.contextSnapshot.job.receivedDate');
  });
});

// ── 8. Builder labels ───────────────────────────────────────────────────────

describe('8. the PDF builder', () => {
  it('the data-source list shows "Received Date" for job.startDate and "Job Date (not used)" for job.date', () => {
    const byKey = new Map(getDataSourceDiscovery().getAllDataSources().map((s) => [s.key, s.label]));
    expect(byKey.get('job.startDate')).toBe('Received Date');
    expect(byKey.get('job.date')).toBe('Job Date (not used)');
    const labels = [...byKey.values()];
    expect(labels).not.toContain('Start Date');
    expect(labels).not.toContain('Job Date (Received)');
  });

  it('the Job Information section lists the same two labels', () => {
    const byKey = new Map(jobInformationSectionDataSources.map((s) => [s.key, s.label]));
    expect(byKey.get('job.startDate')).toBe('Received Date');
    expect(byKey.get('job.date')).toBe('Job Date (not used)');
  });

  it('the Add panel item reads "Received Date" and still adds a job.startDate element', () => {
    const job = ADD_PANEL_CATEGORIES.find((c) => c.id === 'job')!;
    const names = job.items.map((i) => i.name);
    expect(names).toContain('Received Date');
    expect(names).not.toContain('Start Date');

    const item = job.items.find((i) => i.name === 'Received Date')!;
    const element = buildAddPanelPayload(item) as PdfElement;
    expect((element as any).dataSource?.key).toBe('job.startDate');
  });
});
