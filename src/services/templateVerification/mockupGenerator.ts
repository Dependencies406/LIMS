/**
 * Phase 80G — the mock-up input generator and its branch coverage report
 * (V5 step 3, V17, V18, V24, V25, V27).
 *
 * `generateMockupSets(template, ranges)` makes mock-up input sets inside the
 * template's ranges (mockupRanges.ts) until every branch outcome of the
 * template (`allBranchKeys`, the 80F inventory) has been taken by a cell that
 * produced a value (V27), or the search budget of that outcome is spent. The
 * report lists the sets in order with the outcomes each covered first, the
 * covered outcomes, and every outcome not found with the number of tries made
 * for it: "not found after N tries" (V27), never "unreachable".
 *
 * DETERMINISTIC (rule a). Every choice is drawn from one seeded generator,
 * mulberry32 (below); no Math.random, no dates; every list the search walks
 * is in a fixed order (template order, range-data order, sorted keys). The
 * same template, ranges, seed and budget give the same report, byte for byte,
 * on the same JavaScript engine (Math.pow / Math.log10 here, and the formula
 * module's own functions, are the engine's).
 *
 * A CANDIDATE is a "genome": one number per value the ranges let vary — the
 * directions ticked, the 'either' boxes, the resolution's place in its list,
 * each round's temperature, per row and column a list index, a raw number
 * (range) or a relative deviation p (deviation, share, conditional), and the
 * mock standards' numbers (80G correction, V30): per Force direction r, |C1|
 * at a zero highest point, q2, q3 and K1-K4; per crosshead set K1-K4 of the
 * displacement standard and the record standards' constants. `materialise`
 * turns it into a MockInputSet by the range rules: lists as listed, raw
 * numbers rounded by the precision rule, the standards built from their genes
 * (a Force standard after its direction's points, as C1 depends on the
 * highest), a row's standard as the key of its direction's standard, a
 * deviation's value solved from base x (1 + p) (numerically when the rule has
 * an expression: the expression is evaluated with the formula module, the
 * template's functions and the row's generated standard, and solved by
 * bracketing around the linear estimate then the Illinois method), a
 * conditional value only when its boxes are ticked and its column is > 0
 * (else null), and where rounding puts a value just outside its relation, the
 * neighbouring value of the precision grid inside it. Only the rounds whose
 * requiredWhen boxes are all ticked are typed (V29 a). Every value therefore
 * obeys its rule as mockupRanges.ts defines it (rule b).
 *
 * THE SEARCH (rule c), run per outcome in sorted key order:
 *   1. One row per enabled direction (V24). For each outcome no set covers
 *      yet, up to `maxTriesPerOutcome` candidates aimed at it. A candidate is
 *      a fresh random genome (one in five, or when nothing is kept yet) or a
 *      kept set's genome — preferably one that took the other outcome of the
 *      same ternary (its condition is reached), else one that took any
 *      outcome of the same item — changed by 1 to 3 mutations. A mutation
 *      picks, four times in five, one of the values the outcome's item depends
 *      on (the 80F inventory's reads, followed through formula columns,
 *      summaries and functions, and for a function through its callers), and
 *      redraws it, sets it to an end of its range, sets a deviation to 0,
 *      gives its sibling columns (same rule, e.g. M_U1-M_U3) the same value,
 *      shifts the siblings together, or steps a list; or it zeroes every
 *      deviation, or makes one row's runs identical. Draws of a deviation mix
 *      uniform, log-uniform magnitudes (so thresholds at 0.05 % and at 3 % are
 *      both met), the ends, and 0.
 *   2. For outcomes still not covered: the same with 2 rows per enabled
 *      direction, then 3, ... up to template.defaultRowCount (rule b); a set
 *      kept here lists in `addedRowsFor` the outcomes it covered first.
 *   3. A set is kept only if it covers an outcome no earlier set covered.
 *      Then the fewest sets: a greedy cover of the one-row sets' outcomes by
 *      one-row sets, then of the remaining outcomes by multi-row sets; the
 *      chosen sets keep generation order, any that then covers nothing new is
 *      dropped, and they are numbered S01, S02, ... in that order.
 * Every kept set is checked when kept (rule d): evaluationArgs must not
 * throw, and for every enabled direction the probed result must equal
 * evaluateMockup's rows and summary cell by cell, else this throws.
 *
 * Pure: no Firestore, no React, no dates, no Math.random, no file or network.
 */

import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import {
  evaluate,
  parseExpression,
  walk,
  type CellValue,
  type CustomFunctionBinding,
  type ExpressionNode,
} from '../../modules/recorder/formula';
import { evaluateMockup, findStandardColumnKey, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, requiredRoundIndexes, type RecordStandardEnv } from '../recordEnvironment';
import { recordCheckboxIds } from '../recorderTemplateValidation';
import { buildStandardVariables, makeStandardKey, type StandardVariableSource } from '../referenceStandardVariables';
import { buildCalculationInventory } from './calculationInventory';
import { evaluationArgs, type MockDirectionInput, type MockInputSet } from './mockupInputSet';
import type {
  ConstantRule,
  DeviationRule,
  DirectionInputRule,
  LoadCellStandardsRule,
  NumberPrecision,
  RangeRule,
  RowInputRule,
  TemplateRanges,
  ValueBase,
} from './mockupRanges';
import { allBranchKeys, buildCustomFunctions, compareWithMockup, prepareProbedEvaluation, type PreparedProbe } from './probedEvaluation';

export interface CoverageReport {
  templateId: string;
  templateVersion: number | null;
  /** In order; newKeys = keys first covered by this set (sorted). */
  sets: Array<{ set: MockInputSet; newKeys: string[] }>;
  /** Sorted. */
  covered: string[];
  /** "Not found after N tries" (V27), never "unreachable"; sorted by key. */
  notFound: Array<{ key: string; tries: number }>;
  /** = allBranchKeys(template).length */
  totalOutcomes: number;
  seed: number;
}

export interface GeneratorOptions {
  seed?: number;
  /** Candidate sets per outcome, per row count (1, 2, ... defaultRowCount). */
  maxTriesPerOutcome?: number;
}

/** The default seed (docs/PHASE_80G_RESULT.md section 6). */
export const DEFAULT_SEED = 8007;
/** The default budget: candidate sets per outcome per row count. */
export const DEFAULT_MAX_TRIES_PER_OUTCOME = 100;

// ── The seeded generator ─────────────────────────────────────────────────────

/**
 * mulberry32 (Tommy Ettinger, 2017): a 32-bit state advanced by 0x6D2B79F5
 * each call and mixed by xor-shifts and multiplications; returns [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Random {
  private readonly next: () => number;
  constructor(next: () => number) {
    this.next = next;
  }
  float(): number {
    return this.next();
  }
  /** 0 ... n - 1 */
  int(n: number): number {
    return Math.floor(this.next() * n);
  }
  pick<T>(items: readonly T[]): T {
    return items[this.int(items.length)];
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
}

// ── Numbers as typed ─────────────────────────────────────────────────────────

/** Digits of a decimal text, without sign, point and leading zeros. */
function significantDigits(text: string): number {
  return text.replace('-', '').replace('.', '').replace(/^0+/, '').length;
}

/** The precision rule (mockupRanges.ts): round to the decimals, or to minSignificant digits when that leaves fewer. */
export function applyPrecision(x: number, precision: NumberPrecision): number {
  const fixed = x.toFixed(precision.decimals);
  const rounded =
    precision.minSignificant !== undefined && significantDigits(fixed) < precision.minSignificant
      ? Number(x.toPrecision(precision.minSignificant))
      : Number(fixed);
  return rounded === 0 ? 0 : rounded; // never -0
}

/** The spacing of the precision grid at `value`. */
function precisionStep(value: number, precision: NumberPrecision): number {
  if (
    precision.minSignificant !== undefined &&
    value !== 0 &&
    significantDigits(value.toFixed(precision.decimals)) < precision.minSignificant
  ) {
    return 10 ** (Math.floor(Math.log10(Math.abs(value))) - precision.minSignificant + 1);
  }
  return 10 ** -precision.decimals;
}

