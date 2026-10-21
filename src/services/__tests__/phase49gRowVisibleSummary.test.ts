/**
 * phase49gRowVisibleSummary.test.ts
 *
 * Phase 49G, Task 1 (the gate): `rowVisibleSummaryIds` — which summary fields a
 * column formula may read — and the proof that reading them can never form a
 * loop. A field is row-visible when it reads only typed data: input columns
 * through col_*, record-scoped names, and other row-visible summary fields.
 */

import { describe, it, expect } from 'vitest';
import type { RecordColumn, RecorderTemplate, SummaryField } from '../../types';
import { parseExpression, walk, isColumnAggregate } from '../../modules/recorder/formula';
import { preRowSummaryIds, rowSummaryReasons, rowVisibleSummaryIds } from '../recorderTemplateValidation';

function template(columns: RecordColumn[], summaryFields: SummaryField[]): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Phase 49G',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [{ id: 'S', label: 'Points', order: 0, columns }],
    summaryFields,
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

const PT: RecordColumn = { id: 'PT', label: 'Point', order: 0, type: 'number' };
const IND: RecordColumn = { id: 'IND', label: 'Indicated', order: 1, type: 'number' };
const Q1: RecordColumn = { id: 'Q1', label: 'Error', order: 2, type: 'formula', expression: 'S_IND - S_PT' };

function field(id: string, expression: string): SummaryField {
  return { id, label: id, type: 'number', expression };
}

describe('rowVisibleSummaryIds', () => {
  it('a field reading col_max of an input column is row-visible', () => {
    expect(rowVisibleSummaryIds(template([PT, IND, Q1], [field('FN', 'col_max(S_PT)')]))).toEqual(['FN']);
  });

  it('a field reading a formula column is not', () => {
    const t = template([PT, IND, Q1], [field('MAXQ', 'col_max(S_Q1)')]);
    expect(rowVisibleSummaryIds(t)).toEqual([]);
    expect(rowSummaryReasons(t).MAXQ).toBe('reads formula column S_Q1');
  });

  it('a field reading a row-visible SUMMARY is row-visible', () => {
    const t = template([PT, IND, Q1], [field('HALF', 'SUMMARY_FN / 2'), field('FN', 'col_max(S_PT)')]);
    expect(rowVisibleSummaryIds(t)).toEqual(['HALF', 'FN']);
  });

  it('a field reading a non-row-visible SUMMARY is not', () => {
    const t = template([PT, IND, Q1], [field('MAXQ', 'col_max(S_Q1)'), field('REL', 'SUMMARY_MAXQ / col_max(S_PT)')]);
    expect(rowVisibleSummaryIds(t)).toEqual([]);
    expect(rowSummaryReasons(t).REL).toBe('reads SUMMARY_MAXQ, which is not built only from typed columns');
  });

  it('a summary cycle never loops: the helper ends and returns neither field', () => {
    const t = template([PT], [field('A', 'SUMMARY_B + col_max(S_PT)'), field('B', 'SUMMARY_A * 2')]);
    expect(rowVisibleSummaryIds(t)).toEqual([]);
    expect(rowSummaryReasons(t)).toEqual({
      A: 'is part of a loop of summary fields that read each other',
      B: 'is part of a loop of summary fields that read each other',
    });
    // A field reading itself is the shortest loop.
    expect(rowVisibleSummaryIds(template([PT], [field('SELF', 'SUMMARY_SELF + 1')]))).toEqual([]);
  });

  it('allows record-scoped names and custom function calls; refuses row-scoped ones', () => {
    const t = template([PT, IND, Q1], [
      field('OK', 'f(col_max(S_PT)) * ENV_TEMP_R1 * REPORT_TO_N * UUC_RES + REC_X + DIR_IS_T'),
      field('STD', 'col_max(S_PT) * STD_C1'),
      field('BARE', 'S_PT * 2'),
      field('NOPE', 'col_max(S_NOPE)'),
      field('EXPR', 'col_max(S_PT * 2)'),
      field('BROKEN', 'col_max(S_PT'),
      field('GHOST', 'SUMMARY_GONE + 1'),
    ]);
    expect(rowVisibleSummaryIds(t)).toEqual(['OK']);
    expect(rowSummaryReasons(t)).toEqual({
      STD: "reads 'STD_C1', which is not a typed column or a record value",
      BARE: "reads 'S_PT', which is not a typed column or a record value",
      NOPE: "reads 'S_NOPE', which is not a column of this template",
      EXPR: 'has a col_max that does not name one plain column',
      BROKEN: 'has a formula error',
      GHOST: 'reads SUMMARY_GONE, which is not a summary field of this template',
    });
  });

  it('a typed (non-formula) column of any input type counts as typed data', () => {
    const t = template(
      [
        { id: 'T', label: 'Text', order: 0, type: 'text' },
        { id: 'SEL', label: 'Pick', order: 1, type: 'selection', choices: ['a'] },
        { id: 'STDCOL', label: 'Standard', order: 2, type: 'standard' },
      ],
      [field('N', 'col_count(S_T) + col_count(S_SEL) + col_count(S_STDCOL)')],
    );
    expect(rowVisibleSummaryIds(t)).toEqual(['N']);
  });
});

