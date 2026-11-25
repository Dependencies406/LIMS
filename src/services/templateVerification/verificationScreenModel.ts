/**
 * Phase 80I1 - the pure model of the Template Verification screen (Task 1, the
 * gate; owner rulings V52, V64, V68).
 *
 *   - `editableLeaves`: every leaf of a generated test set, with whether the
 *     user may edit it before the lock (V68) and a readable place (`where`).
 *   - `applyLeafEdit`: one typed or ticked value into the sets, as a new list;
 *     the result keeps the set's shape, so `diffSets` (verificationRecord.ts)
 *     finds exactly the value edited and nothing else.
 *   - `planStepRows`: the hand-calculation plan as the screen may show it
 *     BEFORE the hand values are entered (V52, blind entry): what each step is,
 *     never a value the app calculated.
 *
 * The rules of V68 (prompt 80I1, 1a). Editable: every number except
 * `environment.<i>.roundIndex`; every null at `directions.<d>.rows.<r>.<column>`
 * (a blank number cell); every boolean; the strings `uucResolution` and
 * `directions.<d>.inputs.<box>`. Read-only: `setId`, `uucUnit`,
 * `environment.<i>.roundIndex`, `standards.<id>.outputUnit`, the strings of
 * `directions.<d>.rows.<r>.<column>` (the standard picked), `directions.<d>.reportUnit`
 * (text or null), the strings under `recordStandards`, everything under
 * `addedRowsFor`. A leaf that fits none of these throws, naming its path: the
 * screen must not guess how to edit it.
 *
 * Pure: no Firebase, no React, no clock, no Math.random.
 */

import type { RecorderTemplate } from '../../types';
import { environmentRoundName } from '../recordEnvironment';
import type { MockInputSet } from './mockupInputSet';
import type { SamplePlan } from './samplePlan';
import { HAND_NUMBER_PATTERN } from './verificationRecord';

/** The most characters a typed text value of a set may hold (as a hand value, MAX_HAND_VALUE_LENGTH). */
export const MAX_SET_TEXT_LENGTH = 64;

export type SetLeafValue = number | boolean | string | null;

/** One leaf (a value that is not an object or a list) of a test set. */
export interface SetLeaf {
  setId: string;
  /** The keys from the set down to the leaf; list positions as decimal text. */
  keys: string[];
  /** The keys joined with "." (as diffSets and SetEdit name it). */
  path: string;
  kind: 'number' | 'boolean' | 'text';
  /** May be changed before the lock (V68). */
  editable: boolean;
  /** May be left blank (null): only a number cell of a direction's rows. */
  blankAllowed: boolean;
  value: SetLeafValue;
  /** A readable place, built from the template's labels; the path when a label is missing. */
  where: string;
}

interface LeafRule {
  kind: SetLeaf['kind'];
  editable: boolean;
  blankAllowed: boolean;
}

const isIndex = (key: string | undefined): boolean => key !== undefined && /^\d+$/.test(key);

/** `directions.<d>.rows.<r>.<column>` */
const isRowCell = (keys: string[]): boolean =>
  keys.length === 5 && keys[0] === 'directions' && keys[2] === 'rows' && isIndex(keys[3]);

/** The V68 rule of the leaf at `keys`, or null when none fits. */
function ruleOf(keys: string[], value: unknown): LeafRule | null {
  const top = keys[0];
  if (top === 'addedRowsFor' && keys.length >= 2) {
    return { kind: typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'text', editable: false, blankAllowed: false };
  }
  if (typeof value === 'boolean') return { kind: 'boolean', editable: true, blankAllowed: false };
  if (typeof value === 'number') {
    const roundIndex = keys.length === 3 && top === 'environment' && isIndex(keys[1]) && keys[2] === 'roundIndex';
    return { kind: 'number', editable: !roundIndex, blankAllowed: isRowCell(keys) };
  }
  if (value === null) {
    if (isRowCell(keys)) return { kind: 'number', editable: true, blankAllowed: true };
    if (keys.length === 3 && top === 'directions' && keys[2] === 'reportUnit') {
      return { kind: 'text', editable: false, blankAllowed: false };
    }
    return null;
  }
  if (typeof value === 'string') {
    if (keys.length === 1 && top === 'uucResolution') return { kind: 'text', editable: true, blankAllowed: false };
    if (keys.length === 4 && top === 'directions' && keys[2] === 'inputs') return { kind: 'text', editable: true, blankAllowed: false };
    const readOnly =
      (keys.length === 1 && (top === 'setId' || top === 'uucUnit')) ||
      (keys.length === 3 && top === 'standards' && keys[2] === 'outputUnit') ||
      isRowCell(keys) ||
      (keys.length === 3 && top === 'directions' && keys[2] === 'reportUnit') ||
      (top === 'recordStandards' && keys.length >= 2);
    return readOnly ? { kind: 'text', editable: false, blankAllowed: false } : null;
  }
  return null;
}

