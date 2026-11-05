/**
 * phase62SummaryWarnings.test.ts
 *
 * Phase 62 Task 5 — a summary field's record-page `warning`, below the screens:
 *
 *   - evaluateMockup fills it (like a text block, with no caller names) only
 *     when the field's value is exactly the number 1
 *   - the Phase 63 route: a ternary between two flag columns on a class summary
 *   - a template with no warning has no `warnings` key and is otherwise the
 *     same result; recalculateRecord passes `warnings` through only when present
 *   - Verify: the number-type rule, placeholders, `{}`, and the four caller names
 *   - templateIdRename rewrites a warning and lists a 'summary-warning' change
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, SummaryField } from '../../types';
import type { CellValue } from '../../modules/recorder/formula';
import { evaluateMockup } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';
import { verifyTemplate } from '../recorderTemplateValidation';
import { planTemplateRename } from '../templateIdRename';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';

// ── Fixtures ────────────────────────────────────────────────────────────────

const A: RecordColumn = { id: 'A', label: 'Point', order: 0, type: 'number' };
const LOW: RecordColumn = { id: 'LOW', label: 'Below LL', order: 1, type: 'formula', expression: '1 if M_A < 4 else 0' };
const LL: SummaryField = { id: 'LL', label: 'Lower Limit', type: 'number', expression: '4' };
const LL_WARNING = '{POINTS_WHERE(M_A, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm';
const LLW: SummaryField = { id: 'LLW', label: 'Below LL', type: 'number', expression: 'col_max(M_LOW)', warning: LL_WARNING };

function template(summaryFields: SummaryField[], columns: RecordColumn[] = [A, LOW]): RecorderTemplate {
  return {
    id: 'tpl62',
    name: 'Phase 62',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 4,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['W'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [{ id: 'M', label: 'Points', order: 0, columns }],
    summaryFields,
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    updatedBy: 'admin1',
  };
}

const rowsOf = (points: number[]): Array<Record<string, CellValue>> => points.map((a) => ({ M_A: a }));
const ROWS = rowsOf([2, 3, 5, 10]);

/** The field without its `warning` key at all — the template as it was before Phase 62. */
function withoutWarning(field: SummaryField): SummaryField {
  const { warning: _warning, ...rest } = field;
  return rest;
}

// ── evaluateMockup ──────────────────────────────────────────────────────────

