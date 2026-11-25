/**
 * Phase 80H — the pure logic of a stored template verification (Task 1, the
 * gate; owner rulings V7, V11, V18, V43, V46, V50, V54).
 *
 * What the Firestore service (templateVerificationService.ts) stores and checks
 * is computed here, so it can be tested without Firebase:
 *   - `assertJsonSafe`: a value that JSON text holds exactly (every number
 *     finite; only text, numbers, booleans, null, arrays and plain objects).
 *   - `buildDraftContent`: the computed parts of a new record. OWNER RULING
 *     (80H gate 1b, 2026-11-18, "use the stored form"): a template as the app
 *     reads it holds createdAt / updatedAt as Date and, without a description,
 *     `description: undefined` (recorderTemplateService.ts documentToTemplate),
 *     so it is never JSON-safe itself. The record stores
 *     snapshotJson = JSON.stringify(template), as the dossier does
 *     (validationDossierBuild.ts:134), and EVERY calculation runs on
 *     JSON.parse(snapshotJson): the record rebuilds from what it holds.
 *   - `diffSets`, `orderLikeGenerated`: what an edit changed in the sets.
 *   - `planFromSets`: the hand-calculation plan (80G2) from the stored sets.
 *   - `compareHandValue`: the V46 acceptance criterion.
 *   - `latestEntries`, `latestConfirmations`, `conclusionOf`: the conclusion
 *     written at approval (V54).
 *
 * Pure: no Firebase, no React, no dates except those passed in, no Math.random.
 */

import type { RecorderTemplate } from '../../types';
import {
  ACCEPTANCE_CRITERION,
  type CpConfirmation,
  type HandEntry,
  type VerificationConclusion,
} from '../../types/templateVerification';
import type { FormulaValue } from '../../modules/recorder/formula';
import type { CalculationInventory } from './calculationInventory';
import { generateMockupSets, type CoverageReport } from './mockupGenerator';
import type { MockInputSet } from './mockupInputSet';
import type { TemplateRanges } from './mockupRanges';
import { buildSamplePlan, type SamplePlan } from './samplePlan';

// ── Ids ──────────────────────────────────────────────────────────────────────

/** `${templateId}_v${version}` (correctionNo 1) or `${templateId}_v${version}_c${n}` (n >= 2). */
export function verificationIdOf(templateId: string, version: number, correctionNo: number): string {
  return correctionNo === 1 ? `${templateId}_v${version}` : `${templateId}_v${version}_c${correctionNo}`;
}

/** A hand entry's document id: `s${stepNo}_${n}`. */
export function entryIdOf(stepNo: number, n: number): string {
  return `s${stepNo}_${n}`;
}

/** A formula confirmation's document id: `${itemKey}_${n}`. */
export function confirmationIdOf(itemKey: string, n: number): string {
  return `${itemKey}_${n}`;
}

// ── JSON safety ──────────────────────────────────────────────────────────────

/** At most this many problems are named in one refusal. */
const MAX_LISTED = 20;

function joinPath(path: string, key: string): string {
  return path === '' ? key : `${path}.${key}`;
}

function where(path: string): string {
  return path === '' ? 'the value itself' : `'${path}'`;
}

function kindOfObject(value: object): string {
  if (value instanceof Date) return 'a Date';
  if (value instanceof Map) return 'a Map';
  if (value instanceof Set) return 'a Set';
  const name = (value as { constructor?: { name?: unknown } }).constructor?.name;
  return typeof name === 'string' && name !== '' ? `an instance of ${name}` : 'not a plain object';
}

function collectIssues(value: unknown, path: string, ancestors: Set<object>, issues: string[]): void {
  if (value === null) return;
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return;
    case 'number':
      if (!Number.isFinite(value)) issues.push(`${where(path)} is ${String(value)}`);
      return;
    case 'undefined':
      issues.push(`${where(path)} is undefined`);
      return;
    case 'function':
      issues.push(`${where(path)} is a function`);
      return;
    case 'bigint':
      issues.push(`${where(path)} is a bigint`);
      return;
    case 'symbol':
      issues.push(`${where(path)} is a symbol`);
      return;
    default:
      break;
  }
  const object = value as object;
  if (ancestors.has(object)) {
    issues.push(`${where(path)} refers back to a value that contains it (circular)`);
    return;
  }
  if (Array.isArray(object)) {
    ancestors.add(object);
    for (let i = 0; i < object.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(object, i)) issues.push(`${where(joinPath(path, String(i)))} is an empty slot of a sparse list`);
      else collectIssues(object[i], joinPath(path, String(i)), ancestors, issues);
    }
    ancestors.delete(object);
    return;
  }
  const prototype = Object.getPrototypeOf(object);
  if (prototype !== Object.prototype && prototype !== null) {
    issues.push(`${where(path)} is ${kindOfObject(object)}`);
    return;
  }
  if (Object.getOwnPropertySymbols(object).length > 0) issues.push(`${where(path)} has a property keyed by a symbol`);
  ancestors.add(object);
  for (const [key, item] of Object.entries(object)) collectIssues(item, joinPath(path, key), ancestors, issues);
  ancestors.delete(object);
}

