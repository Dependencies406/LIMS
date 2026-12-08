/** @vitest-environment jsdom */
/**
 * Phase 89A — PDF Template Builder: Preview PDF from an existing job / record.
 * - each of the five modules renders through its own print path (and only that one);
 *   the two record modules pass document 'certificate' / 'dataRecord';
 * - the builder passes the template AS ON SCREEN (an unsaved move reaches the render call);
 *   nothing of pdfTemplateService that saves / versions is called;
 * - a record preview never touches certificateLayoutService / dataRecordLayoutService;
 * - voided records are not offered; records are newest first;
 * - a not-assigned template → Preview PDF disabled with "Choose the module (Used for) first";
 * - the iframe src ends with "#toolbar=0&navpanes=0"; no Download / Print button;
 * - a one-instrument template on a 2-item job offers the instrument; selectedEquipmentIndex follows it;
 * - owner ruling A: a draft record is evaluated (buildDraftPreview) before it renders;
 * - a render error is shown as text; blob URLs are revoked; builder shortcuts are blocked while open.
 *
 * Every service is mocked; nothing here can reach Firestore.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act, within } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, Job, User } from '../../types';

const mocks = vi.hoisted(() => ({
  // pdfTemplateService
  getTemplate: vi.fn(),
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  resetVersions: vi.fn(),
  duplicateTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
  archiveTemplate: vi.fn(),
  restoreTemplate: vi.fn(),
  // render paths
  renderTemplate: vi.fn(),
  staffGenerate: vi.fn(),
  documentsGenerate: vi.fn(),
  recordGenerate: vi.fn(),
  // reads
  getAllJobs: vi.fn(),
  getAllUsers: vi.fn(),
  getRecordsForStaff: vi.fn(),
  getRecordsForItem: vi.fn(),
  buildDraftPreview: vi.fn(),
  // layout lock (must never be touched)
  layoutCalls: [] as string[],
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
}));

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    getTemplate: (...a: unknown[]) => mocks.getTemplate(...a),
    createTemplate: (...a: unknown[]) => mocks.createTemplate(...a),
    updateTemplate: (...a: unknown[]) => mocks.updateTemplate(...a),
    resetVersions: (...a: unknown[]) => mocks.resetVersions(...a),
    duplicateTemplate: (...a: unknown[]) => mocks.duplicateTemplate(...a),
    deleteTemplate: (...a: unknown[]) => mocks.deleteTemplate(...a),
    archiveTemplate: (...a: unknown[]) => mocks.archiveTemplate(...a),
    restoreTemplate: (...a: unknown[]) => mocks.restoreTemplate(...a),
  },
}));

vi.mock('../../services/pdfTemplateRenderer', () => ({
  pdfTemplateRenderer: { renderTemplate: (...a: unknown[]) => mocks.renderTemplate(...a) },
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
vi.mock('../../services/userService', () => ({
  userService: { getAllUsers: (...a: unknown[]) => mocks.getAllUsers(...a) },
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

/** Every method of either layout service records its call: none may happen. */
vi.mock('../../services/certificateLayoutService', () => {
  const spyService = (name: string) =>
    new Proxy({}, {
      get: (_t, prop) => (...args: unknown[]) => {
        mocks.layoutCalls.push(`${name}.${String(prop)}`);
        void args;
        return Promise.resolve(null);
      },
    });
  return {
    certificateLayoutService: spyService('certificateLayoutService'),
    dataRecordLayoutService: spyService('dataRecordLayoutService'),
  };
});

vi.mock('../../modules/pdf-template-builder/components/ElementPropertiesPanel', () => ({
  ElementPropertiesPanel: () => null,
}));
vi.mock('../PdfComponentScannerModal', () => ({
  PdfComponentScannerModal: () => null,
}));

import { PdfTemplateBuilderPreviewPanel } from '../PdfTemplateBuilderPreviewPanel';
import { PdfTemplateBuilderModal } from '../PdfTemplateBuilderModal';

// ── Fixtures ────────────────────────────────────────────────────────────────

const rect = (id: string, x: number) => ({ id, type: 'rectangle', x, y: 100, width: 50, height: 50 });

function tpl(scope: PdfTemplate['scope'], elements: unknown[] = [rect('r1', 100)]): PdfTemplate {
  const els = elements as PdfTemplate['elements'];
  return {
    id: 'tpl1',
    name: 'Layout',
    description: '',
    scope,
    pageSize: 'A4',
    orientation: 'portrait',
    elements: els,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: els }],
  };
}