describe('evaluateMockup: a summary field warning', () => {
  it('fills the warning when the field is 1, naming the points', () => {
    const result = evaluateMockup(template([LL, LLW]), ROWS, {});
    expect(result.summary.LLW).toEqual({ value: 1 });
    expect(result.warnings).toEqual({
      LLW: { text: '2, 3 mm are below the Lower Limit 4 mm', unresolved: [] },
    });
  });

  it('with every point at or above the Lower Limit, `warnings` is {}', () => {
    const result = evaluateMockup(template([LL, LLW]), rowsOf([4, 5, 10]), {});
    expect(result.summary.LLW).toEqual({ value: 0 });
    expect(result.warnings).toEqual({});
  });

  it('reads only the rows that hold data (a blank row is skipped)', () => {
    const result = evaluateMockup(template([LL, LLW]), [...ROWS, { M_A: null }], {});
    expect(result.warnings?.LLW.text).toBe('2, 3 mm are below the Lower Limit 4 mm');
  });

  it('the Phase 63 route: a ternary on a class summary picks the flag column', () => {
    const LA: RecordColumn = { id: 'LA', label: 'Below LL class 1', order: 1, type: 'formula', expression: '1 if M_A < 4 else 0' };
    const LB: RecordColumn = { id: 'LB', label: 'Below LL class 2', order: 2, type: 'formula', expression: '1 if M_A < 6 else 0' };
    const flag: SummaryField = {
      id: 'W',
      label: 'Below LL',
      type: 'number',
      expression: 'col_max(M_LA) if SUMMARY_C == 1 else col_max(M_LB)',
      warning: '{POINTS_WHERE(M_A, M_LA) if SUMMARY_C == 1 else POINTS_WHERE(M_A, M_LB)} mm are below the Lower Limit',
    };
    const forClass = (c: number) => {
      const C: SummaryField = { id: 'C', label: 'Class', type: 'number', expression: String(c) };
      return evaluateMockup(template([C, flag], [A, LA, LB]), ROWS, {}).warnings;
    };
    expect(forClass(1)).toEqual({ W: { text: '2, 3 mm are below the Lower Limit', unresolved: [] } });
    expect(forClass(2)).toEqual({ W: { text: '2, 3, 5 mm are below the Lower Limit', unresolved: [] } });
  });

  it('a value of 2, a text "1" and an errored field give no entry', () => {
    const two: SummaryField = { ...LLW, id: 'TWO', expression: 'col_max(M_LOW) + 1' };
    const text: SummaryField = { ...LLW, id: 'TXT', type: 'text', expression: '"1"' };
    const errored: SummaryField = { ...LLW, id: 'ERR', expression: 'col_max(M_LOW) / 0' };
    const result = evaluateMockup(template([LL, two, text, errored]), ROWS, {});
    expect(result.summary.TWO).toEqual({ value: 2 });
    expect(result.summary.TXT).toEqual({ value: '1' });
    expect(result.summary.ERR.error?.kind).toBe('invalid-computation');
    expect(result.warnings).toEqual({});

    // A field whose column failed (text typed where LOW compares a number) is no entry either.
    const awaiting = evaluateMockup(template([LL, LLW]), [{ M_A: 2 }, { M_A: 'x' as unknown as number }], {});
    expect(awaiting.summary.LLW.error).toBeDefined();
    expect(awaiting.warnings).toEqual({});
  });

  it('DIR_NAME, DIR_UNIT, UUC_UNIT and REMARK are not supplied: each becomes its marker', () => {
    const field: SummaryField = { ...LLW, warning: '{DIR_NAME}|{DIR_UNIT}|{UUC_UNIT}|{REMARK}|{POINTS_WHERE(M_A, M_LOW)}' };
    // Even when the caller supplies all four for the text blocks.
    const names = { DIR_NAME: 'Tension', DIR_UNIT: 'kN', UUC_UNIT: 'kN', REMARK: 'x' };
    const result = evaluateMockup(template([LL, field]), ROWS, {}, {}, {}, names);
    expect(result.warnings?.LLW).toEqual({
      text: '[unresolved: DIR_NAME]|[unresolved: DIR_UNIT]|[unresolved: UUC_UNIT]|[unresolved: REMARK]|2, 3',
      unresolved: ['DIR_NAME', 'DIR_UNIT', 'UUC_UNIT', 'REMARK'],
    });
  });

  it('a blank or spaces-only warning is no warning: no `warnings` key', () => {
    for (const warning of ['', '   ']) {
      const result = evaluateMockup(template([LL, { ...LLW, warning }]), ROWS, {});
      expect('warnings' in result).toBe(false);
    }
  });
});

describe('a template with no warning is unchanged', () => {
  it('has no `warnings` key, and the rest equals the result with the warning', () => {
    const before = evaluateMockup(template([LL, withoutWarning(LLW)]), ROWS, {});
    expect(Object.keys(before).sort()).toEqual(['blocks', 'rows', 'summary']);

    const { warnings, ...withWarningRest } = evaluateMockup(template([LL, LLW]), ROWS, {});
    expect(warnings).toBeDefined();
    expect(JSON.stringify(withWarningRest)).toBe(JSON.stringify(before));
  });

  it('the Force templates have no `warnings` key', () => {
    const rows = [{ M_PT: 2, M_U1: 2.01 }] as Array<Record<string, CellValue>>;
    expect('warnings' in evaluateMockup(FORCE_TEMPLATE, rows, {})).toBe(false);
    expect('warnings' in evaluateMockup(FORCE_REV3_TEMPLATE, rows, {})).toBe(false);
    expect(FORCE_TEMPLATE.summaryFields.some((f) => 'warning' in f)).toBe(false);
    expect(FORCE_REV3_TEMPLATE.summaryFields.some((f) => 'warning' in f)).toBe(false);
  });

  it('recalculateRecord passes `warnings` through only when the template has one', () => {
    const rows = ROWS as RecordRow[];
    const plain = recalculateRecord(template([LL, withoutWarning(LLW)]), rows, []);
    expect('warnings' in plain).toBe(false);
    expect(Object.keys(plain).sort()).toEqual(['computedRows', 'rowResults', 'summary']);

    const warned = recalculateRecord(template([LL, LLW]), rows, []);
    expect(warned.warnings?.LLW.text).toBe('2, 3 mm are below the Lower Limit 4 mm');
    const { warnings: _w, ...rest } = warned;
    expect(JSON.stringify(rest)).toBe(JSON.stringify(plain));
  });
});