/** The section column whose row key (`${section.id}_${column.id}`) is `key`. */
function columnLabel(template: RecorderTemplate, key: string): string | null {
  for (const section of template.sections ?? []) {
    for (const column of section.columns ?? []) {
      if (`${section.id}_${column.id}` === key) return column.label?.trim() || null;
    }
  }
  return null;
}

function directionLabel(template: RecorderTemplate, id: string): string | null {
  return template.directions?.find((direction) => direction.id === id)?.label?.trim() || null;
}

/** Where the leaf is, in the template's words; `path` when a label it needs is missing. Never throws. */
function whereOf(template: RecorderTemplate, set: MockInputSet, keys: string[], path: string): string {
  try {
    const [top] = keys;
    if (keys.length === 1) {
      if (top === 'uucResolution') return 'UUC resolution';
      if (top === 'uucUnit') return 'UUC unit';
      if (top === 'setId') return 'Set id';
      return path;
    }
    if (top === 'directions') {
      const direction = directionLabel(template, keys[1]);
      if (direction === null) return path;
      if (isRowCell(keys)) {
        const column = columnLabel(template, keys[4]);
        return column === null ? path : `${direction}, row ${Number(keys[3]) + 1}, ${column} (${keys[4]})`;
      }
      if (keys.length === 4 && keys[2] === 'inputs') {
        const box = template.directionInputs?.find((input) => input.id === keys[3])?.label?.trim();
        return `${direction}, ${box || keys[3]}`;
      }
      if (keys.length === 3 && keys[2] === 'reportUnit') return `${direction}, report unit`;
      return path;
    }
    if (top === 'recordInputs' && keys.length === 2) {
      const label = template.recordInputs?.find((input) => input.id === keys[1])?.label?.trim();
      return label ? `${label} (${keys[1]})` : path;
    }
    if (top === 'environment' && keys.length === 3 && isIndex(keys[1])) {
      const roundIndex = set.environment?.[Number(keys[1])]?.roundIndex;
      if (typeof roundIndex !== 'number') return path;
      const round = environmentRoundName(template, roundIndex);
      if (keys[2] === 'temperatureC') return `${round}, temperature (°C)`;
      if (keys[2] === 'roundIndex') return `${round}, round number`;
      return path;
    }
    if (top === 'standards' && keys.length >= 3) return `Standard ${keys[1]}, ${keys.slice(2).join('.')}`;
    if (top === 'recordStandards') return `Record standards, ${keys.slice(1).join('.')}`;
    if (top === 'addedRowsFor' && keys.length === 2 && isIndex(keys[1])) return `Rows added for, item ${Number(keys[1]) + 1}`;
    return path;
  } catch {
    return path;
  }
}

/**
 * Every leaf of `set`, in key order (lists in index order), with its V68 rule
 * and where it is. Throws, naming the path, for a leaf no rule fits.
 */
export function editableLeaves(template: RecorderTemplate, set: MockInputSet): SetLeaf[] {
  const leaves: SetLeaf[] = [];
  const walk = (value: unknown, keys: string[]): void => {
    if (value !== null && typeof value === 'object') {
      const entries = Array.isArray(value) ? value.map((item, i) => [String(i), item] as const) : Object.entries(value);
      for (const [key, item] of entries) walk(item, [...keys, key]);
      return;
    }
    const path = keys.join('.');
    const rule = ruleOf(keys, value);
    if (rule === null) {
      throw new Error(
        `Set ${String(set.setId)}: the value at '${path}' (${value === null ? 'null' : typeof value}) fits no rule of what may be edited (80I1 1a).`,
      );
    }
    leaves.push({
      setId: set.setId,
      keys,
      path,
      ...rule,
      value: value as SetLeafValue,
      where: whereOf(template, set, keys, path),
    });
  };
  walk(set, []);
  return leaves;
}

/** The leaf of `set` at `keys`, or null. */
function leafAt(template: RecorderTemplate, set: MockInputSet, keys: string[]): SetLeaf | null {
  const path = keys.join('.');
  return editableLeaves(template, set).find((leaf) => leaf.path === path && leaf.keys.length === keys.length) ?? null;
}