const item = (id: string, name: string, serialNumber: string) => ({ id, name, serialNumber }) as Job['equipment'][number];

function job(id: string, jobId: string, customerName: string, createdAt: string, equipment = [item('i1', 'Load cell', 'S1')]): Job {
  return { id, jobId, customerName, customerCode: 'C1', createdAt: new Date(createdAt), equipment } as unknown as Job;
}

const staffUser = { uid: 'su1', email: 'a@b.c', firstName: 'Ann', lastName: 'Lee', role: 'staff' } as User;

function rec(id: string, status: CalibrationRecord['status'], createdAt: string, certificateNumber = `CERT-${id}`): CalibrationRecord {
  return {
    id,
    status,
    jobId: 'j1',
    itemId: 'i1',
    createdAt: new Date(createdAt),
    contextSnapshot: { item: { certificateNumber } },
  } as unknown as CalibrationRecord;
}

const pdfBlob = () => new Blob(['%PDF-1.4'], { type: 'application/pdf' });

let urlCounter = 0;
const createObjectURL = vi.fn(() => `blob:mock-${++urlCounter}`);
const revokeObjectURL = vi.fn();

beforeEach(() => {
  Object.values(mocks).forEach((m) => {
    if (typeof m === 'function' && 'mockReset' in m) (m as ReturnType<typeof vi.fn>).mockReset();
  });
  mocks.layoutCalls.length = 0;
  urlCounter = 0;
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  (URL as unknown as { createObjectURL: unknown }).createObjectURL = createObjectURL;
  (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = revokeObjectURL;
  // jsdom has no scrollIntoView; the builder's select effect calls it one frame later.
  (Element.prototype as unknown as { scrollIntoView: unknown }).scrollIntoView = vi.fn();

  mocks.renderTemplate.mockResolvedValue({ pdf: { output: () => pdfBlob() }, missingData: [] });
  mocks.staffGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.documentsGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.recordGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.getAllJobs.mockResolvedValue([job('j1', 'J-001', 'Acme', '2026-12-01')]);
  mocks.getAllUsers.mockResolvedValue([staffUser]);
  mocks.getRecordsForStaff.mockResolvedValue([{ id: 'tr1' }]);
  mocks.getRecordsForItem.mockResolvedValue([rec('r1', 'committed', '2026-12-02')]);

  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const previewButton = () => screen.getByRole('button', { name: 'Preview' }) as HTMLButtonElement;
const renderPaths = () => ({
  jobs: mocks.renderTemplate.mock.calls.length,
  staff: mocks.staffGenerate.mock.calls.length,
  documents: mocks.documentsGenerate.mock.calls.length,
  records: mocks.recordGenerate.mock.calls.length,
});

async function clickPreview() {
  // Phase 92: the 1 s default ran out under full-suite load (Phase 91 run); wait up to 10 s.
  await waitFor(() => expect(previewButton().disabled).toBe(false), { timeout: 10000 });
  await act(async () => {
    fireEvent.click(previewButton());
  });
  await screen.findByTitle('PDF template preview');
}

// ── 1. Each module → its own render path ────────────────────────────────────

describe('Phase 89A — each module renders through its own path, and only that one', () => {
  it("'jobs' → pdfTemplateRenderer.renderTemplate with the preview modal's options", async () => {
    const t = tpl('jobs');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    await clickPreview();
    expect(mocks.getAllJobs).toHaveBeenCalledWith(false);
    expect(renderPaths()).toEqual({ jobs: 1, staff: 0, documents: 0, records: 0 });
    expect(mocks.renderTemplate).toHaveBeenCalledWith(t, expect.objectContaining({ id: 'j1' }), {
      showMissingDataAsNA: true,
      missingDataLabel: '-',
      selectedEquipmentIndex: undefined,
    });
  });

  it("'staff' → staffPdfService.generatePdfBlob with the user's training records", async () => {
    const t = tpl('staff');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    await clickPreview();
    expect(mocks.getRecordsForStaff).toHaveBeenCalledWith('su1');
    expect(renderPaths()).toEqual({ jobs: 0, staff: 1, documents: 0, records: 0 });
    expect(mocks.staffGenerate).toHaveBeenCalledWith(t, staffUser, [{ id: 'tr1' }], { continueWithNA: true });
  });

  it("'documents' → documentsTemplatePrintService.generatePdfBlob, no picker", async () => {
    const t = tpl('documents');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    expect(screen.getAllByRole('combobox').map((c) => c.getAttribute('aria-label'))).toEqual(['Fill with']);
    await clickPreview();
    expect(mocks.getAllJobs).not.toHaveBeenCalled();
    expect(renderPaths()).toEqual({ jobs: 0, staff: 0, documents: 1, records: 0 });
    expect(mocks.documentsGenerate).toHaveBeenCalledWith(t, { continueWithNA: true });
  });

  it.each([
    ['calibrationRecords', 'certificate'],
    ['calibrationDataRecords', 'dataRecord'],
  ] as const)("'%s' → recordTemplatePrintService.generatePdfBlob with document '%s'", async (scope, document) => {
    const t = tpl(scope);
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    await clickPreview();
    expect(mocks.getRecordsForItem).toHaveBeenCalledWith('j1', 'i1');
    expect(renderPaths()).toEqual({ jobs: 0, staff: 0, documents: 0, records: 1 });
    expect(mocks.recordGenerate).toHaveBeenCalledWith(t, expect.objectContaining({ id: 'r1' }), {
      continueWithNA: true,
      document,
    });
    expect(mocks.buildDraftPreview).not.toHaveBeenCalled();
  });
});

// ── 2. The builder passes the template as on screen ─────────────────────────

describe('Phase 89A — the builder previews the unsaved template and saves nothing', () => {
  async function openBuilder(stored: PdfTemplate) {
    mocks.getTemplate.mockResolvedValue(stored);
    const onClose = vi.fn();
    render(<PdfTemplateBuilderModal isOpen onClose={onClose} templateId="tpl1" />);
    await screen.findByDisplayValue('Layout');
    await act(async () => {});
    return onClose;
  }
  const previewPdfButton = () => screen.getByRole('button', { name: 'Preview PDF' }) as HTMLButtonElement;
  const lastRenderedX = (id: string) => {
    const t = mocks.renderTemplate.mock.calls.at(-1)![0] as PdfTemplate;
    return (t.pages![0].elements as Array<{ id: string; x: number }>).find((e) => e.id === id)!.x;
  };

  it('a box moved without saving reaches the render call at its new place; no save / version call', async () => {
    const onClose = await openBuilder(tpl('jobs', [rect('a', 100), rect('b', 300)]));
    // Select all, Align Left: box b moves from x 300 to x 100 (not saved).
    fireEvent.keyDown(document.body, { key: 'a', ctrlKey: true });
    fireEvent.click(screen.getByTitle('Align Left (2+ elements)'));

    fireEvent.click(previewPdfButton());
    const dialog = await screen.findByRole('dialog', { name: 'Preview PDF' });
    await clickPreview();
    expect(lastRenderedX('b')).toBe(100);
    expect(lastRenderedX('a')).toBe(100);

    // Close the panel: back to the builder, nothing saved, builder still open.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Preview PDF' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    for (const fn of [
      mocks.createTemplate, mocks.updateTemplate, mocks.resetVersions, mocks.duplicateTemplate,
      mocks.deleteTemplate, mocks.archiveTemplate, mocks.restoreTemplate,
    ]) {
      expect(fn).not.toHaveBeenCalled();
    }
    // The edit is still on screen, still unsaved: Undo is available.
    expect((screen.getByTitle('Undo (Ctrl+Z)') as HTMLButtonElement).disabled).toBe(false);
  });

  it('while the panel is open, builder shortcuts (Ctrl+Z, Delete) change nothing behind it', async () => {
    await openBuilder(tpl('jobs', [rect('a', 100), rect('b', 300)]));
    fireEvent.keyDown(document.body, { key: 'a', ctrlKey: true });
    fireEvent.click(screen.getByTitle('Align Left (2+ elements)'));

    fireEvent.click(previewPdfButton());
    const dialog = await screen.findByRole('dialog', { name: 'Preview PDF' });
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'Delete' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

    // Preview again: both boxes still there, b still at its moved place.
    fireEvent.click(previewPdfButton());
    await screen.findByRole('dialog', { name: 'Preview PDF' });
    await clickPreview();
    const t = mocks.renderTemplate.mock.calls.at(-1)![0] as PdfTemplate;
    expect(t.pages![0].elements).toHaveLength(2);
    expect(lastRenderedX('b')).toBe(100);
  });

  it('Escape closes the panel without closing the builder', async () => {
    const onClose = await openBuilder(tpl('jobs'));
    fireEvent.click(previewPdfButton());
    await screen.findByRole('dialog', { name: 'Preview PDF' });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Preview PDF' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── 5. Not assigned → disabled ──
  it('a not-assigned template → Preview PDF disabled with "Choose the module (Used for) first"', async () => {
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} />);
    await act(async () => {});
    const btn = previewPdfButton();
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('title')).toBe('Choose the module (Used for) first');

    // P5: a new, never-saved template previews once its module is chosen.
    fireEvent.change(screen.getByLabelText(/Used for/), { target: { value: 'documents' } });
    expect(previewPdfButton().disabled).toBe(false);
    fireEvent.click(previewPdfButton());
    await screen.findByRole('dialog', { name: 'Preview PDF' });
    await clickPreview();
    expect(mocks.documentsGenerate).toHaveBeenCalledWith(expect.objectContaining({ scope: 'documents' }), { continueWithNA: true });
    expect(mocks.createTemplate).not.toHaveBeenCalled();
  });
});

