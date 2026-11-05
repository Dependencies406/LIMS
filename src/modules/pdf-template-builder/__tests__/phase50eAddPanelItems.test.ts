/**
 * phase50eAddPanelItems.test.ts
 *
 * Phase 50E Tasks 3 and 4 — the nine items the Add panel gained under
 * "Calibration Record": the Reference Standards table, and the four parts of
 * each of the two record signature blocks.
 *
 * Each signature item is an ORDINARY Image or Text element on a fixed data
 * key — no new element type, nothing for the author to wire up. The text parts
 * carry the Certificate Text item's own size and font so a signature block
 * matches the rest of the certificate's record text.
 */

import { describe, it, expect } from 'vitest';
import { ADD_PANEL_CATEGORIES, buildAddPanelPayload } from '../addPanelCatalog';
import type { PdfElement } from '../types';

const recordCategory = ADD_PANEL_CATEGORIES.find((c) => c.id === 'record')!;
const items = recordCategory.items;

function built(name: string): PdfElement {
  const item = items.find((i) => i.name === name);
  if (!item) throw new Error(`No Add panel item named "${name}"`);
  const payload = buildAddPanelPayload(item);
  if (typeof payload === 'string') throw new Error(`"${name}" built a type string, not an element`);
  const { id: _id, ...rest } = payload;
  return rest as PdfElement;
}

describe('Phase 50E — the Calibration Record category', () => {
  it('lists the nine new items after the two it already had, in the owner order', () => {
    expect(items.map((i) => i.name)).toEqual([
      'Record Table',
      'Certificate Text',
      'Reference Standards',
      'Reviewer Signature',
      'Reviewer Name',
      'Reviewer Position',
      'Reviewer Signed Date',
      'Approver Signature',
      'Approver Name',
      'Approver Position',
      'Approver Signed Date',
      'Record Chart',
    ]);
  });

  it('every new item builds an element, each with a fresh id', () => {
    const names = items.slice(2, 11).map((i) => i.name);
    expect(names).toHaveLength(9);
    for (const name of names) {
      const item = items.find((i) => i.name === name)!;
      const a = buildAddPanelPayload(item) as PdfElement;
      const b = buildAddPanelPayload(item) as PdfElement;
      expect(typeof a).toBe('object');
      expect(a.id).toBeTruthy();
      expect(a.id).not.toBe(b.id);
    }
  });
});

describe('Phase 50E — Reference Standards item', () => {
  it('builds a standards-table element with the factory defaults, static (it never splits)', () => {
    expect(built('Reference Standards')).toEqual({
      type: 'standards-table',
      x: 100,
      y: 100,
      width: 500,
      height: 112,
      fontSize: 9,
      paginationMode: 'static',
      repeatOnOverflowPages: undefined,
      overflowPriority: undefined,
    });
  });
});

describe('Phase 50E — the signature items', () => {
  it('each signature image is 120 x 40 pt on its own signature, keeping its aspect ratio', () => {
    for (const [name, key] of [
      ['Reviewer Signature', 'record.reviewerSignature'],
      ['Approver Signature', 'record.approverSignature'],
    ] as const) {
      const el = built(name) as any;
      expect(el.type).toBe('image');
      expect(el.dataSource).toEqual({ type: 'image', key });
      expect([el.width, el.height]).toEqual([120, 40]);
      expect(el.maintainAspect).toBe(true);
    }
  });

  it('name, position and signed date are text elements on their signature\'s own field', () => {
    const expected: Array<[string, string]> = [
      ['Reviewer Name', 'record.reviewerSignature.signerName'],
      ['Reviewer Position', 'record.reviewerSignature.signerPosition'],
      ['Reviewer Signed Date', 'record.reviewerSignature.signedDate'],
      ['Approver Name', 'record.approverSignature.signerName'],
      ['Approver Position', 'record.approverSignature.signerPosition'],
      ['Approver Signed Date', 'record.approverSignature.signedDate'],
    ];
    for (const [name, key] of expected) {
      const el = built(name) as any;
      expect(el.type, name).toBe('text');
      expect(el.dataSource, name).toEqual({ type: 'text', key });
      // The Certificate Text item's own size and font.
      expect([el.width, el.height, el.fontSize], name).toEqual([300, 20, 10]);
      expect(el.staticText, name).toBeUndefined();
      expect(el.certificateText, name).toBeUndefined();
    }
  });
});