/** `root` with the value at `keys` replaced; every object and list on the way copied, nothing mutated. */
function withValue(root: unknown, keys: string[], value: SetLeafValue): unknown {
  if (keys.length === 0) return value;
  const [key, ...rest] = keys;
  if (Array.isArray(root)) {
    const copy = [...root];
    copy[Number(key)] = withValue(root[Number(key)], rest, value);
    return copy;
  }
  const source = root as Record<string, unknown>;
  // Object.keys keeps the key order, so the edited set stays in the generated order.
  return Object.fromEntries(Object.keys(source).map((k) => [k, k === key ? withValue(source[k], rest, value) : source[k]]));
}

export type LeafEditResult = { sets: MockInputSet[] } | { issue: string };

/**
 * `sets` with the leaf at `keys` of set `setId` set from `input`, as a new list
 * (the input is never mutated). A number takes trimmed text matching
 * HAND_NUMBER_PATTERN that gives a finite number, or the empty text "" (blank,
 * null) where blankAllowed; a tick box takes only a boolean; a text value takes
 * the string as typed, not blank, at most 64 characters. Anything else, a
 * read-only leaf, an unknown set or an unknown path gives an issue sentence.
 *
 * `template` gives the leaf's `where` for the issue (the prompt's signature has
 * no template; see docs/PHASE_80I1_RESULT.md section 8).
 */
export function applyLeafEdit(
  template: RecorderTemplate,
  sets: MockInputSet[],
  setId: string,
  keys: string[],
  input: string | boolean,
): LeafEditResult {
  const index = sets.findIndex((set) => set.setId === setId);
  if (index < 0) return { issue: `There is no test set '${setId}'.` };
  const set = sets[index];
  const path = keys.join('.');
  let leaf: SetLeaf | null;
  try {
    leaf = leafAt(template, set, keys);
  } catch (error) {
    return { issue: error instanceof Error ? error.message : String(error) };
  }
  if (leaf === null) return { issue: `Set ${setId} has no value at '${path}'.` };
  const place = `Set ${setId}, ${leaf.where}`;
  if (!leaf.editable) return { issue: `${place}: this value cannot be edited.` };
  let value: SetLeafValue;
  if (leaf.kind === 'boolean') {
    if (typeof input !== 'boolean') return { issue: `${place}: a tick box is only ticked or not ticked, not '${String(input)}'.` };
    value = input;
  } else if (leaf.kind === 'number') {
    if (typeof input !== 'string') return { issue: `${place}: a number is typed, not ticked.` };
    if (input === '') {
      if (!leaf.blankAllowed) return { issue: `${place}: this number cannot be left blank.` };
      value = null;
    } else {
      const text = input.trim();
      if (!HAND_NUMBER_PATTERN.test(text)) {
        return {
          issue: `${place}: '${input}' is not a number. Type digits with an optional sign, point and exponent (e.g. 12.5, -0.003, 1e-6), without spaces or commas.`,
        };
      }
      const number = Number(text);
      if (!Number.isFinite(number)) return { issue: `${place}: '${input}' is not a finite number.` };
      value = number;
    }
  } else {
    if (typeof input !== 'string') return { issue: `${place}: this value is typed, not ticked.` };
    if (input.trim() === '') return { issue: `${place}: this value cannot be blank.` };
    if (input.length > MAX_SET_TEXT_LENGTH) {
      return { issue: `${place}: '${input}' is ${input.length} characters, over the ${MAX_SET_TEXT_LENGTH} allowed.` };
    }
    value = input;
  }
  const next = [...sets];
  next[index] = withValue(set, keys, value) as MockInputSet;
  return { sets: next };
}

/** One step of the plan as the screen shows it before the hand values (V52): never a value the app calculated. */
export interface PlanStepRow {
  stepNo: number;
  setId: string;
  /** The direction's label (its id when the template has no label). */
  direction: string;
  /** "Row <r+1>", or "Direction summary" for a summary field. */
  row: string;
  /** The formula's name (80F inventory label). */
  label: string;
  /** The formula as written, with column names. */
  readable: string;
  functionsCalled: string[];
}

/**
 * The plan's steps with exactly the seven keys of PlanStepRow. Reads only
 * stepNo, setId, directionId, rowIndex, label, readable and functionsCalled of
 * each step; never appValue, reads, aggregates, outcomes or covers.
 */
export function planStepRows(template: RecorderTemplate, plan: SamplePlan): PlanStepRow[] {
  return plan.steps.map((step) => ({
    stepNo: step.stepNo,
    setId: step.setId,
    direction: directionLabel(template, step.directionId) ?? step.directionId,
    row: step.rowIndex === null ? 'Direction summary' : `Row ${step.rowIndex + 1}`,
    label: step.label,
    readable: step.readable,
    functionsCalled: [...step.functionsCalled],
  }));
}