// ── 3. Records never touch the layout lock ──────────────────────────────────

describe('Phase 89A — a record preview never calls the layout services', () => {
  it.each(['calibrationRecords', 'calibrationDataRecords'] as const)('%s: approved, reviewed and superseded records', async (scope) => {
    mocks.getRecordsForItem.mockResolvedValue([
      rec('ap', 'approved', '2026-12-05'),
      rec('rv', 'reviewed', '2026-12-04'),
      rec('sp', 'superseded', '2026-12-03'),
    ]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl(scope)} onClose={vi.fn()} />);
    for (const id of ['ap', 'rv', 'sp']) {
      const select = (await screen.findByLabelText('Record')) as HTMLSelectElement;
      fireEvent.change(select, { target: { value: id } });
      await clickPreview();
    }
    expect(mocks.recordGenerate).toHaveBeenCalledTimes(3);
    expect(mocks.layoutCalls).toEqual([]);
  });
});

// ── 4. Voided records ───────────────────────────────────────────────────────

describe('Phase 89A — record list', () => {
  it('voided records are not offered; the rest are newest first, labelled number · status · date', async () => {
    mocks.getRecordsForItem.mockResolvedValue([
      rec('old', 'superseded', '2026-11-01'),
      rec('void', 'voided', '2026-12-06'),
      rec('new', 'approved', '2026-12-03'),
    ]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl('calibrationRecords')} onClose={vi.fn()} />);
    const select = (await screen.findByLabelText('Record')) as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => [o.value, o.textContent]);
    expect(options).toEqual([
      ['new', 'CERT-new · approved · 03/12/2026'],
      ['old', 'CERT-old · superseded · 01/11/2026'],
    ]);
    expect(select.value).toBe('new');
  });

  it('owner ruling A: a draft is evaluated with buildDraftPreview and that record is rendered', async () => {
    const draft = rec('d1', 'draft', '2026-12-06');
    const evaluated = { ...draft, summary: { MAX_ERR: 0.1 } };
    mocks.getRecordsForItem.mockResolvedValue([draft]);
    mocks.buildDraftPreview.mockResolvedValue({ record: evaluated, issues: ['Pick the temperature instrument.'] });
    render(<PdfTemplateBuilderPreviewPanel template={tpl('calibrationRecords')} onClose={vi.fn()} />);
    await clickPreview();
    expect(mocks.buildDraftPreview).toHaveBeenCalledWith(draft);
    expect(mocks.recordGenerate).toHaveBeenCalledWith(expect.anything(), evaluated, { continueWithNA: true, document: 'certificate' });
    expect(screen.getByText('Pick the temperature instrument.')).toBeTruthy();
  });

  it('empty lists say so', async () => {
    mocks.getRecordsForItem.mockResolvedValue([]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl('calibrationRecords')} onClose={vi.fn()} />);
    expect(await screen.findByText('No records to preview with yet.')).toBeTruthy();
    expect((screen.getByLabelText('Fill with') as HTMLSelectElement).value).toBe('sample');
    await waitFor(() => expect(previewButton().disabled).toBe(false));
    cleanup();

    mocks.getAllJobs.mockResolvedValue([]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl('jobs')} onClose={vi.fn()} />);
    expect(await screen.findByText('No jobs to preview with yet.')).toBeTruthy();
    cleanup();

    mocks.getAllUsers.mockResolvedValue([]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl('staff')} onClose={vi.fn()} />);
    expect(await screen.findByText('No staff to preview with yet.')).toBeTruthy();
  });

  it('jobs are newest first and searchable by job number and customer', async () => {
    mocks.getAllJobs.mockResolvedValue([
      job('j1', 'J-001', 'Acme', '2026-10-01'),
      job('j2', 'J-002', 'Beta Labs', '2026-12-01'),
    ]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl('jobs')} onClose={vi.fn()} />);
    const select = (await screen.findByLabelText('Job')) as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['j2', 'j1']);
    fireEvent.change(select, { target: { value: 'j1' } });
    fireEvent.change(screen.getByLabelText('Search jobs'), { target: { value: 'beta' } });
    // the chosen job stays offered while the search shows Beta Labs
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['j2', 'j1']);
    fireEvent.change(screen.getByLabelText('Search jobs'), { target: { value: 'J-002' } });
    fireEvent.change(select, { target: { value: 'j2' } });
    fireEvent.change(screen.getByLabelText('Search jobs'), { target: { value: 'J-002' } });
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['j2']);
  });
});

