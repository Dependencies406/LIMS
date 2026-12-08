/** @vitest-environment jsdom */
/**
 * Phase 89B — Preview PDF: sample data [placeholders] + job list by job number.
 * 1. buildPlaceholderContext per module (jobs, staff, documents, calibrationRecords,
 *    calibrationDataRecords): every text key resolves to `[<builder field name>]`, an unknown
 *    key to `[key]`, each table gets 3 rows of `[column name]`, notShown names exactly what
 *    cannot show its bracket;
 * 2. a key and a column no code names still get their brackets (P5);
 * 3. company keys keep the real company values;
 * 4. a REAL render (renderTemplateWithContext, real jsPDF) prints the brackets of a plain, a
 *    date-formatted and a number-formatted text key and 3 table rows;
 * 5. records: rows land in the direction a record-table names; a 'performed' page prints;
 * 6. the panel: Sample renders through buildPlaceholderContext + renderTemplateWithContext only;
 *    automatic Sample for empty jobs / staff / records, never for documents; back to Existing
 *    restores 89A; the choice does not flip when another job is picked;
 * 7. jobs by job number, highest first, the same default on two mounts;
 * 8. nothing writes (pdfTemplateService save / version functions, layout services) and the
 *    live document index is never loaded for a sample render.
 *
 * Harness: the service mocks of src/services/pdf-renderers/__tests__/phase50d2bCertificateTextRender.test.ts
 * (companyInfoService, customerService, userService, documentIndexService) WITHOUT its jsPDF mock —
 * jsPDF is real here; the printed text is read back from the PDF's (uncompressed) content stream.
 * The panel's own collaborators are mocked as in phase89aBuilderPreview.test.tsx.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import type { PdfElement, PdfPage, PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, Job, RecorderTemplate, User } from '../../types';

const mocks = vi.hoisted(() => ({
  // reads of the sample context
  getCompanyInfo: vi.fn(),
  getTemplateById: vi.fn(),
  documentIndexList: vi.fn(),
  // pdfTemplateService (must never be called)
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  resetVersions: vi.fn(),
  duplicateTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
  archiveTemplate: vi.fn(),
  restoreTemplate: vi.fn(),
  // 89A render paths
  staffGenerate: vi.fn(),
  documentsGenerate: vi.fn(),
  recordGenerate: vi.fn(),
  // panel reads
  getAllJobs: vi.fn(),
  getAllUsers: vi.fn(),
  getRecordsForStaff: vi.fn(),
  getRecordsForItem: vi.fn(),
  buildDraftPreview: vi.fn(),
  layoutCalls: [] as string[],
}));

vi.mock('../../services/companyInfoService', () => ({
  getCompanyInfo: (...a: unknown[]) => mocks.getCompanyInfo(...a),
  formatCompanyAddress: () => '1 Real Road, Bangkok',
}));
vi.mock('../../services/companyLogo', () => ({
  resolveCompanyLogo: async (c: { logoBase64?: string } | null) => c?.logoBase64 || '',
}));
vi.mock('../../services/recorderTemplateService', () => ({
  recorderTemplateService: { getTemplateById: (...a: unknown[]) => mocks.getTemplateById(...a) },
}));
vi.mock('../../services/documentIndexService', () => ({
  documentIndexService: { list: (...a: unknown[]) => mocks.documentIndexList(...a) },
}));
vi.mock('../../services/customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../../services/userService', () => ({
  userService: {
    getAllUsers: (...a: unknown[]) => mocks.getAllUsers(...a),
    getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }),
  },
}));
vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    createTemplate: (...a: unknown[]) => mocks.createTemplate(...a),
    updateTemplate: (...a: unknown[]) => mocks.updateTemplate(...a),
    resetVersions: (...a: unknown[]) => mocks.resetVersions(...a),
    duplicateTemplate: (...a: unknown[]) => mocks.duplicateTemplate(...a),
    deleteTemplate: (...a: unknown[]) => mocks.deleteTemplate(...a),
    archiveTemplate: (...a: unknown[]) => mocks.archiveTemplate(...a),
    restoreTemplate: (...a: unknown[]) => mocks.restoreTemplate(...a),
  },
}));
vi.mock('../../services/staffPdfService', () => ({
  staffPdfService: { generatePdfBlob: (...a: unknown[]) => mocks.staffGenerate(...a) },
}));
vi.mock('../../services/documentsTemplatePrintService', () => ({
  documentsTemplatePrintService: { generatePdfBlob: (...a: unknown[]) => mocks.documentsGenerate(...a) },
}));
vi.mock('../../services/recordTemplatePrintService', () => ({
  recordTemplatePrintService: { generatePdfBlob: (...a: unknown[]) => mocks.recordGenerate(...a) },
}));
vi.mock('../../services/jobService', () => ({
  jobService: { getAllJobs: (...a: unknown[]) => mocks.getAllJobs(...a) },
}));
vi.mock('../../services/trainingRecordService', () => ({
  trainingRecordService: { getRecordsForStaff: (...a: unknown[]) => mocks.getRecordsForStaff(...a) },
}));
vi.mock('../../services/calibrationRecordService', () => ({
  calibrationRecordService: {
    getRecordsForItem: (...a: unknown[]) => mocks.getRecordsForItem(...a),
    buildDraftPreview: (...a: unknown[]) => mocks.buildDraftPreview(...a),
  },
}));
vi.mock('../../services/certificateLayoutService', () => {
  const spyService = (name: string) =>
    new Proxy({}, {
      get: (_t, prop) => () => {
        mocks.layoutCalls.push(`${name}.${String(prop)}`);
        return Promise.resolve(null);
      },
    });
  return {
    certificateLayoutService: spyService('certificateLayoutService'),
    dataRecordLayoutService: spyService('dataRecordLayoutService'),
  };
});
/** The real helper, wrapped so the panel tests can see it was called. */
vi.mock('../../modules/pdf-template-builder/previewPlaceholders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../modules/pdf-template-builder/previewPlaceholders')>();
  return { ...actual, buildPlaceholderContext: vi.fn(actual.buildPlaceholderContext) };
});