/** The first path where two JSON-shaped values differ (numbers by ===, so -0 equals 0), or null. */
function firstDifference(a: unknown, b: unknown, path: string): string | null {
  if (a === b) return null;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return path;
  if (Array.isArray(a) !== Array.isArray(b)) return path;
  if (Array.isArray(a)) {
    const list = b as unknown[];
    if (a.length !== list.length) return path;
    for (let i = 0; i < a.length; i++) {
      const found = firstDifference(a[i], list[i], joinPath(path, String(i)));
      if (found !== null) return found;
    }
    return null;
  }
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = Object.keys(x);
  if (keys.length !== Object.keys(y).length) return path;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(y, key)) return joinPath(path, key);
    const found = firstDifference(x[key], y[key], joinPath(path, key));
    if (found !== null) return found;
  }
  return null;
}

/**
 * Refuses (throws, naming each path) a value JSON text does not hold exactly:
 * every number finite; only string / number / boolean / null / array / plain
 * object; and JSON.parse(JSON.stringify(value)) deep-equals the value (-0 is
 * taken as 0). `what` names the value in the message.
 */
export function assertJsonSafe(value: unknown, what: string): void {
  const issues: string[] = [];
  collectIssues(value, '', new Set(), issues);
  if (issues.length > 0) {
    const listed = issues.slice(0, MAX_LISTED).join('; ');
    const more = issues.length > MAX_LISTED ? `; and ${issues.length - MAX_LISTED} more` : '';
    throw new Error(`${what} is not JSON-safe: ${listed}${more}.`);
  }
  const back = JSON.parse(JSON.stringify(value)) as unknown;
  const difference = firstDifference(back, value, '');
  if (difference !== null) {
    throw new Error(`${what} is not JSON-safe: ${where(difference)} changes in a JSON round trip.`);
  }
}

// ── The draft ────────────────────────────────────────────────────────────────

/** The computed, never-changed parts of a new record (all JSON text but the seed). */
export interface DraftContent {
  snapshotJson: string;
  rangesJson: string;
  seed: number;
  generatedReportJson: string;
  acceptanceCriterionJson: string;
  /** The generated sets; replaced by the edited ones until the lock. */
  setsJson: string;
}

/**
 * The computed parts of a new verification of `template` (a published
 * version's snapshot) with `ranges` (V50). Per the owner ruling on gate 1b the
 * sets are generated from JSON.parse(JSON.stringify(template)), the form the
 * record stores. Refuses (throws) when the template's stored form, the ranges
 * or the report is not JSON-safe, when the generator refuses (ranges of another
 * template), and when an outcome was not found (V18), listing every one.
 */
export function buildDraftContent(template: RecorderTemplate, ranges: TemplateRanges): DraftContent {
  const snapshotJson = JSON.stringify(template);
  const stored = JSON.parse(snapshotJson) as RecorderTemplate;
  assertJsonSafe(stored, `The stored snapshot of template '${stored.id}'`);
  assertJsonSafe(ranges, `The range set of template '${ranges.templateId}'`);
  const report = generateMockupSets(stored, ranges);
  if (report.notFound.length > 0) {
    const listed = report.notFound.map(({ key, tries }) => `${key} (not found after ${tries} tries)`).join(', ');
    throw new Error(
      `Template '${stored.id}': the mock-up sets do not cover every branch outcome, so a verification cannot start (V18). ` +
        `Not covered: ${listed}. Widen the ranges and try again.`,
    );
  }
  assertJsonSafe(report, `The coverage report of template '${stored.id}'`);
  return {
    snapshotJson,
    rangesJson: JSON.stringify(ranges),
    seed: report.seed,
    generatedReportJson: JSON.stringify(report),
    acceptanceCriterionJson: JSON.stringify(ACCEPTANCE_CRITERION),
    setsJson: JSON.stringify(report.sets.map(({ set }) => set)),
  };
}

// ── Set edits ────────────────────────────────────────────────────────────────

