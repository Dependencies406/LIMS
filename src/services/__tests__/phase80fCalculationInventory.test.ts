/**
 * Phase 80F — calculation inventory of a Recorder Template (no screen).
 *
 * Task 1 is a gate: the counts and per-item ternaries must equal the numbers
 * the planner measured independently (docs/PHASE_80F_PROMPT_CALCULATION_INVENTORY.md).
 * Those numbers are written here as given and must never be adjusted to the code.
 */

import { describe, expect, it } from 'vitest';
import type { RecorderTemplate } from '../../types';
import { parseExpression, validateColumnFormulas } from '../../modules/recorder/formula';
import type { ExpressionNode, TemplateShape } from '../../modules/recorder/formula';
import { rowVisibleSummaryIds } from '../recorderTemplateValidation';
import { buildCalculationInventory } from '../templateVerification/calculationInventory';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';

interface PlannerFigures {
  name: string;
  template: RecorderTemplate;
  counts: {
    formulaColumns: number;
    summaryFields: number;
    customFunctions: number;
    ternariesInFormulas: number;
    ternariesInFunctions: number;
    branchOutcomes: number;
    withNumberFormat: number;
  };
  /** Every item not listed has 0. */
  ternaries: Record<string, number>;
  numberFormatKeys: string[];
}

// ── The planner's measurement (2026-11-16), copied from the prompt ──────────
const PLANNER: PlannerFigures[] = [
  {
    name: 'FORCE_REV3_TEMPLATE',
    template: FORCE_REV3_TEMPLATE,
    counts: {
      formulaColumns: 44,
      summaryFields: 7,
      customFunctions: 6,
      ternariesInFormulas: 36,
      ternariesInFunctions: 16,
      branchOutcomes: 104,
      withNumberFormat: 10,
    },
    ternaries: {
      M_F3R: 1, M_Q1: 1, M_Q2: 1, M_Q3: 1, M_QM: 1, M_B: 1, M_V: 1, M_A: 1, M_CLS: 1, M_CLSN: 2, M_UREP: 1,
      M_AZ: 1, M_AF: 1, M_URES: 1, M_DT: 3, M_UC: 1, M_NU: 2, M_K: 1, M_U: 1, M_CMC: 1, M_REPU: 2, M_B20: 1,
      M_NA: 1, M_PTNZ: 1, M_SQ: 1, M_HREP: 1, M_ERES: 1, M_MRES: 1, SUMMARY_F0: 1, SUMMARY_CLS: 1,
      SUMMARY_LLV: 1, cls: 4, cmc: 5, f0cls: 4, llv: 3,
    },
    numberFormatKeys: ['M_F1', 'M_F2', 'M_F3', 'M_F3R', 'M_QM', 'M_B', 'M_V', 'M_A', 'M_K', 'M_REPU'],
  },
  {
    name: 'CROSSHEAD_REV2_TEMPLATE',
    template: CROSSHEAD_REV2_TEMPLATE,
    counts: {
      formulaColumns: 34,
      summaryFields: 5,
      customFunctions: 7,
      ternariesInFormulas: 20,
      ternariesInFunctions: 22,
      branchOutcomes: 84,
      withNumberFormat: 0,
    },
    ternaries: {
      M_RUN: 2, M_EP: 2, M_EMM: 2, M_NU: 1, M_REPU: 1, M_T3: 2, M_LLA: 1, M_LLB: 1, M_LLC: 1, M_LLD: 1,
      SUMMARY_LL: 1, SUMMARY_LLW: 4, SUMMARY_T3W: 1, clsres: 4, clserr: 4, letter: 4, allow: 4, llm: 3, cmcd: 3,
    },
    numberFormatKeys: [],
  },
  {
    name: 'CROSSHEAD_SPEED_CERT_TEMPLATE',
    template: CROSSHEAD_SPEED_CERT_TEMPLATE,
    counts: {
      formulaColumns: 38,
      summaryFields: 3,
      customFunctions: 4,
      ternariesInFormulas: 4,
      ternariesInFunctions: 17,
      branchOutcomes: 42,
      withNumberFormat: 0,
    },
    ternaries: { M_NU: 1, M_T3: 2, SUMMARY_T3W: 1, clsspd: 6, letter6: 6, limspd: 5 },
    numberFormatKeys: [],
  },
];

