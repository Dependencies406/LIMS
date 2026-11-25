/**
 * phase80gBranchCoverage.test.ts
 *
 * Phase 80G — probed evaluation, mock-up input generator and branch coverage.
 *
 *   Task 1 (the gate): the probed evaluation equals evaluateMockup, cell by
 *   cell, on the real data of the three fixtures; it reports exactly the 80F
 *   inventory's branch keys; synthetic cases for each probe rule.
 *   Task 2: the range data (fixtures/templateVerificationRanges.ts).
 *   Task 3: the generator and its coverage report.
 */

import { describe, it, expect } from 'vitest';
import type { RecordRow, RecorderTemplate } from '../../types';
import { evaluateMockup, findStandardColumnKey, type MockupResult } from '../recorderTemplateMockup';
import { customFunctionToSource, recordCheckboxIds } from '../recorderTemplateValidation';
import { buildStandardVariables, makeStandardKey } from '../referenceStandardVariables';
import {
  evaluate,
  evaluateWithProbe,
  parseExpression,
  parseFunctionDefinition,
  walk,
  type CellValue,
  type CustomFunctionBinding,
  type ExpressionNode,
} from '../../modules/recorder/formula';
import { buildCalculationInventory } from '../templateVerification/calculationInventory';
import type {
  ConstantRule,
  DeviationRule,
  NumberPrecision,
  RowInputRule,
  TemplateRanges,
  ValueBase,
} from '../templateVerification/mockupRanges';
import {
  DEFAULT_MAX_TRIES_PER_OUTCOME,
  DEFAULT_SEED,
  generateMockupSets,
  type CoverageReport,
} from '../templateVerification/mockupGenerator';
import {
  evaluationArgs,
  type DirectionEvaluationArgs,
  type MockDirectionInput,
  type MockInputSet,
} from '../templateVerification/mockupInputSet';
import {
  allBranchKeys,
  compareWithMockup,
  probedEvaluate,
  type BranchHit,
} from '../templateVerification/probedEvaluation';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { FORCE_REV3_REFERENCE_CASE_1 } from './fixtures/forceIso7500Rev3ReferenceCase';
import {
  CROSSHEAD_ENVIRONMENT,
  CROSSHEAD_REPORT_UNIT,
  CROSSHEAD_STANDARDS,
  E2309_RANGES,
  E2309_UUC,
  E2658_RANGES,
  E2658_RECORD_STANDARDS,
  E2658_UUC,
  FORCE_RANGES,
  e2309Rows,
  e2658Rows,
} from './fixtures/templateVerificationRanges';

// ── The real data of the three fixtures, as mock-up input sets ───────────────

/** Reference Case no. 1's inputs; the case has no UUC override and no remark (forceIso7500Rev3ReferenceCase.ts:13-17). */
function forceCaseSet(): MockInputSet {
  const inputs = FORCE_REV3_REFERENCE_CASE_1.inputs;
  const directions: Record<string, MockDirectionInput> = {};
  for (const [id, direction] of Object.entries(inputs.directions)) {
    if (direction.uucResolution !== undefined || direction.uucUnit !== undefined || direction.remark !== undefined) {
      throw new Error(`Reference Case no. 1, direction ${id}: a UUC override or remark, which a mock-up set cannot hold.`);
    }
    directions[id] = { rows: direction.rows, reportUnit: direction.reportUnit, inputs: direction.inputs };
  }
  return {
    setId: 'RC1',
    uucResolution: inputs.uucResolution,
    uucUnit: inputs.uucUnit,
    recordInputs: inputs.recordInputs,
    environment: inputs.environment,
    standards: inputs.standards,
    directions,
  };
}

/** Every checkbox ticked, both directions with the same rows (phase65a / phase67f harness). */
function crossheadSet(
  setId: string,
  template: RecorderTemplate,
  rows: RecordRow[],
  uuc: { uucResolution: string; uucUnit: string },
  recordStandards?: MockInputSet['recordStandards'],
): MockInputSet {
  return {
    setId,
    uucResolution: uuc.uucResolution,
    uucUnit: uuc.uucUnit,
    recordInputs: Object.fromEntries(recordCheckboxIds(template).map((id): [string, boolean] => [id, true])),
    environment: CROSSHEAD_ENVIRONMENT,
    standards: CROSSHEAD_STANDARDS,
    ...(recordStandards ? { recordStandards } : {}),
    directions: {
      AS: { rows, reportUnit: CROSSHEAD_REPORT_UNIT },
      DS: { rows, reportUnit: CROSSHEAD_REPORT_UNIT },
    },
  };
}

interface RealCase {
  name: string;
  template: RecorderTemplate;
  set: () => MockInputSet;
  directions: string[];
  outcomes: number;
}

const REAL_CASES: RealCase[] = [
  { name: 'Force Rev.3, Reference Case no. 1', template: FORCE_REV3_TEMPLATE, set: forceCaseSet, directions: ['T', 'C'], outcomes: 104 },
  {
    name: 'E2309 Rev.2, Spec §9 data',
    template: CROSSHEAD_REV2_TEMPLATE,
    set: () => crossheadSet('E2309', CROSSHEAD_REV2_TEMPLATE, e2309Rows(), E2309_UUC),
    directions: ['AS', 'DS'],
    outcomes: 84,
  },
  {
    name: 'E2658, Spec §8 data',
    template: CROSSHEAD_SPEED_CERT_TEMPLATE,
    set: () => crossheadSet('E2658', CROSSHEAD_SPEED_CERT_TEMPLATE, e2658Rows(), E2658_UUC, E2658_RECORD_STANDARDS),
    directions: ['AS', 'DS'],
    outcomes: 42,
  },
];

function mockupOf(template: RecorderTemplate, args: DirectionEvaluationArgs): MockupResult {
  return evaluateMockup(template, args.rows, args.env, args.standards, {}, args.textNames);
}

/** Every cell of a result, as [where, cell], rows then summary. */
function cellsOf(result: MockupResult): Array<[string, MockupResult['summary'][string]]> {
  const cells: Array<[string, MockupResult['summary'][string]]> = [];
  result.rows.forEach((row, i) => {
    for (const [key, cell] of Object.entries(row)) cells.push([`row ${i} ${key}`, cell]);
  });
  for (const [key, cell] of Object.entries(result.summary)) cells.push([`summary ${key}`, cell]);
  return cells;
}

/** The equality the gate asks for: rows and summary, every cell, value and error (kind and message). */
function expectSameAsMockup(template: RecorderTemplate, args: DirectionEvaluationArgs): { probedHits: BranchHit[]; cells: number; errors: number } {
  const probed = probedEvaluate(template, args);
  const mockup = mockupOf(template, args);
  expect(probed.result.rows).toStrictEqual(mockup.rows);
  expect(probed.result.summary).toStrictEqual(mockup.summary);
  expect(compareWithMockup(probed.result, mockup)).toEqual([]);
  const cells = cellsOf(mockup);
  return { probedHits: probed.hits, cells: cells.length, errors: cells.filter(([, cell]) => cell.error).length };
}

