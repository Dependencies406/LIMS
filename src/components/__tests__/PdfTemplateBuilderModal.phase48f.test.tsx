/** @vitest-environment jsdom */
/**
 * Phase 48F — "Used for" in the builder toolbar.
 * - an existing template with no scope → "— Not assigned —" and the amber note;
 * - choose "Job (Request)" → Save → the saved template has scope 'jobs';
 * - one undo restores the previous value;
 * - a new template starts "— Not assigned —" even with initialScope; choose "Staff" → Save → 'staff';
 * - Save still works for an unassigned template.
 *
 * Same mocks as PdfTemplateBuilderModal.test.tsx (48A).
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getTemplate: vi.fn(),
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
}));

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    getTemplate: (...args: unknown[]) => mocks.getTemplate(...args),
    createTemplate: (...args: unknown[]) => mocks.createTemplate(...args),
    updateTemplate: (...args: unknown[]) => mocks.updateTemplate(...args),
  },
}));

vi.mock('../../modules/pdf-template-builder/components/ElementPropertiesPanel', () => ({
  ElementPropertiesPanel: () => null,
}));

vi.mock('../../modules/pdf-template-builder/components/SectionPanel', () => ({
  SectionPanel: () => null,
}));

vi.mock('../PdfComponentScannerModal', () => ({
  PdfComponentScannerModal: () => null,
}));

import { PdfTemplateBuilderModal } from '../PdfTemplateBuilderModal';

const NOTE = 'Choose which module uses this template';

/** A stored template with NO scope (as every stored template is before 48F). */
function storedTemplate(): PdfTemplate {
  const elements = [
    { id: 'r1', type: 'rectangle', x: 100, y: 100, width: 200, height: 100 },
  ] as PdfTemplate['elements'];
  return {
    id: 't1',
    name: 'Saved layout',
    description: '',
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  };
}

const usedFor = () => screen.getByLabelText(/Used for/) as HTMLSelectElement;
const nameInput = () => screen.getByPlaceholderText('Untitled Template') as HTMLInputElement;
const saveButton = () => screen.getByText('Save').closest('button') as HTMLButtonElement;
const undoButton = () => screen.getByTitle('Undo (Ctrl+Z)') as HTMLButtonElement;
const selectedLabel = () => usedFor().selectedOptions[0]?.textContent;

async function openExisting() {
  mocks.getTemplate.mockResolvedValue(storedTemplate());
  render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="t1" />);
  await screen.findByDisplayValue('Saved layout');
  await act(async () => {});
}

beforeEach(() => {
  mocks.getTemplate.mockReset();
  mocks.createTemplate.mockReset();
  mocks.updateTemplate.mockReset();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PdfTemplateBuilderModal — Phase 48F "Used for"', () => {
  it('an existing template with no scope shows "— Not assigned —" and the amber note', async () => {
    await openExisting();
    expect(usedFor().value).toBe('');
    expect(selectedLabel()).toBe('— Not assigned —');
    expect(screen.getByText(NOTE)).toBeTruthy();
    expect(Array.from(usedFor().options).map((o) => o.textContent)).toEqual([
      '— Not assigned —',
      'Job (Request)',
      'Staff',
      'Document index',
      'Calibration certificate (Record)',
      // Phase 54B (owner pre-approval 2026-10-20)
      'Calibration data record (Record)',
      // Phase 99B (owner approval 2026-12-15)
      'Equipment register',
      'Equipment control record',
      'Equipment usage log',
    ]);
  });

  it('choose "Job (Request)" → Save → the saved template has scope \'jobs\'', async () => {
    mocks.updateTemplate.mockResolvedValue(undefined);
    await openExisting();
    fireEvent.change(usedFor(), { target: { value: 'jobs' } });
    expect(selectedLabel()).toBe('Job (Request)');
    expect(screen.queryByText(NOTE)).toBeNull();

    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
    expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ scope: 'jobs' }), expect.objectContaining({ uid: 'u1' }));
  });

  it('one undo restores the previous value', async () => {
    await openExisting();
    expect(undoButton().disabled).toBe(true);
    fireEvent.change(usedFor(), { target: { value: 'documents' } });
    expect(usedFor().value).toBe('documents');

    fireEvent.click(undoButton());
    expect(usedFor().value).toBe('');
    expect(screen.getByText(NOTE)).toBeTruthy();
    expect(undoButton().disabled).toBe(true);
  });

  it('"— Not assigned —" sets scope \'global\'', async () => {
    mocks.updateTemplate.mockResolvedValue(undefined);
    await openExisting();
    fireEvent.change(usedFor(), { target: { value: 'staff' } });
    fireEvent.change(usedFor(), { target: { value: '' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
    expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ scope: 'global' }), expect.objectContaining({ uid: 'u1' }));
  });

  // Owner decision (2026-10-07): a new template always starts "Not assigned", even when
  // opened with initialScope; the owner sets "Used for" by hand.
  it('a new template opened with initialScope \'staff\' still starts "— Not assigned —"; choosing "Staff" then Save sends scope \'staff\'', async () => {
    mocks.createTemplate.mockResolvedValue('new1');
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} initialScope="staff" />);
    await act(async () => {});
    expect(usedFor().value).toBe('');
    expect(selectedLabel()).toBe('— Not assigned —');
    expect(screen.getByText(NOTE)).toBeTruthy();

    fireEvent.change(usedFor(), { target: { value: 'staff' } });
    expect(selectedLabel()).toBe('Staff');
    expect(screen.queryByText(NOTE)).toBeNull();

    fireEvent.change(nameInput(), { target: { value: 'Staff layout' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.createTemplate).toHaveBeenCalledTimes(1));
    expect(mocks.createTemplate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Staff layout', scope: 'staff' }),
    );
  });

  it('Save still works for an unassigned template', async () => {
    mocks.createTemplate.mockResolvedValue('new1');
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} />);
    await act(async () => {});
    expect(usedFor().value).toBe('');
    expect(screen.getByText(NOTE)).toBeTruthy();

    fireEvent.change(nameInput(), { target: { value: 'Unassigned one' } });
    expect(saveButton().disabled).toBe(false);
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.createTemplate).toHaveBeenCalledTimes(1));
    const saved = mocks.createTemplate.mock.calls[0][0] as PdfTemplate;
    expect(saved.name).toBe('Unassigned one');
    // Unassigned: scope is absent or 'global'; both read as "Not assigned".
    expect([undefined, 'global']).toContain(saved.scope);
  });
});