/** The shape evaluateMockup builds (recorderTemplateMockup.ts:151-163). */
function appShape(template: RecorderTemplate): TemplateShape {
  const columns: string[] = [];
  for (const section of template.sections) {
    for (const column of section.columns) columns.push(`${section.id}_${column.id}`);
  }
  return {
    columns,
    roundCount: template.roundCount,
    summaryFieldIds: template.summaryFields.map((f) => f.id),
    customFunctions: template.customFunctions.map((f) => ({ name: f.name, params: f.params })),
    rowSummaryIds: rowVisibleSummaryIds(template),
  };
}

/** The formula columns evaluateMockup computes (recorderTemplateMockup.ts:353-357). */
function appFormulaColumns(template: RecorderTemplate) {
  return template.sections.flatMap((section) =>
    section.columns
      .filter((c) => c.type === 'formula' && c.expression)
      .map((c) => ({ column: `${section.id}_${c.id}`, source: c.expression as string })),
  );
}

function columnLabel(template: RecorderTemplate, key: string): string {
  for (const section of template.sections) {
    for (const column of section.columns) if (`${section.id}_${column.id}` === key) return column.label;
  }
  throw new Error(`No column ${key}`);
}

function summaryLabel(template: RecorderTemplate, id: string): string {
  const field = template.summaryFields.find((f) => f.id === id);
  if (!field) throw new Error(`No summary field ${id}`);
  return field.label;
}

// ── Task 1 — the gate ────────────────────────────────────────────────────────
describe('Phase 80F Task 1 — gate: inventory against the planner', () => {
  for (const figures of PLANNER) {
    describe(figures.name, () => {
      const inventory = buildCalculationInventory(figures.template);

      it('1a. counts equal the planner table (all seven numbers)', () => {
        expect(inventory.counts).toEqual(figures.counts);
      });

      it('1b. the ternary count of every item equals the planner list (items not listed: 0)', () => {
        const actual: Record<string, number> = {};
        for (const item of inventory.items) actual[item.key] = item.ternaries.length;
        const expected: Record<string, number> = {};
        for (const item of inventory.items) expected[item.key] = figures.ternaries[item.key] ?? 0;
        expect(actual).toEqual(expected);
        // Every key the planner names exists as an item.
        for (const key of Object.keys(figures.ternaries)) expect(actual).toHaveProperty(key);
      });

      it('1b. the set of keys with numberFormat equals the planner list', () => {
        const keys = inventory.items.filter((i) => i.numberFormat !== null).map((i) => i.key).sort();
        expect(keys).toEqual([...figures.numberFormatKeys].sort());
      });

      it('1d. issues is empty', () => {
        expect(inventory.issues).toEqual([]);
      });
    });
  }

  it('1c. Force M_DT: ternaries 0, 1, 2; the outer and inner ternary share position, their conditions differ', () => {
    const inventory = buildCalculationInventory(FORCE_REV3_TEMPLATE);
    const dt = inventory.items.find((i) => i.key === 'M_DT')!;
    expect(dt.ternaries.map((t) => t.index)).toEqual([0, 1, 2]);

    const ast = parseExpression(dt.expression);
    expect(ast.type).toBe('Ternary');
    const outer = ast as Extract<ExpressionNode, { type: 'Ternary' }>;
    expect(outer.whenTrue.type).toBe('Ternary');
    const inner = outer.whenTrue as Extract<ExpressionNode, { type: 'Ternary' }>;
    // The planner's reading: same Ternary.position (the parser drops the parentheses).
    expect(inner.position).toEqual(outer.position);
    expect(inner.condition.position).not.toEqual(outer.condition.position);
    // walk() pre-order: the outer ternary first, then the inner one inside whenTrue.
    expect(dt.ternaries[0]).toMatchObject(outer.condition.position);
    expect(dt.ternaries[1]).toMatchObject(inner.condition.position);
  });
});