function hitKeys(hits: BranchHit[]): string[] {
  return [...new Set(hits.map((hit) => hit.key))].sort();
}

// ── Task 1 — the gate ────────────────────────────────────────────────────────

describe('Phase 80G Task 1a — probed evaluation equals evaluateMockup on the real data (GATE)', () => {
  it.each(REAL_CASES)('$name: both directions, every cell, value and error', ({ template, set, directions }) => {
    const args = evaluationArgs(template, set());
    expect(args.map((a) => a.directionId)).toEqual(directions);
    for (const directionArgs of args) {
      const { cells } = expectSameAsMockup(template, directionArgs);
      expect(cells).toBeGreaterThan(0);
    }
  });

  it('the same on damaged inputs, so the error paths are compared too (awaiting-input, invalid-computation, cascades)', () => {
    // Force: an unparsable resolution (UUC_RES null), a blank reading, a row with no standard.
    const force = forceCaseSet();
    const tension = force.directions.T;
    const damagedRows = tension.rows.map((row, i) => (i === 1 ? { ...row, M_U2: null } : i === 2 ? { ...row, M_STD: '' } : row));
    const damaged: MockInputSet = { ...force, uucResolution: 'abc', directions: { ...force.directions, T: { ...tension, rows: damagedRows } } };
    // E2658: the stopwatch declared but not picked (RSTD_SW_K* awaiting-input).
    const speed = crossheadSet('E2658-unpicked', CROSSHEAD_SPEED_CERT_TEMPLATE, e2658Rows(), E2658_UUC, {
      declared: E2658_RECORD_STANDARDS.declared,
      picks: {},
    });
    // E2309: one reading of zero (a division by zero in M_E1P) and a resolution of '0' (UUC_RES null).
    const zeroRow = e2309Rows().map((row, i) => (i === 0 ? { ...row, M_B1: 0 } : row));
    const displacement = crossheadSet('E2309-zero', CROSSHEAD_REV2_TEMPLATE, zeroRow, { ...E2309_UUC, uucResolution: '0' });

    let errors = 0;
    const messages: string[] = [];
    for (const [template, set] of [
      [FORCE_REV3_TEMPLATE, damaged],
      [CROSSHEAD_SPEED_CERT_TEMPLATE, speed],
      [CROSSHEAD_REV2_TEMPLATE, displacement],
    ] as const) {
      for (const args of evaluationArgs(template, set)) {
        const outcome = expectSameAsMockup(template, args);
        errors += outcome.errors;
        for (const [, cell] of cellsOf(mockupOf(template, args))) if (cell.error) messages.push(`${cell.error.kind}: ${cell.error.message}`);
      }
    }
    expect(errors).toBeGreaterThan(0);
    expect(messages.some((m) => m.startsWith('awaiting-input'))).toBe(true);
    expect(messages.some((m) => m.startsWith('invalid-computation'))).toBe(true);
    expect(messages.some((m) => m.includes('has no value because'))).toBe(true);
  });
});

describe('Phase 80G Task 1b — branch keys are the 80F inventory\'s (GATE)', () => {
  it.each(REAL_CASES)('$name: $outcomes keys, each item#index twice, every hit key listed', ({ template, set, outcomes }) => {
    const keys = allBranchKeys(template);
    expect(keys).toHaveLength(outcomes);
    expect(buildCalculationInventory(template).counts.branchOutcomes).toBe(outcomes);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual(keys);

    const outcomesByBranch = new Map<string, string[]>();
    for (const key of keys) {
      const cut = key.lastIndexOf(':');
      const branch = key.slice(0, cut);
      outcomesByBranch.set(branch, [...(outcomesByBranch.get(branch) ?? []), key.slice(cut + 1)]);
    }
    expect(outcomesByBranch.size).toBe(outcomes / 2);
    for (const found of outcomesByBranch.values()) expect([...found].sort()).toEqual(['false', 'true']);

    const listed = new Set(keys);
    for (const args of evaluationArgs(template, set())) {
      const { hits } = probedEvaluate(template, args);
      expect(hits.length).toBeGreaterThan(0);
      for (const hit of hits) {
        expect(listed.has(hit.key)).toBe(true);
        expect(hit.key).toBe(`${hit.itemKey}#${hit.ternaryIndex}:${hit.outcome}`);
      }
    }
  });
});

// ── Task 1c — synthetic templates built from the E2658 fixture (as 80F did) ──

const BASE = CROSSHEAD_SPEED_CERT_TEMPLATE;

function synthetic(
  formulas: Array<[id: string, expression: string]>,
  customFunctions: RecorderTemplate['customFunctions'] = [],
): RecorderTemplate {
  const section = BASE.sections[0];
  const typed = section.columns.filter((column) => column.type !== 'formula');
  return {
    ...BASE,
    sections: [
      {
        ...section,
        columns: [
          ...typed,
          ...formulas.map(([id, expression], i) => ({ id, label: id, order: 100 + i, type: 'formula' as const, expression })),
        ],
      },
      ...BASE.sections.slice(1),
    ],
    customFunctions,
    summaryFields: [],
    reportBlocks: [],
  };
}

/** One Ascending row of the E2658 data with M_S set to `speed`. */
function syntheticArgs(template: RecorderTemplate, speed: number): DirectionEvaluationArgs {
  const row = { ...e2658Rows()[0], M_S: speed };
  const set = crossheadSet('SYN', template, [row], E2658_UUC, E2658_RECORD_STANDARDS);
  const args = evaluationArgs(template, { ...set, recordInputs: { ...set.recordInputs, DES: false }, directions: { AS: set.directions.AS } });
  expect(args).toHaveLength(1);
  return args[0];
}

/** Probed hits of one row, after checking the result equals evaluateMockup. */
function syntheticHits(template: RecorderTemplate, speed: number): BranchHit[] {
  const args = syntheticArgs(template, speed);
  const { probedHits } = expectSameAsMockup(template, args);
  const listed = new Set(allBranchKeys(template));
  for (const hit of probedHits) expect(listed.has(hit.key)).toBe(true);
  return probedHits;
}