/** One changed leaf: `path` is inside the set, e.g. `directions.T.rows.0.M_U1`. */
export interface SetDifference {
  setId: string;
  path: string;
  originalJson: string;
  valueJson: string;
}

type JsonKind = 'null' | 'string' | 'number' | 'boolean' | 'list' | 'object';

function jsonKind(value: unknown): JsonKind {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'list';
  return typeof value as JsonKind;
}

const KIND_WORDS: Record<JsonKind, string> = {
  null: 'blank (null)',
  string: 'text',
  number: 'a number',
  boolean: 'true / false',
  list: 'a list',
  object: 'a group of values',
};

function shapeError(setId: string, path: string, change: string): Error {
  return new Error(
    `Set ${setId}: ${where(path)} ${change}. Only values may be edited; the sets keep the shape they were generated with ` +
      '(the same keys, lists of the same length, a value stays a value of its kind).',
  );
}

function diffValue(a: unknown, b: unknown, path: string, setId: string, out: SetDifference[]): void {
  const kindA = jsonKind(a);
  const kindB = jsonKind(b);
  const containerA = kindA === 'list' || kindA === 'object';
  const containerB = kindB === 'list' || kindB === 'object';
  if (containerA || containerB) {
    if (kindA !== kindB) throw shapeError(setId, path, `was ${KIND_WORDS[kindA]}, is now ${KIND_WORDS[kindB]}`);
    if (kindA === 'list') {
      const x = a as unknown[];
      const y = b as unknown[];
      if (x.length !== y.length) throw shapeError(setId, path, `has ${y.length} items instead of ${x.length}`);
      x.forEach((item, i) => diffValue(item, y[i], joinPath(path, String(i)), setId, out));
      return;
    }
    const x = a as Record<string, unknown>;
    const y = b as Record<string, unknown>;
    const added = Object.keys(y).filter((key) => !Object.prototype.hasOwnProperty.call(x, key));
    const removed = Object.keys(x).filter((key) => !Object.prototype.hasOwnProperty.call(y, key));
    if (added.length > 0 || removed.length > 0) {
      const parts = [
        ...(added.length > 0 ? [`gained ${added.map((key) => `'${key}'`).join(', ')}`] : []),
        ...(removed.length > 0 ? [`lost ${removed.map((key) => `'${key}'`).join(', ')}`] : []),
      ];
      throw shapeError(setId, path, parts.join(' and '));
    }
    for (const key of Object.keys(x)) diffValue(x[key], y[key], joinPath(path, key), setId, out);
    return;
  }
  if (a === b) return;
  // A typed number cell may be left blank (null) or filled; any other change of kind changes the shape.
  const blankOrNumber = (kindA === 'null' && kindB === 'number') || (kindA === 'number' && kindB === 'null');
  if (kindA !== kindB && !blankOrNumber) throw shapeError(setId, path, `was ${KIND_WORDS[kindA]}, is now ${KIND_WORDS[kindB]}`);
  out.push({ setId, path, originalJson: JSON.stringify(a), valueJson: JSON.stringify(b) });
}

/**
 * One difference per changed leaf of `edited` against `generated`, in set
 * order then key order of the generated set. Refuses (throws) a value that is
 * not JSON-safe, a different set list (ids or order) and a changed shape: a key
 * added or removed, a list of another length, a list or object turned into a
 * value or back, or a value of another kind (a number may become null - a blank
 * cell - and back; nothing else changes kind).
 */
export function diffSets(generated: MockInputSet[], edited: MockInputSet[]): SetDifference[] {
  assertJsonSafe(generated, 'The generated test data');
  assertJsonSafe(edited, 'The edited test data');
  if (!Array.isArray(generated) || !Array.isArray(edited)) throw new Error('The sets must be lists of sets.');
  const generatedIds = generated.map((set) => set.setId);
  const editedIds = edited.map((set) => (set !== null && typeof set === 'object' ? set.setId : String(set)));
  if (generatedIds.length !== editedIds.length || generatedIds.some((id, i) => id !== editedIds[i])) {
    throw new Error(
      `The edited sets are not the generated ones: they are [${editedIds.join(', ')}], the generated sets are ` +
        `[${generatedIds.join(', ')}]. Sets are edited, never added, removed or reordered.`,
    );
  }
  const differences: SetDifference[] = [];
  generated.forEach((set, i) => diffValue(set, edited[i], '', set.setId, differences));
  return differences;
}

function orderLike(model: unknown, value: unknown): unknown {
  if (Array.isArray(model) && Array.isArray(value)) return value.map((item, i) => orderLike(model[i], item));
  if (model !== null && typeof model === 'object' && value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const source = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(model).map((key) => [key, orderLike((model as Record<string, unknown>)[key], source[key])]));
  }
  return value;
}