import { buildPlaceholderContext } from '../../modules/pdf-template-builder/previewPlaceholders';
import { pdfDataResolver } from '../../services/pdfDataResolver';
import { pdfTemplateRenderer } from '../../services/pdfTemplateRenderer';
import { PdfTemplateBuilderPreviewPanel } from '../PdfTemplateBuilderPreviewPanel';

// ── Fixtures ────────────────────────────────────────────────────────────────

const REAL_COMPANY = {
  companyName: 'Real Lab Co',
  address: { street: '1 Real Road' },
  contactInfo: { phone: '', email: 'lab@example.com' },
  logoBase64: '',
  additionalInfo: {},
};

let n = 0;
const text = (key: string, extra: Record<string, unknown> = {}) =>
  ({ id: `t${++n}`, type: 'text', x: 20, y: 20 + n * 18, width: 300, height: 14, fontSize: 9, dataSource: { key }, ...extra }) as unknown as PdfElement;
const image = (key: string) => ({ id: `i${++n}`, type: 'image', x: 400, y: 20, width: 60, height: 30, dataSource: { key } }) as unknown as PdfElement;
const checkbox = (key: string) => ({ id: `c${++n}`, type: 'checkbox', x: 400, y: 80, size: 10, dataSource: { key } }) as unknown as PdfElement;
const columns = (cols: Array<[string, string]>, width = 60) =>
  cols.map(([id, label], order) => ({ id, label, visible: true, width, align: 'left', order }));

function tpl(scope: PdfTemplate['scope'], pages: Array<PdfElement[] | Partial<PdfPage>>): PdfTemplate {
  const list = pages.map((p, i) => {
    const page = Array.isArray(p) ? { elements: p } : p;
    return { id: `p${i + 1}`, pageNumber: i + 1, pageSize: 'A4', orientation: 'portrait', elements: [], ...page } as PdfPage;
  });
  return { id: 'tpl1', name: 'Sample', scope, pageSize: 'A4', orientation: 'portrait', elements: list[0].elements, pages: list };
}

function recorderTemplate(id: string, directions: Array<{ id: string; label: string }> = []): RecorderTemplate {
  return {
    id,
    name: 'UTM',
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'APP', label: 'Applied', order: 0, type: 'number' },
          { id: 'RDG', label: 'Reading', order: 1, type: 'number' },
        ],
      },
      { id: 'NOTE', label: 'Notes', order: 1, columns: [{ id: 'REM', label: 'Remark', order: 0, type: 'text' }] },
    ],
    directions: directions.length > 0 ? directions : undefined,
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 1,
  } as unknown as RecorderTemplate;
}

