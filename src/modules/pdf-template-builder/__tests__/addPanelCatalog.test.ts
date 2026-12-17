/**
 * Phase 48D — the Add panel catalogue.
 * - every registered component outside "spreadsheet" is listed exactly once
 *   (the Documents Index Table, appended to every section, once in total);
 * - nothing from "spreadsheet";
 * - categories in the owner's order;
 * - every component item builds the SAME element the Sections tab built
 *   (createPdfElement(def.type, 100, 100, def.defaultProperties)), ignoring id;
 * - basic items pass the same type string the toolbar passed; the page counter
 *   matches the toolbar's "1/N" element.
 */
import { describe, it, expect } from 'vitest';
import {
  ADD_PANEL_CATEGORIES,
  buildAddPanelPayload,
  getCatalogComponent,
  CUSTOMER_FIELD_TEMPLATE,
} from '../addPanelCatalog';
import { sections } from '../components/sections';
import { createPdfElement } from '../models/PdfElement';
import type { PdfElement, PdfElementType } from '../types';

const allItems = ADD_PANEL_CATEGORIES.flatMap((c) => c.items);
const componentItems = allItems.filter((i): i is Extract<typeof i, { kind: 'component' }> => i.kind === 'component');

function withoutId(el: PdfElement) {
  const { id: _id, ...rest } = el;
  return rest;
}

describe('Add panel catalogue — coverage', () => {
  it('every non-spreadsheet registered component appears exactly once; Documents Index Table once in total', () => {
    const counts = new Map<string, number>();
    for (const item of componentItems) {
      const def = getCatalogComponent(item.sectionId, item.componentName);
      const key = def.type === 'documents-table' ? 'documents-table' : `${item.sectionId}::${item.componentName}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    let registered = 0;
    for (const section of sections) {
      if (section.id === 'spreadsheet') continue;
      for (const def of section.components) {
        registered++;
        const key = def.type === 'documents-table' ? 'documents-table' : `${section.id}::${def.name}`;
        expect(counts.get(key), `${section.id} / ${def.name}`).toBe(1);
      }
    }
    // Every catalogue component item points at a registered component (no extras)
    const nonSpreadsheetDistinct = new Set(
      sections
        .filter((s) => s.id !== 'spreadsheet')
        .flatMap((s) => s.components.map((d) => (d.type === 'documents-table' ? 'documents-table' : `${s.id}::${d.name}`)))
    );
    expect(counts.size).toBe(nonSpreadsheetDistinct.size);
    expect(componentItems.length).toBe(nonSpreadsheetDistinct.size);
    expect(registered).toBeGreaterThan(nonSpreadsheetDistinct.size); // the Documents table repeats per section
    expect(allItems.filter((i) => i.name === 'Documents Index Table')).toHaveLength(1);
  });

  it('nothing from the "spreadsheet" section is listed', () => {
    expect(componentItems.some((i) => i.sectionId === 'spreadsheet')).toBe(false);
    const spreadsheetNames = (sections.find((s) => s.id === 'spreadsheet')?.components ?? [])
      .filter((d) => d.type !== 'documents-table')
      .map((d) => d.name);
    for (const name of spreadsheetNames) {
      expect(allItems.some((i) => i.kind === 'component' && i.componentName === name && i.sectionId === 'spreadsheet')).toBe(false);
    }
    expect(ADD_PANEL_CATEGORIES.some((c) => /spreadsheet/i.test(c.name))).toBe(false);
  });

  it('categories are in the owner order', () => {
    expect(ADD_PANEL_CATEGORIES.map((c) => c.name)).toEqual([
      'Basic',
      'Company / Lab',
      'Customer',
      'Job',
      'Service',
      'Instruments',
      'Signatures & Approval',
      'Staff & Training',
      'Lab Equipment', // Phase 99B (owner approval 2026-12-15)
      'Documents',
      'Calibration Record',
      'Page & Footer',
    ]);
  });

  it('one-instrument fields end with "(one instrument)"; Equipment Table and Count do not', () => {
    const instruments = ADD_PANEL_CATEGORIES.find((c) => c.id === 'instruments')!.items.map((i) => i.name);
    expect(instruments[0]).toBe('Equipment Table');
    expect(instruments[1]).toBe('Equipment Count');
    expect(instruments.slice(2).every((n) => n.endsWith('(one instrument)'))).toBe(true);
    expect(instruments.slice(2)).toHaveLength(12);
    expect(instruments).toContain('Serial Number (one instrument)');
  });
});

describe('Add panel catalogue — same element as before', () => {
  it.each(componentItems.map((i) => [i.name, i] as const))('%s builds what the Sections tab built', (_name, item) => {
    const def = getCatalogComponent(item.sectionId, item.componentName);
    const fromSections = createPdfElement(def.type as PdfElementType, 100, 100, def.defaultProperties);
    const fromAddPanel = buildAddPanelPayload(item) as PdfElement;
    expect(typeof fromAddPanel).toBe('object');
    expect(withoutId(fromAddPanel)).toEqual(withoutId(fromSections));
  });

  it('every Documents Index Table copy in the registry builds the same element as the listed one', () => {
    const listed = withoutId(buildAddPanelPayload(componentItems.find((i) => i.name === 'Documents Index Table')!) as PdfElement);
    for (const section of sections) {
      const def = section.components.find((d) => d.type === 'documents-table')!;
      expect(withoutId(createPdfElement(def.type, 100, 100, def.defaultProperties))).toEqual(listed);
    }
  });

  it('basic items pass the same type string the toolbar used', () => {
    const basics = allItems.filter((i) => i.kind === 'basic');
    expect(basics.map((i) => [i.name, buildAddPanelPayload(i)])).toEqual([
      ['Text', 'text'],
      ['Line', 'line'],
      ['Rectangle', 'rectangle'],
      ['Image', 'image'],
      ['Equipment Table', 'equipment-table'],
      ['Record Table', 'record-table'],
    ]);
  });

  it('the page counter equals the old toolbar "1/N" element (ignoring id)', () => {
    const item = allItems.find((i) => i.kind === 'pageCounter')!;
    const el = buildAddPanelPayload(item) as PdfElement;
    expect(el.id).toMatch(/^text-\d+-[a-z0-9]+$/);
    expect(withoutId(el)).toEqual({
      type: 'text', x: 100, y: 100, width: 120, height: 20,
      fontSize: 9, align: 'center',
      dataSource: { type: 'text', key: 'page.counter' },
    });
  });

  it('customer fields are the Customer Address component with only the data source key swapped', () => {
    const def = getCatalogComponent(CUSTOMER_FIELD_TEMPLATE.sectionId, CUSTOMER_FIELD_TEMPLATE.componentName);
    const address = withoutId(createPdfElement(def.type, 100, 100, def.defaultProperties));
    for (const item of allItems.filter((i) => i.kind === 'customerField')) {
      const el = withoutId(buildAddPanelPayload(item) as PdfElement);
      expect(el).toEqual({ ...address, dataSource: { type: 'text', key: (item as any).dataSourceKey } });
    }
  });

  it('each build gives a fresh id', () => {
    const item = componentItems[0];
    const a = buildAddPanelPayload(item) as PdfElement;
    const b = buildAddPanelPayload(item) as PdfElement;
    expect(a.id).not.toBe(b.id);
  });
});
