/** @vitest-environment jsdom */
/**
 * Phase 48H — Layers: the top row is the element on top (owner decision D1); Chart is hidden
 * from the Add panel only (D4).
 * - rows run in reverse saved order; a group folder sits where its top-most member is, its
 *   members top-most first; the row number counts from the top;
 * - ↑ "Bring forward" moves an element one step later in saved order (drawn on top), ↓ "Send
 *   backward" one step earlier; the ends are disabled;
 * - opening and saving without reordering keeps the saved order;
 * - the Add panel has no Chart; a saved template with a chart still opens, shows it in Layers
 *   and can be copied.
 *
 * pdfTemplateService and AuthContext are mocked; the Properties panel is a stub.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
import { ADD_PANEL_CATEGORIES } from '../../modules/pdf-template-builder/addPanelCatalog';
import { AddElementPanel } from '../../modules/pdf-template-builder/components/AddElementPanel';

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

const g1 = { groupId: 'g1', groupName: 'Group 1' };

function withElements(elements: PdfTemplate['elements']): PdfTemplate {
  return {
    id: 'tpl1', name: 'Saved layout', description: '', scope: 'global', pageSize: 'A4', orientation: 'portrait',
    elements,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  };
}

/** The 48E fixture: a, b, c are "Group 1"; d and e are not grouped. Saved order a, d, b, c, e. */
const groupedTemplate = () => withElements([
  { id: 'a', type: 'rectangle', x: 100, y: 100, width: 50, height: 50, ...g1 },
  { id: 'd', type: 'rectangle', x: 100, y: 400, width: 50, height: 50 },
  { id: 'b', type: 'rectangle', x: 200, y: 100, width: 50, height: 50, ...g1 },
  { id: 'c', type: 'text', x: 300, y: 100, width: 100, height: 20, staticText: 'Gamma', ...g1 },
  { id: 'e', type: 'rectangle', x: 300, y: 400, width: 50, height: 50 },
] as PdfTemplate['elements']);

/** Three ungrouped elements, saved order x, y, z. */
const plainTemplate = () => withElements([
  { id: 'x', type: 'rectangle', x: 100, y: 100, width: 50, height: 50 },
  { id: 'y', type: 'rectangle', x: 200, y: 100, width: 50, height: 50 },
  { id: 'z', type: 'rectangle', x: 300, y: 100, width: 50, height: 50 },
] as PdfTemplate['elements']);

/** A rectangle and a chart saved before Chart left the Add panel. */
const chartTemplate = () => withElements([
  { id: 'r1', type: 'rectangle', x: 40, y: 40, width: 50, height: 50 },
  { id: 'ch1', type: 'chart', x: 100, y: 200, width: 300, height: 200, title: 'Monthly results' },
] as PdfTemplate['elements']);

const saveButton = () => screen.getByText('Save').closest('button') as HTMLButtonElement;
const row = (container: HTMLElement, id: string) => container.querySelector(`[data-element-id="${id}"]`) as HTMLElement | null;
const rowName = (container: HTMLElement, id: string) => {
  const buttons = row(container, id)!.querySelectorAll('button');
  return buttons[buttons.length - 1] as HTMLButtonElement;
};
const rowNumber = (container: HTMLElement, id: string) => row(container, id)!.children[1].textContent;
const forward = (container: HTMLElement, id: string) => row(container, id)!.querySelector('[title="Bring forward"]') as HTMLButtonElement;
const backward = (container: HTMLElement, id: string) => row(container, id)!.querySelector('[title="Send backward"]') as HTMLButtonElement;
/** Element rows top-down, as shown (folders contribute their member rows). */
const rowIds = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId);
/** Ids whose Layers row is highlighted as selected, sorted. */
const selected = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[data-element-id]')]
    .filter((r) => r.style.backgroundColor === 'rgb(27, 79, 138)')
    .map((r) => r.dataset.elementId)
    .sort();