const resolve = (context: unknown, key: string) => pdfDataResolver.resolveDataSource(key, context as never).value;
const rowsOf = (list: unknown) => list as Array<Record<string, unknown>>;

// ── Harness ─────────────────────────────────────────────────────────────────

let urlCounter = 0;
beforeEach(() => {
  n = 0;
  for (const m of Object.values(mocks)) {
    if (typeof m === 'function' && 'mockReset' in m) (m as ReturnType<typeof vi.fn>).mockReset();
  }
  mocks.layoutCalls.length = 0;
  vi.mocked(buildPlaceholderContext).mockClear();
  mocks.getCompanyInfo.mockResolvedValue(REAL_COMPANY);
  mocks.getTemplateById.mockResolvedValue(null);
  mocks.documentIndexList.mockResolvedValue([{ id: 'live', documentCode: 'LIVE-001' }]);
  mocks.getAllJobs.mockResolvedValue([]);
  mocks.getAllUsers.mockResolvedValue([]);
  mocks.getRecordsForStaff.mockResolvedValue([]);
  mocks.getRecordsForItem.mockResolvedValue([]);
  const blob = () => new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  mocks.staffGenerate.mockResolvedValue({ blob: blob(), missingData: [] });
  mocks.documentsGenerate.mockResolvedValue({ blob: blob(), missingData: [] });
  mocks.recordGenerate.mockResolvedValue({ blob: blob(), missingData: [] });
  urlCounter = 0;
  (URL as unknown as { createObjectURL: unknown }).createObjectURL = vi.fn(() => `blob:mock-${++urlCounter}`);
  (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = vi.fn();
  // No Sarabun download: font registration fails quietly and Helvetica is used.
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// ── 1-3. The helper ─────────────────────────────────────────────────────────

describe('Phase 89B — buildPlaceholderContext, per module', () => {
  it("'jobs': field names, [key] for an unknown key, an equipment table of 3 rows", async () => {
    const t = tpl('jobs', [[
      text('customer.name'),
      text('job.startDate', { dateFormat: 'DD/MM/YYYY' }),
      text('equipment.calibrationPoint'),
      text('job.foo'),
      text('service.statementOfConformityRequired'),
      image('company.logo'),
      checkbox('workAuthorization.itemConditionGood'),
      { id: 'eq', type: 'equipment-table', x: 20, y: 300, width: 500,
        columns: columns([['no', 'No.'], ['name', 'Name'], ['serialNumber', 'Serial Number']]) } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);

    expect(resolve(context, 'customer.name')).toBe('[Customer Name]');
    expect(resolve(context, 'job.startDate')).toBe('[Received Date]');
    expect(resolve(context, 'equipment.calibrationPoint')).toBe('[Calibration Point]');
    expect(resolve(context, 'job.foo')).toBe('[job.foo]');
    expect(rowsOf(context.equipment).map((r) => [r.name, r.serialNumber])).toEqual([
      ['[Name]', '[Serial Number]'],
      ['[Name]', '[Serial Number]'],
      ['[Name]', '[Serial Number]'],
    ]);
    expect(context.documentIndexItems).toEqual([]);
    expect(notShown).toEqual([
      'text "service.statementOfConformityRequired" [Statement of Conformity: Required]: prints "No" / an empty box instead',
      'image "company.logo" [Company Logo]: no sample picture; prints "-"',
      'checkbox "workAuthorization.itemConditionGood" [Item Condition: Good]: no sample value; the box prints empty',
      'equipment-table column "no" [No.]: prints "1", "2", "3"',
    ]);
  });

  it("'staff': staff fields and a training table of 3 rows; Completion Date and Certificate are listed", async () => {
    const t = tpl('staff', [[
      text('staff.name'),
      text('staff.position'),
      text('training.count', { numberFormat: '0.00' }),
      { id: 'tr', type: 'training-table', x: 20, y: 300, width: 500,
        columns: columns([['courseName', 'Course / Training Topic'], ['completionDate', 'Completion Date'],
          ['certificateUrl', 'Certificate'], ['status', 'Status']]) } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);

    expect(resolve(context, 'staff.name')).toBe('[Full Name]');
    expect(resolve(context, 'staff.position')).toBe('[Position / Title]');
    expect(resolve(context, 'training.count')).toBe('[Training Record Count]');
    const records = rowsOf((context.training as { records: unknown }).records);
    expect(records).toHaveLength(3);
    expect(records.map((r) => [r.courseName, r.status, r.completionDate, r.certificateUrl])).toEqual(
      Array(3).fill(['[Course / Training Topic]', '[Status]', undefined, undefined]),
    );
    expect(notShown).toEqual([
      'training-table column "completionDate" [Completion Date]: a bracket would print "Invalid Date"; prints "—"',
      'training-table column "certificateUrl" [Certificate]: prints "Yes" for any value; prints "—"',
    ]);
  });

  it("'documents': a documents table of 3 rows from its own columns; never the live index", async () => {
    const t = tpl('documents', [[
      text('footer.page_number'),
      { id: 'dt', type: 'documents-table', x: 20, y: 100, width: 500,
        columns: columns([['documentCode', 'Document Code'], ['effectiveDate', 'Effective Date'], ['source', 'Source'], ['tags', 'Tags']]) } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);

    const items = rowsOf(context.documentIndexItems);
    expect(items.map((r) => [r.documentCode, r.effectiveDate, r.source])).toEqual(
      Array(3).fill(['[Document Code]', '[Effective Date]', { kind: 'link', url: '[Source]' }]),
    );
    expect(mocks.documentIndexList).not.toHaveBeenCalled();
    expect(notShown).toEqual([
      'text "footer.page_number" [Page Number]: prints the real page number / count (the renderer fills it in on every page)',
      'documents-table column "tags" [Tags]: the table prints "-" for a column it does not know',
    ]);
  });

  it("'calibrationRecords': record table in its direction, standards, certificate text, record keys", async () => {
    mocks.getTemplateById.mockResolvedValue(recorderTemplate('RT1', [{ id: 'T', label: 'Tension' }, { id: 'C', label: 'Compression' }]));
    const t = tpl('calibrationRecords', [
      [
        text('record.contextSnapshot.item.certificateNumber'),
        { id: 'ct', type: 'text', x: 20, y: 60, width: 400, certificateText: { blockId: 'B1' } } as unknown as PdfElement,
        { id: 'rt', type: 'record-table', x: 20, y: 120, width: 500, recorderTemplateId: 'RT1', directionId: 'T',
          columns: ['CAL_APP', 'CAL_RDG'] } as unknown as PdfElement,
        { id: 'st', type: 'standards-table', x: 20, y: 400, width: 500, height: 112 } as unknown as PdfElement,
      ],
      { elements: [text('record.directions.C.remark')], directionRule: { directionId: 'C', when: 'performed' } },
    ]);
    const { context, notShown } = await buildPlaceholderContext(t);

    expect(mocks.getTemplateById).toHaveBeenCalledWith('RT1');
    const record = context.record as CalibrationRecord;
    expect(Object.keys(record.directions!)).toEqual(['T', 'C']);
    expect(record.directions!.T.rows).toEqual(Array(3).fill({ CAL_APP: '[Applied]', CAL_RDG: '[Reading]' }));
    expect(record.rows).toEqual([]);
    expect(resolve(context, 'record.contextSnapshot.item.certificateNumber')).toBe('[record.contextSnapshot.item.certificateNumber]');
    expect(Object.keys(record.recordStandardSnapshots!)).toHaveLength(3);
    expect(notShown).toEqual([]);
  });

  it("'calibrationDataRecords': rows without directions; data-record standards, chart and treb are listed", async () => {
    mocks.getTemplateById.mockResolvedValue(recorderTemplate('RT2'));
    const t = tpl('calibrationDataRecords', [[
      text('certificate.number'),
      { id: 'rt', type: 'record-table', x: 20, y: 120, width: 500, recorderTemplateId: 'RT2' } as unknown as PdfElement,
      { id: 'st', type: 'standards-table', x: 20, y: 300, width: 500, height: 112, columnsLayout: 'dataRecord' } as unknown as PdfElement,
      { id: 'ch', type: 'chart', x: 20, y: 450, width: 300, height: 200, series: [{ xColumn: 'CAL_APP', yColumn: 'CAL_RDG' }] } as unknown as PdfElement,
      { id: 'tb', type: 'treb-table', x: 20, y: 700, width: 300, spreadsheetTemplateId: 's', sourceTabId: 't' } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);

    const record = context.record as CalibrationRecord;
    expect(record.rows).toEqual(Array(3).fill({ CAL_APP: '[Applied]', CAL_RDG: '[Reading]', NOTE_REM: '[Remark]' }));
    expect(resolve(context, 'certificate.number')).toBe('[Certificate Number]');
    expect(context.trebDataRegistry).toEqual({});
    expect(notShown).toEqual([
      'standards-table st (dataRecord layout) column "Name / Serial No. / Capacity": prints "[Standard Name] / S/N [Serial Number] / [Calibrated Range]"',
      'standards-table st (dataRecord layout) column "Conversion Equation Coefficient (Input→Output Unit)": prints "n/a"',
      'standards-table st (dataRecord layout) column "Unit Conversion Used": prints "None"',
      'chart ch: no sample data (owner decision); the record chart draws nothing',
      'treb-table tb: no sample data (owner decision); prints its usual "N/A - Data Not Found" box',
    ]);
  });

  it('a record table whose recorder template is not found gets no rows and is listed', async () => {
    const t = tpl('calibrationRecords', [[
      { id: 'rt', type: 'record-table', x: 20, y: 120, width: 500, recorderTemplateId: 'GONE' } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);
    expect((context.record as CalibrationRecord).rows).toEqual([]);
    expect(notShown).toEqual(['record-table rt: no rows (its recorder template "GONE" was not found); prints nothing']);
  });

  it('P5: a key and a column no code names still get their brackets', async () => {
    const t = tpl('jobs', [[
      text('job.p5InventedField'),
      text('equipment.p5InventedPart'),
      { id: 'eq', type: 'equipment-table', x: 20, y: 300, width: 500, columns: columns([['p5Column', 'Invented Column']]) } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);
    expect(resolve(context, 'job.p5InventedField')).toBe('[job.p5InventedField]');
    expect(resolve(context, 'equipment.p5InventedPart')).toBe('[equipment.p5InventedPart]');
    expect(rowsOf(context.equipment).map((r) => r.p5Column)).toEqual(['[Invented Column]', '[Invented Column]', '[Invented Column]']);
    expect(notShown).toEqual([]);
  });

  it('company keys keep the real company values; an empty one gets its bracket', async () => {
    mocks.getCompanyInfo.mockResolvedValue({ ...REAL_COMPANY, logoBase64: 'data:image/png;base64,AAAA' });
    const t = tpl('jobs', [[text('company.name'), text('company.address'), text('company.phone'), image('company.logo')]]);
    const { context, notShown } = await buildPlaceholderContext(t);
    expect(resolve(context, 'company.name')).toBe('Real Lab Co');
    expect(resolve(context, 'company.address')).toBe('1 Real Road, Bangkok');
    expect(resolve(context, 'company.logo')).toBe('data:image/png;base64,AAAA');
    expect(resolve(context, 'company.phone')).toBe('[Company Phone]');
    expect(notShown).toEqual([]);
  });
});

// ── 4-5. Real render (real jsPDF) ───────────────────────────────────────────

/** The text the PDF draws: jsPDF writes each line as `(text) Tj` in an uncompressed stream. */
const drawn = (pdf: { output: () => string }) =>
  [...pdf.output().matchAll(/\(((?:[^()\\]|\\.)*)\)\s*Tj/g)].map((m) => m[1]);

describe('Phase 89B — real render with the sample context', () => {
  it('prints the brackets of a plain, a date-formatted and a number-formatted key, and 3 table rows', async () => {
    const t = tpl('jobs', [[
      text('customer.name'),
      text('job.startDate', { dateFormat: 'DD/MM/YYYY' }),
      text('training.count', { numberFormat: '#,##0.00' }),
      { id: 'eq', type: 'equipment-table', x: 20, y: 300, width: 500,
        columns: columns([['name', 'Name'], ['serialNumber', 'Serial Number']], 200) } as unknown as PdfElement,
    ]]);
    const { context, notShown } = await buildPlaceholderContext(t);
    const { pdf } = await pdfTemplateRenderer.renderTemplateWithContext(t, context, { showMissingDataAsNA: true, missingDataLabel: '-' });
    const texts = drawn(pdf as never);

    expect(texts).toContain('[Customer Name]');
    expect(texts).toContain('[Received Date]');
    expect(texts).toContain('[Training Record Count]');
    expect(texts.filter((s) => s === '[Name]')).toHaveLength(3);
    expect(texts.filter((s) => s === '[Serial Number]')).toHaveLength(3);
    expect(texts).not.toContain('Invalid Date');
    expect(notShown).toEqual([]);
    expect(mocks.documentIndexList).not.toHaveBeenCalled();
  });

  it('records: the rows print in the direction the table names; a page for a performed direction prints', async () => {
    mocks.getTemplateById.mockResolvedValue(recorderTemplate('RT1', [{ id: 'T', label: 'Tension' }, { id: 'C', label: 'Compression' }]));
    const t = tpl('calibrationRecords', [
      [{ id: 'rt', type: 'record-table', x: 20, y: 120, width: 500, recorderTemplateId: 'RT1', directionId: 'T',
        columns: ['CAL_APP', 'CAL_RDG'] } as unknown as PdfElement],
      { elements: [{ id: 's', type: 'text', x: 20, y: 40, width: 300, staticText: 'Compression page' } as unknown as PdfElement],
        directionRule: { directionId: 'C', when: 'performed' } },
      { elements: [{ id: 'n', type: 'text', x: 20, y: 40, width: 300, staticText: 'Never printed' } as unknown as PdfElement],
        directionRule: { directionId: 'T', when: 'notPerformed' } },
    ]);
    const { context } = await buildPlaceholderContext(t);
    const { pdf } = await pdfTemplateRenderer.renderTemplateWithContext(t, context, { showMissingDataAsNA: true, missingDataLabel: '-' });
    const texts = drawn(pdf as never);

    expect(pdf.getNumberOfPages()).toBe(2);
    expect(texts.filter((s) => s === '[Applied]')).toHaveLength(3);
    expect(texts.filter((s) => s === '[Reading]')).toHaveLength(3);
    expect(texts).toContain('Compression page');
    expect(texts).not.toContain('Never printed');
  });
});

// ── 6-8. The panel ──────────────────────────────────────────────────────────

const panelTemplate = (scope: PdfTemplate['scope']) => tpl(scope, [[text('customer.name')]]);
const item = (id: string) => ({ id, name: 'Load cell', serialNumber: 'S1' }) as Job['equipment'][number];
const job = (id: string, jobId: string, createdAt: unknown, equipment = [item(`${id}-i1`)]) =>
  ({ id, jobId, customerName: 'Acme', createdAt, equipment }) as unknown as Job;
const rec = (id: string, status: CalibrationRecord['status']) =>
  ({ id, status, createdAt: new Date('2026-12-01'), contextSnapshot: { item: { certificateNumber: `CERT-${id}` } } }) as unknown as CalibrationRecord;
const staffUser = { uid: 'su1', email: 'a@b.c', firstName: 'Ann', lastName: 'Lee', role: 'staff' } as User;

const fillWith = () => screen.getByLabelText('Fill with') as HTMLSelectElement;
const previewButton = () => screen.getByRole('button', { name: 'Preview' }) as HTMLButtonElement;

function spyRenderer() {
  const sample = vi.spyOn(pdfTemplateRenderer, 'renderTemplateWithContext').mockResolvedValue({
    pdf: { output: () => new Blob(['%PDF-1.4'], { type: 'application/pdf' }) },
    missingData: [],
  } as never);
  const jobs = vi.spyOn(pdfTemplateRenderer, 'renderTemplate').mockResolvedValue({
    pdf: { output: () => new Blob(['%PDF-1.4'], { type: 'application/pdf' }) },
    missingData: [],
  } as never);
  return { sample, jobs };
}

async function clickPreview() {
  // Phase 92: the 1 s default ran out under full-suite load (Phase 91 run); wait up to 10 s.
  await waitFor(() => expect(previewButton().disabled).toBe(false), { timeout: 10000 });
  await act(async () => {
    fireEvent.click(previewButton());
  });
  await screen.findByTitle('PDF template preview');
}

describe('Phase 89B — the panel', () => {
  it("'sample' renders through buildPlaceholderContext + renderTemplateWithContext and no 89A path", async () => {
    mocks.getAllJobs.mockResolvedValue([job('j1', 'SCS-CAL-26001', new Date())]);
    const { sample, jobs } = spyRenderer();
    const t = panelTemplate('jobs');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    await screen.findByLabelText('Job');
    expect(fillWith().value).toBe('existing');
    expect(Array.from(fillWith().options).map((o) => [o.value, o.textContent])).toEqual([
      ['existing', 'Existing data'],
      ['sample', 'Sample data [placeholders]'],
    ]);

    fireEvent.change(fillWith(), { target: { value: 'sample' } });
    expect(screen.queryByLabelText('Job')).toBeNull(); // existing-data pickers hidden
    await clickPreview();

    expect(buildPlaceholderContext).toHaveBeenCalledWith(t);
    const context = (await vi.mocked(buildPlaceholderContext).mock.results[0].value).context;
    expect(sample).toHaveBeenCalledWith(t, context, { showMissingDataAsNA: true, missingDataLabel: '-' });
    expect(jobs).not.toHaveBeenCalled();
    expect(mocks.staffGenerate).not.toHaveBeenCalled();
    expect(mocks.documentsGenerate).not.toHaveBeenCalled();
    expect(mocks.recordGenerate).not.toHaveBeenCalled();
    expect(screen.getByText('Preview of: Sample data [placeholders]')).toBeTruthy();
  });

  it.each([
    ['calibrationRecords', 'certificate'],
    ['calibrationDataRecords', 'dataRecord'],
  ] as const)("'%s': sample in every record module too", async (scope) => {
    mocks.getAllJobs.mockResolvedValue([job('j1', 'SCS-CAL-26001', new Date())]);
    mocks.getRecordsForItem.mockResolvedValue([rec('r1', 'committed')]);
    const { sample } = spyRenderer();
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate(scope)} onClose={vi.fn()} />);
    await screen.findByLabelText('Record');
    fireEvent.change(fillWith(), { target: { value: 'sample' } });
    await clickPreview();
    expect(sample).toHaveBeenCalledTimes(1);
    expect(mocks.recordGenerate).not.toHaveBeenCalled();
    expect(mocks.buildDraftPreview).not.toHaveBeenCalled();
  });

  it('automatic Sample: empty jobs, empty staff; the empty-list message stays next to the select', async () => {
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('jobs')} onClose={vi.fn()} />);
    expect(await screen.findByText('No jobs to preview with yet.')).toBeTruthy();
    expect(fillWith().value).toBe('sample');
    await waitFor(() => expect(previewButton().disabled).toBe(false));
    cleanup();

    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('staff')} onClose={vi.fn()} />);
    expect(await screen.findByText('No staff to preview with yet.')).toBeTruthy();
    expect(fillWith().value).toBe('sample');
  });

  it('automatic Sample for records: no jobs; default job without items; first item with only voided records', async () => {
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('calibrationRecords')} onClose={vi.fn()} />);
    expect(await screen.findByText('No jobs to preview with yet.')).toBeTruthy();
    expect(fillWith().value).toBe('sample');
    cleanup();

    mocks.getAllJobs.mockResolvedValue([job('j1', 'SCS-CAL-26001', new Date(), [])]);
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('calibrationRecords')} onClose={vi.fn()} />);
    expect(await screen.findByText('No records to preview with yet.')).toBeTruthy();
    expect(fillWith().value).toBe('sample');
    cleanup();

    mocks.getAllJobs.mockResolvedValue([job('j1', 'SCS-CAL-26001', new Date())]);
    mocks.getRecordsForItem.mockResolvedValue([rec('v1', 'voided')]);
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('calibrationDataRecords')} onClose={vi.fn()} />);
    expect(await screen.findByText('No records to preview with yet.')).toBeTruthy();
    expect(fillWith().value).toBe('sample');
    expect(mocks.getRecordsForItem).toHaveBeenCalledWith('j1', 'j1-i1');
  });

  it('the document index is never chosen automatically', async () => {
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('documents')} onClose={vi.fn()} />);
    await act(async () => {});
    expect(fillWith().value).toBe('existing');
    expect(screen.getByText('The document index is printed as it is now.')).toBeTruthy();
  });

  it('switching back to Existing data restores the 89A pickers and render path', async () => {
    mocks.getAllJobs.mockResolvedValue([job('j1', 'SCS-CAL-26001', new Date())]);
    mocks.getRecordsForItem.mockResolvedValue([]);
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('calibrationRecords')} onClose={vi.fn()} />);
    await screen.findByText('No records to preview with yet.');
    expect(fillWith().value).toBe('sample');
    expect(screen.queryByLabelText('Job')).toBeNull();

    mocks.getAllUsers.mockResolvedValue([staffUser]);
    fireEvent.change(fillWith(), { target: { value: 'existing' } });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe('j1');
    expect(screen.getByLabelText('Item')).toBeTruthy();
    expect(previewButton().disabled).toBe(true); // 89A: no record, no preview
    cleanup();

    const { sample, jobs } = spyRenderer();
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('jobs')} onClose={vi.fn()} />);
    await screen.findByLabelText('Job');
    fireEvent.change(fillWith(), { target: { value: 'sample' } });
    fireEvent.change(fillWith(), { target: { value: 'existing' } });
    await clickPreview();
    expect(jobs).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ id: 'j1' }), expect.anything());
    expect(sample).not.toHaveBeenCalled();
  });

  it('the choice does not flip when another job is picked later', async () => {
    mocks.getAllJobs.mockResolvedValue([
      job('j2', 'SCS-CAL-26002', new Date()),
      job('j1', 'SCS-CAL-26001', new Date()),
    ]);
    mocks.getRecordsForItem.mockImplementation(async (jobId: string) => (jobId === 'j2' ? [rec('r2', 'committed')] : []));
    render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('calibrationRecords')} onClose={vi.fn()} />);
    await screen.findByLabelText('Record');
    expect(fillWith().value).toBe('existing');

    fireEvent.change(screen.getByLabelText('Job'), { target: { value: 'j1' } });
    await screen.findByText('No records to preview with yet.');
    await act(async () => {});
    expect(fillWith().value).toBe('existing');
    expect(screen.getByLabelText('Job')).toBeTruthy();
  });
});