/**
 * `edited` with every object's keys in the order of `generated` (call after
 * diffSets accepted the pair), so an unedited save stores the generated sets'
 * JSON byte for byte and the plan rebuilt from them is the generated plan.
 */
export function orderLikeGenerated(generated: MockInputSet[], edited: MockInputSet[]): MockInputSet[] {
  return orderLike(generated, edited) as MockInputSet[];
}

// ── The plan ─────────────────────────────────────────────────────────────────

/**
 * The hand-calculation plan (80G2 buildSamplePlan) of `sets`: a CoverageReport
 * with the generated report's templateId, templateVersion and seed and these
 * sets (newKeys [], covered / notFound / totalOutcomes copied; buildSamplePlan
 * reads none of those, gate 1a). Refuses (throws) when the sets no longer cover
 * every item and branch outcome (buildSamplePlan), a step whose app value is
 * neither text nor a finite number, and a plan that is not JSON-safe.
 */
export function planFromSets(template: RecorderTemplate, sets: MockInputSet[], generatedReport: CoverageReport): SamplePlan {
  const report: CoverageReport = {
    templateId: generatedReport.templateId,
    templateVersion: generatedReport.templateVersion,
    sets: sets.map((set) => ({ set, newKeys: [] })),
    covered: [...generatedReport.covered],
    notFound: generatedReport.notFound.map(({ key, tries }) => ({ key, tries })),
    totalOutcomes: generatedReport.totalOutcomes,
    seed: generatedReport.seed,
  };
  const plan = buildSamplePlan(template, report);
  const unusable = plan.steps.filter(
    ({ appValue }) => !(typeof appValue === 'string' || (typeof appValue === 'number' && Number.isFinite(appValue))),
  );
  if (unusable.length > 0) {
    const listed = unusable.map((step) => `step ${step.stepNo} (${step.itemKey}) = ${String(step.appValue)}`).join(', ');
    throw new Error(`The plan of template '${template.id}' has app values that are neither text nor a finite number: ${listed}.`);
  }
  assertJsonSafe(plan, `The plan of template '${template.id}'`);
  return plan;
}

// ── Hand values ──────────────────────────────────────────────────────────────

/** The most characters a hand value may hold. */
export const MAX_HAND_VALUE_LENGTH = 64;

/**
 * Why `valueText` cannot be stored as a hand value, or null when it can: it is
 * stored exactly as typed, 1-64 characters, with no spaces before or after.
 */
export function handValueTextIssue(valueText: unknown): string | null {
  if (typeof valueText !== 'string') return 'it is not text';
  if (valueText.length === 0) return 'it is empty';
  if (valueText.length > MAX_HAND_VALUE_LENGTH) {
    return `it is ${valueText.length} characters, over the ${MAX_HAND_VALUE_LENGTH} a hand value may hold`;
  }
  if (valueText.trim() !== valueText) return 'it has spaces before or after it; type the value exactly, without them';
  return null;
}

/** A number as a hand value may be typed: sign, digits, point, exponent (no spaces, no thousands separator). */
export const HAND_NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

export interface HandComparison {
  agree: boolean;
  /** |app - hand| / |hand|; null for text, for a hand value of 0, and when the hand value is not a number. */
  relativeDifference: number | null;
  /** Why they disagree; null when they agree. */
  reason: string | null;
}

/**
 * V46. Text: agree only when identical. A finite number: the hand value must be
 * a number as typed (HAND_NUMBER_PATTERN, else 'not a number'); a hand value of
 * 0 agrees when |app| <= 1e-8; any other agrees when |app - hand| / |hand| <= 1e-8.
 * Refuses (throws) an app value of any other type.
 */
export function compareHandValue(valueText: string, appValue: FormulaValue): HandComparison {
  if (typeof appValue === 'string') {
    return valueText === appValue
      ? { agree: true, relativeDifference: null, reason: null }
      : { agree: false, relativeDifference: null, reason: 'the text is not identical' };
  }
  if (typeof appValue === 'number' && Number.isFinite(appValue)) {
    if (typeof valueText !== 'string' || !HAND_NUMBER_PATTERN.test(valueText)) {
      return { agree: false, relativeDifference: null, reason: 'not a number' };
    }
    const hand = Number(valueText);
    if (!Number.isFinite(hand)) return { agree: false, relativeDifference: null, reason: 'not a finite number' };
    if (hand === 0) {
      const agree = Math.abs(appValue) <= ACCEPTANCE_CRITERION.zeroHandAbsoluteLimit;
      return {
        agree,
        relativeDifference: null,
        reason: agree ? null : `the hand value is 0 and |app value| is over ${ACCEPTANCE_CRITERION.zeroHandAbsoluteLimit}`,
      };
    }
    const relativeDifference = Math.abs(appValue - hand) / Math.abs(hand);
    const agree = relativeDifference <= ACCEPTANCE_CRITERION.relativeLimit;
    return {
      agree,
      relativeDifference,
      reason: agree ? null : `the relative difference is over ${ACCEPTANCE_CRITERION.relativeLimit}`,
    };
  }
  throw new Error(
    `A hand value can be compared only with an app value that is text or a finite number; this one is ${String(appValue)} (${typeof appValue}).`,
  );
}