describe('Phase 80G Task 1c — synthetic cases', () => {
  it('a known condition gives the known outcome, with the cell, row and no function', () => {
    const template = synthetic([['KC', '1 if M_S > 100 else 0']]);
    expect(allBranchKeys(template)).toEqual(['M_KC#0:false', 'M_KC#0:true']);
    expect(syntheticHits(template, 250)).toEqual([
      { key: 'M_KC#0:true', itemKey: 'M_KC', ternaryIndex: 0, outcome: 'true', cellKey: 'M_KC', rowIndex: 0, viaFunction: null },
    ]);
    expect(syntheticHits(template, 2)).toEqual([
      { key: 'M_KC#0:false', itemKey: 'M_KC', ternaryIndex: 0, outcome: 'false', cellKey: 'M_KC', rowIndex: 0, viaFunction: null },
    ]);
  });

  it('a nested ternary shaped like Force M_DT: the outer and inner ternary share a position, yet give distinct keys', () => {
    const expression = '(1 if M_S > 100 else 2) if M_S > 50 else (3 if M_S > 10 else 4)';
    const ternaries: ExpressionNode[] = [];
    walk(parseExpression(expression), (node) => {
      if (node.type === 'Ternary') ternaries.push(node);
    });
    expect(ternaries).toHaveLength(3);
    // The hazard 80F found: position alone cannot tell the outer from the first inner ternary.
    expect(ternaries[0].position).toEqual(ternaries[1].position);

    const template = synthetic([['NT', expression]]);
    expect(hitKeys(syntheticHits(template, 250))).toEqual(['M_NT#0:true', 'M_NT#1:true']);
    expect(hitKeys(syntheticHits(template, 60))).toEqual(['M_NT#0:true', 'M_NT#1:false']);
    expect(hitKeys(syntheticHits(template, 20))).toEqual(['M_NT#0:false', 'M_NT#2:true']);
    expect(hitKeys(syntheticHits(template, 2))).toEqual(['M_NT#0:false', 'M_NT#2:false']);
  });

  it('a function called from two columns records each call, with the calling cell and viaFunction', () => {
    const template = synthetic(
      [
        ['FA', 'f(M_S)'],
        ['FB', 'f(-M_S)'],
        ['FC', 'f(M_S) + f(-M_S)'],
      ],
      [{ name: 'f', params: ['x'], expression: '1 if x > 0 else 0' }],
    );
    expect(allBranchKeys(template)).toEqual(['f#0:false', 'f#0:true']);
    const hits = syntheticHits(template, 20);
    expect(hits.map((h) => [h.key, h.cellKey, h.viaFunction, h.rowIndex])).toEqual([
      ['f#0:true', 'M_FA', 'f', 0],
      ['f#0:false', 'M_FB', 'f', 0],
      ['f#0:true', 'M_FC', 'f', 0],
      ['f#0:false', 'M_FC', 'f', 0],
    ]);
  });

  it('a ternary in a function argument belongs to the calling cell; a function calling a function names the inner one', () => {
    const template = synthetic(
      [
        ['ARG', 'g(1 if M_S > 0 else -1)'],
        ['NEST', 'h(M_S)'],
      ],
      [
        { name: 'g', params: ['x'], expression: 'x * 2' },
        { name: 'h', params: ['x'], expression: 'g(x) + (1 if x > 1000 else 0)' },
        { name: 'k', params: ['x'], expression: '5 if x > 0 else 6' },
      ],
    );
    const hits = syntheticHits(template, 20);
    expect(hits.map((h) => [h.key, h.cellKey, h.viaFunction])).toEqual([
      ['M_ARG#0:true', 'M_ARG', null],
      ['h#0:false', 'M_NEST', 'h'],
    ]);
  });

  it('an and / or short-circuit gives no hit, though the evaluator reports the skipped side', () => {
    const template = synthetic([
      ['AND', 'M_S > 1000 and M_S > 2000'],
      ['OR', 'M_S > 1 or M_S > 2'],
      ['TAO', '1 if M_S > 1000 and M_S < 0 else 0'],
    ]);
    // The evaluator does emit branch-skipped for these (evaluator.ts:359, :365) ...
    const args = syntheticArgs(template, 20);
    let skips = 0;
    for (const expression of ['M_S > 1000 and M_S > 2000', 'M_S > 1 or M_S > 2']) {
      evaluateWithProbe(
        parseExpression(expression),
        { kind: 'row', row: args.rows[0], env: args.env, std: null, summary: {}, customFunctions: {} },
        { onEvent: (event) => void (event.type === 'branch-skipped' && skips++) },
      );
    }
    expect(skips).toBe(2);
    // ... and the probe ignores them: only the ternary of TAO is a hit.
    expect(hitKeys(syntheticHits(template, 20))).toEqual(['M_TAO#0:false']);
  });

  it('a taken branch whose cell then errors gives no hit (V27), in a column and in a function', () => {
    const template = synthetic(
      [
        ['ER', '(M_S / 0) if M_S > 0 else 1'],
        ['ERF', 'e(M_S)'],
        ['OK', '1 if M_S > 0 else 0'],
      ],
      [{ name: 'e', params: ['x'], expression: '(x / 0) if x > 0 else 0' }],
    );
    const args = syntheticArgs(template, 20);
    const mockup = mockupOf(template, args);
    expect(mockup.rows[0].M_ER.error?.kind).toBe('invalid-computation');
    expect(mockup.rows[0].M_ERF.error?.kind).toBe('invalid-computation');
    expect(hitKeys(syntheticHits(template, 20))).toEqual(['M_OK#0:true']);
    // With the other side taken, both cells have a value and their hits count.
    expect(hitKeys(syntheticHits(template, -20))).toEqual(['M_ER#0:false', 'M_OK#0:false', 'e#0:false']);
  });
});

// ── Task 1d — the hits of Reference Case no. 1 ───────────────────────────────

describe('Phase 80G Task 1d — Force Reference Case no. 1, hit keys per direction', () => {
  it('Tension and Compression: the distinct keys each direction took', () => {
    const args = evaluationArgs(FORCE_REV3_TEMPLATE, forceCaseSet());
    const byDirection = Object.fromEntries(args.map((a) => [a.directionId, hitKeys(probedEvaluate(FORCE_REV3_TEMPLATE, a).hits)]));
    // M_DT: the Tension branch with REV ticked; the Compression branch with REV ticked.
    expect(byDirection.T).toEqual(expect.arrayContaining(['M_DT#0:true', 'M_DT#1:true']));
    expect(byDirection.T).not.toContain('M_DT#0:false');
    expect(byDirection.C).toEqual(expect.arrayContaining(['M_DT#0:false', 'M_DT#2:true']));
    expect(byDirection.C).not.toContain('M_DT#0:true');
    // Counts from the Phase 80G run; the keys themselves are listed in docs/PHASE_80G_RESULT.md section 4.
    expect({ T: byDirection.T.length, C: byDirection.C.length }).toEqual({ T: 77, C: 77 });
  });
});

// ── Task 2 — the range data ──────────────────────────────────────────────────

interface RangeCase {
  name: string;
  template: RecorderTemplate;
  ranges: TemplateRanges;
}

const RANGE_CASES: RangeCase[] = [
  { name: 'Force Rev.3', template: FORCE_REV3_TEMPLATE, ranges: FORCE_RANGES },
  { name: 'E2309 Rev.2', template: CROSSHEAD_REV2_TEMPLATE, ranges: E2309_RANGES },
  { name: 'E2658', template: CROSSHEAD_SPEED_CERT_TEMPLATE, ranges: E2658_RANGES },
];

