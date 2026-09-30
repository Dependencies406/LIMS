import { describe, it, expect } from 'vitest';
import {
  applyRenameToPdfLayout,
  findPdfLayoutImpacts,
  planTemplateRename,
  renameIdentifierInExpression,
  renameIdentifiersInExpression,
  resolveRename,
  validateRename,
  TEMPLATE_ID_PATTERN,
  type RenameableTemplate,
} from '../templateIdRename';
import { RESERVED_SECTION_IDS, verifyTemplate } from '../recorderTemplateValidation';
import type { RecorderTemplate } from '../../types';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';

/** Wraps the renameable subset back into a whole template, so Verify can run on it. */
function fullTemplate(parts: RenameableTemplate): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'UTM Calibration',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 5,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['UTM'], separator: '-', includeYear: true, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: parts.sections,
    summaryFields: parts.summaryFields,
    reportBlocks: parts.reportBlocks,
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

// ─── Task 1: the splice ───────────────────────────────────────────────────

describe('renameIdentifierInExpression', () => {
  it('renames a name inside a realistic multi-term expression', () => {
    const source = 'ROUND((READ_UUCRES - READ_NOM) / READ_NOM * 100, 2) + READ_UUCRES';
    const result = renameIdentifierInExpression(source, 'READ_UUCRES', 'READ_RES');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(2);
    expect(result.text).toBe('ROUND((READ_RES - READ_NOM) / READ_NOM * 100, 2) + READ_RES');
  });

  // THE test that matters most: `READ_RES` is a substring of `READ_RESULT`,
  // so a find-and-replace rename would corrupt the second name while leaving
  // a formula that still parses and still computes — just wrongly.
  it('renaming READ_RES leaves READ_RESULT untouched', () => {
    const source = 'READ_RES + READ_RESULT + READ_RES * READ_RESULT';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(2);
    expect(result.text).toBe('READ_X + READ_RESULT + READ_X * READ_RESULT');
    expect(result.text).toContain('READ_RESULT');
  });

  it('renaming READ_RESULT does not touch READ_RES', () => {
    const source = 'READ_RES + READ_RESULT + READ_RES * READ_RESULT';
    const result = renameIdentifierInExpression(source, 'READ_RESULT', 'READ_Y');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(2);
    expect(result.text).toBe('READ_RES + READ_Y + READ_RES * READ_Y');
  });

  it('does not rename a name that only appears inside a quoted string', () => {
    const source = '"READ_RES is high" if READ_RES > 5 else "READ_RES is low"';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(1);
    expect(result.text).toBe('"READ_RES is high" if READ_X > 5 else "READ_RES is low"');
  });

  it('returns the input byte-identical when the name does not occur', () => {
    const source = '   CAL_IND  -  CAL_NOM   ';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(0);
    expect(result.text === source).toBe(true);
  });

  it('preserves spacing and line breaks around a renamed name exactly', () => {
    const source = 'def drift(a, b):\n    return   (a - b)\n\n';
    const result = renameIdentifierInExpression(source, 'a', 'alpha');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(2);
    expect(result.text).toBe('def drift(alpha, b):\n    return   (alpha - b)\n\n');
  });

  it('preserves CRLF line endings and maps positions through them', () => {
    const source = 'READ_RES\r\n  + READ_RES\r\n';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(2);
    expect(result.text).toBe('READ_X\r\n  + READ_X\r\n');
  });

  it('preserves a trailing comment', () => {
    const source = 'READ_RES * 2  # READ_RES is the raw reading';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(1);
    expect(result.text).toBe('READ_X * 2  # READ_RES is the raw reading');
  });

  it.each([
    ['an unsupported operator', 'READ_RES % 2'],
    ['an integer-division operator', 'READ_RES // 2'],
    ['an unexpected character', 'READ_RES @ 2'],
    ['an unterminated string', 'READ_RES + "oops'],
  ])('reports that it could not rewrite %s, without throwing', (_label, source) => {
    let result!: ReturnType<typeof renameIdentifierInExpression>;
    expect(() => {
      result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');
    }).not.toThrow();

    expect(result.error).toBeTruthy();
    expect(result.replacements).toBe(0);
    expect(result.text === source).toBe(true);
  });

  // A half-typed draft formula tokenizes even though it does not parse.
  // Following the rename into it is strictly safer than leaving a dead name
  // behind: token boundaries — not parseability — are what make the splice
  // correct, and the author's draft comes back exactly as they left it apart
  // from the name they asked to change.
  it('follows the rename into a half-typed formula that tokenizes but does not parse', () => {
    const source = 'READ_RES * ';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'READ_X');

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(1);
    expect(result.text).toBe('READ_X * ');
  });

  it('refuses a new name that is not a legal identifier, leaving the source alone', () => {
    const source = 'READ_RES + 1';
    const result = renameIdentifierInExpression(source, 'READ_RES', '1BAD');

    expect(result.error).toBeTruthy();
    expect(result.text === source).toBe(true);
  });

  it('refuses a new name that is a reserved word of the formula language', () => {
    const source = 'READ_RES + 1';
    const result = renameIdentifierInExpression(source, 'READ_RES', 'if');

    expect(result.error).toBeTruthy();
    expect(result.text === source).toBe(true);
  });

  it('leaves an empty expression byte-identical', () => {
    const result = renameIdentifierInExpression('', 'READ_RES', 'READ_X');
    expect(result.error).toBeUndefined();
    expect(result.text).toBe('');
    expect(result.replacements).toBe(0);
  });
});