// ── The conclusion ───────────────────────────────────────────────────────────

/** The latest entry (highest n) of every step, by stepNo. Refuses two entries with the same step and n. */
export function latestEntries(entries: readonly HandEntry[]): Map<number, HandEntry> {
  const latest = new Map<number, HandEntry>();
  const seen = new Set<string>();
  for (const entry of entries) {
    const key = entryIdOf(entry.stepNo, entry.n);
    if (seen.has(key)) throw new Error(`Hand values: step ${entry.stepNo} has two entries numbered ${entry.n}.`);
    seen.add(key);
    const current = latest.get(entry.stepNo);
    if (!current || entry.n > current.n) latest.set(entry.stepNo, entry);
  }
  return latest;
}

/** The latest confirmation (highest n) of every item, by itemKey. Refuses two with the same item and n. */
export function latestConfirmations(confirmations: readonly CpConfirmation[]): Map<string, CpConfirmation> {
  const latest = new Map<string, CpConfirmation>();
  const seen = new Set<string>();
  for (const confirmation of confirmations) {
    const key = confirmationIdOf(confirmation.itemKey, confirmation.n);
    if (seen.has(key)) throw new Error(`Formula confirmations: ${confirmation.itemKey} has two confirmations numbered ${confirmation.n}.`);
    seen.add(key);
    const current = latest.get(confirmation.itemKey);
    if (!current || confirmation.n > current.n) latest.set(confirmation.itemKey, confirmation);
  }
  return latest;
}

/**
 * V54: the conclusion written at approval, from each step's latest hand value
 * and each item's latest confirmation. Refuses (throws) a step with no hand
 * value, an item with no confirmation, and an entry or a confirmation for a
 * step or item the plan or inventory does not have.
 */
export function conclusionOf(
  plan: SamplePlan,
  entries: readonly HandEntry[],
  confirmations: readonly CpConfirmation[],
  inventory: CalculationInventory,
): VerificationConclusion {
  const latest = latestEntries(entries);
  const stepNos = new Set(plan.steps.map((step) => step.stepNo));
  const strayEntries = [...latest.keys()].filter((stepNo) => !stepNos.has(stepNo)).sort((a, b) => a - b);
  if (strayEntries.length > 0) throw new Error(`Hand values were entered for steps the plan does not have: ${strayEntries.join(', ')}.`);
  const withoutEntry = plan.steps.filter((step) => !latest.has(step.stepNo)).map((step) => step.stepNo);
  if (withoutEntry.length > 0) throw new Error(`These steps have no hand value: ${withoutEntry.join(', ')}.`);
  const stepsDisagree = plan.steps
    .filter((step) => !compareHandValue((latest.get(step.stepNo) as HandEntry).valueText, step.appValue).agree)
    .map((step) => step.stepNo);

  const latestConfirmation = latestConfirmations(confirmations);
  const itemKeys = new Set(inventory.items.map((item) => item.key));
  const strayItems = [...latestConfirmation.keys()].filter((key) => !itemKeys.has(key)).sort();
  if (strayItems.length > 0) throw new Error(`Formulas were confirmed that the inventory does not have: ${strayItems.join(', ')}.`);
  const unconfirmed = inventory.items.filter((item) => !latestConfirmation.has(item.key)).map((item) => item.key);
  if (unconfirmed.length > 0) throw new Error(`These formulas have no confirmation against the CP: ${unconfirmed.join(', ')}.`);
  const itemsNotConforming = inventory.items
    .filter((item) => !(latestConfirmation.get(item.key) as CpConfirmation).conforms)
    .map((item) => item.key);

  return {
    stepsTotal: plan.steps.length,
    stepsDisagree,
    itemsTotal: inventory.items.length,
    itemsNotConforming,
    allAgree: stepsDisagree.length === 0 && itemsNotConforming.length === 0,
  };
}
