/** @vitest-environment jsdom */
/**
 * Phase 48A — the PDF template builder never loses or overwrites a saved layout.
 * - open an existing template, edit, undo → the loaded content, never a blank page;
 * - Save twice on a new template → createTemplate once, then updateTemplate;
 * - close with unsaved changes → confirm; Cancel keeps the builder open;
 * - Ctrl+Z typed in a panel field does not undo the template;
 * - a failed (or pending) load keeps Save disabled;
 * - Delete with several selected removes all; a left-edge resize changes size AND x.
 *
 * pdfTemplateService and AuthContext are mocked; the Properties panel is a stub
 * with one input (its own behaviour is covered by ElementPropertiesPanel.test.tsx).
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
  ElementPropertiesPanel: () => (
    <div>
      <input aria-label="Panel field" defaultValue="" />
    </div>
  ),
}));

vi.mock('../../modules/pdf-template-builder/components/SectionPanel', () => ({
  SectionPanel: () => null,
}));

vi.mock('../PdfComponentScannerModal', () => ({
  PdfComponentScannerModal: () => null,
}));

import { PdfTemplateBuilderModal } from '../PdfTemplateBuilderModal';

const UNSAVED = 'You have unsaved changes to this template. Close without saving?';

function storedTemplate(): PdfTemplate {
  const elements = [
    { id: 'r1', type: 'rectangle', x: 100, y: 100, width: 200, height: 100 },
    { id: 'r2', type: 'rectangle', x: 100, y: 300, width: 50, height: 50 },
  ] as PdfTemplate['elements'];
  return {
    id: 't1',
    name: 'Saved layout',
    description: '',
    scope: 'global',
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  };
}

const nameInput = () => screen.getByPlaceholderText('Untitled Template') as HTMLInputElement;
const saveButton = () => screen.getByText('Save').closest('button') as HTMLButtonElement;
const undoButton = () => screen.getByTitle('Undo (Ctrl+Z)') as HTMLButtonElement;

async function openExisting(onClose = vi.fn()) {
  mocks.getTemplate.mockResolvedValue(storedTemplate());
  const utils = render(<PdfTemplateBuilderModal isOpen onClose={onClose} templateId="t1" />);
  await screen.findByDisplayValue('Saved layout');
  // Flush the effects that follow the load (active page switches to the loaded
  // page, which clears the selection) before the test starts selecting.
  await act(async () => {});
  return { ...utils, onClose };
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

describe('PdfTemplateBuilderModal — Phase 48A edit safety', () => {
  it('open an existing template, edit, undo → the loaded content, not a blank page', async () => {
    await openExisting();
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(undoButton().disabled).toBe(true);

    fireEvent.change(nameInput(), { target: { value: 'Changed' } });
    expect(nameInput().value).toBe('Changed');

    fireEvent.click(undoButton());
    expect(nameInput().value).toBe('Saved layout');
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    // Nothing further back than the loaded template
    expect(undoButton().disabled).toBe(true);
  });

  it('Save twice on a new template → createTemplate once, then updateTemplate on the same id', async () => {
    mocks.createTemplate.mockResolvedValue('new1');
    mocks.getTemplate.mockImplementation(async (id: string) => ({
      ...(mocks.createTemplate.mock.calls[0][0] as PdfTemplate),
      id,
    }));
    mocks.updateTemplate.mockResolvedValue(undefined);
    const onClose = vi.fn();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<PdfTemplateBuilderModal isOpen onClose={onClose} />);

    fireEvent.change(nameInput(), { target: { value: 'New one' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.createTemplate).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(saveButton().disabled).toBe(false));

    fireEvent.change(nameInput(), { target: { value: 'New one v2' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
    expect(mocks.updateTemplate).toHaveBeenCalledWith('new1', expect.objectContaining({ name: 'New one v2' }), expect.objectContaining({ uid: 'u1' }));
    expect(mocks.createTemplate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(saveButton().disabled).toBe(false));

    // Saved → a close asks nothing
    fireEvent.click(screen.getByTitle('Close'));
    expect(confirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('after a save, undo cannot go back past the saved state', async () => {
    mocks.updateTemplate.mockResolvedValue(undefined);
    await openExisting();
    fireEvent.change(nameInput(), { target: { value: 'Renamed' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledWith('t1', expect.objectContaining({ name: 'Renamed' }), expect.objectContaining({ uid: 'u1' })));
    await waitFor(() => expect(undoButton().disabled).toBe(true));
    expect(nameInput().value).toBe('Renamed');
  });

  it('close with unsaved changes → confirm; Cancel keeps it open, OK closes', async () => {
    const { onClose } = await openExisting();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    fireEvent.change(nameInput(), { target: { value: 'Changed' } });
    fireEvent.click(screen.getByTitle('Close'));
    expect(confirm).toHaveBeenCalledWith(UNSAVED);
    expect(onClose).not.toHaveBeenCalled();
    expect(nameInput().value).toBe('Changed');

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByTitle('Close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a clean close asks nothing (also after edit + undo back to the loaded state)', async () => {
    const { onClose } = await openExisting();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.change(nameInput(), { target: { value: 'Changed' } });
    fireEvent.click(undoButton());
    fireEvent.click(screen.getByTitle('Close'));
    expect(confirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Ctrl+Z in a panel input does not undo the template; outside a field it does', async () => {
    await openExisting();
    fireEvent.change(nameInput(), { target: { value: 'Changed' } });

    const field = screen.getByLabelText('Panel field') as HTMLInputElement;
    field.focus();
    fireEvent.keyDown(field, { key: 'z', ctrlKey: true });
    fireEvent.keyDown(field, { key: 'a', ctrlKey: true });
    expect(nameInput().value).toBe('Changed');

    field.blur();
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(nameInput().value).toBe('Saved layout');
  });

  it('Ctrl+Z in the template-name input does not undo the template', async () => {
    await openExisting();
    fireEvent.change(nameInput(), { target: { value: 'Changed' } });
    nameInput().focus();
    fireEvent.keyDown(nameInput(), { key: 'z', ctrlKey: true });
    expect(nameInput().value).toBe('Changed');
  });

  it('failed load → error shown, Save disabled even with a name typed', async () => {
    mocks.getTemplate.mockRejectedValue(new Error('Missing or insufficient permissions.'));
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="t1" />);
    await screen.findByText('This template could not be loaded.');
    expect(screen.getByText('Missing or insufficient permissions.')).toBeTruthy();
    expect(saveButton().disabled).toBe(true);

    fireEvent.change(nameInput(), { target: { value: 'Something' } });
    expect(saveButton().disabled).toBe(true);
    fireEvent.click(saveButton());
    expect(mocks.updateTemplate).not.toHaveBeenCalled();
    expect(mocks.createTemplate).not.toHaveBeenCalled();
  });

  it('template not found → error, Save disabled', async () => {
    mocks.getTemplate.mockResolvedValue(null);
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="gone" />);
    await screen.findByText('This template could not be loaded.');
    fireEvent.change(nameInput(), { target: { value: 'Something' } });
    expect(saveButton().disabled).toBe(true);
  });

  it('while loading → "Loading template…", Save disabled; then the loaded template appears', async () => {
    let resolve: (t: PdfTemplate) => void = () => {};
    mocks.getTemplate.mockReturnValue(new Promise<PdfTemplate>((r) => { resolve = r; }));
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="t1" />);
    expect(screen.getByText('Loading template…')).toBeTruthy();
    fireEvent.change(nameInput(), { target: { value: 'Typed too early' } });
    expect(saveButton().disabled).toBe(true);

    await act(async () => { resolve(storedTemplate()); });
    expect(screen.queryByText('Loading template…')).toBeNull();
    expect(nameInput().value).toBe('Saved layout');
    expect(saveButton().disabled).toBe(false);
  });

  it('Delete with two selected removes both; one undo brings both back', async () => {
    await openExisting();
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true }); // select all
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(screen.getByText('Layers (0)')).toBeTruthy();
    fireEvent.click(undoButton());
    expect(screen.getByText('Layers (2)')).toBeTruthy();
  });

  it('a left-edge resize changes width AND x; the whole resize is one undo step', async () => {
    const { container } = await openExisting();
    // Select r1 from the Layers list
    const row = container.querySelector('[data-element-id="r1"]') as HTMLElement;
    const buttons = row.querySelectorAll('button');
    fireEvent.click(buttons[buttons.length - 1]);

    const handle = container.querySelector('.cursor-w-resize') as HTMLElement;
    const box = handle.parentElement as HTMLElement;
    fireEvent.mouseDown(handle, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 90, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 80, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 70, clientY: 100 });
    fireEvent.mouseUp(window);

    expect(box.style.left).toBe('70px');
    expect(box.style.width).toBe('230px');

    fireEvent.click(undoButton());
    expect(box.style.left).toBe('100px');
    expect(box.style.width).toBe('200px');
    expect(undoButton().disabled).toBe(true);
  });
});