/**
 * `x` rounded by the precision rule; when the rounded value breaks `holds`
 * (rounding crossed an edge of the rule), the neighbouring grid value on x's
 * side, then on the other; null when none holds.
 */
function roundInside(x: number, precision: NumberPrecision, holds: (value: number) => boolean): number | null {
  const value = applyPrecision(x, precision);
  if (holds(value)) return value;
  const step = precisionStep(value, precision);
  const towardX = x >= value ? 1 : -1;
  for (const direction of [towardX, -towardX]) {
    const neighbour = applyPrecision(value + direction * step, precision);
    if (neighbour !== value && holds(neighbour)) return neighbour;
  }
  return null;
}

/** The significant-digits rule (mockupRanges.ts): Number(x.toPrecision(n)), never -0. */
export function applySignificant(x: number, digits: number): number {
  const rounded = Number(x.toPrecision(digits));
  return rounded === 0 ? 0 : rounded;
}

/**
 * `x` rounded to `digits` significant digits; when that breaks `holds`, the
 * neighbouring value at that precision on x's side, then on the other; null
 * when none holds.
 */
function roundSignificantInside(x: number, digits: number, holds: (value: number) => boolean): number | null {
  const value = applySignificant(x, digits);
  if (holds(value)) return value;
  if (value === 0) return null;
  const step = 10 ** (Math.floor(Math.log10(Math.abs(value))) - digits + 1);
  const towardX = x >= value ? 1 : -1;
  for (const direction of [towardX, -towardX]) {
    const neighbour = applySignificant(value + direction * step, digits);
    if (neighbour !== value && holds(neighbour)) return neighbour;
  }
  return null;
}

/** A number as a person types it: plain decimal digits, never exponent notation. */
export function plainNumberText(value: number): string {
  const text = String(value);
  const match = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
  if (!match) return text;
  const [, sign, lead, fraction = '', exponentText] = match;
  const exponent = Number(exponentText);
  const digits = lead + fraction;
  if (exponent < 0) return `${sign}0.${'0'.repeat(-exponent - 1)}${digits}`;
  const point = exponent + 1;
  return digits.length <= point
    ? `${sign}${digits}${'0'.repeat(point - digits.length)}`
    : `${sign}${digits.slice(0, point)}.${digits.slice(point)}`;
}

// ── Genomes ──────────────────────────────────────────────────────────────────

type Genes = Record<string, number>;

interface Genome {
  /** Enabled directions, template order, never empty. */
  directions: string[];
  /** The 'either' boxes. */
  either: Record<string, boolean>;
  /** Index into ranges.uucResolution. */
  resolution: number;
  /** Raw temperature per round (range rule only), rounds 1 ... roundCount; only required rounds are typed. */
  temperatures: number[];
  /** Per direction (every template direction, so ticking one keeps its genes): per row, per gene column. */
  rows: Record<string, Genes[]>;
  /** Per direction: per direction input with a gene. */
  inputs: Record<string, Genes>;
  /** Per standard slot (Force: every template direction; crosshead: SET_SLOT): the mock standard's genes (V30). */
  standards: Record<string, Genes>;
  /** Per declared record standard id: its mock constants' genes (V30). */
  recordStandards: Record<string, Genes>;
}

/** The one standard slot of a set whose standard serves every direction (crosshead). */
const SET_SLOT = 'set';

type Locus =
  | { kind: 'directions' }
  | { kind: 'either'; id: string }
  | { kind: 'resolution' }
  | { kind: 'temperature'; index: number }
  | { kind: 'cell'; direction: string; row: number; column: string }
  | { kind: 'input'; direction: string; id: string }
  | { kind: 'standard'; slot: string; gene: string }
  | { kind: 'recordStandard'; id: string; gene: string };

/** A value marking a row value that cannot be made (null is a value: a blank cell). */
const CANNOT: unique symbol = Symbol('cannot');

type Operator = 'redraw' | 'extreme' | 'neutral' | 'equalize' | 'shift' | 'step' | 'allNeutral' | 'identicalRuns';

/** Operators and their weights. */
const OPERATORS: ReadonlyArray<readonly [Operator, number]> = [
  ['redraw', 4],
  ['extreme', 1],
  ['neutral', 1],
  ['equalize', 1.5],
  ['shift', 1.5],
  ['step', 0.5],
  ['allNeutral', 0.5],
  ['identicalRuns', 1],
];

/** Everything about a run that does not change while it searches. */
interface Context {
  template: RecorderTemplate;
  ranges: TemplateRanges;
  rng: Random;
  probe: PreparedProbe;
  keys: string[];
  customFunctions: Record<string, CustomFunctionBinding>;
  expressions: Map<string, ExpressionNode>;
  standardColumnKey: string | null;
  checkboxIds: string[];
  directionIds: string[];
  directionByBox: Map<string, string>;
  inputIds: string[];
  rowRules: Map<string, RowInputRule>;
  /** Row columns with a gene, range-data order. */
  geneColumns: string[];
  /** Direction inputs with a gene, template order. */
  geneInputs: string[];
  /** Sibling gene columns: the same rule but for the column itself (e.g. M_U1-M_U3). */
  rowGroups: string[][];
  inputGroups: string[][];
  /** Item key -> every name its value depends on (typed columns and env names). */
  influence: Map<string, Set<string>>;
  /** The standard slots: Force, every template direction; crosshead, [SET_SLOT]. */
  standardSlots: string[];
  /** The genes of one standard slot and how each is drawn (the same for every slot). */
  standardGenes: Array<[string, RowInputRule]>;
  /** Per declared record standard id: its genes and how each is drawn. */
  recordStandardGenes: Map<string, Array<[string, RowInputRule]>>;
}

interface Kept {
  genome: Genome;
  set: MockInputSet;
  hits: Set<string>;
  items: Set<string>;
  rowsPerDirection: number;
  /** Generation order among kept sets. */
  index: number;
}

interface SearchState {
  kept: Kept[];
  covered: Set<string>;
  tries: Map<string, number>;
  candidates: number;
}

const EMPTY = new Set<string>();

/** The rule a cell's gene is drawn by: a conditional rule's inner rule, else the rule itself. */
function geneRule<R extends RowInputRule | DirectionInputRule>(rule: R): R | DeviationRule {
  return rule.kind === 'conditional' ? rule.rule : rule;
}

function hasGene(rule: RowInputRule | DirectionInputRule): boolean {
  const drawn = geneRule(rule);
  return drawn.kind === 'list' || drawn.kind === 'range' || drawn.kind === 'deviation' || drawn.kind === 'share';
}

/** How a gene of a standard constant is drawn: a raw number in its range, or a list index. */
function constantGene(rule: ConstantRule): RowInputRule {
  return rule.kind === 'list'
    ? { kind: 'list', values: rule.values }
    : { kind: 'range', min: rule.min, max: rule.max, precision: { decimals: 0 } };
}

/**
 * The genes of one standard slot. Force: r (the signal at the highest point),
 * c1 (|C1| when the highest point is 0), q2, q3 (C2 / C1, C3 / C1, drawn as
 * relative values, 0 included) and the constants. Crosshead: the constants.
 * (A range gene's precision is not used: the standard's own rule rounds.)
 */
function standardGeneRules(ranges: TemplateRanges): Array<[string, RowInputRule]> {
  const rule = ranges.standards;
  const constants = Object.entries(rule.constants).map(([name, c]): [string, RowInputRule] => [name, constantGene(c)]);
  if (rule.kind === 'displacement') return constants;
  const raw = (min: number, max: number): RowInputRule => ({ kind: 'range', min, max, precision: { decimals: 0 } });
  const relative = (min: number, max: number): RowInputRule => ({ kind: 'share', base: { column: rule.pointColumn }, min, max, precision: { decimals: 0 } });
  return [
    ['r', raw(rule.sensitivity.min, rule.sensitivity.max)],
    ['c1', raw(rule.zeroPointC1.min, rule.zeroPointC1.max)],
    ['q2', relative(rule.relativeC2.min, rule.relativeC2.max)],
    ['q3', relative(rule.relativeC3.min, rule.relativeC3.max)],
    ...constants,
  ];
}

