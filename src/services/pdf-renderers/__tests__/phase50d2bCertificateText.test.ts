/**
 * phase50d2bCertificateText.test.ts
 *
 * Phase 50D2B Task 1 (gate): certificateTextFor picks the certificate sentence
 * frozen on the record at commit (Phase 50D2 `reportText`) for a Text element
 * with a `certificateText` source. One direction prints its own sentence; "all
 * directions" joins the performed ones with "; " in TEMPLATE order; a
 * direction not performed prints nothing and is not missing; a performed one
 * without the sentence is missing. The text is never rewritten.
 */

import { describe, it, expect } from 'vitest';
import { certificateTextFor } from '../certificateTextSource';

const T_TEXT = 'Tension: 2-50 kN';
const C_TEXT = 'Compression: 500-5,000 N';

const FORCE_TEMPLATE = {
  directions: [{ id: 'T', label: 'Tension' }, { id: 'C', label: 'Compression' }],
};

function directionRecord(directions: Record<string, Record<string, string> | undefined>) {
  return {
    directions: Object.fromEntries(
      Object.entries(directions).map(([id, reportText]) => [id, { rows: [], ...(reportText ? { reportText } : {}) }]),
    ),
  };
}

const ctx = (record: unknown, recordTemplate: unknown = FORCE_TEMPLATE) => ({ record, recordTemplate });

describe('certificateTextFor — template with directions (R3)', () => {
  it('one direction (T) chosen, T performed → T\'s sentence exactly', () => {
    const record = directionRecord({ T: { RANGE: T_TEXT }, C: { RANGE: C_TEXT } });
    expect(certificateTextFor({ blockId: 'RANGE', directionId: 'T' }, ctx(record))).toEqual({ text: T_TEXT, missing: false });
  });

  it('all directions, T and C performed → joined with "; " in template order (record lists C first)', () => {
    const record = directionRecord({ C: { RANGE: C_TEXT }, T: { RANGE: T_TEXT } });
    expect(Object.keys(record.directions)).toEqual(['C', 'T']);
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx(record))).toEqual({
      text: 'Tension: 2-50 kN; Compression: 500-5,000 N',
      missing: false,
    });
  });

  it('all directions, only T performed → "Tension: 2-50 kN"', () => {
    const record = directionRecord({ T: { RANGE: T_TEXT } });
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx(record))).toEqual({ text: T_TEXT, missing: false });
  });

  it('T chosen, T not performed → \'\' and NOT missing', () => {
    const record = directionRecord({ C: { RANGE: C_TEXT } });
    expect(certificateTextFor({ blockId: 'RANGE', directionId: 'T' }, ctx(record))).toEqual({ text: '', missing: false });
  });

  it('all directions, T performed but its reportText lacks the block → missing', () => {
    const record = directionRecord({ T: { OTHER: 'x' }, C: { RANGE: C_TEXT } });
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx(record))).toEqual({ text: '', missing: true });
  });

  it('all directions, T performed with no reportText at all → missing', () => {
    const record = directionRecord({ T: undefined });
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx(record))).toEqual({ text: '', missing: true });
  });

  it('T chosen, T performed but lacking the block → missing; an empty string is a sentence, not missing', () => {
    expect(certificateTextFor({ blockId: 'RANGE', directionId: 'T' }, ctx(directionRecord({ T: {} }))))
      .toEqual({ text: '', missing: true });
    expect(certificateTextFor({ blockId: 'RANGE', directionId: 'T' }, ctx(directionRecord({ T: { RANGE: '' } }))))
      .toEqual({ text: '', missing: false });
  });

  it('all directions: an empty sentence is skipped in the join, not missing', () => {
    const record = directionRecord({ T: { RANGE: '' }, C: { RANGE: C_TEXT } });
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx(record))).toEqual({ text: C_TEXT, missing: false });
  });

  it('all directions, no direction performed → \'\' and not missing', () => {
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx({ directions: {} }))).toEqual({ text: '', missing: false });
    expect(certificateTextFor({ blockId: 'RANGE' }, ctx({}))).toEqual({ text: '', missing: false });
  });
});

describe('certificateTextFor — template without directions (R4)', () => {
  const plainTemplate = { sections: [] };

  it('reads record.reportText; directionId is ignored', () => {
    const record = { reportText: { RESID: 'Residual force: 0.1 %' } };
    expect(certificateTextFor({ blockId: 'RESID' }, ctx(record, plainTemplate))).toEqual({ text: 'Residual force: 0.1 %', missing: false });
    expect(certificateTextFor({ blockId: 'RESID', directionId: 'T' }, ctx(record, plainTemplate))).toEqual({ text: 'Residual force: 0.1 %', missing: false });
    expect(certificateTextFor({ blockId: 'RESID' }, ctx(record, { directions: [] }))).toEqual({ text: 'Residual force: 0.1 %', missing: false });
  });

  it('lacking the key (or reportText) → missing', () => {
    expect(certificateTextFor({ blockId: 'RESID' }, ctx({ reportText: { OTHER: 'x' } }, plainTemplate))).toEqual({ text: '', missing: true });
    expect(certificateTextFor({ blockId: 'RESID' }, ctx({}, plainTemplate))).toEqual({ text: '', missing: true });
  });
});

describe('certificateTextFor — R1, R2 and the marker', () => {
  it('no record (a Job context) → \'\' and not missing', () => {
    const job = { jobNumber: 'J-1', customer: { name: 'X' } };
    expect(certificateTextFor({ blockId: 'RANGE' }, job)).toEqual({ text: '', missing: false });
    expect(certificateTextFor({ blockId: 'RANGE', directionId: 'T' }, job)).toEqual({ text: '', missing: false });
    expect(certificateTextFor({ blockId: '' }, job)).toEqual({ text: '', missing: false });
    expect(certificateTextFor({ blockId: 'RANGE' }, null)).toEqual({ text: '', missing: false });
    expect(certificateTextFor({ blockId: 'RANGE' }, undefined)).toEqual({ text: '', missing: false });
  });

  it('empty blockId → missing', () => {
    const record = directionRecord({ T: { RANGE: T_TEXT } });
    expect(certificateTextFor({ blockId: '' }, ctx(record))).toEqual({ text: '', missing: true });
    expect(certificateTextFor({ blockId: '', directionId: 'T' }, ctx(record))).toEqual({ text: '', missing: true });
  });

  it('a sentence containing "[unresolved: FIXED(1 / 0, 2)]" comes back unchanged', () => {
    const marked = '  Residual: [unresolved: FIXED(1 / 0, 2)] %  ';
    expect(certificateTextFor({ blockId: 'RESID', directionId: 'T' }, ctx(directionRecord({ T: { RESID: marked } })))).toEqual({ text: marked, missing: false });
    expect(certificateTextFor({ blockId: 'RESID' }, ctx(directionRecord({ T: { RESID: marked }, C: { RESID: C_TEXT } })))).toEqual({
      text: `${marked}; ${C_TEXT}`,
      missing: false,
    });
    expect(certificateTextFor({ blockId: 'RESID' }, ctx({ reportText: { RESID: marked } }, {}))).toEqual({ text: marked, missing: false });
  });
});