describe('renameIdentifiersInExpression', () => {
  // A section rename changes every column key in that section at once. Doing
  // them one after another could chain A -> B -> C; one simultaneous pass
  // cannot, because every occurrence is decided against the ORIGINAL token.
  it('applies several renames simultaneously and never chains one into another', () => {
    const source = 'READ_A + READ_B';
    const result = renameIdentifiersInExpression(
      source,
      new Map([['READ_A', 'READ_B'], ['READ_B', 'READ_C']]),
    );

    expect(result.error).toBeUndefined();
    expect(result.replacements).toBe(2);
    expect(result.text).toBe('READ_B + READ_C');
  });

  it('returns the input byte-identical for an empty rename set', () => {
    const source = 'READ_RES + 1';
    const result = renameIdentifiersInExpression(source, new Map());
    expect(result.text === source).toBe(true);
    expect(result.replacements).toBe(0);
  });
});

// ─── Task 2: finding every reference ──────────────────────────────────────

/**
 * The "Done when" template of the Phase 39 prompt: `READ_UUCRES` is used by a
 * column formula, a summary formula, a report block formula and a unit
 * "same as" link — plus, beyond the prompt's list, a text-block placeholder.
 * `READ_RESULT` is present throughout so every template-level walk is also a
 * substring-safety test.
 */
function fixture(): RenameableTemplate {
  return {
    sections: [
      {
        id: 'READ',
        label: 'Readings',
        order: 0,
        columns: [
          { id: 'UUCRES', label: 'UUC reading', order: 0, type: 'number', unitMode: 'selectable', unitChoices: ['N', 'kN'] },
          { id: 'RESULT', label: 'Result', order: 1, type: 'number' },
          { id: 'R2', label: 'Reading 2', order: 2, type: 'number', unitMode: 'sameAs', unitSourceColumn: 'READ_UUCRES' },
          { id: 'ERR', label: 'Error', order: 3, type: 'formula', expression: 'READ_UUCRES - READ_RESULT' },
        ],
      },
      {
        id: 'CAL',
        label: 'Calibration',
        order: 1,
        columns: [
          { id: 'DEV', label: 'Deviation', order: 0, type: 'formula', expression: 'ROUND(READ_UUCRES / READ_RESULT, 3)' },
        ],
      },
    ],
    summaryFields: [
      { id: 'MAXDEV', label: 'Max deviation', type: 'number', expression: 'col_max(READ_UUCRES)' },
      { id: 'UNTOUCHED', label: 'Untouched', type: 'number', expression: 'col_max(READ_RESULT)' },
    ],
    reportBlocks: [
      {
        id: 'BUD',
        label: 'Uncertainty budget',
        order: 0,
        kind: 'table',
        defaultRowCount: 3,
        columns: [
          { id: 'SRC', label: 'Source', order: 0, type: 'text' },
          { id: 'VAL', label: 'Value', order: 1, type: 'formula', expression: 'col_mean(READ_UUCRES) * BUD_SRC' },
        ],
      },
      {
        id: 'NOTE',
        label: 'Statement',
        order: 1,
        kind: 'text',
        defaultRowCount: 0,
        columns: [],
        text: 'Peak { col_mean(READ_UUCRES) } vs {col_max(READ_RESULT)}; see {SUMMARY_MAXDEV}.',
      },
    ],
  };
}