function hasBounds(
  rule: RowInputRule | DirectionInputRule,
): rule is Extract<RowInputRule | DirectionInputRule, { min: number; max: number }> {
  return rule.kind === 'range' || rule.kind === 'deviation' || rule.kind === 'share';
}

function baseColumn(base: ValueBase): string {
  return 'column' in base ? base.column : base.columnMax;
}

/** Siblings share this; the column itself and an expression's text are left out (a conditional rule: its inner rule). */
function geneSignature(ruleGiven: RowInputRule | DirectionInputRule): string | null {
  const rule = geneRule(ruleGiven);
  switch (rule.kind) {
    case 'list':
      return JSON.stringify(['list', rule.values]);
    case 'range':
      return JSON.stringify(['range', rule.min, rule.max, rule.precision]);
    case 'deviation':
      return JSON.stringify(['deviation', rule.base, rule.min, rule.max, rule.precision, rule.expression !== undefined]);
    case 'share':
      return JSON.stringify(['share', rule.base, rule.min, rule.max, rule.precision]);
    default:
      return null;
  }
}

function siblingGroups(entries: Array<[string, RowInputRule | DirectionInputRule]>): string[][] {
  const groups = new Map<string, string[]>();
  for (const [name, rule] of entries) {
    const signature = geneSignature(rule);
    if (signature === null) continue;
    groups.set(signature, [...(groups.get(signature) ?? []), name]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampIndex(index: number, length: number): number {
  return Math.min(length - 1, Math.max(0, index));
}

function itemKeyOf(key: string): string {
  return key.slice(0, key.lastIndexOf('#'));
}

/** A relative value p in [min, max]: uniform, a log-uniform magnitude, an end, or 0. */
function drawRelative(rng: Random, min: number, max: number): number {
  const r = rng.float();
  if (r < 0.3) return min + (max - min) * rng.float();
  if (r < 0.7) {
    const width = Math.max(Math.abs(min), Math.abs(max));
    const magnitude = width * 10 ** (-4 * rng.float());
    const positive = max <= 0 ? false : min >= 0 ? true : rng.chance(0.5);
    return clamp(positive ? magnitude : -magnitude, min, max);
  }
  if (r < 0.85) return rng.chance(0.5) ? min : max;
  return min <= 0 && max >= 0 ? 0 : min + (max - min) * rng.float();
}

/** A raw number in [min, max]: uniform, log-uniform (positive ranges), or an end. */
function drawInRange(rng: Random, min: number, max: number): number {
  const r = rng.float();
  if (r < 0.5) return min + (max - min) * rng.float();
  if (r < 0.8) return min > 0 ? min * (max / min) ** rng.float() : min + (max - min) * rng.float();
  return rng.chance(0.5) ? min : max;
}

/** A common shift for siblings: a log-uniform magnitude up to half the rule's width, either sign. */
function drawDelta(rng: Random, width: number): number {
  const magnitude = (width / 2) * 10 ** (-3 * rng.float());
  return rng.chance(0.5) ? magnitude : -magnitude;
}

function drawGene(rng: Random, ruleGiven: RowInputRule | DirectionInputRule): number | undefined {
  const rule = geneRule(ruleGiven);
  switch (rule.kind) {
    case 'list':
      return rng.int(rule.values.length);
    case 'range':
      return drawInRange(rng, rule.min, rule.max);
    case 'deviation':
    case 'share':
      return drawRelative(rng, rule.min, rule.max);
    default:
      return undefined;
  }
}

function weightedPick<T>(rng: Random, weighted: ReadonlyArray<readonly [T, number]>): T {
  const total = weighted.reduce((sum, [, weight]) => sum + weight, 0);
  let r = rng.float() * total;
  for (const [item, weight] of weighted) {
    r -= weight;
    if (r < 0) return item;
  }
  return weighted[weighted.length - 1][0];
}

function cloneGenome(genome: Genome): Genome {
  return JSON.parse(JSON.stringify(genome)) as Genome;
}

function randomDirections(ctx: Context): string[] {
  const n = ctx.directionIds.length;
  const mask = 1 + ctx.rng.int(2 ** n - 1);
  return ctx.directionIds.filter((_, i) => ((mask >> i) & 1) === 1);
}

function equalizeGroups(genes: Genes, groups: string[][]): void {
  for (const group of groups) for (const name of group) genes[name] = genes[group[0]];
}

function randomRowGenes(ctx: Context): Genes {
  const genes: Genes = {};
  for (const column of ctx.geneColumns) genes[column] = drawGene(ctx.rng, ctx.rowRules.get(column)!)!;
  if (ctx.rng.chance(0.3)) equalizeGroups(genes, ctx.rowGroups);
  return genes;
}

function randomInputGenes(ctx: Context): Genes {
  const genes: Genes = {};
  for (const id of ctx.geneInputs) genes[id] = drawGene(ctx.rng, ctx.ranges.directionInputs[id])!;
  if (ctx.rng.chance(0.3)) equalizeGroups(genes, ctx.inputGroups);
  return genes;
}

function randomGenesBy(ctx: Context, rules: Array<[string, RowInputRule]>): Genes {
  const genes: Genes = {};
  for (const [name, rule] of rules) genes[name] = drawGene(ctx.rng, rule)!;
  return genes;
}

function randomGenome(ctx: Context, rowsPerDirection: number): Genome {
  const genome: Genome = {
    directions: randomDirections(ctx),
    either: {},
    resolution: ctx.rng.int(ctx.ranges.uucResolution.length),
    temperatures: [],
    rows: {},
    inputs: {},
    standards: {},
    recordStandards: {},
  };
  for (const slot of ctx.standardSlots) genome.standards[slot] = randomGenesBy(ctx, ctx.standardGenes);
  for (const [id, rules] of ctx.recordStandardGenes) genome.recordStandards[id] = randomGenesBy(ctx, rules);
  for (const id of ctx.checkboxIds) {
    if (ctx.ranges.checkboxes[id] === 'either') genome.either[id] = ctx.rng.chance(0.5);
  }
  const temperature = ctx.ranges.temperature;
  if (temperature.kind === 'range') {
    for (let i = 0; i < ctx.template.roundCount; i++) genome.temperatures.push(drawInRange(ctx.rng, temperature.min, temperature.max));
  }
  for (const id of ctx.directionIds) {
    genome.rows[id] = Array.from({ length: rowsPerDirection }, () => randomRowGenes(ctx));
    genome.inputs[id] = randomInputGenes(ctx);
  }
  return genome;
}

function setRowCount(ctx: Context, genome: Genome, rowsPerDirection: number): void {
  for (const id of ctx.directionIds) {
    const rows = genome.rows[id].slice(0, rowsPerDirection);
    while (rows.length < rowsPerDirection) rows.push(randomRowGenes(ctx));
    genome.rows[id] = rows;
  }
}

// ── Where a change can matter ────────────────────────────────────────────────

/** Item key -> the typed columns and env names its value depends on (80F reads, followed). */
function influenceByItem(template: RecorderTemplate): Map<string, Set<string>> {
  const items = new Map(buildCalculationInventory(template).items.map((item) => [item.key, item]));
  const memo = new Map<string, Set<string>>();
  const visiting = new Set<string>();
  const dependsOn = (key: string): Set<string> => {
    const known = memo.get(key);
    if (known) return known;
    const names = new Set<string>();
    const item = items.get(key);
    if (!item || visiting.has(key)) return names;
    visiting.add(key);
    for (const name of [...item.reads.inputColumns, ...item.reads.other]) names.add(name);
    for (const next of [...item.reads.formulaColumns, ...item.reads.summaries, ...item.reads.functions]) {
      for (const name of dependsOn(next)) names.add(name);
    }
    visiting.delete(key);
    memo.set(key, names);
    return names;
  };
  const callers = (fn: string): string[] => {
    const found: string[] = [];
    const queue = [fn];
    const seen = new Set(queue);
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const item of items.values()) {
        if (!item.reads.functions.includes(current) || seen.has(item.key)) continue;
        seen.add(item.key);
        found.push(item.key);
        if (item.kind === 'function') queue.push(item.key);
      }
    }
    return found;
  };
  const result = new Map<string, Set<string>>();
  for (const item of items.values()) {
    const names = new Set(dependsOn(item.key));
    // A function's values come from its callers' arguments.
    if (item.kind === 'function') for (const caller of callers(item.key)) for (const name of dependsOn(caller)) names.add(name);
    result.set(item.key, names);
  }
  return result;
}

/** The record's boxes as the genome ticks them. */
function recordInputsOf(ctx: Context, genome: Genome): Record<string, boolean> {
  const recordInputs: Record<string, boolean> = {};
  for (const id of ctx.checkboxIds) {
    const rule = ctx.ranges.checkboxes[id];
    recordInputs[id] =
      rule === 'ticked' ? true : rule === 'either' ? genome.either[id] === true : genome.directions.includes(ctx.directionByBox.get(id) ?? '');
  }
  return recordInputs;
}

/** The standard slots in use: Force, the enabled directions; crosshead, the set's one. */
function enabledStandardSlots(ctx: Context, genome: Genome): string[] {
  return ctx.ranges.standards.kind === 'loadCell' ? genome.directions : ctx.standardSlots;
}

function allLoci(ctx: Context, genome: Genome): Locus[] {
  const loci: Locus[] = [];
  if (ctx.directionIds.length > 1) loci.push({ kind: 'directions' });
  for (const id of ctx.checkboxIds) if (ctx.ranges.checkboxes[id] === 'either') loci.push({ kind: 'either', id });
  if (ctx.ranges.uucResolution.length > 1) loci.push({ kind: 'resolution' });
  if (genome.temperatures.length > 0) {
    // Only the rounds this genome types (V29 a).
    for (const round of requiredRoundIndexes(ctx.template, recordInputsOf(ctx, genome))) loci.push({ kind: 'temperature', index: round - 1 });
  }
  for (const direction of genome.directions) {
    genome.rows[direction].forEach((_, row) => {
      for (const column of ctx.geneColumns) loci.push({ kind: 'cell', direction, row, column });
    });
    for (const id of ctx.geneInputs) loci.push({ kind: 'input', direction, id });
  }
  for (const slot of enabledStandardSlots(ctx, genome)) {
    for (const [gene] of ctx.standardGenes) loci.push({ kind: 'standard', slot, gene });
  }
  for (const [id, rules] of ctx.recordStandardGenes) for (const [gene] of rules) loci.push({ kind: 'recordStandard', id, gene });
  return loci;
}

/** The loci behind a set of names (typed columns and env names). */
function lociFor(ctx: Context, genome: Genome, names: Set<string>): Locus[] {
  if (names.size === 0) return [];
  const columns = new Set<string>();
  const temperatures = new Set<number>();
  const inputs = new Set<string>();
  const either = new Set<string>();
  const standardGenes = new Set<string>();
  const recordGenes = new Set<string>();
  let directions = false;
  let resolution = false;
  const addBox = (id: string): void => {
    const rule = ctx.ranges.checkboxes[id];
    if (rule === 'either') either.add(id);
    if (rule === 'direction') directions = true;
  };
  const addColumn = (column: string, seen: Set<string>): void => {
    if (seen.has(column)) return;
    seen.add(column);
    const given = ctx.rowRules.get(column);
    if (!given) return;
    if (hasGene(given)) columns.add(column);
    if (given.kind === 'conditional') {
      for (const id of given.ticked) addBox(id);
      addColumn(given.positive, seen);
    }
    const rule = geneRule(given);
    if (rule.kind === 'deviation' || rule.kind === 'share') addColumn(baseColumn(rule.base), seen);
  };
  // A STD_* name: its own gene of the direction's standard (80G correction, V30);
  // Force C1-C3 also depend on the direction's highest point.
  const standardRule = ctx.ranges.standards;
  const addStandardName = (name: string): void => {
    const constant = /^STD_K(\d+)$/.exec(name);
    if (constant) {
      standardGenes.add(`k${constant[1]}`);
      return;
    }
    const coefficient = /^STD_C(\d+)$/.exec(name);
    if (!coefficient || standardRule.kind !== 'loadCell') return; // crosshead coefficients and STD_TO_N are fixed
    const index = Number(coefficient[1]);
    if (index < 1 || index > 3) return; // C0, C4, C5 are 0
    standardGenes.add('r');
    standardGenes.add('c1');
    if (index > 1) standardGenes.add(`q${index}`);
    addColumn(standardRule.pointColumn, new Set());
  };
  for (const name of names) {
    let match: RegExpExecArray | null;
    if (ctx.rowRules.has(name)) addColumn(name, new Set());
    else if ((match = /^ENV_TEMP_R(\d+)$/.exec(name))) temperatures.add(Number(match[1]) - 1);
    else if ((match = /^DIR_IN_(.+)$/.exec(name))) inputs.add(match[1]);
    else if (/^DIR_IS_/.test(name)) directions = true;
    else if ((match = /^REC_(.+)$/.exec(name))) addBox(match[1]);
    else if (name === 'UUC_RES') resolution = true;
    else if ((match = /^RSTD_(.+)_K(\d+)$/.exec(name))) recordGenes.add(`${match[1]}/k${match[2]}`);
    else if (/^STD_/.test(name)) addStandardName(name);
  }
  return allLoci(ctx, genome).filter((locus) => {
    switch (locus.kind) {
      case 'directions':
        return directions;
      case 'either':
        return either.has(locus.id);
      case 'resolution':
        return resolution;
      case 'temperature':
        return temperatures.has(locus.index);
      case 'cell':
        return columns.has(locus.column);
      case 'input':
        return inputs.has(locus.id);
      case 'standard':
        return standardGenes.has(locus.gene);
      case 'recordStandard':
        return recordGenes.has(`${locus.id}/${locus.gene}`);
    }
  });
}

// ── Mutations ────────────────────────────────────────────────────────────────

function mutateGene(
  ctx: Context,
  genes: Genes,
  name: string,
  rule: RowInputRule | DirectionInputRule,
  groups: string[][],
  operator: Operator,
): void {
  const group = groups.find((g) => g.includes(name)) ?? [name];
  switch (operator) {
    case 'extreme':
      if (rule.kind === 'list') {
        genes[name] = ctx.rng.chance(0.5) ? 0 : rule.values.length - 1;
        return;
      }
      if (hasBounds(rule)) {
        genes[name] = ctx.rng.chance(0.5) ? rule.min : rule.max;
        return;
      }
      break;
    case 'neutral':
      if ((rule.kind === 'deviation' || rule.kind === 'share') && rule.min <= 0 && rule.max >= 0) {
        genes[name] = 0;
        return;
      }
      break;
    case 'equalize':
      if (group.length > 1) {
        for (const sibling of group) genes[sibling] = genes[name];
        return;
      }
      break;
    case 'shift':
      if (hasBounds(rule)) {
        const delta = drawDelta(ctx.rng, rule.max - rule.min);
        for (const sibling of group) genes[sibling] = clamp(genes[sibling] + delta, rule.min, rule.max);
        return;
      }
      break;
    case 'step':
      if (rule.kind === 'list') {
        genes[name] = clampIndex(genes[name] + (ctx.rng.chance(0.5) ? 1 : -1), rule.values.length);
        return;
      }
      break;
    default:
      break;
  }
  const drawn = drawGene(ctx.rng, rule);
  if (drawn !== undefined) genes[name] = drawn;
}

function applyOperator(ctx: Context, genome: Genome, locus: Locus, operator: Operator): void {
  switch (locus.kind) {
    case 'directions':
      genome.directions = randomDirections(ctx);
      return;
    case 'either':
      genome.either[locus.id] = !genome.either[locus.id];
      return;
    case 'resolution': {
      const n = ctx.ranges.uucResolution.length;
      if (operator === 'step') genome.resolution = clampIndex(genome.resolution + (ctx.rng.chance(0.5) ? 1 : -1), n);
      else if (operator === 'extreme') genome.resolution = ctx.rng.chance(0.5) ? 0 : n - 1;
      else genome.resolution = ctx.rng.int(n);
      return;
    }
    case 'temperature': {
      const rule = ctx.ranges.temperature as RangeRule;
      genome.temperatures[locus.index] =
        operator === 'extreme' ? (ctx.rng.chance(0.5) ? rule.min : rule.max) : drawInRange(ctx.rng, rule.min, rule.max);
      return;
    }
    case 'cell':
      mutateGene(ctx, genome.rows[locus.direction][locus.row], locus.column, geneRule(ctx.rowRules.get(locus.column)!), ctx.rowGroups, operator);
      return;
    case 'input':
      mutateGene(ctx, genome.inputs[locus.direction], locus.id, ctx.ranges.directionInputs[locus.id], ctx.inputGroups, operator);
      return;
    case 'standard': {
      const rule = ctx.standardGenes.find(([gene]) => gene === locus.gene)![1];
      mutateGene(ctx, genome.standards[locus.slot], locus.gene, rule, [], operator);
      return;
    }
    case 'recordStandard': {
      const rule = ctx.recordStandardGenes.get(locus.id)!.find(([gene]) => gene === locus.gene)![1];
      mutateGene(ctx, genome.recordStandards[locus.id], locus.gene, rule, [], operator);
      return;
    }
  }
}

function isNeutralizable(rule: RowInputRule | DirectionInputRule): boolean {
  return (rule.kind === 'deviation' || rule.kind === 'share') && rule.min <= 0 && rule.max >= 0;
}

function mutate(ctx: Context, genome: Genome, target: string): void {
  const operator = weightedPick(ctx.rng, OPERATORS);
  if (operator === 'allNeutral') {
    for (const direction of genome.directions) {
      for (const genes of genome.rows[direction]) {
        for (const column of ctx.geneColumns) {
          if (isNeutralizable(geneRule(ctx.rowRules.get(column)!))) genes[column] = 0;
        }
      }
      for (const id of ctx.geneInputs) {
        if (isNeutralizable(ctx.ranges.directionInputs[id])) genome.inputs[direction][id] = 0;
      }
    }
    // A Force standard's q2, q3 (a linear standard).
    for (const slot of enabledStandardSlots(ctx, genome)) {
      for (const [gene, rule] of ctx.standardGenes) if (isNeutralizable(rule)) genome.standards[slot][gene] = 0;
    }
    return;
  }
  if (operator === 'identicalRuns') {
    const direction = ctx.rng.pick(genome.directions);
    const rows = genome.rows[direction];
    equalizeGroups(rows[ctx.rng.int(rows.length)], ctx.rowGroups);
    return;
  }
  const every = allLoci(ctx, genome);
  if (every.length === 0) return;
  const focus = lociFor(ctx, genome, ctx.influence.get(itemKeyOf(target)) ?? EMPTY);
  const locus = ctx.rng.pick(focus.length > 0 && ctx.rng.chance(0.8) ? focus : every);
  applyOperator(ctx, genome, locus, operator);
}

/** Kept sets to start from, nearest the target first: its other outcome, then its item, then any. */
function parentsFor(state: SearchState, target: string): Kept[] {
  const cut = target.lastIndexOf(':');
  const opposite = `${target.slice(0, cut)}:${target.slice(cut + 1) === 'true' ? 'false' : 'true'}`;
  const sameBranch = state.kept.filter((kept) => kept.hits.has(opposite));
  if (sameBranch.length > 0) return sameBranch;
  const item = itemKeyOf(target);
  const sameItem = state.kept.filter((kept) => kept.items.has(item));
  return sameItem.length > 0 ? sameItem : state.kept;
}

function propose(ctx: Context, state: SearchState, target: string, rowsPerDirection: number): Genome {
  const parents = parentsFor(state, target);
  let genome: Genome;
  if (parents.length === 0 || ctx.rng.chance(0.2)) {
    genome = randomGenome(ctx, rowsPerDirection);
  } else {
    genome = cloneGenome(ctx.rng.pick(parents).genome);
    setRowCount(ctx, genome, rowsPerDirection);
    if (rowsPerDirection > 1 && ctx.rng.chance(0.5)) {
      const direction = ctx.rng.pick(genome.directions);
      genome.rows[direction][ctx.rng.int(rowsPerDirection)] = randomRowGenes(ctx);
    }
  }
  const r = ctx.rng.float();
  const count = r < 0.5 ? 1 : r < 0.8 ? 2 : 3;
  for (let i = 0; i < count; i++) mutate(ctx, genome, target);
  return genome;
}

// ── From genome to input set ─────────────────────────────────────────────────

function parsedExpression(ctx: Context, source: string): ExpressionNode {
  let ast = ctx.expressions.get(source);
  if (!ast) {
    ast = parseExpression(source);
    ctx.expressions.set(source, ast);
  }
  return ast;
}

/**
 * f(x): the rule's expression with x in `column`, in the row's context (its
 * standard: the set's generated one); null when it gives no finite number.
 */
function expressionAt(
  ctx: Context,
  source: string,
  column: string,
  row: Record<string, CellValue>,
  env: Record<string, CellValue>,
  standards: StandardsById,
): (x: number) => number | null {
  const ast = parsedExpression(ctx, source);
  const standardId = ctx.standardColumnKey ? row[ctx.standardColumnKey] : null;
  const standard = typeof standardId === 'string' && standardId ? standards[standardId] : undefined;
  const std = standard ? buildStandardVariables(standard) : null;
  return (x) => {
    try {
      const value = evaluate(ast, {
        kind: 'row',
        row: { ...row, [column]: x },
        env,
        std,
        summary: {},
        customFunctions: ctx.customFunctions,
      } as Parameters<typeof evaluate>[1]);
      return typeof value === 'number' && Number.isFinite(value) ? value : null;
    } catch {
      return null;
    }
  };
}

/**
 * Solves f(x) = target: brackets the root around the estimate from f(0) and
 * f(1), widening fourfold until the sign changes, then the Illinois method
 * (regula falsi halving the end that stays). Null when it cannot.
 */
function solve(f: (x: number) => number | null, target: number): number | null {
  const f0 = f(0);
  if (f0 === null) return null;
  if (f0 === target) return 0;
  const f1 = f(1);
  if (f1 === null || f1 === f0) return null;
  const slope = f1 - f0;
  const guess = (target - f0) / slope;
  const fGuess = f(guess);
  if (!Number.isFinite(guess) || fGuess === null) return null;
  if (fGuess === target) return guess;
  let step = Math.max(2 * Math.abs((fGuess - target) / slope), Math.abs(guess) * 1e-12, 1e-300);
  let a = guess;
  let b = guess;
  let ga = 0;
  let gb = 0;
  let bracketed = false;
  for (let i = 0; i < 64 && !bracketed; i++, step *= 4) {
    a = guess - step;
    b = guess + step;
    const fa = f(a);
    const fb = f(b);
    if (fa === null || fb === null) return null;
    ga = fa - target;
    gb = fb - target;
    if (ga === 0) return a;
    if (gb === 0) return b;
    bracketed = ga < 0 !== gb < 0;
  }
  if (!bracketed) return null;
  let best = Math.abs(ga) <= Math.abs(gb) ? a : b;
  let bestResidual = Math.min(Math.abs(ga), Math.abs(gb));
  let side = 0;
  for (let i = 0; i < 100; i++) {
    const c = (a * gb - b * ga) / (gb - ga);
    if (!(c > Math.min(a, b) && c < Math.max(a, b))) break;
    const fc = f(c);
    if (fc === null) return null;
    const gc = fc - target;
    if (Math.abs(gc) < bestResidual) {
      best = c;
      bestResidual = Math.abs(gc);
    }
    if (gc === 0) break;
    if (gc < 0 === gb < 0) {
      b = c;
      gb = gc;
      if (side === -1) ga /= 2;
      side = -1;
    } else {
      a = c;
      ga = gc;
      if (side === 1) gb /= 2;
      side = 1;
    }
    if (Math.abs(b - a) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b))) break;
  }
  return best;
}

