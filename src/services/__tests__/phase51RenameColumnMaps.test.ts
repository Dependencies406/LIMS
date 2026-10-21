/**
 * phase51RenameColumnMaps.test.ts
 *
 * Phase 51 Task 4 — Rename ID carries a Record Table's per-column maps
 * (`columnWidthPercents`, `columnAlign`) the same way it carries `columns`:
 * their keys move to the new column key, their values stay, and each map is
 * listed as its own change (before / after = the map's keys).
 */

import { describe, it, expect } from 'vitest';
import {
  applyRenameToPdfLayout,
  findPdfLayoutImpacts,
  resolveRename,
  type RenameableTemplate,
} from '../templateIdRename';
import type { PdfElement, PdfTemplate, RecordTableElement } from '../../modules/pdf-template-builder/types';

function renameable(): RenameableTemplate {
  return {
    sections: [
      {
        id: 'READ', label: 'Readings', order: 0,
        columns: [
          { id: 'UUCRES', label: 'UUC reading', order: 0, type: 'number' },
          { id: 'RESULT', label: 'Result', order: 1, type: 'number' },
        ],
      },
    ],
    summaryFields: [],
    reportBlocks: [],
  } as unknown as RenameableTemplate;
}

function layout(table: Partial<RecordTableElement>): PdfTemplate {
  return {
    id: 'lay1',
    name: 'Force certificate',
    pageSize: 'A4',
    elements: [{ id: 'e1', type: 'record-table', x: 0, y: 0, ...table } as PdfElement],
  } as PdfTemplate;
}

const MAPS = {
  columns: ['READ_UUCRES', 'READ_RESULT'],
  columnWidthPercents: { READ_UUCRES: 30, READ_RESULT: 70 },
  columnAlign: { READ_UUCRES: 'center' as const },
};

describe('Rename ID and the Phase 51 column maps', () => {
  it('a column rename moves its keys in columnWidthPercents and columnAlign, and lists both as changes', () => {
    const resolved = resolveRename(renameable(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    const impacts = findPdfLayoutImpacts([layout(MAPS)], resolved);
    expect(impacts).toHaveLength(1);
    expect(impacts[0].changes).toEqual([
      { elementId: 'e1', pageNumber: null, field: 'columns', before: ['READ_UUCRES', 'READ_RESULT'], after: ['READ_RES', 'READ_RESULT'] },
      { elementId: 'e1', pageNumber: null, field: 'columnWidthPercents', before: ['READ_UUCRES', 'READ_RESULT'], after: ['READ_RES', 'READ_RESULT'] },
      { elementId: 'e1', pageNumber: null, field: 'columnAlign', before: ['READ_UUCRES'], after: ['READ_RES'] },
    ]);

    const applied = applyRenameToPdfLayout(layout(MAPS), resolved).elements[0] as RecordTableElement;
    expect(applied.columnWidthPercents).toEqual({ READ_RES: 30, READ_RESULT: 70 });
    expect(applied.columnAlign).toEqual({ READ_RES: 'center' });
  });

  it('a section rename moves every key of its columns', () => {
    const resolved = resolveRename(renameable(), { kind: 'section', oldId: 'READ', newId: 'RD' });
    const applied = applyRenameToPdfLayout(layout(MAPS), resolved).elements[0] as RecordTableElement;
    expect(applied.columnWidthPercents).toEqual({ RD_UUCRES: 30, RD_RESULT: 70 });
    expect(applied.columnAlign).toEqual({ RD_UUCRES: 'center' });
  });

  it('maps move even when `columns` is absent (= every column), and `columns` stays absent', () => {
    const resolved = resolveRename(renameable(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const table = { columnWidthPercents: { READ_UUCRES: 40 }, columnAlign: { READ_UUCRES: 'right' as const } };

    expect(findPdfLayoutImpacts([layout(table)], resolved)[0].changes.map((c) => c.field)).toEqual([
      'columnWidthPercents', 'columnAlign',
    ]);
    const applied = applyRenameToPdfLayout(layout(table), resolved).elements[0] as RecordTableElement;
    expect(applied.columns).toBeUndefined();
    expect(applied.columnWidthPercents).toEqual({ READ_RES: 40 });
    expect(applied.columnAlign).toEqual({ READ_RES: 'right' });
  });

  it('a map without the renamed key is untouched and not listed', () => {
    const resolved = resolveRename(renameable(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const table = { columnWidthPercents: { READ_RESULT: 70 } };
    expect(findPdfLayoutImpacts([layout(table)], resolved)).toEqual([]);
    const original = layout(table);
    expect(applyRenameToPdfLayout(original, resolved).elements[0]).toBe(original.elements[0]);
  });
});