async function open(t: PdfTemplate) {
  mocks.getTemplate.mockResolvedValue(t);
  const utils = render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="tpl1" />);
  await screen.findByDisplayValue('Saved layout');
  await act(async () => {});
  return utils;
}

async function savedElements(): Promise<any[]> {
  mocks.updateTemplate.mockReset();
  mocks.updateTemplate.mockResolvedValue(undefined);
  fireEvent.click(saveButton());
  await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
  return (mocks.updateTemplate.mock.calls[0][1] as PdfTemplate).pages![0].elements as any[];
}
const savedIds = async () => (await savedElements()).map((e) => e.id);

beforeEach(() => {
  mocks.getTemplate.mockReset();
  mocks.createTemplate.mockReset();
  mocks.updateTemplate.mockReset();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no scrollIntoView; the builder's select effect calls it one frame later
  (Element.prototype as any).scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Phase 48H — Layers: the top row is the element on top', () => {
  it('grouped fixture: rows top-down are e, folder g1 (c, b, a), d', async () => {
    const { container } = await open(groupedTemplate());
    const list = container.querySelector('[data-group-id="g1"]')!.parentElement!;
    const top = [...list.children].map((n) => (n as HTMLElement).dataset.groupId ?? (n as HTMLElement).dataset.elementId);
    expect(top).toEqual(['e', 'g1', 'd']);
    const folder = container.querySelector('div[data-group-id="g1"]') as HTMLElement;
    expect([...folder.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId)).toEqual(['c', 'b', 'a']);
    expect(rowIds(container)).toEqual(['e', 'c', 'b', 'a', 'd']);
    // Numbers are the stacking position counted from the top (length − saved index), not the row
    // position: a (saved first) is 5 and d is 4, though the folder shows a above d
    expect(['e', 'c', 'b', 'a', 'd'].map((id) => rowNumber(container, id))).toEqual(['1', '2', '3', '5', '4']);
  });

  it('grouped fixture: ↑ on b → saved order a, d, c, b, e', async () => {
    const { container } = await open(groupedTemplate());
    fireEvent.click(forward(container, 'b'));
    expect(await savedIds()).toEqual(['a', 'd', 'c', 'b', 'e']);
  });

  it('grouped fixture: ↑ on d → saved order a, b, d, c, e', async () => {
    const { container } = await open(groupedTemplate());
    fireEvent.click(forward(container, 'd'));
    expect(await savedIds()).toEqual(['a', 'b', 'd', 'c', 'e']);
  });

  it('grouped fixture: the folder row still has no arrows', async () => {
    const { container } = await open(groupedTemplate());
    const folder = container.querySelector('div[data-group-id="g1"]') as HTMLElement;
    expect(folder.firstElementChild!.querySelector('[title="Bring forward"]')).toBeNull();
    expect(folder.firstElementChild!.querySelector('[title="Send backward"]')).toBeNull();
    expect(screen.getAllByTitle('Bring forward')).toHaveLength(5);
  });

  it('plain x, y, z: rows z, y, x numbered 1, 2, 3', async () => {
    const { container } = await open(plainTemplate());
    expect(rowIds(container)).toEqual(['z', 'y', 'x']);
    expect(['z', 'y', 'x'].map((id) => rowNumber(container, id))).toEqual(['1', '2', '3']);
  });

  it('plain x, y, z: ↑ disabled on z, ↓ disabled on x; the others enabled', async () => {
    const { container } = await open(plainTemplate());
    expect(forward(container, 'z').disabled).toBe(true);
    expect(backward(container, 'z').disabled).toBe(false);
    expect(forward(container, 'y').disabled).toBe(false);
    expect(backward(container, 'y').disabled).toBe(false);
    expect(forward(container, 'x').disabled).toBe(false);
    expect(backward(container, 'x').disabled).toBe(true);
  });

  it('plain x, y, z: ↑ on x → saved order y, x, z, and its row moves up the list', async () => {
    const { container } = await open(plainTemplate());
    fireEvent.click(forward(container, 'x'));
    expect(rowIds(container)).toEqual(['z', 'x', 'y']);
    expect(await savedIds()).toEqual(['y', 'x', 'z']);
  });

  it('plain x, y, z: ↓ on z → saved order x, z, y, and its row moves down the list', async () => {
    const { container } = await open(plainTemplate());
    fireEvent.click(backward(container, 'z'));
    expect(rowIds(container)).toEqual(['y', 'z', 'x']);
    expect(await savedIds()).toEqual(['x', 'z', 'y']);
  });

  it('shift-click range select picks the same elements as before (x to z → all three)', async () => {
    const { container } = await open(plainTemplate());
    fireEvent.click(rowName(container, 'x'));
    fireEvent.click(rowName(container, 'z'), { shiftKey: true });
    expect(selected(container)).toEqual(['x', 'y', 'z']);
    fireEvent.click(rowName(container, 'y'));
    fireEvent.click(rowName(container, 'x'), { shiftKey: true });
    expect(selected(container)).toEqual(['x', 'y']);
  });

  it('a filter still hides the arrows', async () => {
    const { container } = await open(plainTemplate());
    fireEvent.change(screen.getByLabelText('Search layers'), { target: { value: 'rect' } });
    expect(row(container, 'x')).toBeTruthy();
    expect(screen.queryAllByTitle('Bring forward')).toHaveLength(0);
    expect(screen.queryAllByTitle('Send backward')).toHaveLength(0);
  });

  it('opening and saving without reordering keeps the saved order', async () => {
    await open(groupedTemplate());
    expect(await savedIds()).toEqual(['a', 'd', 'b', 'c', 'e']);
    cleanup();
    await open(plainTemplate());
    expect(await savedIds()).toEqual(['x', 'y', 'z']);
  });
});

