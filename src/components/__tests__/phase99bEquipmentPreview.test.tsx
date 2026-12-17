/** @vitest-environment jsdom */
/**
 * Phase 99B — PDF Template Builder: Preview PDF for the three Equipment forms.
 *  e) existing data: the register reads getAllEquipment once and renders kind 'register' with
 *     every piece of equipment, sorted by Equipment ID; the control record and the usage log
 *     offer an "Equipment" select (first chosen), read getCalibrationEvents / getUsageLogs for
 *     the chosen one and render kind 'record' / 'usageLog' (no dates); the second equipment
 *     when chosen; loading, empty (sample data chosen once) and error states; the job, staff,
 *     documents and record scopes do not read equipment;
 *  f) no write function of equipmentService or pdfTemplateService is called by any preview.
 *
 * Mocks as in phase89aBuilderPreview.test.tsx; equipmentService is a Proxy that records any
 * call that is not one of its three reads. Nothing here can reach Firestore.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationEvent, EquipmentRecord, Job, UsageLog, User } from '../../types';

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
  renderTemplateWithContext: vi.fn(),
  staffGenerate: vi.fn(),
  documentsGenerate: vi.fn(),
  recordGenerate: vi.fn(),
  equipmentGenerate: vi.fn(),
  buildPlaceholderContext: vi.fn(),
  // reads
  getAllJobs: vi.fn(),
  getAllUsers: vi.fn(),
  getRecordsForStaff: vi.fn(),
  getRecordsForItem: vi.fn(),
  buildDraftPreview: vi.fn(),
  getAllEquipment: vi.fn(),
  getUsageLogs: vi.fn(),
  getCalibrationEvents: vi.fn(),
  // any other equipmentService call (a write) is recorded here
  equipmentOtherCalls: [] as string[],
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
  pdfTemplateRenderer: {
    renderTemplate: (...a: unknown[]) => mocks.renderTemplate(...a),
    renderTemplateWithContext: (...a: unknown[]) => mocks.renderTemplateWithContext(...a),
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
vi.mock('../../services/equipmentTemplatePrintService', () => ({
  equipmentTemplatePrintService: { generatePdfBlob: (...a: unknown[]) => mocks.equipmentGenerate(...a) },
}));
vi.mock('../../modules/pdf-template-builder/previewPlaceholders', () => ({
  buildPlaceholderContext: (...a: unknown[]) => mocks.buildPlaceholderContext(...a),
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
vi.mock('../../services/equipmentControlService', () => {
  const reads: Record<string, (...a: unknown[]) => unknown> = {
    getAllEquipment: (...a) => mocks.getAllEquipment(...a),
    getUsageLogs: (...a) => mocks.getUsageLogs(...a),
    getCalibrationEvents: (...a) => mocks.getCalibrationEvents(...a),
  };
  const equipmentService = new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop !== 'string') return undefined;
      if (reads[prop]) return reads[prop];
      return (...args: unknown[]) => {
        void args;
        mocks.equipmentOtherCalls.push(prop);
        return Promise.resolve(undefined);
      };
    },
  });
  return { equipmentService };
});

import { PdfTemplateBuilderPreviewPanel } from '../PdfTemplateBuilderPreviewPanel';

// ── Fixtures ────────────────────────────────────────────────────────────────

function tpl(scope: PdfTemplate['scope']): PdfTemplate {
  const els = [{ id: 'r1', type: 'rectangle', x: 100, y: 100, width: 50, height: 50 }] as PdfTemplate['elements'];
  return {
    id: 'tpl1',
    name: 'Equipment form',
    description: '',
    scope,
    pageSize: 'A4',
    orientation: 'portrait',
    elements: els,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: els }],
  };
}

const eq = (id: string, name: string) => ({ id, name, status: 'active' }) as EquipmentRecord;

/** As getAllEquipment returns them: newest first, NOT by id. */
const EQUIPMENT = [eq('CAL-FRC-010', 'Load cell 100 kN'), eq('CAL-TMP-001', 'Thermometer'), eq('CAL-FRC-003', 'Load cell 50 kN')];
const BY_ID = ['CAL-FRC-003', 'CAL-FRC-010', 'CAL-TMP-001'];