function nonIdChanges(plan: ReturnType<typeof planTemplateRename>) {
  return plan.changes.filter((c) => c.site !== 'id');
}

describe('planTemplateRename', () => {
  it('finds every reference to a renamed column, and no others', () => {
    const plan = planTemplateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    expect(nonIdChanges(plan).map((c) => c.site).sort()).toEqual([
      'block-column-expression',
      'block-text',
      'column-expression',
      'column-expression',
      'summary-expression',
      'unit-source',
    ]);

    expect(plan.sections[0].columns[3].expression).toBe('READ_RES - READ_RESULT');
    expect(plan.sections[1].columns[0].expression).toBe('ROUND(READ_RES / READ_RESULT, 3)');
    expect(plan.summaryFields[0].expression).toBe('col_max(READ_RES)');
    expect(plan.summaryFields[1].expression).toBe('col_max(READ_RESULT)');
    expect(plan.reportBlocks![0].columns[1].expression).toBe('col_mean(READ_RES) * BUD_SRC');
    expect(plan.sections[0].columns[2].unitSourceColumn).toBe('READ_RES');
    expect(plan.sections[0].columns[0].id).toBe('RES');
  });

  // The template-level form of the test that matters most.
  it('leaves READ_RESULT alone when READ_UUCRES is renamed to READ_RES', () => {
    const plan = planTemplateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    expect(plan.sections[0].columns[1].id).toBe('RESULT');
    expect(plan.sections[0].columns[3].expression).toContain('READ_RESULT');
    expect(plan.sections[1].columns[0].expression).toContain('READ_RESULT');
    expect(plan.reportBlocks![1].text).toContain('{col_max(READ_RESULT)}');
  });

  it('rewrites a text-block placeholder, preserving the prose and the spacing inside the braces', () => {
    const plan = planTemplateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    expect(plan.reportBlocks![1].text).toBe(
      'Peak { col_mean(READ_RES) } vs {col_max(READ_RESULT)}; see {SUMMARY_MAXDEV}.',
    );
  });

  it('renames every column key of a section at once', () => {
    const plan = planTemplateRename(fixture(), { kind: 'section', oldId: 'READ', newId: 'RD' });

    expect(plan.resolved.variableRenames.size).toBe(4);
    expect(plan.resolved.sectionIdRename).toEqual({ before: 'READ', after: 'RD' });
    expect(plan.sections[0].id).toBe('RD');
    expect(plan.sections[0].columns[3].expression).toBe('RD_UUCRES - RD_RESULT');
    expect(plan.sections[1].columns[0].expression).toBe('ROUND(RD_UUCRES / RD_RESULT, 3)');
    expect(plan.summaryFields[0].expression).toBe('col_max(RD_UUCRES)');
    expect(plan.summaryFields[1].expression).toBe('col_max(RD_RESULT)');
    expect(plan.sections[0].columns[2].unitSourceColumn).toBe('RD_UUCRES');
    expect(plan.reportBlocks![1].text).toBe(
      'Peak { col_mean(RD_UUCRES) } vs {col_max(RD_RESULT)}; see {SUMMARY_MAXDEV}.',
    );
    // Every consequential key change is listed for the owner to read.
    expect(plan.changes.filter((c) => c.where === 'Column key changed by this rename')).toHaveLength(4);
  });

  it('renames a summary field and follows it into a text block', () => {
    const plan = planTemplateRename(fixture(), { kind: 'summaryField', oldId: 'MAXDEV', newId: 'PEAK' });

    expect(plan.summaryFields[0].id).toBe('PEAK');
    expect(plan.reportBlocks![1].text).toContain('{SUMMARY_PEAK}');
    expect(plan.sections[0].columns[3].expression).toBe('READ_UUCRES - READ_RESULT');
  });

  it('renames a report block column and rewrites the block formula that uses it', () => {
    const plan = planTemplateRename(fixture(), { kind: 'reportBlockColumn', parentId: 'BUD', oldId: 'SRC', newId: 'CONTRIB' });

    expect(plan.reportBlocks![0].columns[0].id).toBe('CONTRIB');
    expect(plan.reportBlocks![0].columns[1].expression).toBe('col_mean(READ_UUCRES) * BUD_CONTRIB');
  });

  it('renames a report block, changing every one of its column keys', () => {
    const plan = planTemplateRename(fixture(), { kind: 'reportBlock', oldId: 'BUD', newId: 'UNC' });

    expect(plan.reportBlocks![0].id).toBe('UNC');
    expect(plan.reportBlocks![0].columns[1].expression).toBe('col_mean(READ_UUCRES) * UNC_SRC');
  });

  it('reports no references at all when nothing uses the renamed ID', () => {
    const plan = planTemplateRename(fixture(), { kind: 'column', parentId: 'CAL', oldId: 'DEV', newId: 'DIFF' });

    expect(nonIdChanges(plan)).toEqual([]);
    expect(plan.changes.every((c) => c.error === undefined)).toBe(true);
    expect(plan.sections[1].columns[0].id).toBe('DIFF');
  });

  it('leaves the whole template object graph alone for an unrelated rename', () => {
    const template = fixture();
    const plan = planTemplateRename(template, { kind: 'column', parentId: 'CAL', oldId: 'DEV', newId: 'DIFF' });

    expect(plan.sections[0]).toBe(template.sections[0]);
    expect(plan.summaryFields[0]).toBe(template.summaryFields[0]);
    expect(plan.reportBlocks![1]).toBe(template.reportBlocks![1]);
  });

  it('preserves an absent reportBlocks as absent', () => {
    const template: RenameableTemplate = { sections: [], summaryFields: [] };
    const plan = planTemplateRename(template, { kind: 'section', oldId: 'READ', newId: 'RD' });
    expect(plan.reportBlocks).toBeUndefined();
  });

  it('reports a draft formula it could not follow into, without blocking the rename', () => {
    const template = fixture();
    template.sections[1].columns[0] = {
      ...template.sections[1].columns[0],
      expression: 'READ_UUCRES % 2',
    };
    const plan = planTemplateRename(template, { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    const failed = plan.changes.filter((c) => c.error);
    expect(failed).toHaveLength(1);
    expect(failed[0].before).toBe('READ_UUCRES % 2');
    expect(failed[0].after).toBe('READ_UUCRES % 2');
    // Everything else still moved.
    expect(plan.summaryFields[0].expression).toBe('col_max(READ_RES)');
  });

  it('stays silent about a broken draft formula that does not mention the renamed name', () => {
    const template = fixture();
    template.sections[1].columns[0] = {
      ...template.sections[1].columns[0],
      expression: 'CAL_OTHER % 2',
    };
    const plan = planTemplateRename(template, { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });

    expect(plan.changes.filter((c) => c.error)).toEqual([]);
  });

  // The rename must never be the thing that makes a template unpublishable.
  it('leaves the template verifying cleanly after a rename', () => {
    const before = fullTemplate(fixture());
    expect(verifyTemplate(before)).toEqual([]);

    const plan = planTemplateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const after = fullTemplate(plan);
    expect(verifyTemplate(after)).toEqual([]);
  });

  it('leaves the template verifying cleanly after a section rename', () => {
    const plan = planTemplateRename(fixture(), { kind: 'section', oldId: 'READ', newId: 'RD' });
    expect(verifyTemplate(fullTemplate(plan))).toEqual([]);
  });
});

// ─── Task 2: certificate layouts ──────────────────────────────────────────

function layoutFixture(): PdfTemplate {
  return {
    id: 'lay1',
    name: 'UTM certificate',
    pageSize: 'A4',
    elements: [
      {
        id: 'e1', type: 'record-table', x: 0, y: 0,
        sections: ['READ', 'CAL'],
        columns: ['READ_UUCRES', 'READ_RESULT', 'CAL_DEV'],
      } as PdfElement,
      { id: 'e2', type: 'text', x: 0, y: 0, staticText: 'READ_UUCRES' } as PdfElement,
      // No `columns`/`sections` at all: `undefined` means "every column", and
      // must stay `undefined` (Phase 29).
      { id: 'e4', type: 'record-table', x: 0, y: 0 } as PdfElement,
    ],
    pages: [
      {
        id: 'p2',
        pageNumber: 2,
        pageSize: 'A4',
        elements: [{ id: 'e3', type: 'record-table', x: 0, y: 0, columns: ['READ_UUCRES'] } as PdfElement],
      },
    ],
  };
}

describe('findPdfLayoutImpacts', () => {
  it('finds a column key on a top-level element and on a page element', () => {
    const resolved = resolveRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const impacts = findPdfLayoutImpacts([layoutFixture()], resolved);

    expect(impacts).toHaveLength(1);
    expect(impacts[0].layoutName).toBe('UTM certificate');
    expect(impacts[0].changes).toEqual([
      {
        elementId: 'e1', pageNumber: null, field: 'columns',
        before: ['READ_UUCRES', 'READ_RESULT', 'CAL_DEV'],
        after: ['READ_RES', 'READ_RESULT', 'CAL_DEV'],
      },
      { elementId: 'e3', pageNumber: 2, field: 'columns', before: ['READ_UUCRES'], after: ['READ_RES'] },
    ]);
  });

  it('finds both the sections list and the columns list for a section rename', () => {
    const resolved = resolveRename(fixture(), { kind: 'section', oldId: 'READ', newId: 'RD' });
    const impacts = findPdfLayoutImpacts([layoutFixture()], resolved);

    expect(impacts[0].changes.map((c) => `${c.elementId}:${c.field}`)).toEqual([
      'e1:sections', 'e1:columns', 'e3:columns',
    ]);
    expect(impacts[0].changes[0].after).toEqual(['RD', 'CAL']);
  });

  it('reports nothing for a rename no layout prints', () => {
    const resolved = resolveRename(fixture(), { kind: 'summaryField', oldId: 'MAXDEV', newId: 'PEAK' });
    expect(findPdfLayoutImpacts([layoutFixture()], resolved)).toEqual([]);
  });

  it('does not touch a non-record-table element, or a record-table with no explicit lists', () => {
    const resolved = resolveRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const applied = applyRenameToPdfLayout(layoutFixture(), resolved);

    expect((applied.elements[1] as any).staticText).toBe('READ_UUCRES');
    expect((applied.elements[2] as any).columns).toBeUndefined();
    expect((applied.elements[2] as any).sections).toBeUndefined();
  });

  it('applies the rename to both the top-level elements and the page elements', () => {
    const resolved = resolveRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    const applied = applyRenameToPdfLayout(layoutFixture(), resolved);

    expect((applied.elements[0] as any).columns).toEqual(['READ_RES', 'READ_RESULT', 'CAL_DEV']);
    expect((applied.pages![0].elements[0] as any).columns).toEqual(['READ_RES']);
  });

  it('omits pages entirely for a layout that has none', () => {
    const layout = layoutFixture();
    delete layout.pages;
    const resolved = resolveRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' });
    expect('pages' in applyRenameToPdfLayout(layout, resolved)).toBe(false);
  });
});

// ─── Task 3: is this new name allowed? ────────────────────────────────────

describe('validateRename', () => {
  it('accepts a fresh, legal ID', () => {
    expect(validateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'RES' })).toEqual({ ok: true });
  });

  it.each([
    ['an empty name', ''],
    ['a lowercase name', 'res'],
    ['a name starting with a digit', '1RES'],
    ['a name with an underscore', 'RE_S'],
  ])('refuses %s', (_label, newId) => {
    const result = validateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId });
    expect(result.ok).toBe(false);
    expect(result.message).toBeTruthy();
  });

  it('refuses the name it already has', () => {
    expect(validateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'UUCRES' }).ok).toBe(false);
  });

  it('refuses a column name already used in the same section, but allows it in another', () => {
    expect(validateRename(fixture(), { kind: 'column', parentId: 'READ', oldId: 'UUCRES', newId: 'ERR' }).ok).toBe(false);
    expect(validateRename(fixture(), { kind: 'column', parentId: 'CAL', oldId: 'DEV', newId: 'ERR' }).ok).toBe(true);
  });

  it.each(RESERVED_SECTION_IDS)('refuses the reserved section id %s', (reserved) => {
    expect(validateRename(fixture(), { kind: 'section', oldId: 'READ', newId: reserved }).ok).toBe(false);
    expect(validateRename(fixture(), { kind: 'reportBlock', oldId: 'BUD', newId: reserved }).ok).toBe(false);
  });

  it('refuses a section id already used by another section or by a report block', () => {
    expect(validateRename(fixture(), { kind: 'section', oldId: 'READ', newId: 'CAL' }).ok).toBe(false);
    expect(validateRename(fixture(), { kind: 'section', oldId: 'READ', newId: 'BUD' }).ok).toBe(false);
    expect(validateRename(fixture(), { kind: 'reportBlock', oldId: 'BUD', newId: 'READ' }).ok).toBe(false);
    expect(validateRename(fixture(), { kind: 'reportBlock', oldId: 'BUD', newId: 'NOTE' }).ok).toBe(false);
  });

  it('refuses a duplicate summary field id and a duplicate block column id', () => {
    expect(validateRename(fixture(), { kind: 'summaryField', oldId: 'MAXDEV', newId: 'UNTOUCHED' }).ok).toBe(false);
    expect(validateRename(fixture(), { kind: 'reportBlockColumn', parentId: 'BUD', oldId: 'SRC', newId: 'VAL' }).ok).toBe(false);
  });

  // TEMPLATE_ID_PATTERN restates recorderTemplateValidation's own rule, which
  // that module does not export. Pin the two together behaviourally so they
  // cannot drift apart.
  it.each(['RES', 'R1', 'A'])('agrees with the verifier that %s is a legal id', (id) => {
    expect(TEMPLATE_ID_PATTERN.test(id)).toBe(true);
    const template = fullTemplate({ ...fixture(), summaryFields: [], reportBlocks: [] });
    template.sections = [{ id, label: 'x', order: 0, columns: [{ id: 'A', label: 'a', order: 0, type: 'number' }] }];
    expect(verifyTemplate(template)).toEqual([]);
  });

  it.each(['res', '1RES', 'RE_S', 'RE-S'])('agrees with the verifier that %s is not a legal id', (id) => {
    expect(TEMPLATE_ID_PATTERN.test(id)).toBe(false);
    const template = fullTemplate({ ...fixture(), summaryFields: [], reportBlocks: [] });
    template.sections = [{ id, label: 'x', order: 0, columns: [{ id: 'A', label: 'a', order: 0, type: 'number' }] }];
    expect(verifyTemplate(template).length).toBeGreaterThan(0);
  });
});