// ── Task 2 — reads and order ─────────────────────────────────────────────────
describe('Phase 80F Task 2 — reads and order', () => {
  for (const figures of PLANNER) {
    describe(figures.name, () => {
      const inventory = buildCalculationInventory(figures.template);
      const orderOf = new Map(inventory.items.map((i) => [i.key, i.order]));

      it('2a. everything an item reads (formula columns, summaries, functions) comes earlier', () => {
        for (const item of inventory.items) {
          expect(item.order).toBe(inventory.items.indexOf(item));
          for (const dep of [...item.reads.formulaColumns, ...item.reads.summaries, ...item.reads.functions]) {
            expect(orderOf.has(dep), `${item.key} reads ${dep}`).toBe(true);
            expect(orderOf.get(dep)!, `${item.key} reads ${dep}`).toBeLessThan(item.order);
          }
        }
      });

      it('2a. reads are sorted, without duplicates', () => {
        for (const item of inventory.items) {
          for (const list of Object.values(item.reads)) {
            expect(list).toEqual([...new Set(list)].sort());
          }
        }
      });

      it('2b. the column items, in order, equal validateColumnFormulas(...).evaluationOrder', () => {
        const { evaluationOrder } = validateColumnFormulas(
          appFormulaColumns(figures.template),
          appShape(figures.template),
        );
        expect(inventory.items.filter((i) => i.kind === 'column').map((i) => i.key)).toEqual(evaluationOrder);
      });

      it('2b. stages run function → pre-row-summary → column → summary', () => {
        const rank = { function: 0, 'pre-row-summary': 1, column: 2, summary: 3 } as const;
        const ranks = inventory.items.map((i) => rank[i.stage]);
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
      });

      it('2d. two calls give deep-equal results and the template is not changed', () => {
        const before = structuredClone(figures.template);
        const first = buildCalculationInventory(figures.template);
        const second = buildCalculationInventory(figures.template);
        expect(second).toEqual(first);
        expect(figures.template).toEqual(before);
      });
    });
  }

  it('2c. Force: SUMMARY_FN is pre-row and before every column that reads it; M_SQ and SUMMARY_LLV reads', () => {
    const inventory = buildCalculationInventory(FORCE_REV3_TEMPLATE);
    const fn = inventory.items.find((i) => i.key === 'SUMMARY_FN')!;
    expect(fn.stage).toBe('pre-row-summary');
    const readers = inventory.items.filter((i) => i.kind === 'column' && i.reads.summaries.includes('SUMMARY_FN'));
    expect(readers.length).toBeGreaterThan(0);
    for (const reader of readers) expect(fn.order).toBeLessThan(reader.order);
    expect(inventory.items.filter((i) => i.stage === 'pre-row-summary').map((i) => i.key)).toEqual(['SUMMARY_FN']);

    const sq = inventory.items.find((i) => i.key === 'M_SQ')!;
    expect(sq.reads.formulaColumns).toEqual(['M_Q1', 'M_Q2', 'M_Q3']);
    expect(sq.reads.inputColumns).toEqual(['M_PT']);

    const llv = inventory.items.find((i) => i.key === 'SUMMARY_LLV')!;
    expect(llv.reads.summaries).toEqual(['SUMMARY_CLSN']);
    expect(llv.reads.functions).toEqual(['llv']);
    expect(llv.reads.other).toEqual(['REPORT_TO_N', 'UUC_RES', 'UUC_TO_N']);
  });
});