describe('Phase 48H — Chart hidden from the Add panel only', () => {
  it('no basic Chart item; the only "chart" item is Record Chart (Phase 66A); searching "chart" finds only it', () => {
    const all = ADD_PANEL_CATEGORIES.flatMap((c) => c.items);
    expect(all.some((i) => i.kind === 'basic' && i.type === 'chart')).toBe(false);
    expect(all.some((i) => i.name === 'Chart')).toBe(false);
    const chartItems = ADD_PANEL_CATEGORIES.flatMap((c) =>
      c.items.filter((i) => i.name.toLowerCase().includes('chart')).map((i) => ({ category: c.id, kind: i.kind, name: i.name })));
    expect(chartItems).toEqual([{ category: 'record', kind: 'recordChart', name: 'Record Chart' }]);

    const { container } = render(<AddElementPanel onAdd={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Search elements'), { target: { value: 'chart' } });
    expect(Array.from(container.querySelectorAll('[data-category-id]')).map((b) => b.getAttribute('data-category-id'))).toEqual(['record']);
    expect(screen.getByTitle('Add Record Chart')).toBeTruthy();
    expect(screen.queryByTitle('Add Chart')).toBeNull();
  });

  it('a saved template with a chart opens, shows the chart in Layers, and saves it unchanged', async () => {
    const { container } = await open(chartTemplate());
    expect(row(container, 'ch1')).toBeTruthy();
    expect(rowIds(container)).toEqual(['ch1', 'r1']);
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(await savedElements()).toEqual(chartTemplate().pages![0].elements);
  });

  it('a saved chart can still be copied (duplicate)', async () => {
    const { container } = await open(chartTemplate());
    fireEvent.click(rowName(container, 'ch1'));
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });
    const elements = await savedElements();
    const charts = elements.filter((e) => e.type === 'chart');
    expect(charts).toHaveLength(2);
    expect(charts[1].id).not.toBe('ch1');
    expect(charts[1].title).toBe('Monthly results');
  });
});
