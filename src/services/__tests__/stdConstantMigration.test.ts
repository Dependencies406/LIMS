/**
 * stdConstantMigration.test.ts
 *
 * ADR-021 Task 4 — the rename that must not change a number.
 *
 * The migration script's planner is pure, so it is tested here rather than by
 * running it against Firestore. What matters:
 *
 *   - all four expression sites are covered, placeholders included
 *   - the rewrite is TOKEN-safe (STD_UAX and "STD_UA" are not renamed)
 *   - a template it cannot re-verify is REFUSED whole, never half-written
 *   - published versions and records are structurally out of reach
 */

import { describe, it, expect } from 'vitest';
import {
  planTemplateConstantMigration,
  formatMigrationReport,
} from '../../../scripts/migrateStandardUncertaintyToConstants';

/** A template document as Firestore stores it, with every expression site populated. */
function rawTemplate(overrides: Record<string, unknown> = {}) {
  return {
    id: 'tpl_utm',
    name: 'UTM',
    status: 'active',
    equipmentTypeId: 'et1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['UTM'], separator: '-', includeYear: false,
      yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'R', label: 'Reading', order: 1, type: 'number' },
          {
            id: 'UNC', label: 'Uncertainty', order: 2, type: 'formula',
            expression: 'RSS(STD_UA, STD_UB, STD_UC)',
          },
          {
            id: 'EXP', label: 'Expanded', order: 3, type: 'formula',
            expression: '2 * RSS(STD_UCAL, STD_UA)',
          },
        ],
      },
    ],
    summaryFields: [
      { id: 'MAXU', label: 'Max U', expression: 'col_max(CAL_UNC) + STD_UB * 0' },
    ],
    reportBlocks: [
      {
        id: 'BUD', label: 'Budget', order: 0, kind: 'table', defaultRowCount: 2,
        columns: [
          { id: 'SRC', label: 'Source', order: 0, type: 'text' },
          { id: 'VAL', label: 'Value', order: 1, type: 'formula', expression: 'SUMMARY_MAXU' },
        ],
      },
      {
        id: 'NOTE', label: 'Note', order: 1, kind: 'text', defaultRowCount: 0, columns: [],
        text: 'Combined uncertainty is {RSS( STD_UA ,STD_UB, STD_UC )} for this run.',
      },
    ],
    ...overrides,
  };
}

describe('all four expression sites are rewritten', () => {
  const plan = planTemplateConstantMigration(rawTemplate());

  it('is not refused, and reports the template by name', () => {
    expect(plan.refusal).toBeUndefined();
    expect(plan.name).toBe('UTM');
    expect(plan.status).toBe('active');
  });

  it('rewrites a column formula', () => {
    const change = plan.changes.find((c) => c.where.includes('CAL_UNC'))!;
    expect(change.before).toBe('RSS(STD_UA, STD_UB, STD_UC)');
    expect(change.after).toBe('RSS(STD_K1, STD_K2, STD_K3)');
    expect(change.replacements).toBe(3);
  });

  it('rewrites a summary formula and leaves the rest of it alone', () => {
    const change = plan.changes.find((c) => c.site === 'summary-expression')!;
    expect(change.after).toBe('col_max(CAL_UNC) + STD_K2 * 0');
  });

  it('rewrites a report block TEXT placeholder, preserving the prose and the spacing inside the braces', () => {
    const change = plan.changes.find((c) => c.site === 'block-text')!;
    expect(change.after).toBe('Combined uncertainty is {RSS( STD_K1 ,STD_K2, STD_K3 )} for this run.');
    // The prose either side is byte-identical; only the expression moved.
    expect(change.after.startsWith('Combined uncertainty is {')).toBe(true);
    expect(change.after.endsWith('} for this run.')).toBe(true);
  });

  it('counts every rename across every site', () => {
    // 3 in CAL_UNC + 1 in CAL_EXP + 1 in the summary + 3 in the placeholder.
    expect(plan.replacements).toBe(8);
  });

  it('leaves STD_UCAL alone — it was not retired', () => {
    const change = plan.changes.find((c) => c.where.includes('CAL_EXP'))!;
    expect(change.after).toBe('2 * RSS(STD_UCAL, STD_K1)');
    expect(change.after).toContain('STD_UCAL');
  });

  it('produces rewritten arrays ready to write', () => {
    const sections = plan.next!.sections as any[];
    expect(sections[0].columns[2].expression).toBe('RSS(STD_K1, STD_K2, STD_K3)');
    expect((plan.next!.summaryFields as any[])[0].expression).toContain('STD_K2');
    expect((plan.next!.reportBlocks as any[])[1].text).toContain('STD_K1');
  });
});

