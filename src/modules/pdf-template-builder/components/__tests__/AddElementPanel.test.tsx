/** @vitest-environment jsdom */
/**
 * Phase 48D — the Add panel.
 * - categories start collapsed; search "serial" shows Serial Number (one instrument) and
 *   hides unrelated categories;
 * - clicking an item calls onAdd once;
 * - for EVERY catalogue component item, the element the panel passes deep-equals what the
 *   Sections tab built: createPdfElement(def.type, 100, 100, def.defaultProperties), ignoring id;
 * - basic items pass the toolbar's type string.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { AddElementPanel } from '../AddElementPanel';
import { ADD_PANEL_CATEGORIES, getCatalogComponent } from '../../addPanelCatalog';
import { createPdfElement } from '../../models/PdfElement';
import type { PdfElement } from '../../types';

afterEach(cleanup);

const withoutId = (el: PdfElement) => {
  const { id: _id, ...rest } = el;
  return rest;
};

function expandAll(container: HTMLElement) {
  for (const category of ADD_PANEL_CATEGORIES) {
    const block = container.querySelector(`[data-category-id="${category.id}"]`) as HTMLElement;
    fireEvent.click(within(block).getByText(category.name));
  }
}

describe('AddElementPanel', () => {
  it('all categories start collapsed, in the catalogue order', () => {
    const { container } = render(<AddElementPanel onAdd={vi.fn()} />);
    const blocks = Array.from(container.querySelectorAll('[data-category-id]'));
    expect(blocks.map((b) => b.getAttribute('data-category-id'))).toEqual(ADD_PANEL_CATEGORIES.map((c) => c.id));
    expect(screen.queryByText('Text')).toBeNull();
    expect(screen.queryByText('Company Logo')).toBeNull();
  });

  it('typing "serial" shows Serial Number (one instrument) and hides unrelated categories', () => {
    const { container } = render(<AddElementPanel onAdd={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Search elements'), { target: { value: 'serial' } });
    expect(screen.getByText('Serial Number (one instrument)')).toBeTruthy();
    const shown = Array.from(container.querySelectorAll('[data-category-id]')).map((b) => b.getAttribute('data-category-id'));
    // Phase 99B (owner approval 2026-12-15): "Serial Number (lab equipment)" matches too.
    expect(shown).toEqual(['instruments', 'lab-equipment']);
    expect(screen.queryByText('Basic')).toBeNull();
    expect(screen.queryByText('Company / Lab')).toBeNull();
    expect(screen.queryByText('Equipment Name (one instrument)')).toBeNull();
  });

  it('search is case-insensitive; clearing it collapses the categories again', () => {
    render(<AddElementPanel onAdd={vi.fn()} />);
    const box = screen.getByLabelText('Search elements');
    fireEvent.change(box, { target: { value: 'SERIAL' } });
    expect(screen.getByText('Serial Number (one instrument)')).toBeTruthy();
    fireEvent.change(box, { target: { value: '' } });
    expect(screen.queryByText('Serial Number (one instrument)')).toBeNull();
    expect(screen.getByText('Instruments')).toBeTruthy();
  });

  it('clicking an item calls onAdd once', () => {
    const onAdd = vi.fn();
    render(<AddElementPanel onAdd={onAdd} />);
    fireEvent.change(screen.getByLabelText('Search elements'), { target: { value: 'serial' } });
    fireEvent.click(screen.getByText('Serial Number (one instrument)'));
    expect(onAdd).toHaveBeenCalledTimes(1);
    const def = getCatalogComponent('equipment', 'Serial Number');
    expect(withoutId(onAdd.mock.calls[0][0])).toEqual(withoutId(createPdfElement(def.type, 100, 100, def.defaultProperties)));
  });

  it('every component item: the element passed to onAdd equals what the Sections tab built (ignoring id)', () => {
    const onAdd = vi.fn();
    const { container } = render(<AddElementPanel onAdd={onAdd} />);
    expandAll(container);
    let checked = 0;
    for (const category of ADD_PANEL_CATEGORIES) {
      const block = container.querySelector(`[data-category-id="${category.id}"]`) as HTMLElement;
      for (const item of category.items) {
        if (item.kind !== 'component') continue;
        onAdd.mockClear();
        fireEvent.click(within(block).getByTitle(`Add ${item.name}`));
        expect(onAdd).toHaveBeenCalledTimes(1);
        const def = getCatalogComponent(item.sectionId, item.componentName);
        const expected = createPdfElement(def.type, 100, 100, def.defaultProperties);
        expect(withoutId(onAdd.mock.calls[0][0]), item.name).toEqual(withoutId(expected));
        checked++;
      }
    }
    // Phase 99B (owner approval 2026-12-15): 65 -> 97 (+32 Lab Equipment items).
    expect(checked).toBe(97);
  });

  it('basic items pass the toolbar type string', () => {
    const onAdd = vi.fn();
    const { container } = render(<AddElementPanel onAdd={onAdd} />);
    expandAll(container);
    const expected: Array<[string, string]> = [
      ['Text', 'text'], ['Line', 'line'], ['Rectangle', 'rectangle'], ['Image', 'image'],
      ['Equipment Table', 'equipment-table'], ['Record Table', 'record-table'],
    ];
    for (const [name, type] of expected) {
      onAdd.mockClear();
      fireEvent.click(screen.getByTitle(`Add ${name}`));
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect(onAdd).toHaveBeenCalledWith(type);
    }
  });
});
