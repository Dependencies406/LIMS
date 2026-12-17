/** @vitest-environment jsdom */
/**
 * phase99dEquipmentPrintButtons.test.tsx
 *
 * Phase 99D Task 1 (GATE). The three Equipment print buttons open the
 * template picker ("Select PDF Template"), list the form's own templates plus
 * "Not assigned" ones (never an archived one, never another module's), and hand
 * the chosen template and the exact on-screen rows to
 * equipmentTemplatePrintService.generatePdfBlob; the blob opens in a new tab.
 *
 * Mocking: the page hooks useEquipment / useEquipmentDetail are mocked
 * directly (fixed rows); firebase is the fake Firestore as in
 * phase49hEquipmentTraceability so any other service a page touches reads
 * nothing; AuthContext, usePermission and useToast are mocked.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

const hoisted = vi.hoisted(() => ({
  isAdmin: true,
  equipmentList: [] as any[],
  detail: null as any,
  generatePdfBlob: null as any,
  getAllTemplates: null as any,
  toastError: null as any,
}));

vi.mock('../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    currentUser: { uid: 'u1', email: 'user@lab.test' },
    isAdmin: hoisted.isAdmin,
  }),
}));

vi.mock('../../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../../hooks/useToast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: (...args: unknown[]) => hoisted.toastError(...args),
    info: vi.fn(),
    warning: vi.fn(),
    showToast: vi.fn(),
    removeToast: vi.fn(),
    toasts: [],
  }),
}));

vi.mock('../../../hooks/useEquipment', () => ({
  useEquipment: () => ({
    equipment: hoisted.equipmentList,
    loading: false,
    error: null,
    createEquipment: vi.fn(),
    updateEquipment: vi.fn(),
    approveRegistration: vi.fn(),
    rejectRegistration: vi.fn(),
  }),
  useEquipmentDetail: () => hoisted.detail,
}));

vi.mock('../../../services/pdfTemplateService', () => ({
  pdfTemplateService: { getAllTemplates: (...a: unknown[]) => hoisted.getAllTemplates(...a) },
}));

vi.mock('../../../services/equipmentTemplatePrintService', () => {
  const generatePdfBlob = (...a: unknown[]) => hoisted.generatePdfBlob(...a);
  return {
    generatePdfBlob,
    equipmentTemplatePrintService: { generatePdfBlob, buildContext: vi.fn(), validateTemplate: vi.fn() },
  };
});

import { EquipmentDashboardPage } from '../EquipmentDashboardPage';
import { EquipmentDetailPage } from '../EquipmentDetailPage';
import { UsageLogHistoryPage } from '../UsageLogHistoryPage';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const T_REGISTER = { id: 't-reg', name: 'Equipment Register', scope: 'equipmentRegister', pageSize: 'A4', elements: [] };
const T_RECORD = { id: 't-rec', name: 'Equipment Control Record', scope: 'equipmentControlRecord', pageSize: 'A4', elements: [] };
const T_USAGE = { id: 't-log', name: 'Equipment Usage Log', scope: 'equipmentUsageLog', pageSize: 'A4', elements: [] };
const T_ARCHIVED = {
  id: 't-arch', name: 'Archived Equipment Form', scope: 'equipmentRegister', pageSize: 'A4', elements: [], archived: true,
};
const T_JOBS = { id: 't-jobs', name: 'Job Report Form', scope: 'jobs', pageSize: 'A4', elements: [] };
const T_UNASSIGNED = { id: 't-free', name: 'Unassigned Form', pageSize: 'A4', elements: [] };
const ALL_TEMPLATES = [T_JOBS, T_ARCHIVED, T_REGISTER, T_RECORD, T_USAGE, T_UNASSIGNED];

function equip(id: string, name: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    name,
    category: 'FRC',
    manufacturer: 'Acme',
    model: 'M1',
    serialNumber: `SN-${id}`,
    location: 'Lab A',
    status: 'active',
    custodian: 'user@lab.test',
    custodianName: 'User One',
    authorizedUsers: ['user@lab.test'],
    requiresCalibration: true,
    externalProvider: false,
    capacity: '200 kN',
    registrationDate: '2025-01-01',
    nextCalibrationDate: '2099-01-01',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    createdBy: 'u1',
    ...extra,
  };
}

// Default order (by id): A, B, C. By name ascending: B (Alpha), C (Mid), A (Zeta).
const EQ_A = equip('CAL-FRC-001', 'Zeta load cell');
const EQ_B = equip('CAL-FRC-002', 'Alpha load cell');
const EQ_C = equip('CAL-FRC-003', 'Mid load cell');

const CAL_1 = {
  id: 'ce1', equipmentId: 'CAL-FRC-003', sentDate: '2025-02-01', receivedDate: '2025-02-20',
  calibrationDate: '2025-02-10', calibrationLab: 'Lab X', certificateNumber: 'MFT-0363-24', result: 'pass',
  createdAt: new Date('2025-02-01'), createdBy: 'u1',
};
const CAL_2 = {
  id: 'ce2', equipmentId: 'CAL-FRC-003', sentDate: '2024-02-01', receivedDate: '2024-02-20',
  calibrationDate: '2024-02-10', calibrationLab: 'Lab X', certificateNumber: 'MFT-0356-24', result: 'pass',
  createdAt: new Date('2024-02-01'), createdBy: 'u1',
};

function log(id: string, date: string, operatorName: string) {
  return {
    id, equipmentId: 'CAL-FRC-003', date, operator: `${id}@lab.test`, operatorName,
    visualInspection: 'pass', functionalCheck: 'pass', documentCheck: 'valid', refValuesVerified: true,
    equipmentCondition: 'normal', overallResult: 'pass', notes: '', createdAt: new Date(date),
  };
}
// Screen order is the hook's order (newest first); Date from 2026-02-01 drops LOG_JAN.
const LOG_MAR = log('l3', '2026-03-20', 'Carol');
const LOG_FEB = log('l2', '2026-02-15', 'Bob');
const LOG_JAN = log('l1', '2026-01-10', 'Alice');

function detailFor(equipment: any, extra: Record<string, unknown> = {}) {
  return {
    equipment,
    usageLogs: [],
    calibrationEvents: [],
    documents: [],
    loading: false,
    error: null,
    addUsageLog: vi.fn(),
    addCalibrationEvent: vi.fn(),
    updateCalibrationEvent: vi.fn(),
    uploadDocument: vi.fn(),
    refreshDocuments: vi.fn(),
    deleteDocument: vi.fn(),
    renameDocument: vi.fn(),
    updateUsageLog: vi.fn(),
    deleteUsageLog: vi.fn(),
    setEquipment: vi.fn(),
    ...extra,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

let openSpy: ReturnType<typeof vi.fn>;
const BLOB_URL = 'blob:phase99d-1';

function renderAt(path: string, routePath: string, element: React.ReactElement) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={routePath} element={element} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Waits for the picker and returns its dialog element. */
async function picker(): Promise<HTMLElement> {
  const heading = await screen.findByText('Select PDF Template', {}, { timeout: 1500 });
  return heading.closest('[role="dialog"]') as HTMLElement;
}