/** The typed columns and the other names the template's formulas read (80F inventory, every item). */
function inventoryReads(template: RecorderTemplate): { inputColumns: string[]; other: string[] } {
  const inputColumns = new Set<string>();
  const other = new Set<string>();
  for (const item of buildCalculationInventory(template).items) {
    for (const name of item.reads.inputColumns) inputColumns.add(name);
    for (const name of item.reads.other) other.add(name);
  }
  return { inputColumns: [...inputColumns].sort(), other: [...other].sort() };
}

function typedColumns(template: RecorderTemplate): string[] {
  return template.sections.flatMap((section) =>
    section.columns.filter((column) => column.type !== 'formula').map((column) => `${section.id}_${column.id}`),
  );
}

/** Where the range data puts a name the formulas read: a rule that generates it, or data that fixes it (V23); null = nowhere. */
function placeOf(name: string, template: RecorderTemplate, ranges: TemplateRanges): string | null {
  const round = /^ENV_TEMP_R(\d+)$/.exec(name);
  if (round) return Number(round[1]) <= template.roundCount ? `temperature (${ranges.temperature.kind})` : null;
  const input = /^DIR_IN_(.+)$/.exec(name);
  if (input) return ranges.directionInputs[input[1]] ? `direction input ${input[1]}` : null;
  const isDirection = /^DIR_IS_(.+)$/.exec(name);
  if (isDirection) {
    const direction = (template.directions ?? []).find((d) => d.id === isDirection[1]);
    return direction && ranges.checkboxes[direction.enabledBy] === 'direction' ? `directions (box ${direction.enabledBy})` : null;
  }
  const box = /^REC_(.+)$/.exec(name);
  if (box) return ranges.checkboxes[box[1]] ? `box ${box[1]} (${ranges.checkboxes[box[1]]})` : null;
  if (name === 'UUC_RES') return ranges.uucResolution.length > 0 ? 'uucResolution list' : null;
  if (name === 'UUC_TO_N') return ranges.uucUnit ? `fixed uucUnit ${ranges.uucUnit}` : null;
  if (name === 'REPORT_TO_N') return `fixed reportUnit ${String(ranges.reportUnit)}`;
  // 80G correction (V30): the standards are generated per set by the ranges' standard rules.
  const constant = /^STD_K(\d+)$/.exec(name);
  if (constant) return ranges.standards.constants[`k${constant[1]}`] ? `generated ${ranges.standards.kind} standard` : null;
  const coefficient = /^STD_C(\d+)$/.exec(name);
  if (coefficient) {
    // Load cell: C1-C3 generated, C0 / C4 / C5 = 0; displacement: the rule's fixed coefficients (absent slots 0).
    return Number(coefficient[1]) <= 5 ? `generated ${ranges.standards.kind} standard` : null;
  }
  if (name === 'STD_TO_N') return ranges.standards.outputUnit ? `generated standard's outputUnit ${ranges.standards.outputUnit}` : null;
  const recordConstant = /^RSTD_(.+)_K(\d+)$/.exec(name);
  if (recordConstant) {
    const standard = ranges.recordStandards?.find((s) => s.id === recordConstant[1]);
    return standard?.constants[`k${recordConstant[2]}`] ? 'generated record standard' : null;
  }
  return null;
}

// An independent check of a set against the Task 2 data (3b, 2b): the
// definitions of mockupRanges.ts written again here, not the generator's code.

/** The precision rule (mockupRanges.ts header). */
function byPrecision(x: number, precision: NumberPrecision): number {
  const fixed = x.toFixed(precision.decimals);
  const digits = fixed.replace('-', '').replace('.', '').replace(/^0+/, '').length;
  return precision.minSignificant !== undefined && digits < precision.minSignificant
    ? Number(x.toPrecision(precision.minSignificant))
    : Number(fixed);
}

function obeysPrecision(value: unknown, precision: NumberPrecision): value is number {
  return typeof value === 'number' && Number.isFinite(value) && byPrecision(value, precision) === value;
}

function boundFunctions(template: RecorderTemplate): Record<string, CustomFunctionBinding> {
  const bindings: Record<string, CustomFunctionBinding> = {};
  for (const fn of template.customFunctions) {
    const def = parseFunctionDefinition(customFunctionToSource(fn));
    bindings[def.name] = { name: def.name, params: def.params, body: def.body };
  }
  return bindings;
}

function baseOf(base: ValueBase, row: RecordRow, rows: RecordRow[]): number | null {
  if ('column' in base) return typeof row[base.column] === 'number' ? (row[base.column] as number) : null;
  const values = rows.map((r) => r[base.columnMax]);
  return values.length > 0 && values.every((v) => typeof v === 'number') ? Math.max(...(values as number[])) : null;
}

interface RowCheckContext {
  template: RecorderTemplate;
  ranges: TemplateRanges;
  set: MockInputSet;
  directionId: string;
  env: Record<string, CellValue>;
  functions: Record<string, CustomFunctionBinding>;
}

/** The key of the mock standard a row of `directionId` must point at (mockupRanges.ts header). */
function mockStandardKey(ranges: TemplateRanges, directionId: string): string {
  const rule = ranges.standards;
  return makeStandardKey(rule.kind === 'loadCell' ? rule.directions[directionId]?.equipmentId ?? '(none)' : rule.equipmentId, rule.equationId);
}

/** Why `row[column]` breaks its rule, or null. */
function ruleBreak(rule: RowInputRule, column: string, row: RecordRow, rows: RecordRow[], ctx: RowCheckContext): string | null {
  const value = row[column];
  switch (rule.kind) {
    case 'list':
      return typeof value === 'number' && rule.values.includes(value) ? null : 'not in the list';
    case 'standard': {
      const key = mockStandardKey(ctx.ranges, ctx.directionId);
      return value === key ? null : `not the generated standard ${key}`;
    }
    case 'range':
      return obeysPrecision(value, rule.precision) && value >= rule.min && value <= rule.max ? null : 'outside the range or its precision';
    case 'fixed':
      return value === rule.value ? null : `not ${rule.value}`;
    case 'conditional': {
      const point = row[rule.positive];
      const typed = rule.ticked.every((id) => ctx.set.recordInputs[id] === true) && typeof point === 'number' && point > 0;
      if (!typed) return value === null ? null : `not blank (${rule.ticked.join('+')} not ticked or ${rule.positive} not > 0)`;
      return ruleBreak(rule.rule, column, row, rows, ctx);
    }
    case 'deviation': {
      if (!obeysPrecision(value, rule.precision)) return 'not a number at its precision';
      const base = baseOf(rule.base, row, rows);
      if (base === null) return 'no base';
      let f: unknown = value;
      if (rule.expression) {
        const standardKey = findStandardColumnKey(ctx.template);
        const standard = standardKey ? ctx.set.standards[row[standardKey] as string] : undefined;
        f = evaluate(parseExpression(rule.expression), {
          kind: 'row',
          row: { ...row },
          env: ctx.env,
          std: standard ? buildStandardVariables(standard) : null,
          summary: {},
          customFunctions: ctx.functions,
        } as Parameters<typeof evaluate>[1]);
      }
      if (typeof f !== 'number') return 'its expression gives no number';
      if (base === 0) return f === 0 ? null : `${f} on a base of 0`;
      const p = f / base - 1;
      return p >= rule.min && p <= rule.max ? null : `deviation ${p} outside [${rule.min}, ${rule.max}]`;
    }
    case 'share': {
      if (!obeysPrecision(value, rule.precision)) return 'not a number at its precision';
      const base = baseOf(rule.base, row, rows);
      if (base === null) return 'no base';
      if (base === 0) return value === 0 ? null : `${value} on a base of 0`;
      return value / base >= rule.min && value / base <= rule.max ? null : `share ${value / base} outside [${rule.min}, ${rule.max}]`;
    }
  }
}