// ── 6. View only ────────────────────────────────────────────────────────────

describe('Phase 89A — view only', () => {
  it('the iframe src ends with "#toolbar=0&navpanes=0"; there is no Download or Print button', async () => {
    render(<PdfTemplateBuilderPreviewPanel template={tpl('documents')} onClose={vi.fn()} />);
    await clickPreview();
    const iframe = screen.getByTitle('PDF template preview') as HTMLIFrameElement;
    expect(iframe.getAttribute('src')).toBe('blob:mock-1#toolbar=0&navpanes=0');
    expect(iframe.getAttribute('src')!.endsWith('#toolbar=0&navpanes=0')).toBe(true);
    const dialog = screen.getByRole('dialog', { name: 'Preview PDF' });
    const labels = within(dialog).getAllByRole('button').map((b) => b.textContent ?? '');
    expect(labels.some((l) => /download|print/i.test(l))).toBe(false);
  });

  it('a new PDF revokes the old blob URL; closing revokes the last one', async () => {
    const { unmount } = render(<PdfTemplateBuilderPreviewPanel template={tpl('documents')} onClose={vi.fn()} />);
    await clickPreview();
    await act(async () => {
      fireEvent.click(previewButton());
    });
    await waitFor(() => expect(screen.getByTitle('PDF template preview').getAttribute('src')).toBe('blob:mock-2#toolbar=0&navpanes=0'));
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-1');
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-2');
  });

  it('a render error is shown as text in the panel', async () => {
    mocks.documentsGenerate.mockRejectedValue(new Error('Failed to load documents for print.'));
    render(<PdfTemplateBuilderPreviewPanel template={tpl('documents')} onClose={vi.fn()} />);
    await waitFor(() => expect(previewButton().disabled).toBe(false));
    await act(async () => {
      fireEvent.click(previewButton());
    });
    expect((await screen.findByRole('alert')).textContent).toBe('Failed to load documents for print.');
    expect(screen.queryByTitle('PDF template preview')).toBeNull();
  });
});