describe('Phase 89B — job list by job number', () => {
  it('26054, 26044, 26028 whatever createdAt holds; the default is 26054 on two separate mounts', async () => {
    mocks.getAllJobs.mockResolvedValue([
      job('a', 'SCS-CAL-26028', new Date('2026-12-07')),
      job('b', 'SCS-CAL-26054', 'not a date'),
      job('c', 'SCS-CAL-26044', { toDate: () => new Date('2020-01-01') }),
    ]);
    for (let mount = 0; mount < 2; mount += 1) {
      render(<PdfTemplateBuilderPreviewPanel template={panelTemplate('jobs')} onClose={vi.fn()} />);
      const select = (await screen.findByLabelText('Job')) as HTMLSelectElement;
      expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
        'SCS-CAL-26054 — Acme',
        'SCS-CAL-26044 — Acme',
        'SCS-CAL-26028 — Acme',
      ]);
      expect(select.value).toBe('b');
      cleanup();
    }
  });
});

describe('Phase 89B — nothing writes', () => {
  it('sample previews in all five modules call no save / version function and no layout service', async () => {
    const { sample } = spyRenderer();
    for (const scope of ['jobs', 'staff', 'documents', 'calibrationRecords', 'calibrationDataRecords'] as const) {
      render(<PdfTemplateBuilderPreviewPanel template={panelTemplate(scope)} onClose={vi.fn()} />);
      fireEvent.change(fillWith(), { target: { value: 'sample' } });
      await clickPreview();
      cleanup();
    }
    expect(sample).toHaveBeenCalledTimes(5);
    for (const fn of [
      mocks.createTemplate, mocks.updateTemplate, mocks.resetVersions, mocks.duplicateTemplate,
      mocks.deleteTemplate, mocks.archiveTemplate, mocks.restoreTemplate, mocks.documentIndexList,
    ]) {
      expect(fn).not.toHaveBeenCalled();
    }
    expect(mocks.layoutCalls).toEqual([]);
  });
});