/** The significant-digits rule (mockupRanges.ts header): applying Number(x.toPrecision(n)) gives the value back. */
function obeysSignificant(value: unknown, digits: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number(value.toPrecision(digits)) === value;
}

/** Why a constant breaks its rule, or null. */
function constantBreak(value: unknown, rule: ConstantRule): string | null {
  if (rule.kind === 'list') return typeof value === 'number' && rule.values.includes(value) ? null : 'not in the list';
  if (!obeysSignificant(value, rule.significant.significant)) return `not at ${rule.significant.significant} significant digits`;
  return value >= rule.min && value <= rule.max ? null : `outside [${rule.min}, ${rule.max}]`;
}

/** Every constant of `constants` against `rules`: exactly the ruled names, each obeying its rule. */
function constantsViolations(where: string, constants: Record<string, number> | undefined, rules: Record<string, ConstantRule>): string[] {
  const out: string[] = [];
  const names = Object.keys(constants ?? {}).sort();
  if (names.join() !== Object.keys(rules).sort().join()) out.push(`${where} constants = ${JSON.stringify(names)}: not ${Object.keys(rules).join(', ')}`);
  for (const [name, rule] of Object.entries(rules)) {
    const why = constantBreak(constants?.[name], rule);
    if (why) out.push(`${where} ${name} = ${JSON.stringify(constants?.[name])}: ${why}`);
  }
  return out;
}

/**
 * The set's standards and record standards against the ranges' generated-
 * standard rules (80G correction, V30), by this test's own code: exactly the
 * keys of the enabled directions' (Force) or the set's one (crosshead) mock
 * standard, each obeying its rule as mockupRanges.ts defines it.
 */
function standardViolations(ranges: TemplateRanges, set: MockInputSet): string[] {
  const out: string[] = [];
  const rule = ranges.standards;
  const expected = rule.kind === 'loadCell' ? Object.keys(set.directions).map((d) => mockStandardKey(ranges, d)) : [mockStandardKey(ranges, '')];
  const given = Object.keys(set.standards);
  for (const key of given) if (!expected.includes(key)) out.push(`standard ${key}: not a generated standard of this set`);
  for (const key of expected) if (!given.includes(key)) out.push(`standard ${key}: missing`);
  for (const key of expected) {
    const standard = set.standards[key];
    if (!standard) continue;
    if (standard.outputUnit !== rule.outputUnit) out.push(`standard ${key} outputUnit = ${JSON.stringify(standard.outputUnit)}: not ${rule.outputUnit}`);
    out.push(...constantsViolations(`standard ${key}`, standard.constants, rule.constants));
    if (rule.kind === 'displacement') {
      if (JSON.stringify(standard.coefficients) !== JSON.stringify(rule.coefficients)) {
        out.push(`standard ${key} coefficients = ${JSON.stringify(standard.coefficients)}: not ${JSON.stringify(rule.coefficients)}`);
      }
      continue;
    }
    const directionId = Object.keys(rule.directions).find((d) => mockStandardKey(ranges, d) === key)!;
    const c = (i: number): number => standard.coefficients[i] ?? 0;
    if (standard.coefficients.length > 6) out.push(`standard ${key}: more than C0-C5`);
    for (const i of [0, 4, 5]) if (c(i) !== 0) out.push(`standard ${key} C${i} = ${c(i)}: not 0`);
    for (const i of [1, 2, 3]) if (!obeysSignificant(c(i), rule.coefficientDigits.significant)) out.push(`standard ${key} C${i} = ${c(i)}: not at ${rule.coefficientDigits.significant} significant digits`);
    const c1 = c(1);
    if (Math.sign(c1) !== rule.directions[directionId].sign) out.push(`standard ${key} C1 = ${c1}: wrong sign`);
    const points = set.directions[directionId].rows.map((row) => row[rule.pointColumn] as number);
    const highest = Math.max(...points);
    if (highest > 0) {
      const r = highest / Math.abs(c1);
      if (!(r >= rule.sensitivity.min && r <= rule.sensitivity.max)) out.push(`standard ${key} C1 = ${c1}: highest point / |C1| = ${r} outside [${rule.sensitivity.min}, ${rule.sensitivity.max}]`);
    } else if (!(Math.abs(c1) >= rule.zeroPointC1.min && Math.abs(c1) <= rule.zeroPointC1.max)) {
      out.push(`standard ${key} C1 = ${c1}: |C1| outside [${rule.zeroPointC1.min}, ${rule.zeroPointC1.max}] at a highest point of 0`);
    }
    for (const [i, interval] of [[2, rule.relativeC2], [3, rule.relativeC3]] as const) {
      const q = c(i) / c1;
      if (!(q >= interval.min && q <= interval.max)) out.push(`standard ${key} C${i} = ${c(i)}: C${i} / C1 = ${q} outside [${interval.min}, ${interval.max}]`);
    }
  }
  const recordRules = ranges.recordStandards ?? [];
  if (recordRules.length === 0) {
    if (set.recordStandards !== undefined) out.push(`recordStandards = ${JSON.stringify(set.recordStandards)}: the ranges have none`);
    return out;
  }
  const declared = recordRules.map(({ id, label }) => ({ id, label }));
  if (JSON.stringify(set.recordStandards?.declared) !== JSON.stringify(declared)) out.push(`recordStandards declared = ${JSON.stringify(set.recordStandards?.declared)}: not ${JSON.stringify(declared)}`);
  const picked = Object.keys(set.recordStandards?.picks ?? {}).sort();
  if (picked.join() !== recordRules.map((r) => r.id).sort().join()) out.push(`recordStandards picks = ${JSON.stringify(picked)}: not the declared ids`);
  for (const recordRule of recordRules) {
    const pick = set.recordStandards?.picks?.[recordRule.id];
    if (pick?.equipmentId !== recordRule.equipmentId) out.push(`record standard ${recordRule.id} equipmentId = ${JSON.stringify(pick?.equipmentId)}: not ${recordRule.equipmentId}`);
    out.push(...constantsViolations(`record standard ${recordRule.id}`, pick?.constants, recordRule.constants));
  }
  return out;
}

/** The rounds a record must type: every box of the round's requiredWhen ticked (V29 a), by this test's own code. */
function requiredRounds(template: RecorderTemplate, recordInputs: Record<string, boolean>): number[] {
  const settings = template.environmentRounds ?? [];
  return Array.from({ length: template.roundCount }, (_, i) => i + 1).filter((round) =>
    (settings[round - 1]?.requiredWhen ?? []).every((id) => recordInputs[id] === true),
  );
}

