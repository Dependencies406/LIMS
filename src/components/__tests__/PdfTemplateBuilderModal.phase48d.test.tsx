/** @vitest-environment jsdom */
/**
 * Phase 48D — the builder: one Add tab, readable Layers.
 * - no add buttons remain in the top toolbar (edit tools stay);
 * - the tabs are Add / Layers / Pages, Layers by default;
 * - adding from the Add tab keeps the Add tab open; a selection that is not an add still
 *   switches to Layers;
 * - Layers: double-click → type → Enter renames (saved as layerName), one undo restores,
 *   an empty rename restores the automatic name, Escape cancels, duplicate keeps the name;
 * - the Layers search filters rows, hides reordering, and the header still reads "Layers (N)".
 *
 * pdfTemplateService and AuthContext are mocked; the Properties panel is a stub.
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
  ElementPropertiesPanel: () => <div />,
}));

vi.mock('../PdfComponentScannerModal', () => ({
  PdfComponentScannerModal: () => null,
}));

import { PdfTemplateBuilderModal } from '../PdfTemplateBuilderModal';

function storedTemplate(): PdfTemplate {
  const elements = [
    { id: 'r1', type: 'rectangle', x: 100, y: 100, width: 200, height: 100 },
    { id: 't1', type: 'text', x: 100, y: 300, width: 200, height: 20, staticText: 'Calibration Certificate' },
  ] as PdfTemplate['elements'];
  return {
    id: 'tpl1',
    name: 'Saved layout',
    description: '',
    scope: 'global',
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  };
}

const undoButton = () => screen.getByTitle('Undo (Ctrl+Z)') as HTMLButtonElement;
const saveButton = () => screen.getByText('Save').closest('button') as HTMLButtonElement;
const row = (container: HTMLElement, id: string) => container.querySelector(`[data-element-id="${id}"]`) as HTMLElement | null;
const rowName = (container: HTMLElement, id: string) => {
  const buttons = row(container, id)!.querySelectorAll('button');
  return buttons[buttons.length - 1] as HTMLButtonElement;
};
const tabButton = (name: string) =>
  screen.getAllByRole('button').find((b) => b.textContent === name && b.className.includes('capitalize')) ?? null;

async function openExisting() {
  mocks.getTemplate.mockResolvedValue(storedTemplate());
  const utils = render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="tpl1" />);
  await screen.findByDisplayValue('Saved layout');
  await act(async () => {});
  return utils;
}

function rename(container: HTMLElement, id: string, value: string, key: 'Enter' | 'Escape' = 'Enter') {
  fireEvent.doubleClick(rowName(container, id));
  const input = screen.getByLabelText('Layer name') as HTMLInputElement;
  expect(document.activeElement).toBe(input);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key });
}

async function savedElements(): Promise<any[]> {
  mocks.updateTemplate.mockReset();
  mocks.updateTemplate.mockResolvedValue(undefined);
  fireEvent.click(saveButton());
  await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
  const saved = mocks.updateTemplate.mock.calls[0][1] as PdfTemplate;
  return saved.pages![0].elements;
}

beforeEach(() => {
  mocks.getTemplate.mockReset();
  mocks.createTemplate.mockReset();
  mocks.updateTemplate.mockReset();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no scrollIntoView; the builder's select effect calls it one frame later.
  // Without this, a frame that fires while this file waits (e.g. for a save) throws outside the test.
  (Element.prototype as any).scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PdfTemplateBuilderModal — Phase 48D toolbar and tabs', () => {
  it('no add buttons remain in the top toolbar; edit tools stay', async () => {
    await openExisting();
    for (const title of [
      'Add Text (T)', 'Add Line', 'Add Rectangle', 'Add Image', 'Add Equipment Table',
      'Add Documents Index Table', 'Add Documents Index', 'Add Record Table', 'Add Chart', 'Add Page Counter',
    ]) {
      expect(screen.queryByTitle(title), title).toBeNull();
    }
    expect(screen.queryByText('1/N')).toBeNull();
    expect(screen.queryByText('Graphics / Text')).toBeNull();
    expect(screen.queryByText('Data Blocks')).toBeNull();
    for (const title of ['Copy (Ctrl+C)', 'Paste (Ctrl+V)', 'Duplicate (Ctrl+D)', 'Undo (Ctrl+Z)', 'Redo (Ctrl+Y)', 'Zoom in', 'Zoom out', 'Close', 'Scan all available PDF components']) {
      expect(screen.getByTitle(title), title).toBeTruthy();
    }
    expect(saveButton()).toBeTruthy();
  });

  it('the tabs are Add / Layers / Pages, Layers open by default', async () => {
    await openExisting();
    const tabs = screen.getAllByRole('button').filter((b) => b.className.includes('capitalize')).map((b) => b.textContent);
    expect(tabs).toEqual(['Add', 'Layers', 'Pages']);
    expect(screen.queryByText('Sections')).toBeNull();
    expect(screen.getByText('Layers (2)')).toBeTruthy();
  });

  it('adding from the Add tab keeps the Add tab open; the element is added and selected once', async () => {
    render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} />);
    await act(async () => {});
    fireEvent.click(tabButton('Add')!);
    fireEvent.change(screen.getByLabelText('Search elements'), { target: { value: 'serial' } });
    fireEvent.click(screen.getByText('Serial Number (one instrument)'));
    await act(async () => {});

    // Still on the Add tab
    expect(screen.getByLabelText('Search elements')).toBeTruthy();
    expect(screen.queryByText(/^Layers \(/)).toBeNull();

    // A second add, then check Layers
    fireEvent.click(screen.getByText('Serial Number (one instrument)'));
    await act(async () => {});
    expect(screen.getByLabelText('Search elements')).toBeTruthy();
    fireEvent.click(tabButton('Layers')!);
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(screen.getAllByText('Serial Number')).toHaveLength(2);
  });

  it('a selection that is not an add still switches to Layers', async () => {
    await openExisting();
    fireEvent.click(tabButton('Add')!);
    expect(screen.getByLabelText('Search elements')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true }); // select all (not an add)
    await act(async () => {});
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(screen.queryByLabelText('Search elements')).toBeNull();
  });
});

describe('PdfTemplateBuilderModal — Phase 48D readable Layers', () => {
  it('rows show readable names: a typed text in quotes, a shape by type', async () => {
    const { container } = await openExisting();
    expect(rowName(container, 't1').textContent).toContain('"Calibration Certificate"');
    expect(rowName(container, 'r1').textContent).toContain('Rectangle');
  });

  it('double-click → "Header logo" → Enter: the row shows it and the saved element has layerName', async () => {
    const { container } = await openExisting();
    rename(container, 'r1', 'Header logo');
    expect(screen.queryByLabelText('Layer name')).toBeNull();
    expect(rowName(container, 'r1').textContent).toContain('Header logo');

    const elements = await savedElements();
    expect(elements.find((e) => e.id === 'r1')).toMatchObject({ layerName: 'Header logo' });
    // Nothing else on the element changed
    expect(elements.find((e) => e.id === 'r1')).toEqual({ ...storedTemplate().pages![0].elements[0], layerName: 'Header logo' });
    expect(elements.find((e) => e.id === 't1')).toEqual(storedTemplate().pages![0].elements[1]);
  });

  it('one undo restores the old name', async () => {
    const { container } = await openExisting();
    expect(undoButton().disabled).toBe(true);
    rename(container, 'r1', 'Header logo');
    expect(rowName(container, 'r1').textContent).toContain('Header logo');
    fireEvent.click(undoButton());
    expect(rowName(container, 'r1').textContent).toContain('Rectangle');
    expect(rowName(container, 'r1').textContent).not.toContain('Header logo');
    expect(undoButton().disabled).toBe(true);
  });

  it('an empty rename removes layerName: the automatic name comes back', async () => {
    const { container } = await openExisting();
    rename(container, 'r1', 'Header logo');
    rename(container, 'r1', '   ');
    expect(rowName(container, 'r1').textContent).toContain('Rectangle');
    const elements = await savedElements();
    expect('layerName' in elements.find((e) => e.id === 'r1')).toBe(false);
  });

  it('Escape cancels the rename', async () => {
    const { container } = await openExisting();
    rename(container, 'r1', 'Not kept', 'Escape');
    expect(screen.queryByLabelText('Layer name')).toBeNull();
    expect(rowName(container, 'r1').textContent).toContain('Rectangle');
    expect(undoButton().disabled).toBe(true);
  });

  it('blur saves the rename', async () => {
    const { container } = await openExisting();
    fireEvent.doubleClick(rowName(container, 'r1'));
    const input = screen.getByLabelText('Layer name');
    fireEvent.change(input, { target: { value: 'Blurred' } });
    fireEvent.blur(input);
    expect(rowName(container, 'r1').textContent).toContain('Blurred');
  });

  it('builder shortcuts do not fire while typing a name', async () => {
    const { container } = await openExisting();
    fireEvent.doubleClick(rowName(container, 'r1'));
    const input = screen.getByLabelText('Layer name');
    fireEvent.keyDown(input, { key: 'a', ctrlKey: true });
    fireEvent.keyDown(input, { key: 'Delete' });
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(screen.getByLabelText('Layer name')).toBeTruthy();
  });

  it('duplicate keeps layerName as-is', async () => {
    const { container } = await openExisting();
    rename(container, 'r1', 'Header logo');
    fireEvent.click(rowName(container, 'r1'));
    fireEvent.click(screen.getByTitle('Duplicate (Ctrl+D)'));
    expect(screen.getByText('Layers (3)')).toBeTruthy();
    expect(screen.getAllByText('Header logo')).toHaveLength(2);
  });

  it('the search filters rows by name, hides reordering, and keeps "Layers (N)"', async () => {
    const { container } = await openExisting();
    expect(screen.getAllByTitle('Bring forward').length).toBe(2);
    fireEvent.change(screen.getByLabelText('Search layers'), { target: { value: 'calibration' } });
    expect(row(container, 't1')).toBeTruthy();
    expect(row(container, 'r1')).toBeNull();
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(screen.queryByTitle('Bring forward')).toBeNull();
    expect(screen.queryByTitle('Send backward')).toBeNull();

    fireEvent.change(screen.getByLabelText('Search layers'), { target: { value: '' } });
    expect(row(container, 'r1')).toBeTruthy();
    expect(screen.getAllByTitle('Bring forward').length).toBe(2);
  });
});