// ── Verify ──────────────────────────────────────────────────────────────────

describe('verifyTemplate: a summary field warning', () => {
  const messages = (summaryFields: SummaryField[]) => verifyTemplate(template([LL, ...summaryFields])).map((i) => i.message);

  it('a valid warning passes, and a template without warnings gives the same issues', () => {
    expect(messages([withoutWarning(LLW)])).toEqual([]);
    expect(messages([LLW])).toEqual([]);
    expect(messages([{ ...LLW, warning: '   ' }])).toEqual([]);
  });

  it('an unknown name is an issue, prefixed with the field and placeholder', () => {
    const issues = messages([{ ...LLW, warning: 'Below {NUMTEXT(SUMMARY_NOPE)} mm' }]);
    expect(issues).toHaveLength(1);
    expect(issues[0].startsWith('SUMMARY_LLW warning, placeholder {NUMTEXT(SUMMARY_NOPE)}: ')).toBe(true);
  });

  it('an empty {} is refused', () => {
    expect(messages([{ ...LLW, warning: 'Points {} below' }])).toEqual([
      'SUMMARY_LLW warning, placeholder {}: an empty placeholder {} has nothing to resolve.',
    ]);
  });

  it('DIR_NAME, DIR_UNIT, UUC_UNIT and REMARK are refused, as whole words only', () => {
    // On this template without directions the text-placeholder check also
    // refuses DIR_NAME and REMARK on its own; the warning issue is added either way.
    for (const name of ['DIR_NAME', 'DIR_UNIT', 'UUC_UNIT', 'REMARK']) {
      expect(messages([{ ...LLW, warning: `{${name}}: below` }])).toContain(
        `SUMMARY_LLW warning, placeholder {${name}}: ${name} is not available in a warning; the direction name is added in front automatically.`,
      );
    }
    // Inside a longer name it is not the name (and here an unknown summary instead).
    const longer = messages([{ ...LLW, warning: '{NUMTEXT(SUMMARY_DIR_NAME)}' }]);
    expect(longer.some((m) => m.includes('is not available in a warning'))).toBe(false);
  });

  it('a text-type field with a warning is an issue', () => {
    expect(messages([{ ...LLW, type: 'text' }])).toEqual([
      'SUMMARY_LLW: a warning needs a number field (it shows when the value is 1)',
    ]);
  });
});

// ── Rename ──────────────────────────────────────────────────────────────────

describe('templateIdRename: a summary field warning', () => {
  it('renaming column A rewrites the warning and lists a summary-warning change', () => {
    const plan = planTemplateRename(template([LL, LLW]), { kind: 'column', parentId: 'M', oldId: 'A', newId: 'PT' });
    const field = plan.summaryFields.find((f) => f.id === 'LLW')!;
    expect(field.warning).toBe('{POINTS_WHERE(M_PT, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm');
    expect(plan.changes).toContainEqual({
      site: 'summary-warning',
      where: 'SUMMARY_LLW (Below LL) — warning',
      before: LL_WARNING,
      after: field.warning,
      error: undefined,
    });
  });

  it('renaming summary LL rewrites the warning too', () => {
    const plan = planTemplateRename(template([LL, LLW]), { kind: 'summaryField', oldId: 'LL', newId: 'LIM' });
    const field = plan.summaryFields.find((f) => f.id === 'LLW')!;
    expect(field.warning).toBe('{POINTS_WHERE(M_A, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LIM)} mm');
    expect(plan.changes.filter((c) => c.site === 'summary-warning')).toHaveLength(1);
  });

  it('a field without a warning gets no warning key and no change', () => {
    const plan = planTemplateRename(template([LL, withoutWarning(LLW)]), { kind: 'column', parentId: 'M', oldId: 'A', newId: 'PT' });
    expect('warning' in plan.summaryFields[1]).toBe(false);
    expect(plan.changes.some((c) => c.site === 'summary-warning')).toBe(false);
  });
});