/** Every value of `set` outside the Task 2 data of `ranges`, as 'where = value: why'. */
function rangeViolations(template: RecorderTemplate, ranges: TemplateRanges, set: MockInputSet): string[] {
  const out: string[] = [];
  const bad = (where: string, value: unknown, why: string): void => {
    out.push(`${where} = ${JSON.stringify(value)}: ${why}`);
  };
  if (!ranges.uucResolution.includes(set.uucResolution)) bad('uucResolution', set.uucResolution, 'not in the list');
  if (set.uucUnit !== ranges.uucUnit) bad('uucUnit', set.uucUnit, `not ${ranges.uucUnit}`);
  out.push(...standardViolations(ranges, set));

  const boxIds = Object.keys(ranges.checkboxes);
  if (Object.keys(set.recordInputs).sort().join() !== [...boxIds].sort().join()) bad('recordInputs', Object.keys(set.recordInputs), 'not the boxes');
  for (const id of boxIds) {
    const rule = ranges.checkboxes[id];
    const value = set.recordInputs[id];
    if (rule === 'ticked' && value !== true) bad(`box ${id}`, value, 'must be ticked');
    if (rule === 'either' && typeof value !== 'boolean') bad(`box ${id}`, value, 'not ticked or unticked');
    if (rule === 'direction') {
      const direction = (template.directions ?? []).find((d) => d.enabledBy === id);
      if (value !== (direction !== undefined && direction.id in set.directions)) bad(`box ${id}`, value, 'does not match the directions given');
    }
  }

  const rounds = set.environment.map((r) => r.roundIndex);
  const required = requiredRounds(template, set.recordInputs);
  if (rounds.join() !== required.join()) bad('rounds', rounds, `not the required rounds ${required.join(',')}`);
  for (const round of set.environment) {
    const rule = ranges.temperature;
    const t = round.temperatureC;
    const inside = rule.kind === 'fixed' ? t === rule.value : obeysPrecision(t, rule.precision) && t >= rule.min && t <= rule.max;
    if (!inside) bad(`round ${round.roundIndex} temperature`, t, 'outside its rule');
  }

  const envByDirection = new Map(evaluationArgs(template, set).map((args) => [args.directionId, args.env]));
  const functions = boundFunctions(template);
  const columns = ranges.rows.map((r) => r.column).sort();
  const inputIds = Object.keys(ranges.directionInputs).sort();
  for (const [directionId, data] of Object.entries(set.directions)) {
    if (data.reportUnit !== ranges.reportUnit) bad(`${directionId} reportUnit`, data.reportUnit, `not ${String(ranges.reportUnit)}`);
    const ctx: RowCheckContext = { template, ranges, set, directionId, env: envByDirection.get(directionId) ?? {}, functions };
    data.rows.forEach((row, i) => {
      const keys = Object.keys(row).sort();
      if (keys.join() !== columns.join()) bad(`${directionId} row ${i} columns`, keys, 'not the ranged columns');
      for (const { column, rule } of ranges.rows) {
        const why = ruleBreak(rule, column, row, data.rows, ctx);
        if (why) bad(`${directionId} row ${i} ${column}`, row[column], why);
      }
    });
    const given = Object.keys(data.inputs ?? {}).sort();
    if (given.join() !== inputIds.join()) bad(`${directionId} inputs`, given, 'not the declared inputs');
    for (const id of inputIds) {
      const rule = ranges.directionInputs[id];
      const text = data.inputs?.[id];
      if (typeof text !== 'string' || !/^-?\d+(\.\d+)?$/.test(text)) {
        bad(`${directionId} input ${id}`, text, 'not a plain number as typed');
        continue;
      }
      const value = Number(text);
      if (rule.kind === 'fixed') {
        if (value !== rule.value) bad(`${directionId} input ${id}`, text, `not ${rule.value}`);
      } else if (!obeysPrecision(value, rule.precision)) {
        bad(`${directionId} input ${id}`, text, 'not at its precision');
      } else if (rule.kind === 'range') {
        if (value < rule.min || value > rule.max) bad(`${directionId} input ${id}`, text, 'outside the range');
      } else {
        const base = baseOf(rule.base, data.rows[0], data.rows);
        const inside = base === null ? false : base === 0 ? value === 0 : value / base >= rule.min && value / base <= rule.max;
        if (!inside) bad(`${directionId} input ${id}`, text, `share of ${base} outside [${rule.min}, ${rule.max}]`);
      }
    }
  }
  return out;
}

describe('Phase 80G Task 2a — the range data names every input the formulas read, and only typed inputs', () => {
  it.each(RANGE_CASES)('$name', ({ template, ranges }) => {
    expect(ranges.templateId).toBe(template.id);
    const reads = inventoryReads(template);
    const named = ranges.rows.map((r) => r.column);
    expect(new Set(named).size).toBe(named.length);
    // Only typed inputs - and all of them, so a generated row is complete.
    expect([...named].sort()).toEqual([...typedColumns(template)].sort());
    for (const column of reads.inputColumns) expect(named).toContain(column);
    // Every other name a formula reads is generated by a rule or fixed by the data (V23).
    expect(reads.other.filter((name) => placeOf(name, template, ranges) === null)).toEqual([]);
    // Boxes and direction inputs: exactly the template's.
    expect(Object.keys(ranges.checkboxes).sort()).toEqual([...recordCheckboxIds(template)].sort());
    for (const field of template.recordInputs ?? []) {
      if (field.type === 'checkbox' && field.mustBeTicked) expect(ranges.checkboxes[field.id]).toBe('ticked');
    }
    for (const direction of template.directions ?? []) expect(ranges.checkboxes[direction.enabledBy]).toBe('direction');
    expect(Object.keys(ranges.directionInputs).sort()).toEqual((template.directionInputs ?? []).map((i) => i.id).sort());
    // A rule names only columns listed before it.
    ranges.rows.forEach(({ column, rule: given }, i) => {
      const before = named.slice(0, i);
      const refers: string[] = [];
      if (given.kind === 'conditional') refers.push(given.positive);
      const rule: RowInputRule | DeviationRule = given.kind === 'conditional' ? given.rule : given;
      if (rule.kind === 'deviation' || rule.kind === 'share') refers.push('column' in rule.base ? rule.base.column : rule.base.columnMax);
      // A Force standard's C1 depends on the direction's highest point (80G correction, V30).
      if (rule.kind === 'standard' && ranges.standards.kind === 'loadCell') refers.push(ranges.standards.pointColumn);
      if (rule.kind === 'deviation' && rule.expression) {
        walk(parseExpression(rule.expression), (node) => {
          if (node.type === 'Identifier' && node.name !== column && named.includes(node.name)) refers.push(node.name);
        });
      }
      for (const name of refers) expect(before).toContain(name);
    });
  });

  it('the names read are the ones the prompt lists (80F inventory)', () => {
    const range = (prefix: string, from: number, to: number): string[] =>
      Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);
    const force = inventoryReads(FORCE_REV3_TEMPLATE);
    expect(force.inputColumns).toEqual(['M_PT', 'M_S1', 'M_S2', 'M_S3', 'M_S3R', 'M_U1', 'M_U2', 'M_U3']);
    expect(force.other).toEqual(
      [
        ...range('ENV_TEMP_R', 1, 16),
        ...range('DIR_IN_Z', 1, 3),
        'DIR_IS_T',
        'REC_REV',
        'UUC_RES',
        ...range('STD_C', 0, 5),
        ...range('STD_K', 1, 4),
        'STD_TO_N',
        'UUC_TO_N',
        'REPORT_TO_N',
      ].sort(),
    );
    const e2309 = inventoryReads(CROSSHEAD_REV2_TEMPLATE);
    expect(e2309.inputColumns).toEqual(['M_B1', 'M_B2', 'M_B3', 'M_PT']);
    expect(e2309.other).toEqual([...range('STD_K', 1, 4), 'UUC_RES']);
    const e2658 = inventoryReads(CROSSHEAD_SPEED_CERT_TEMPLATE);
    expect(e2658.inputColumns).toEqual(['M_EN1', 'M_EN2', 'M_EN3', 'M_S', 'M_ST1', 'M_ST2', 'M_ST3', 'M_TM1', 'M_TM2', 'M_TM3']);
    expect(e2658.other).toEqual([...range('RSTD_SW_K', 1, 3), ...range('STD_K', 1, 4), 'UUC_RES']);
  });
});