describe('preRowSummaryIds', () => {
  it('is the row-visible fields a column formula reads, directly or through another field', () => {
    const t = template(
      [PT, IND, { id: 'A', label: 'a', order: 2, type: 'formula', expression: 'S_IND / SUMMARY_HALF' }],
      [field('FN', 'col_max(S_PT)'), field('HALF', 'SUMMARY_FN / 2'), field('UNUSED', 'col_min(S_PT)')],
    );
    expect(preRowSummaryIds(t)).toEqual(['FN', 'HALF']);
  });

  it('is empty when no column formula reads a summary field', () => {
    expect(preRowSummaryIds(template([PT, IND, Q1], [field('FN', 'col_max(S_PT)')]))).toEqual([]);
  });

  it('leaves out a field a column formula reads but that is not row-visible', () => {
    const t = template(
      [PT, IND, { id: 'Q1', label: 'q', order: 2, type: 'formula', expression: 'S_IND / SUMMARY_MAXQ' }],
      [field('MAXQ', 'col_max(S_Q1)')],
    );
    expect(preRowSummaryIds(t)).toEqual([]);
  });
});

// ── The cycle proof ─────────────────────────────────────────────────────────
//
// Builds the whole dependency graph a column formula could take part in, with
// only the edges the language allows after 49G: a formula column reads input
// columns, formula columns and ROW-VISIBLE summary fields (anything else is a
// Verify error and never evaluates); a summary field reads columns through
// col_* and other summary fields. Then checks, for every formula column and
// every row-visible field, that nothing it reaches through any chain depends
// on itself, and that no row-visible field reaches a formula column at all.

type Graph = Map<string, string[]>;

function dependencyGraph(t: RecorderTemplate): Graph {
  const visible = new Set(rowVisibleSummaryIds(t));
  const graph: Graph = new Map();
  const read = (expression: string, allowSummary: (id: string) => boolean): string[] => {
    const out: string[] = [];
    try {
      walk(parseExpression(expression), (node) => {
        if (node.type === 'Call' && isColumnAggregate(node.callee)) return; // its argument is visited next
        if (node.type !== 'Identifier') return;
        if (node.name.startsWith('SUMMARY_')) {
          const id = node.name.slice('SUMMARY_'.length);
          if (allowSummary(id)) out.push(`SUMMARY_${id}`);
          return;
        }
        out.push(node.name);
      });
    } catch {
      // does not parse: reads nothing
    }
    return out;
  };
  for (const section of t.sections) {
    for (const column of section.columns) {
      const key = `${section.id}_${column.id}`;
      graph.set(key, column.type === 'formula' ? read(column.expression ?? '', (id) => visible.has(id)) : []);
    }
  }
  for (const f of t.summaryFields) graph.set(`SUMMARY_${f.id}`, read(f.expression, () => true));
  return graph;
}

function reachable(graph: Graph, start: string): Set<string> {
  const seen = new Set<string>();
  const stack = [...(graph.get(start) ?? [])];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (seen.has(node)) continue;
    seen.add(node);
    stack.push(...(graph.get(node) ?? []));
  }
  return seen;
}