const EVENTS = [{ id: 'ev2', sentDate: '2026-12-01' }, { id: 'ev1', sentDate: '2024-12-20' }] as CalibrationEvent[];
const LOGS = [{ id: 'l3', date: '2026-11-15' }, { id: 'l2', date: '2026-11-02' }, { id: 'l1', date: '2026-10-01' }] as UsageLog[];

const pdfBlob = () => new Blob(['%PDF-1.4'], { type: 'application/pdf' });

let urlCounter = 0;
const createObjectURL = vi.fn(() => `blob:mock-${++urlCounter}`);
const revokeObjectURL = vi.fn();

let consoleSpies: Array<{ mockRestore: () => void }> = [];

beforeEach(() => {
  Object.values(mocks).forEach((m) => {
    if (typeof m === 'function' && 'mockReset' in m) (m as ReturnType<typeof vi.fn>).mockReset();
  });
  mocks.equipmentOtherCalls.length = 0;
  urlCounter = 0;
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  (URL as unknown as { createObjectURL: unknown }).createObjectURL = createObjectURL;
  (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = revokeObjectURL;

  mocks.renderTemplate.mockResolvedValue({ pdf: { output: () => pdfBlob() }, missingData: [] });
  mocks.renderTemplateWithContext.mockResolvedValue({ pdf: { output: () => pdfBlob() }, missingData: [] });
  mocks.buildPlaceholderContext.mockResolvedValue({ context: {}, notShown: [] });
  mocks.staffGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.documentsGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.recordGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.equipmentGenerate.mockResolvedValue({ blob: pdfBlob(), missingData: [] });
  mocks.getAllJobs.mockResolvedValue([
    { id: 'j1', jobId: 'J-001', customerName: 'Acme', equipment: [{ id: 'i1', name: 'Load cell' }] } as unknown as Job,
  ]);
  mocks.getAllUsers.mockResolvedValue([{ uid: 'su1', email: 'a@b.c', firstName: 'Ann', lastName: 'Lee' } as User]);
  mocks.getRecordsForStaff.mockResolvedValue([]);
  mocks.getRecordsForItem.mockResolvedValue([
    { id: 'r1', status: 'committed', createdAt: new Date('2026-12-02'), contextSnapshot: { item: { certificateNumber: 'C1' } } },
  ]);
  mocks.getAllEquipment.mockResolvedValue(EQUIPMENT);
  mocks.getUsageLogs.mockResolvedValue(LOGS);
  mocks.getCalibrationEvents.mockResolvedValue(EVENTS);

  consoleSpies = [vi.spyOn(console, 'error').mockImplementation(() => {})];
});

afterEach(() => {
  cleanup();
  consoleSpies.forEach((s) => s.mockRestore());
});

const previewButton = () => screen.getByRole('button', { name: 'Preview' }) as HTMLButtonElement;
const fillWith = () => screen.getByLabelText('Fill with') as HTMLSelectElement;

async function clickPreview() {
  await waitFor(() => expect(previewButton().disabled).toBe(false), { timeout: 10000 });
  await act(async () => {
    fireEvent.click(previewButton());
  });
  await screen.findByTitle('PDF template preview');
}

const PDF_TEMPLATE_SERVICE_FNS = [
  'getTemplate', 'createTemplate', 'updateTemplate', 'resetVersions',
  'duplicateTemplate', 'deleteTemplate', 'archiveTemplate', 'restoreTemplate',
] as const;

/** f) after every test: no equipmentService call but its three reads; no pdfTemplateService call. */
afterEach(() => {
  expect(mocks.equipmentOtherCalls).toEqual([]);
  PDF_TEMPLATE_SERVICE_FNS.forEach((name) => expect(mocks[name], name).not.toHaveBeenCalled());
});

// ── e) Existing data ────────────────────────────────────────────────────────

describe('Phase 99B e) Equipment register', () => {
  it('reads the list once, says so instead of a picker, and renders kind register sorted by Equipment ID', async () => {
    const t = tpl('equipmentRegister');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    expect(screen.getByText('Loading equipment…')).toBeTruthy();
    await screen.findByText('All equipment, sorted by Equipment ID.');
    expect(screen.queryByLabelText('Equipment')).toBeNull();
    expect(fillWith().value).toBe('existing');
    await clickPreview();
    expect(mocks.getAllEquipment).toHaveBeenCalledTimes(1);
    expect(mocks.equipmentGenerate).toHaveBeenCalledTimes(1);
    const [template, data, options] = mocks.equipmentGenerate.mock.calls[0];
    expect(template).toBe(t);
    expect(data.kind).toBe('register');
    expect(data.equipment.map((e: EquipmentRecord) => e.id)).toEqual(BY_ID);
    expect(options).toEqual({ continueWithNA: true });
    expect(mocks.getUsageLogs).not.toHaveBeenCalled();
    expect(mocks.getCalibrationEvents).not.toHaveBeenCalled();
    expect(screen.getByText('Preview of: Equipment register')).toBeTruthy();
    // The other render paths are not used.
    [mocks.renderTemplate, mocks.renderTemplateWithContext, mocks.staffGenerate, mocks.documentsGenerate, mocks.recordGenerate]
      .forEach((m) => expect(m).not.toHaveBeenCalled());
  });

  it('a second Preview does not read the list again', async () => {
    render(<PdfTemplateBuilderPreviewPanel template={tpl('equipmentRegister')} onClose={vi.fn()} />);
    await clickPreview();
    await clickPreview();
    expect(mocks.getAllEquipment).toHaveBeenCalledTimes(1);
    expect(mocks.equipmentGenerate).toHaveBeenCalledTimes(2);
  });
});

describe('Phase 99B e) Equipment control record and usage log', () => {
  it('control record: "Equipment" select "<id> — <name>" by id, first chosen; reads its calibration events; kind record', async () => {
    const t = tpl('equipmentControlRecord');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    const select = (await screen.findByLabelText('Equipment')) as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'CAL-FRC-003 — Load cell 50 kN',
      'CAL-FRC-010 — Load cell 100 kN',
      'CAL-TMP-001 — Thermometer',
    ]);
    expect(select.value).toBe('CAL-FRC-003');
    await clickPreview();
    expect(mocks.getCalibrationEvents).toHaveBeenCalledWith('CAL-FRC-003');
    expect(mocks.getUsageLogs).not.toHaveBeenCalled();
    const [template, data, options] = mocks.equipmentGenerate.mock.calls[0];
    expect(template).toBe(t);
    expect(data).toEqual({ kind: 'record', equipment: EQUIPMENT[2], calibrationEvents: EVENTS });
    expect(data.calibrationEvents.map((e: CalibrationEvent) => e.id)).toEqual(['ev2', 'ev1']);
    expect(options).toEqual({ continueWithNA: true });
    expect(screen.getByText('Preview of: CAL-FRC-003 — Load cell 50 kN')).toBeTruthy();
  });

  it('usage log: the second equipment when chosen; reads its logs; kind usageLog with no dates, rows in order', async () => {
    const t = tpl('equipmentUsageLog');
    render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
    const select = (await screen.findByLabelText('Equipment')) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'CAL-FRC-010' } });
    await clickPreview();
    expect(mocks.getUsageLogs).toHaveBeenCalledTimes(1);
    expect(mocks.getUsageLogs).toHaveBeenCalledWith('CAL-FRC-010');
    expect(mocks.getCalibrationEvents).not.toHaveBeenCalled();
    const [, data, options] = mocks.equipmentGenerate.mock.calls[0];
    expect(data).toEqual({ kind: 'usageLog', equipment: EQUIPMENT[0], logs: LOGS });
    expect('dateFrom' in data || 'dateTo' in data).toBe(false);
    expect(data.logs.map((l: UsageLog) => l.id)).toEqual(['l3', 'l2', 'l1']);
    expect(options).toEqual({ continueWithNA: true });
    expect(screen.getByText('Preview of: CAL-FRC-010 — Load cell 100 kN')).toBeTruthy();
  });
});