describe('the rewrite is TOKEN-safe, not textual', () => {
  it('does not rename a name that merely CONTAINS a retired one', () => {
    // A column called STD... cannot exist (STD is a reserved section id), but
    // a custom function parameter or a longer identifier can, and a textual
    // find-and-replace would corrupt it into something that still parses.
    const plan = planTemplateConstantMigration(
      rawTemplate({
        sections: [
          {
            id: 'CAL', label: 'C', order: 0,
            columns: [
              { id: 'X', label: 'X', order: 0, type: 'formula', expression: 'MY_STD_UA_TOTAL + 1' },
            ],
          },
        ],
        summaryFields: [],
        reportBlocks: [],
      }),
    );
    expect(plan.replacements).toBe(0);
    expect(plan.changes).toEqual([]);
  });

  it('does not rename a retired name inside a quoted string', () => {
    const plan = planTemplateConstantMigration(
      rawTemplate({
        sections: [
          {
            id: 'CAL', label: 'C', order: 0,
            columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: '"STD_UA"' }],
          },
        ],
        summaryFields: [],
        reportBlocks: [],
      }),
    );
    expect(plan.replacements).toBe(0);
  });

  it('a template mentioning nothing retired is untouched and produces no plan to write', () => {
    const plan = planTemplateConstantMigration(
      rawTemplate({
        sections: [
          {
            id: 'CAL', label: 'C', order: 0,
            columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: 'STD_C1 * 2' }],
          },
        ],
        summaryFields: [],
        reportBlocks: [],
      }),
    );
    expect(plan.replacements).toBe(0);
    expect(plan.next).toBeUndefined();
  });

  it('is idempotent — running it on its own output finds nothing left to do', () => {
    const first = planTemplateConstantMigration(rawTemplate());
    const second = planTemplateConstantMigration({ ...rawTemplate(), ...first.next });
    expect(second.replacements).toBe(0);
    expect(second.refusal).toBeUndefined();
  });
});

describe('a template it cannot re-verify cleanly is REFUSED, whole', () => {
  it('refuses when a formula mentioning a retired name does not tokenize', () => {
    const plan = planTemplateConstantMigration(
      rawTemplate({
        sections: [
          {
            id: 'CAL', label: 'C', order: 0,
            columns: [
              { id: 'X', label: 'X', order: 0, type: 'formula', expression: 'RSS(STD_UA, ~~~' },
            ],
          },
        ],
        summaryFields: [],
        reportBlocks: [],
      }),
    );
    expect(plan.refusal).toBeDefined();
    expect(plan.next).toBeUndefined();
  });

  it('names the template and the reason in the report', () => {
    const plan = planTemplateConstantMigration(
      rawTemplate({
        sections: [
          {
            id: 'CAL', label: 'C', order: 0,
            columns: [
              { id: 'X', label: 'X', order: 0, type: 'formula', expression: 'RSS(STD_UA, ~~~' },
            ],
          },
        ],
        summaryFields: [],
        reportBlocks: [],
      }),
    );
    const report = formatMigrationReport([plan]);
    expect(report).toContain('REFUSED');
    expect(report).toContain('UTM');
  });

  it('migrates a template that was ALREADY failing Verify for an unrelated reason', () => {
    // Refusing over a pre-existing fault would leave the retired names in
    // exactly the templates most in need of the rename.
    const plan = planTemplateConstantMigration(
      rawTemplate({
        sections: [
          {
            id: 'CAL', label: 'C', order: 0,
            columns: [
              { id: 'STDSEL', label: 'S', order: 0, type: 'standard' },
              { id: 'X', label: 'X', order: 1, type: 'formula', expression: 'RSS(STD_UA, NOT_A_COLUMN)' },
            ],
          },
        ],
        summaryFields: [],
        reportBlocks: [],
      }),
    );
    // 'NOT_A_COLUMN' is an unknown-column issue before AND after, so it is not
    // an issue the rewrite introduced.
    expect(plan.refusal).toBeUndefined();
    expect(plan.changes[0].after).toBe('RSS(STD_K1, NOT_A_COLUMN)');
  });
});

describe('the report reads as a before/after the owner can check', () => {
  const report = formatMigrationReport([planTemplateConstantMigration(rawTemplate())]);

  it('names the template, its status, and the count', () => {
    expect(report).toContain('TEMPLATE  UTM');
    expect(report).toContain('status  active');
    expect(report).toContain('renames 8');
  });

  it('shows every formula before and after', () => {
    expect(report).toContain('before: RSS(STD_UA, STD_UB, STD_UC)');
    expect(report).toContain('after:  RSS(STD_K1, STD_K2, STD_K3)');
  });

  it('states plainly that published versions and records are not touched', () => {
    expect(report).toContain('Published versions and calibration records are not touched');
  });

  it('says so when there is nothing to do', () => {
    expect(formatMigrationReport([])).toContain('Nothing to rename');
  });
});