/** Deterministic, so a failure reproduces exactly. */
function prng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function randomTemplate(seed: number): RecorderTemplate {
  const rand = prng(seed);
  const pick = <T,>(items: T[]): T => items[Math.floor(rand() * items.length)];
  const inputs = ['I1', 'I2'];
  const formulas = ['F1', 'F2', 'F3'];
  const fields = ['A', 'B', 'C', 'D'];
  const columnRef = () => `S_${pick([...inputs, ...formulas])}`;
  const term = (inSummary: boolean): string => {
    const r = rand();
    if (inSummary) {
      if (r < 0.5) return `col_max(${columnRef()})`;
      if (r < 0.85) return `SUMMARY_${pick(fields)}`;
      return 'ENV_TEMP_R1';
    }
    if (r < 0.55) return columnRef();
    if (r < 0.95) return `SUMMARY_${pick(fields)}`;
    return 'UUC_RES';
  };
  const expression = (inSummary: boolean) =>
    Array.from({ length: 1 + Math.floor(rand() * 3) }, () => term(inSummary)).join(' + ');

  const columns: RecordColumn[] = [
    ...inputs.map((id, i) => ({ id, label: id, order: i, type: 'number' as const })),
    ...formulas.map((id, i) => ({
      id, label: id, order: inputs.length + i, type: 'formula' as const, expression: expression(false),
    })),
  ];
  return template(columns, fields.map((id) => field(id, expression(true))));
}

describe('no column formula can reach a value that depends on itself', () => {
  it('holds for the documented example', () => {
    const t = template(
      [PT, { id: 'U1', label: 'u', order: 1, type: 'formula', expression: 'S_PT / SUMMARY_FN * 100' }],
      [field('FN', 'col_max(S_PT)')],
    );
    const graph = dependencyGraph(t);
    expect(reachable(graph, 'S_U1')).toEqual(new Set(['S_PT', 'SUMMARY_FN']));
    expect(reachable(graph, 'SUMMARY_FN').has('S_U1')).toBe(false);
  });

  it('refuses the loop a column formula would close through a summary field', () => {
    // S_U1 reads SUMMARY_X, and X reads S_U1 (directly, or through Y).
    const direct = template(
      [PT, { id: 'U1', label: 'u', order: 1, type: 'formula', expression: 'S_PT / SUMMARY_X' }],
      [field('X', 'col_max(S_U1)')],
    );
    const chained = template(
      [PT, { id: 'U1', label: 'u', order: 1, type: 'formula', expression: 'S_PT / SUMMARY_X' }],
      [field('X', 'SUMMARY_Y + 1'), field('Y', 'col_mean(S_U1)')],
    );
    expect(rowVisibleSummaryIds(direct)).toEqual([]);
    expect(rowVisibleSummaryIds(chained)).toEqual([]);
    expect(rowSummaryReasons(chained)).toEqual({
      Y: 'reads formula column S_U1',
      X: 'reads SUMMARY_Y, which is not built only from typed columns',
    });
  });

  it('holds for 2000 generated templates', () => {
    let rowVisibleSeen = 0;
    for (let seed = 1; seed <= 2000; seed += 1) {
      const t = randomTemplate(seed);
      const graph = dependencyGraph(t);
      const formulaKeys = t.sections[0].columns.filter((c) => c.type === 'formula').map((c) => `S_${c.id}`);
      const visible = rowVisibleSummaryIds(t);
      rowVisibleSeen += visible.length;

      for (const id of visible) {
        const reach = reachable(graph, `SUMMARY_${id}`);
        // A row-visible field depends on no formula column and not on itself.
        expect(formulaKeys.filter((k) => reach.has(k)), `seed ${seed}, SUMMARY_${id}`).toEqual([]);
        expect(reach.has(`SUMMARY_${id}`), `seed ${seed}, SUMMARY_${id}`).toBe(false);
      }
      // So every chain out of a column formula that goes through a summary
      // field ends in typed data: the only loops left are column-to-column
      // ones, which validateColumnFormulas already rejects as before 49G.
      for (const key of formulaKeys) {
        for (const node of reachable(graph, key)) {
          if (!node.startsWith('SUMMARY_')) continue;
          expect(formulaKeys.filter((k) => reachable(graph, node).has(k)), `seed ${seed}, ${key} via ${node}`).toEqual([]);
        }
      }
    }
    // The generator must actually exercise the row-visible case.
    expect(rowVisibleSeen).toBeGreaterThan(100);
  });
});