describe('Phase 99B e) empty and error states', () => {
  it.each(['equipmentRegister', 'equipmentControlRecord', 'equipmentUsageLog'] as const)(
    '%s with no equipment: sample data is chosen automatically, once, with the empty text',
    async (scope) => {
      mocks.getAllEquipment.mockResolvedValue([]);
      render(<PdfTemplateBuilderPreviewPanel template={tpl(scope)} onClose={vi.fn()} />);
      await waitFor(() => expect(fillWith().value).toBe('sample'));
      expect(screen.getByText('No equipment to preview with yet.')).toBeTruthy();
      await clickPreview();
      expect(mocks.buildPlaceholderContext).toHaveBeenCalledTimes(1);
      expect(mocks.renderTemplateWithContext).toHaveBeenCalledTimes(1);
      expect(mocks.equipmentGenerate).not.toHaveBeenCalled();
      // Back to existing data: it stays there, the empty text shows and Preview is disabled.
      fireEvent.change(fillWith(), { target: { value: 'existing' } });
      await new Promise((r) => setTimeout(r, 0));
      expect(fillWith().value).toBe('existing');
      expect(screen.getByText('No equipment to preview with yet.')).toBeTruthy();
      expect(previewButton().disabled).toBe(true);
    },
  );

  it.each(['equipmentRegister', 'equipmentUsageLog'] as const)(
    '%s: a failed read shows its message, keeps existing data and disables Preview',
    async (scope) => {
      mocks.getAllEquipment.mockRejectedValue(new Error('permission-denied'));
      render(<PdfTemplateBuilderPreviewPanel template={tpl(scope)} onClose={vi.fn()} />);
      expect((await screen.findByRole('alert')).textContent).toBe('permission-denied');
      expect(fillWith().value).toBe('existing');
      expect(previewButton().disabled).toBe(true);
      expect(mocks.equipmentGenerate).not.toHaveBeenCalled();
    },
  );

  it('a render error is shown as text', async () => {
    mocks.equipmentGenerate.mockRejectedValue(new Error('Failed to load equipment data for print.'));
    render(<PdfTemplateBuilderPreviewPanel template={tpl('equipmentControlRecord')} onClose={vi.fn()} />);
    await screen.findByLabelText('Equipment');
    await waitFor(() => expect(previewButton().disabled).toBe(false));
    await act(async () => {
      fireEvent.click(previewButton());
    });
    expect((await screen.findByRole('alert')).textContent).toBe('Failed to load equipment data for print.');
  });
});

describe('Phase 99B e) the other scopes do not read equipment', () => {
  it.each(['jobs', 'staff', 'documents', 'calibrationRecords', 'calibrationDataRecords'] as const)(
    '%s keeps its own path and never reads equipment',
    async (scope) => {
      render(<PdfTemplateBuilderPreviewPanel template={tpl(scope)} onClose={vi.fn()} />);
      await clickPreview();
      expect(mocks.getAllEquipment).not.toHaveBeenCalled();
      expect(mocks.getUsageLogs).not.toHaveBeenCalled();
      expect(mocks.getCalibrationEvents).not.toHaveBeenCalled();
      expect(mocks.equipmentGenerate).not.toHaveBeenCalled();
      expect(screen.queryByLabelText('Equipment')).toBeNull();
      const expected = {
        jobs: mocks.renderTemplate,
        staff: mocks.staffGenerate,
        documents: mocks.documentsGenerate,
        calibrationRecords: mocks.recordGenerate,
        calibrationDataRecords: mocks.recordGenerate,
      }[scope];
      expect(expected).toHaveBeenCalledTimes(1);
    },
  );
});