/**
 * The Reference Case no. 1 values outside the Force ranges (2b), listed, not
 * fitted. 80G correction (V29, V30): the case's real standards (CAL-FRC-003 /
 * 004) are outside the mock standard rules BY DESIGN - no real standard is
 * range data - so every row's M_STD and the set's standards are listed. Its
 * M_U3R / M_S3R (its own reverse-run readings, blank at point 0) now obey the
 * V29 b rule; the M_Sn signals are checked with the case's own standards.
 */
const RC1_OUTSIDE_FORCE_RANGES: string[] = [
  'standard CAL-FRC-003::compressive-2-20-kn: not a generated standard of this set',
  'standard CAL-FRC-003::tensile-2-20-kn: not a generated standard of this set',
  'standard CAL-FRC-004::compressive-10-100-kn: not a generated standard of this set',
  'standard CAL-FRC-004::tensile-10-100-kn: not a generated standard of this set',
  'standard MOCK-FRC-T::mock: missing',
  'standard MOCK-FRC-C::mock: missing',
  ...(['T', 'C'] as const).flatMap((direction) =>
    Array.from({ length: 10 }, (_, row) => {
      const equation = direction === 'T' ? 'tensile' : 'compressive';
      const real = row < 5 ? `CAL-FRC-003::${equation}-2-20-kn` : `CAL-FRC-004::${equation}-10-100-kn`;
      return `${direction} row ${row} M_STD = "${real}": not the generated standard MOCK-FRC-${direction}::mock`;
    }),
  ),
];

describe('Phase 80G Task 2b — Reference Case no. 1 against the Force ranges', () => {
  it('every value inside, except those listed (no range widened to fit)', () => {
    const outside = rangeViolations(FORCE_REV3_TEMPLATE, FORCE_RANGES, forceCaseSet());
    expect(outside).toEqual(RC1_OUTSIDE_FORCE_RANGES);
  });
});

// ── Task 3 — the generator and its coverage ──────────────────────────────────

const reports = new Map<string, CoverageReport>();

function reportOf({ name, template, ranges }: RangeCase): CoverageReport {
  let report = reports.get(name);
  if (!report) {
    report = generateMockupSets(template, ranges);
    reports.set(name, report);
  }
  return report;
}

const GENERATOR_TIMEOUT = 120_000;