// ── 7. Instrument choice ────────────────────────────────────────────────────

describe('Phase 89A — instrument choice for a one-instrument template', () => {
  const singleInstrument = () =>
    tpl('jobs', [{ id: 'sn', type: 'text', x: 10, y: 10, width: 100, height: 20, dataSource: { key: 'equipment.serialNumber' } }]);
  const twoItemJob = () => job('j1', 'J-001', 'Acme', '2026-12-01', [item('i1', 'Load cell', 'S1'), item('i2', 'Gauge', 'S2')]);

  it('a 2-item job offers the instrument (default item 1); selectedEquipmentIndex follows the choice', async () => {
    mocks.getAllJobs.mockResolvedValue([twoItemJob()]);
    render(<PdfTemplateBuilderPreviewPanel template={singleInstrument()} onClose={vi.fn()} />);
    const select = (await screen.findByLabelText('Instrument')) as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'Item 1 – Load cell (S/N S1)',
      'Item 2 – Gauge (S/N S2)',
    ]);
    await clickPreview();
    expect(mocks.renderTemplate.mock.calls.at(-1)![2]).toEqual(expect.objectContaining({ selectedEquipmentIndex: 0 }));

    fireEvent.change(select, { target: { value: '1' } });
    await act(async () => {
      fireEvent.click(previewButton());
    });
    await waitFor(() => expect(mocks.renderTemplate).toHaveBeenCalledTimes(2));
    expect(mocks.renderTemplate.mock.calls.at(-1)![2]).toEqual(expect.objectContaining({ selectedEquipmentIndex: 1 }));
  });

  it('a whole-job template on the same job offers no instrument choice', async () => {
    mocks.getAllJobs.mockResolvedValue([twoItemJob()]);
    render(<PdfTemplateBuilderPreviewPanel template={tpl('jobs')} onClose={vi.fn()} />);
    await screen.findByLabelText('Job');
    expect(screen.queryByLabelText('Instrument')).toBeNull();
  });
});