// ── Cases the three fixtures do not reach (no fixture function calls another) ──
describe('Phase 80F — synthetic cases outside the fixtures', () => {
  const base = CROSSHEAD_SPEED_CERT_TEMPLATE;

  it('a custom function comes after the functions it calls; its params are not listed', () => {
    const template: RecorderTemplate = {
      ...base,
      customFunctions: [
        { name: 'outer', params: ['x'], expression: 'inner(x) + 1' },
        { name: 'inner', params: ['x'], expression: 'x * 2 if x > 0 else 0' },
        ...base.customFunctions,
      ],
    };
    const inventory = buildCalculationInventory(template);
    const outer = inventory.items.find((i) => i.key === 'outer')!;
    const inner = inventory.items.find((i) => i.key === 'inner')!;
    expect(inner.order).toBeLessThan(outer.order);
    expect(outer.reads.functions).toEqual(['inner']);
    expect(inner.reads.other).toEqual([]);
    // The body is on line 2 of customFunctionToSource: `    return x * 2 if x > 0 else 0`.
    expect(inner.ternaries).toEqual([{ index: 0, line: 2, column: 21 }]);
    expect(inventory.issues).toEqual([]);
  });

  it('a function that does not parse stays, with no ternaries, and an issue names it', () => {
    const template: RecorderTemplate = {
      ...base,
      customFunctions: [...base.customFunctions, { name: 'broken', params: ['x'], expression: 'x +' }],
    };
    const inventory = buildCalculationInventory(template);
    const broken = inventory.items.find((i) => i.key === 'broken')!;
    expect(broken.ternaries).toEqual([]);
    expect(inventory.issues.some((m) => m.includes('broken'))).toBe(true);
  });

  it('functions that call each other in a loop: both stay, and an issue names the loop', () => {
    const template: RecorderTemplate = {
      ...base,
      customFunctions: [
        ...base.customFunctions,
        { name: 'ping', params: ['x'], expression: 'pong(x)' },
        { name: 'pong', params: ['x'], expression: 'ping(x)' },
      ],
    };
    const inventory = buildCalculationInventory(template);
    expect(inventory.items.filter((i) => i.key === 'ping' || i.key === 'pong')).toHaveLength(2);
    expect(inventory.issues.some((m) => m.includes('loop') && m.includes('ping') && m.includes('pong'))).toBe(true);
  });

  it('a table-block formula column is not an item; an issue names it', () => {
    const template: RecorderTemplate = {
      ...base,
      reportBlocks: [
        ...(base.reportBlocks ?? []),
        {
          id: 'BUD',
          label: 'Budget',
          order: 99,
          kind: 'table',
          columns: [{ id: 'V', label: 'Value', order: 0, type: 'formula', expression: '1' }],
          defaultRowCount: 1,
        },
      ],
    };
    const inventory = buildCalculationInventory(template);
    expect(inventory.items.some((i) => i.key === 'BUD_V')).toBe(false);
    expect(inventory.issues.some((m) => m.includes('BUD_V'))).toBe(true);
  });

  it('a column that reads a summary field that is not pre-row: an issue names it', () => {
    const section = base.sections[0];
    const template: RecorderTemplate = {
      ...base,
      sections: [
        {
          ...section,
          columns: [
            ...section.columns,
            { id: 'ZZ', label: 'Reads a summary', order: 999, type: 'formula', expression: 'SUMMARY_CLS' },
          ],
        },
        ...base.sections.slice(1),
      ],
    };
    const inventory = buildCalculationInventory(template);
    expect(inventory.issues.some((m) => m.includes(`${section.id}_ZZ reads SUMMARY_CLS`))).toBe(true);
  });
});

// ── Task 3 — readable form ───────────────────────────────────────────────────
describe('Phase 80F Task 3 — readable form', () => {
  const inventory = buildCalculationInventory(FORCE_REV3_TEMPLATE);
  const item = (key: string) => inventory.items.find((i) => i.key === key)!;
  const t = FORCE_REV3_TEMPLATE;

  it('M_SQ', () => {
    expect(item('M_SQ').readable).toBe(
      `"-" if [${columnLabel(t, 'M_PT')}] == 0 else STDEV([${columnLabel(t, 'M_Q1')}], [${columnLabel(t, 'M_Q2')}], [${columnLabel(t, 'M_Q3')}])`,
    );
  });

  it('SUMMARY_LLV', () => {
    const clsn = summaryLabel(t, 'CLSN');
    expect(item('SUMMARY_LLV').readable).toBe(
      `"-" if [${clsn}] >= 99 else llv([${clsn}]) * UUC_RES * UUC_TO_N / REPORT_TO_N`,
    );
  });

  it('SUMMARY_FN', () => {
    expect(item('SUMMARY_FN').readable).toBe(`col_max([${columnLabel(t, 'M_PT')}])`);
  });

  it('M_F1: only M_S1 changes', () => {
    const f1 = item('M_F1');
    expect(f1.readable).toBe(f1.expression.split('M_S1').join(`[${columnLabel(t, 'M_S1')}]`));
    expect(f1.expression.split('M_S1').length).toBe(2);
  });

  it('a function readable is its expression unchanged', () => {
    for (const fn of inventory.items.filter((i) => i.kind === 'function')) expect(fn.readable).toBe(fn.expression);
  });

  for (const template of [FORCE_REV3_TEMPLATE, CROSSHEAD_REV2_TEMPLATE, CROSSHEAD_SPEED_CERT_TEMPLATE]) {
    it(`${template.name}: no readable still contains a column or summary-field name`, () => {
      const names = [
        ...template.sections.flatMap((s) => s.columns.map((c) => `${s.id}_${c.id}`)),
        ...template.summaryFields.map((f) => `SUMMARY_${f.id}`),
      ];
      const found: string[] = [];
      for (const it of buildCalculationInventory(template).items) {
        for (const name of names) {
          if (new RegExp(`(^|[^A-Za-z0-9_])${name}(?![A-Za-z0-9_])`).test(it.readable)) found.push(`${it.key}: ${name}`);
        }
      }
      expect(found).toEqual([]);
    });
  }
});