/** The template names the picker lists, after it has loaded. */
async function listedNames(dialog: HTMLElement): Promise<string[]> {
  await waitFor(() => expect(within(dialog).queryByText('Loading templates...')).toBeNull());
  return Array.from(dialog.querySelectorAll('.grid button .font-semibold')).map((n) => n.textContent ?? '');
}

beforeEach(() => {
  hoisted.isAdmin = true;
  hoisted.equipmentList = [EQ_A, EQ_B, EQ_C];
  hoisted.detail = detailFor(EQ_C);
  hoisted.generatePdfBlob = vi.fn().mockResolvedValue({ blob: new Blob(['x']), missingData: [] });
  hoisted.getAllTemplates = vi.fn().mockResolvedValue(ALL_TEMPLATES);
  hoisted.toastError = vi.fn();
  openSpy = vi.fn(() => null);
  vi.stubGlobal('open', openSpy);
  (URL as any).createObjectURL = vi.fn(() => BLOB_URL);
  (URL as any).revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ─── a) Print Register ───────────────────────────────────────────────────────

describe('Phase 99D gate - Print Register uses the template picker', () => {
  it('Admin, sorted by Name: picker lists Equipment Register; choosing it prints the rows in the on-screen order', async () => {
    renderAt('/equipment', '/equipment', <EquipmentDashboardPage />);

    // A sort that is not the default: by Name ascending.
    fireEvent.click(screen.getByRole('columnheader', { name: /^Name/ }));
    const rowIds = Array.from(document.querySelectorAll('tbody tr td:first-child')).map((td) => td.textContent?.trim());
    expect(rowIds).toEqual(['CAL-FRC-002', 'CAL-FRC-003', 'CAL-FRC-001']);

    fireEvent.click(screen.getByRole('button', { name: /Print Register/ }));
    const dialog = await picker();
    const names = await listedNames(dialog);
    expect(names).toContain('Equipment Register');
    expect(names).toContain('Unassigned Form');
    expect(names).not.toContain('Archived Equipment Form');
    expect(names).not.toContain('Job Report Form');
    expect(names).not.toContain('Equipment Control Record');
    expect(names).not.toContain('Equipment Usage Log');

    fireEvent.click(within(dialog).getByText('Equipment Register'));

    await waitFor(() => expect(hoisted.generatePdfBlob).toHaveBeenCalledTimes(1));
    const [tpl, data] = hoisted.generatePdfBlob.mock.calls[0];
    expect(tpl).toBe(T_REGISTER);
    expect(data).toEqual({ kind: 'register', equipment: [EQ_B, EQ_C, EQ_A] });
    expect(data.equipment[0]).toBe(EQ_B);
    await waitFor(() => expect(openSpy).toHaveBeenCalledTimes(1));
    expect(openSpy).toHaveBeenCalledWith(BLOB_URL, '_blank');
    expect(screen.queryByText('Select PDF Template')).toBeNull();
  });

  it('non-Admin: no "Print Register" button', () => {
    hoisted.isAdmin = false;
    renderAt('/equipment', '/equipment', <EquipmentDashboardPage />);
    expect(screen.queryByRole('button', { name: /Print Register/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Export CSV/ })).toBeTruthy();
  });

  it('generatePdfBlob rejects: toast "Failed to generate register PDF", window.open not called', async () => {
    hoisted.generatePdfBlob = vi.fn().mockRejectedValue(new Error('boom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderAt('/equipment', '/equipment', <EquipmentDashboardPage />);

    fireEvent.click(screen.getByRole('button', { name: /Print Register/ }));
    const dialog = await picker();
    await listedNames(dialog);
    fireEvent.click(within(dialog).getByText('Equipment Register'));

    await waitFor(() => expect(hoisted.toastError).toHaveBeenCalledWith('Failed to generate register PDF'));
    expect(hoisted.generatePdfBlob).toHaveBeenCalledTimes(1);
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('the picker × closes it and calls nothing', async () => {
    renderAt('/equipment', '/equipment', <EquipmentDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Print Register/ }));
    const dialog = await picker();
    await listedNames(dialog);

    fireEvent.click(within(dialog).getByRole('button', { name: '×' }));
    await waitFor(() => expect(screen.queryByText('Select PDF Template')).toBeNull());
    expect(hoisted.generatePdfBlob).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });
});

// ─── b) Preview Record ───────────────────────────────────────────────────────

describe('Phase 99D gate - Preview Record uses the template picker', () => {
  it('picker lists Equipment Control Record; choosing it prints the equipment and its two calibration events', async () => {
    hoisted.detail = detailFor(EQ_C, { calibrationEvents: [CAL_1, CAL_2] });
    renderAt('/equipment/CAL-FRC-003', '/equipment/:id', <EquipmentDetailPage />);

    fireEvent.click(await screen.findByRole('button', { name: /Preview Record/ }));
    const dialog = await picker();
    const names = await listedNames(dialog);
    expect(names).toContain('Equipment Control Record');
    expect(names).toContain('Unassigned Form');
    expect(names).not.toContain('Archived Equipment Form');
    expect(names).not.toContain('Job Report Form');
    expect(names).not.toContain('Equipment Register');

    fireEvent.click(within(dialog).getByText('Equipment Control Record'));

    await waitFor(() => expect(hoisted.generatePdfBlob).toHaveBeenCalledTimes(1));
    const [tpl, data] = hoisted.generatePdfBlob.mock.calls[0];
    expect(tpl).toBe(T_RECORD);
    expect(data).toEqual({ kind: 'record', equipment: EQ_C, calibrationEvents: [CAL_1, CAL_2] });
    expect(data.equipment).toBe(EQ_C);
    await waitFor(() => expect(openSpy).toHaveBeenCalledWith(BLOB_URL, '_blank'));
    expect(openSpy).toHaveBeenCalledTimes(1);
  });
});

// ─── c) Usage Log Preview PDF ────────────────────────────────────────────────

describe('Phase 99D gate - Usage Log Preview PDF uses the template picker', () => {
  it('with Date from 2026-02-01: picker lists Equipment Usage Log; choosing it prints the filtered logs in screen order', async () => {
    hoisted.detail = detailFor(EQ_C, { usageLogs: [LOG_MAR, LOG_FEB, LOG_JAN] });
    const { container } = renderAt(
      '/equipment/CAL-FRC-003/usage-log',
      '/equipment/:id/usage-log',
      <UsageLogHistoryPage />,
    );

    const dateInputs = container.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2026-02-01' } });
    await waitFor(() => expect(screen.queryByText('Alice')).toBeNull());
    expect(screen.getByText('Carol')).toBeTruthy();
    expect(screen.getByText('Bob')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Preview PDF/ }));
    const dialog = await picker();
    const names = await listedNames(dialog);
    expect(names).toContain('Equipment Usage Log');
    expect(names).toContain('Unassigned Form');
    expect(names).not.toContain('Archived Equipment Form');
    expect(names).not.toContain('Job Report Form');
    expect(names).not.toContain('Equipment Register');

    fireEvent.click(within(dialog).getByText('Equipment Usage Log'));

    await waitFor(() => expect(hoisted.generatePdfBlob).toHaveBeenCalledTimes(1));
    const [tpl, data] = hoisted.generatePdfBlob.mock.calls[0];
    expect(tpl).toBe(T_USAGE);
    expect(data).toEqual({
      kind: 'usageLog',
      equipment: EQ_C,
      logs: [LOG_MAR, LOG_FEB],
      dateFrom: '2026-02-01',
      dateTo: '',
    });
    await waitFor(() => expect(openSpy).toHaveBeenCalledWith(BLOB_URL, '_blank'));
    expect(openSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole('button', { name: /Preview PDF/ })).toBeTruthy());
  });
});