describe('Phase 80G Task 3 — mock-up sets and branch coverage', () => {
  it.each(RANGE_CASES)(
    '3a $name: the report is JSON-serialisable and two runs give the same JSON',
    (rangeCase) => {
      const first = reportOf(rangeCase);
      const json = JSON.stringify(first);
      expect(JSON.parse(json)).toEqual(first);
      expect(JSON.stringify(generateMockupSets(rangeCase.template, rangeCase.ranges))).toBe(json);
      expect(first.seed).toBe(DEFAULT_SEED);
      expect(first.templateId).toBe(rangeCase.template.id);
    },
    GENERATOR_TIMEOUT,
  );

  it.each(RANGE_CASES)(
    '3b $name: every value of every set is inside its range (checked against the Task 2 data)',
    (rangeCase) => {
      const report = reportOf(rangeCase);
      expect(report.sets.length).toBeGreaterThan(0);
      for (const { set } of report.sets) expect({ set: set.setId, outside: rangeViolations(rangeCase.template, rangeCase.ranges, set) }).toEqual({ set: set.setId, outside: [] });
    },
    GENERATOR_TIMEOUT,
  );

  it.each(RANGE_CASES)(
    '3c $name: one row per enabled direction unless addedRowsFor is non-empty',
    (rangeCase) => {
      const report = reportOf(rangeCase);
      report.sets.forEach(({ set, newKeys }, i) => {
        expect(set.setId).toBe(`S${String(i + 1).padStart(2, '0')}`);
        const counts = Object.values(set.directions).map((d) => d.rows.length);
        expect(counts.length).toBeGreaterThan(0);
        if (set.addedRowsFor && set.addedRowsFor.length > 0) {
          for (const n of counts) expect(n).toBeGreaterThanOrEqual(2);
          for (const n of counts) expect(n).toBeLessThanOrEqual(rangeCase.template.defaultRowCount);
          expect(set.addedRowsFor).toEqual(newKeys);
        } else {
          expect(set.addedRowsFor).toBeUndefined();
          expect(counts.every((n) => n === 1)).toBe(true);
        }
      });
    },
    GENERATOR_TIMEOUT,
  );

  it.each(RANGE_CASES)(
    '3d $name: covered + notFound = allBranchKeys exactly, no overlap; newKeys re-derived from the probe',
    (rangeCase) => {
      const { template } = rangeCase;
      const report = reportOf(rangeCase);
      const keys = allBranchKeys(template);
      const missing = report.notFound.map((n) => n.key);
      expect(report.totalOutcomes).toBe(keys.length);
      expect([...report.covered].sort()).toEqual(report.covered);
      expect(report.covered.filter((key) => missing.includes(key))).toEqual([]);
      expect([...report.covered, ...missing].sort()).toEqual(keys);
      // "Not found after N tries": every row count, 1 ... defaultRowCount, with the full budget.
      for (const { tries } of report.notFound) expect(tries).toBe(DEFAULT_MAX_TRIES_PER_OUTCOME * template.defaultRowCount);
      // Each set's newKeys are what it took first, by a probed evaluation made here.
      const seen = new Set<string>();
      for (const { set, newKeys } of report.sets) {
        const hits = new Set<string>();
        for (const args of evaluationArgs(template, set)) for (const hit of probedEvaluate(template, args).hits) hits.add(hit.key);
        const fresh = [...hits].filter((key) => !seen.has(key)).sort();
        expect(newKeys).toEqual(fresh);
        expect(fresh.length).toBeGreaterThan(0);
        for (const key of hits) seen.add(key);
      }
      expect([...seen].sort()).toEqual(report.covered);
    },
    GENERATOR_TIMEOUT,
  );

  it('3e Force: M_B20#0:true is covered by a set with addedRowsFor containing it', () => {
    const report = reportOf(RANGE_CASES[0]);
    const key = 'M_B20#0:true';
    // The other possibility the prompt allows - in notFound - did not happen with the default seed and budget.
    expect(report.notFound.map((n) => n.key)).not.toContain(key);
    const covering = report.sets.find(({ newKeys }) => newKeys.includes(key));
    expect(covering?.set.addedRowsFor).toContain(key);
    for (const direction of Object.values(covering!.set.directions)) expect(direction.rows.length).toBe(2);
  }, GENERATOR_TIMEOUT);

  it.each(RANGE_CASES)(
    '3f $name: every set re-evaluated here with evaluateMockup equals probedEvaluate',
    (rangeCase) => {
      const { template } = rangeCase;
      for (const { set } of reportOf(rangeCase).sets) {
        for (const args of evaluationArgs(template, set)) {
          const probed = probedEvaluate(template, args).result;
          const mockup = mockupOf(template, args);
          expect(probed.rows).toStrictEqual(mockup.rows);
          expect(probed.summary).toStrictEqual(mockup.summary);
        }
      }
    },
    GENERATOR_TIMEOUT,
  );

  // ── 80G correction (V29, V30) ──

  /** The real standards of the Task 1 data: never in a mock-up set. */
  const REAL_STANDARDS = { ...FORCE_REV3_REFERENCE_CASE_1.inputs.standards, ...CROSSHEAD_STANDARDS };
  const REAL_EQUIPMENT_IDS = ['CAL-FRC-003', 'CAL-FRC-004', 'CAL-DMN-001', 'CAL-ELC-001'];
  const REAL_COEFFICIENTS = new Set(Object.values(REAL_STANDARDS).flatMap((s) => s.coefficients.filter((c) => c !== 0 && c !== 1)));

  it.each(RANGE_CASES)(
    '3g $name: no set holds a real standard id or constant set; every generated constant obeys its rule',
    (rangeCase) => {
      const { ranges } = rangeCase;
      for (const { set } of reportOf(rangeCase).sets) {
        // Ids: none real, at the standard level or a row's.
        for (const key of Object.keys(set.standards)) {
          expect(REAL_STANDARDS[key]).toBeUndefined();
          expect(REAL_EQUIPMENT_IDS.some((id) => key.startsWith(`${id}::`))).toBe(false);
        }
        for (const direction of Object.values(set.directions)) {
          for (const row of direction.rows) expect(Object.keys(REAL_STANDARDS)).not.toContain(row.M_STD);
        }
        for (const pick of Object.values(set.recordStandards?.picks ?? {})) expect(REAL_EQUIPMENT_IDS).not.toContain(pick!.equipmentId);
        // Numbers: no real coefficient, no real standard's whole constant set.
        const realConstantSets = [
          ...Object.values(REAL_STANDARDS).map((s) => JSON.stringify(s.constants)),
          JSON.stringify(E2658_RECORD_STANDARDS.picks!.SW!.constants),
        ];
        for (const standard of Object.values(set.standards)) {
          for (const c of standard.coefficients) expect(REAL_COEFFICIENTS.has(c)).toBe(false);
          expect(realConstantSets).not.toContain(JSON.stringify(standard.constants));
        }
        for (const pick of Object.values(set.recordStandards?.picks ?? {})) expect(realConstantSets).not.toContain(JSON.stringify(pick!.constants));
        // Every constant and coefficient obeys its rule (this test's own code, mockupRanges.ts header).
        expect({ set: set.setId, outside: standardViolations(ranges, set) }).toEqual({ set: set.setId, outside: [] });
      }
    },
    GENERATOR_TIMEOUT,
  );

  it.each(RANGE_CASES)(
    '3h $name: a round is in environment exactly when every box of its requiredWhen is ticked',
    (rangeCase) => {
      const { template } = rangeCase;
      for (const { set } of reportOf(rangeCase).sets) {
        const typed = set.environment.map((round) => round.roundIndex);
        for (let round = 1; round <= template.roundCount; round++) {
          const boxes = template.environmentRounds?.[round - 1]?.requiredWhen ?? [];
          const needed = boxes.every((id) => set.recordInputs[id] === true);
          expect({ set: set.setId, round, typed: typed.includes(round) }).toEqual({ set: set.setId, round, typed: needed });
        }
      }
    },
    GENERATOR_TIMEOUT,
  );

  it('3i Force: M_U3R / M_S3R null exactly when REV is not ticked or M_PT == 0; else M_U3R and M_F3R within +/-5 % of M_PT', () => {
    const rangeCase = RANGE_CASES[0];
    const { template } = rangeCase;
    let typedRows = 0;
    let blankRows = 0;
    for (const { set } of reportOf(rangeCase).sets) {
      const results = new Map(evaluationArgs(template, set).map((args) => [args.directionId, mockupOf(template, args)]));
      for (const [directionId, direction] of Object.entries(set.directions)) {
        direction.rows.forEach((row, i) => {
          const where = `${set.setId} ${directionId} row ${i}`;
          const point = row.M_PT as number;
          if (set.recordInputs.REV !== true || point === 0) {
            blankRows++;
            expect({ where, U3R: row.M_U3R, S3R: row.M_S3R }).toEqual({ where, U3R: null, S3R: null });
            return;
          }
          typedRows++;
          const reference = results.get(directionId)!.rows[i].M_F3R.value;
          expect(typeof row.M_U3R).toBe('number');
          expect(typeof row.M_S3R).toBe('number');
          expect(typeof reference).toBe('number');
          expect(Math.abs((row.M_U3R as number) / point - 1)).toBeLessThanOrEqual(0.05);
          expect(Math.abs((reference as number) / point - 1)).toBeLessThanOrEqual(0.05);
        });
      }
    }
    // Both cases occur in the sets.
    expect(typedRows).toBeGreaterThan(0);
    expect(blankRows).toBeGreaterThan(0);
  }, GENERATOR_TIMEOUT);

  it('3j E2309: M_T3#1:true is covered (V30 mock constants)', () => {
    const report = reportOf(RANGE_CASES[1]);
    expect(report.notFound).toEqual([]);
    expect(report.covered).toContain('M_T3#1:true');
    expect(report.covered.length).toBe(report.totalOutcomes);
  }, GENERATOR_TIMEOUT);
});
