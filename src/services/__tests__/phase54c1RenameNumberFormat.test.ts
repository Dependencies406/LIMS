/**
 * phase54c1RenameNumberFormat.test.ts
 *
 * Phase 54C1 Task 5.3 — Rename ID carries a Record Table's
 * `columnNumberFormat` keys the way Phase 51 carries `columnAlign`: the key
 * moves to the new column key, the entry stays, and the map is listed as its
 * own change. Setup follows phase51RenameColumnMaps.test.ts.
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
    name: 'Force data record',
    pageSize: 'A4',
    elements: [{ id: 'e1', type: 'record-table', x: 0, y: 0, ...table } as PdfElement],
  } as PdfTemplate;
}

const TABLE = {
  columnAlign: { READ_UUCRES: 'center' as const },
  columnNumberFormat: { READ_UUCRES: { decimals: 5 }, READ_RESULT: { decimals: 2, scientific: true } },
};

describe('Rename ID and columnNumberFormat (Phase 54C1)', () => {
  it('a column rename moves its key like columnAlign, and lists the map as a change', () => {
    const resolved = resolveRename(renameable(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    expect(findPdfLayoutImpacts([layout(TABLE)], resolved)[0].changes).toEqual([
      { elementId: 'e1', pageNumber: null, field: 'columnAlign', before: ['READ_UUCRES'], after: ['READ_RES'] },
      { elementId: 'e1', pageNumber: null, field: 'columnNumberFormat', before: ['READ_UUCRES', 'READ_RESULT'], after: ['READ_RES', 'READ_RESULT'] },
    ]);

    const applied = applyRenameToPdfLayout(layout(TABLE), resolved).elements[0] as RecordTableElement;
    expect(applied.columnAlign).toEqual({ READ_RES: 'center' });
    expect(applied.columnNumberFormat).toEqual({ READ_RES: { decimals: 5 }, READ_RESULT: { decimals: 2, scientific: true } });
  });

  it('a section rename moves every key', () => {
    const resolved = resolveRename(renameable(), { kind: 'section', oldId: 'READ', newId: 'RD' });
    const applied = applyRenameToPdfLayout(layout(TABLE), resolved).elements[0] as RecordTableElement;
    expect(applied.columnNumberFormat).toEqual({ RD_UUCRES: { decimals: 5 }, RD_RESULT: { decimals: 2, scientific: true } });
  });

  it('a map without the renamed key is untouched and not listed', () => {
    const resolved = resolveRename(renameable(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const original = layout({ columnNumberFormat: { READ_RESULT: { decimals: 2 } } });
    expect(findPdfLayoutImpacts([original], resolved)).toEqual([]);
    expect(applyRenameToPdfLayout(original, resolved).elements[0]).toBe(original.elements[0]);
  });
});