function baseValue(base: ValueBase, row: Record<string, CellValue>, rows: Array<Record<string, CellValue>>): number | null {
  if ('column' in base) {
    const value = row[base.column];
    return typeof value === 'number' ? value : null;
  }
  const values = rows.map((r) => r[base.columnMax]);
  if (values.length === 0 || values.some((value) => typeof value !== 'number')) return null;
  return Math.max(...(values as number[]));
}

function within(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/** The values a row rule is made from that are not the row's own. */
interface RowScope {
  directionId: string;
  recordInputs: Record<string, boolean>;
  /** The set's generated standards (complete for this direction once its standard column is reached). */
  standards: StandardsById;
  envFor: () => Record<string, CellValue>;
}

/** A deviation value; null when it cannot be made. */
function deviationValue(
  ctx: Context,
  rule: DeviationRule,
  column: string,
  gene: number,
  row: Record<string, CellValue>,
  rows: Array<Record<string, CellValue>>,
  scope: RowScope,
): number | null {
  const base = baseValue(rule.base, row, rows);
  if (base === null) return null;
  const target = base * (1 + gene);
  const f = rule.expression ? expressionAt(ctx, rule.expression, column, row, scope.envFor(), scope.standards) : (x: number) => x;
  const x = rule.expression ? solve(f, target) : target;
  if (x === null) return null;
  return roundInside(x, rule.precision, (value) => {
    const fv = f(value);
    return fv !== null && (base === 0 ? fv === 0 : within(fv / base - 1, rule.min, rule.max));
  });
}

/** One row value by its rule (null: a blank cell); CANNOT when it cannot be made (the candidate is dropped). */
function rowValue(
  ctx: Context,
  rule: RowInputRule,
  column: string,
  gene: number | undefined,
  row: Record<string, CellValue>,
  rows: Array<Record<string, CellValue>>,
  scope: RowScope,
): CellValue | typeof CANNOT {
  const made = (value: number | null): number | typeof CANNOT => (value === null ? CANNOT : value);
  switch (rule.kind) {
    case 'list':
      return rule.values[gene!];
    case 'standard':
      return standardKeyFor(ctx, scope.directionId);
    case 'range':
      return made(roundInside(gene!, rule.precision, (value) => within(value, rule.min, rule.max)));
    case 'fixed':
      return rule.value;
    case 'deviation':
      return made(deviationValue(ctx, rule, column, gene!, row, rows, scope));
    case 'conditional': {
      // V29 b: typed only when every box is ticked and the row's column is > 0; else blank.
      const point = row[rule.positive];
      const typed = rule.ticked.every((id) => scope.recordInputs[id] === true) && typeof point === 'number' && point > 0;
      return typed ? made(deviationValue(ctx, rule.rule, column, gene!, row, rows, scope)) : null;
    }
    case 'share': {
      const base = baseValue(rule.base, row, rows);
      if (base === null) return CANNOT;
      return made(roundInside(base * gene!, rule.precision, (value) => (base === 0 ? value === 0 : within(value / base, rule.min, rule.max))));
    }
  }
}

// ── The mock standards (80G correction, V30) ─────────────────────────────────

/** The key of the standard a row of `directionId` points at. */
function standardKeyFor(ctx: Context, directionId: string): string {
  const rule = ctx.ranges.standards;
  const equipmentId = rule.kind === 'loadCell' ? rule.directions[directionId].equipmentId : rule.equipmentId;
  return makeStandardKey(equipmentId, rule.equationId);
}

/** The constants by their rules, in the rules' order; null when one cannot be made. */
function constantsFrom(rules: Record<string, ConstantRule>, genes: Genes): Record<string, number> | null {
  const constants: Record<string, number> = {};
  for (const [name, rule] of Object.entries(rules)) {
    const value =
      rule.kind === 'list'
        ? rule.values[genes[name]]
        : roundSignificantInside(genes[name], rule.significant.significant, (v) => within(v, rule.min, rule.max));
    if (value === null || value === undefined) return null;
    constants[name] = value;
  }
  return constants;
}

/**
 * A Force direction's mock load-cell standard: C1 = sign x H / r (H the
 * direction's highest point; H = 0: sign x c1), C2 = C1 x q2, C3 = C1 x q3,
 * each at the coefficient digits and inside its rule after rounding; C0 = C4 =
 * C5 = 0. Null when it cannot be made.
 */
function loadCellStandard(rule: LoadCellStandardsRule, directionId: string, genes: Genes, highest: number): StandardVariableSource | null {
  const { sign } = rule.directions[directionId];
  const digits = rule.coefficientDigits.significant;
  const signed = (v: number): boolean => Math.sign(v) === sign;
  const c1 =
    highest > 0
      ? roundSignificantInside((sign * highest) / genes.r, digits, (v) => signed(v) && within(highest / Math.abs(v), rule.sensitivity.min, rule.sensitivity.max))
      : roundSignificantInside(sign * genes.c1, digits, (v) => signed(v) && within(Math.abs(v), rule.zeroPointC1.min, rule.zeroPointC1.max));
  if (c1 === null) return null;
  const c2 = roundSignificantInside(c1 * genes.q2, digits, (v) => within(v / c1, rule.relativeC2.min, rule.relativeC2.max));
  const c3 = roundSignificantInside(c1 * genes.q3, digits, (v) => within(v / c1, rule.relativeC3.min, rule.relativeC3.max));
  const constants = constantsFrom(rule.constants, genes);
  if (c2 === null || c3 === null || constants === null) return null;
  return { coefficients: [0, c1, c2, c3, 0, 0], outputUnit: rule.outputUnit, constants };
}

function inputValue(rule: DirectionInputRule, gene: number | undefined, rows: Array<Record<string, CellValue>>): number | null {
  switch (rule.kind) {
    case 'fixed':
      return rule.value;
    case 'range':
      return roundInside(gene!, rule.precision, (value) => within(value, rule.min, rule.max));
    case 'share': {
      const base = baseValue(rule.base, rows[0] ?? {}, rows);
      if (base === null) return null;
      return roundInside(base * gene!, rule.precision, (value) => (base === 0 ? value === 0 : within(value / base, rule.min, rule.max)));
    }
  }
}

function materialiseDirection(
  ctx: Context,
  genome: Genome,
  directionId: string,
  shared: {
    environment: RoundEnvironment[];
    recordInputs: Record<string, boolean>;
    uucResolution: string;
    standards: StandardsById;
    recordStandards: RecordStandardEnv | undefined;
  },
): MockDirectionInput | null {
  const { ranges } = ctx;
  const genesByRow = genome.rows[directionId];
  const rows: Array<Record<string, CellValue>> = genesByRow.map(() => ({}));
  let env: Record<string, CellValue> | null = null;
  const envFor = (): Record<string, CellValue> =>
    (env ??= environmentToEnvMap(
      shared.environment,
      ranges.reportUnit,
      { uucResolution: shared.uucResolution, uucUnit: ranges.uucUnit },
      { checkboxIds: ctx.checkboxIds, values: shared.recordInputs },
      { directionIds: ctx.directionIds, current: directionId, inputs: { ids: ctx.inputIds, values: {} } },
      shared.recordStandards,
    ));
  const scope: RowScope = { directionId, recordInputs: shared.recordInputs, standards: shared.standards, envFor };
  // Column by column over all rows, so a direction-wide base (columnMax) is known when needed.
  for (const { column, rule } of ranges.rows) {
    if (rule.kind === 'standard' && ranges.standards.kind === 'loadCell') {
      // The direction's mock load-cell standard: after its points, as C1 depends on the highest (checkRanges: listed before).
      const highest = baseValue({ columnMax: ranges.standards.pointColumn }, {}, rows);
      if (highest === null) return null;
      const standard = loadCellStandard(ranges.standards, directionId, genome.standards[directionId], highest);
      if (!standard) return null;
      shared.standards[standardKeyFor(ctx, directionId)] = standard;
    }
    for (let r = 0; r < rows.length; r++) {
      const value = rowValue(ctx, rule, column, genesByRow[r][column], rows[r], rows, scope);
      if (value === CANNOT) return null;
      rows[r][column] = value;
    }
  }
  const data: MockDirectionInput = { rows: rows as RecordRow[], reportUnit: ranges.reportUnit };
  if (ctx.inputIds.length > 0) {
    const inputs: Record<string, string> = {};
    for (const id of ctx.inputIds) {
      const value = inputValue(ranges.directionInputs[id], genome.inputs[directionId][id], rows);
      if (value === null) return null;
      const text = plainNumberText(value);
      if (Number(text) !== value) throw new Error(`Generator defect: ${value} typed as '${text}' reads back as ${Number(text)}.`);
      inputs[id] = text;
    }
    data.inputs = inputs;
  }
  return data;
}

function materialise(ctx: Context, genome: Genome): MockInputSet | null {
  const { template, ranges } = ctx;
  const recordInputs = recordInputsOf(ctx, genome);
  // V29 a: only the rounds whose requiredWhen boxes are all ticked.
  const environment: RoundEnvironment[] = [];
  for (const round of requiredRoundIndexes(template, recordInputs)) {
    const rule = ranges.temperature;
    const temperatureC =
      rule.kind === 'fixed'
        ? rule.value
        : roundInside(genome.temperatures[round - 1], rule.precision, (value) => within(value, rule.min, rule.max));
    if (temperatureC === null) return null;
    environment.push({ roundIndex: round, temperatureC });
  }
  // V30: the mock standards. A displacement standard now; a Force direction's when its points are made.
  const standards: StandardsById = {};
  if (ranges.standards.kind === 'displacement') {
    const constants = constantsFrom(ranges.standards.constants, genome.standards[SET_SLOT]);
    if (!constants) return null;
    standards[makeStandardKey(ranges.standards.equipmentId, ranges.standards.equationId)] = {
      coefficients: [...ranges.standards.coefficients],
      outputUnit: ranges.standards.outputUnit,
      constants,
    };
  }
  let recordStandards: RecordStandardEnv | undefined;
  if (ranges.recordStandards) {
    const picks: NonNullable<RecordStandardEnv['picks']> = {};
    for (const rule of ranges.recordStandards) {
      const constants = constantsFrom(rule.constants, genome.recordStandards[rule.id]);
      if (!constants) return null;
      picks[rule.id] = { equipmentId: rule.equipmentId, constants };
    }
    recordStandards = { declared: ranges.recordStandards.map(({ id, label }) => ({ id, label })), picks };
  }
  const uucResolution = ranges.uucResolution[genome.resolution];
  const directions: Record<string, MockDirectionInput> = {};
  for (const directionId of genome.directions) {
    const made = materialiseDirection(ctx, genome, directionId, { environment, recordInputs, uucResolution, standards, recordStandards });
    if (!made) return null;
    directions[directionId] = made;
  }
  return {
    setId: '',
    uucResolution,
    uucUnit: ranges.uucUnit,
    recordInputs,
    environment,
    standards,
    ...(recordStandards ? { recordStandards } : {}),
    directions,
  };
}

// ── Checks ───────────────────────────────────────────────────────────────────

/** The range data must fit the template; a mismatch is a data defect, reported before any search. */
function checkRanges(template: RecorderTemplate, ranges: TemplateRanges): void {
  const issues: string[] = [];
  if (ranges.templateId !== template.id) issues.push(`the ranges are for '${ranges.templateId}', the template is '${template.id}'.`);
  const typed = new Set(
    template.sections.flatMap((section) =>
      section.columns.filter((column) => column.type !== 'formula').map((column) => `${section.id}_${column.id}`),
    ),
  );
  const listed: string[] = [];
  const standardColumn = findStandardColumnKey(template);
  const boxes = recordCheckboxIds(template);
  for (const { column, rule: given } of ranges.rows) {
    if (!typed.has(column)) issues.push(`${column} is not a typed column.`);
    if (listed.includes(column)) issues.push(`${column} is listed twice.`);
    const refers: string[] = [];
    if (given.kind === 'conditional') {
      refers.push(given.positive);
      for (const id of given.ticked) if (!boxes.includes(id)) issues.push(`${column}: box ${id} is not a checkbox of the template.`);
    }
    const rule = geneRule(given);
    if (rule.kind === 'deviation' || rule.kind === 'share') refers.push(baseColumn(rule.base));
    if (rule.kind === 'standard') {
      if (column !== standardColumn) issues.push(`${column}: a standard rule on a column that is not the template's standard column (${String(standardColumn)}).`);
      if (ranges.standards.kind === 'loadCell') refers.push(ranges.standards.pointColumn);
    }
    if (rule.kind === 'deviation' && rule.expression) {
      walk(parseExpression(rule.expression), (node) => {
        if (node.type === 'Identifier' && node.name !== column && typed.has(node.name)) refers.push(node.name);
      });
    }
    for (const name of refers) if (!listed.includes(name)) issues.push(`${column}: its rule names ${name}, which is not listed before it.`);
    if (rule.kind === 'list' && rule.values.length === 0) issues.push(`${column}: an empty list.`);
    listed.push(column);
  }
  if (standardColumn && !ranges.rows.some(({ column, rule }) => column === standardColumn && rule.kind === 'standard')) {
    issues.push(`${standardColumn}: the template's standard column needs a standard rule.`);
  }
  const directionIdsOfTemplate = (template.directions ?? []).map((direction) => direction.id);
  if (ranges.standards.kind === 'loadCell' && Object.keys(ranges.standards.directions).sort().join() !== [...directionIdsOfTemplate].sort().join()) {
    issues.push(`standards: the ranges name directions ${Object.keys(ranges.standards.directions).join(', ')}; the template has ${directionIdsOfTemplate.join(', ')}.`);
  }
  const constantRules = [
    ...Object.entries(ranges.standards.constants),
    ...(ranges.recordStandards ?? []).flatMap((standard) => Object.entries(standard.constants)),
  ];
  for (const [name, rule] of constantRules) {
    if (rule.kind === 'list' ? rule.values.length === 0 : !(rule.min > 0 && rule.min <= rule.max)) issues.push(`constant ${name}: an empty or non-positive rule.`);
  }
  const declaredRecord = (template.recordStandards ?? []).map((standard) => standard.id);
  const rangedRecord = (ranges.recordStandards ?? []).map((standard) => standard.id);
  if ([...declaredRecord].sort().join() !== [...rangedRecord].sort().join()) {
    issues.push(`record standards: the ranges name ${rangedRecord.join(', ') || 'none'}; the template declares ${declaredRecord.join(', ') || 'none'}.`);
  }
  const ruled = Object.keys(ranges.checkboxes);
  if ([...boxes].sort().join() !== [...ruled].sort().join()) {
    issues.push(`checkboxes: the ranges name ${ruled.join(', ')}; the template has ${boxes.join(', ')}.`);
  }
  for (const field of template.recordInputs ?? []) {
    if (field.type === 'checkbox' && field.mustBeTicked && ranges.checkboxes[field.id] !== 'ticked') issues.push(`${field.id} must be ticked.`);
  }
  for (const direction of template.directions ?? []) {
    if (ranges.checkboxes[direction.enabledBy] !== 'direction') issues.push(`${direction.enabledBy} enables ${direction.id}: its rule must be 'direction'.`);
  }
  for (const [id, rule] of Object.entries(ranges.checkboxes)) {
    if (rule === 'direction' && !(template.directions ?? []).some((direction) => direction.enabledBy === id)) {
      issues.push(`${id} enables no direction.`);
    }
  }
  if ((template.directions ?? []).length === 0) issues.push('the template has no directions.');
  const declared = (template.directionInputs ?? []).map((input) => input.id);
  if ([...declared].sort().join() !== Object.keys(ranges.directionInputs).sort().join()) {
    issues.push(`direction inputs: the ranges name ${Object.keys(ranges.directionInputs).join(', ') || 'none'}; the template declares ${declared.join(', ') || 'none'}.`);
  }
  for (const [id, rule] of Object.entries(ranges.directionInputs)) {
    if (rule.kind === 'share' && !('columnMax' in rule.base)) issues.push(`${id}: a direction input's base must be a columnMax.`);
    if (rule.kind === 'share' && !listed.includes(baseColumn(rule.base))) issues.push(`${id}: its base ${baseColumn(rule.base)} is not listed.`);
  }
  if (ranges.uucResolution.length === 0) issues.push('uucResolution: an empty list.');
  if (issues.length > 0) throw new Error(`Ranges for ${template.id}: ${issues.join(' ')}`);
}

/** Rule d: the set reaches evaluateMockup as Commit would, and the probed result equals it. */
function checkAgainstMockup(ctx: Context, set: MockInputSet): void {
  for (const args of evaluationArgs(ctx.template, set)) {
    const probed = ctx.probe.evaluate(args).result;
    const mockup = evaluateMockup(ctx.template, args.rows, args.env, args.standards, {}, args.textNames);
    const differences = compareWithMockup(probed, mockup);
    if (differences.length > 0) {
      throw new Error(
        `Mock-up set of ${ctx.template.id}, direction ${args.directionId}: the probed evaluation differs from evaluateMockup ` +
          `(${differences.length} cells): ${differences.slice(0, 5).join('; ')}`,
      );
    }
  }
}

// ── The search ───────────────────────────────────────────────────────────────

function evaluateCandidate(ctx: Context, genome: Genome): { set: MockInputSet; hits: Set<string> } | null {
  const set = materialise(ctx, genome);
  if (!set) return null;
  const hits = new Set<string>();
  // evaluationArgs throws where Commit would refuse: a generated set never should (rule d).
  for (const args of evaluationArgs(ctx.template, set)) {
    for (const hit of ctx.probe.evaluate(args).hits) hits.add(hit.key);
  }
  return { set, hits };
}

function consider(ctx: Context, state: SearchState, genome: Genome, rowsPerDirection: number): void {
  state.candidates++;
  const evaluated = evaluateCandidate(ctx, genome);
  if (!evaluated) return;
  if (![...evaluated.hits].some((key) => !state.covered.has(key))) return;
  checkAgainstMockup(ctx, evaluated.set);
  for (const key of evaluated.hits) state.covered.add(key);
  state.kept.push({
    genome,
    set: evaluated.set,
    hits: evaluated.hits,
    items: new Set([...evaluated.hits].map(itemKeyOf)),
    rowsPerDirection,
    index: state.kept.length,
  });
}

function search(ctx: Context, state: SearchState, rowsPerDirection: number, budget: number): void {
  for (const target of ctx.keys) {
    if (state.covered.has(target)) continue;
    let tries = 0;
    while (!state.covered.has(target) && tries < budget) {
      tries++;
      consider(ctx, state, propose(ctx, state, target, rowsPerDirection), rowsPerDirection);
    }
    state.tries.set(target, (state.tries.get(target) ?? 0) + tries);
  }
}

function greedyCover(sets: Kept[], universe: Set<string>): Kept[] {
  const left = new Set(universe);
  const pool = [...sets];
  const chosen: Kept[] = [];
  while (left.size > 0) {
    let best: Kept | null = null;
    let bestGain = 0;
    for (const candidate of pool) {
      let gain = 0;
      for (const key of candidate.hits) if (left.has(key)) gain++;
      if (gain > bestGain) {
        best = candidate;
        bestGain = gain;
      }
    }
    if (!best) break;
    chosen.push(best);
    pool.splice(pool.indexOf(best), 1);
    for (const key of best.hits) left.delete(key);
  }
  return chosen;
}

function unionOf(sets: Kept[]): Set<string> {
  const union = new Set<string>();
  for (const kept of sets) for (const key of kept.hits) union.add(key);
  return union;
}

/** The fewest sets (step 3): greedy covers, generation order, nothing-new sets dropped. */
function fewestSets(kept: Kept[]): Kept[] {
  const single = kept.filter((k) => k.rowsPerDirection === 1);
  const multi = kept.filter((k) => k.rowsPerDirection > 1);
  const singleUniverse = unionOf(single);
  const multiUniverse = new Set([...unionOf(multi)].filter((key) => !singleUniverse.has(key)));
  const chosen = [...greedyCover(single, singleUniverse), ...greedyCover(multi, multiUniverse)].sort((x, y) => x.index - y.index);
  const seen = new Set<string>();
  const result: Kept[] = [];
  for (const candidate of chosen) {
    if (![...candidate.hits].some((key) => !seen.has(key))) continue;
    for (const key of candidate.hits) seen.add(key);
    result.push(candidate);
  }
  const all = unionOf(kept);
  if (seen.size !== all.size) throw new Error('Generator defect: the fewer sets lost a covered outcome.');
  return result;
}

export interface GeneratorRun {
  report: CoverageReport;
  /** Candidate sets made, all phases. */
  candidates: number;
  /** Sets kept while searching, before the fewest-sets step. */
  keptWhileSearching: number;
  maxTriesPerOutcome: number;
}

/** generateMockupSets, with the numbers of the search for the RESULT. */
export function runMockupGenerator(template: RecorderTemplate, ranges: TemplateRanges, options: GeneratorOptions = {}): GeneratorRun {
  const seed = options.seed ?? DEFAULT_SEED;
  const budget = options.maxTriesPerOutcome ?? DEFAULT_MAX_TRIES_PER_OUTCOME;
  if (!Number.isInteger(seed)) throw new Error(`seed must be an integer, got ${seed}.`);
  if (!Number.isInteger(budget) || budget < 1) throw new Error(`maxTriesPerOutcome must be a positive integer, got ${budget}.`);
  checkRanges(template, ranges);

  const directions = template.directions ?? [];
  const declaredInputs = (template.directionInputs ?? []).map((input) => input.id);
  const ctx: Context = {
    template,
    ranges,
    rng: new Random(mulberry32(seed)),
    probe: prepareProbedEvaluation(template),
    keys: allBranchKeys(template),
    customFunctions: buildCustomFunctions(template),
    expressions: new Map(),
    standardColumnKey: findStandardColumnKey(template),
    checkboxIds: recordCheckboxIds(template),
    directionIds: directions.map((direction) => direction.id),
    directionByBox: new Map(directions.map((direction) => [direction.enabledBy, direction.id])),
    inputIds: declaredInputs,
    rowRules: new Map(ranges.rows.map(({ column, rule }) => [column, rule])),
    geneColumns: ranges.rows.filter(({ rule }) => hasGene(rule)).map(({ column }) => column),
    geneInputs: declaredInputs.filter((id) => hasGene(ranges.directionInputs[id])),
    rowGroups: siblingGroups(ranges.rows.map(({ column, rule }) => [column, rule])),
    inputGroups: siblingGroups(declaredInputs.map((id) => [id, ranges.directionInputs[id]])),
    influence: influenceByItem(template),
    standardSlots: ranges.standards.kind === 'loadCell' ? directions.map((direction) => direction.id) : [SET_SLOT],
    standardGenes: standardGeneRules(ranges),
    recordStandardGenes: new Map(
      (ranges.recordStandards ?? []).map((standard): [string, Array<[string, RowInputRule]>] => [
        standard.id,
        Object.entries(standard.constants).map(([name, rule]): [string, RowInputRule] => [name, constantGene(rule)]),
      ]),
    ),
  };

  const state: SearchState = { kept: [], covered: new Set(), tries: new Map(), candidates: 0 };
  search(ctx, state, 1, budget);
  for (let rows = 2; rows <= template.defaultRowCount; rows++) {
    if (ctx.keys.every((key) => state.covered.has(key))) break;
    search(ctx, state, rows, budget);
  }

  const chosen = fewestSets(state.kept);
  const seen = new Set<string>();
  const sets = chosen.map((kept, i) => {
    const newKeys = [...kept.hits].filter((key) => !seen.has(key)).sort();
    for (const key of kept.hits) seen.add(key);
    const set: MockInputSet = {
      ...kept.set,
      setId: `S${String(i + 1).padStart(2, '0')}`,
      ...(kept.rowsPerDirection > 1 ? { addedRowsFor: newKeys } : {}),
    };
    return { set, newKeys };
  });
  const covered = [...seen].sort();
  const notFound = ctx.keys.filter((key) => !seen.has(key)).map((key) => ({ key, tries: state.tries.get(key) ?? 0 }));
  return {
    report: {
      templateId: template.id,
      templateVersion: typeof template.version === 'number' ? template.version : null,
      sets,
      covered,
      notFound,
      totalOutcomes: ctx.keys.length,
      seed,
    },
    candidates: state.candidates,
    keptWhileSearching: state.kept.length,
    maxTriesPerOutcome: budget,
  };
}

/**
 * Mock-up input sets for `template` inside `ranges`, and which branch
 * outcomes they cover (Task 3). Deterministic for a given seed and budget.
 */
export function generateMockupSets(template: RecorderTemplate, ranges: TemplateRanges, options?: GeneratorOptions): CoverageReport {
  return runMockupGenerator(template, ranges, options).report;
}
