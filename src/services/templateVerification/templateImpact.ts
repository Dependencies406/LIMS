/**
 * Phase 81A — template impact class (ADR-018 D8/D10, ADR-022 D12; owner rulings
 * V153-V156).
 *
 * Compares the Recorder Template snapshot a Template Verification approved
 * with the latest published snapshot, lists every change with its impact
 * class, and says whether the earlier verification still applies.
 *
 * Pure: type imports plus one pure function (`extractPlaceholders`), no clock,
 * no randomness, no locale. Inputs are never mutated; `before`/`after` in a
 * change are the input values themselves (not copies), so a caller must not
 * mutate them either.
 *
 * The rule table below is the owner-agreed one. Every property of the
 * template types is named in it — the mapped types make a missing or extra
 * property a compile error — and any key the table does not name, met at run
 * time, is classed computational ("unknown field").
 *
 * Corrections of the owner rulings V158-V160 (2026-11-26):
 *   - A report block's `text` holds calculations ({expression} placeholders,
 *     as `extractPlaceholders` finds them). If the ordered list of placeholder
 *     expressions differs it is computational ("block text expression"); if
 *     only the words outside the braces (or whitespace at the ends inside
 *     them) differ it is cosmetic ("block text").
 *   - unitMode, unit, unitChoices and unitSourceColumn of a column are labels
 *     no evaluation path reads (ADR-014 D5): cosmetic. conversionEnabled and
 *     conversionSourceUnit stay computational.
 *   - summaryFields, customFunctions, recordInputs, directions,
 *     directionInputs and recordStandards have no `order` field, so their
 *     array position is compared: items present on both sides in a different
 *     relative order are ONE structural change at the list path ("item order").
 */

import { extractPlaceholders } from '../reportBlockText';
import type {
  CustomFunction,
  DirectionInputField,
  EnvironmentRoundSetting,
  RecordColumn,
  RecordInputField,
  RecordSection,
  RecordStandardSetting,
  RecorderTemplate,
  ReportBlock,
  ReportBlockColumn,
  SummaryField,
  TemplateDirection,
} from '../../types';
import type { TemplateVerificationStatus } from '../../types/templateVerification';

// ── Public API ──────────────────────────────────────────────────────────────

export type ImpactClass = 'cosmetic' | 'structural' | 'computational';

export interface TemplateChange {
  /** e.g. "name", "sections[M].columns[F1].expression", "customFunctions[poly]", "environmentRounds[0].requiredWhen". */
  path: string;
  /** undefined when added. */
  before: unknown;
  /** undefined when removed. */
  after: unknown;
  impact: ImpactClass;
  /** Short English reason, e.g. "formula expression", "label", "unknown field". */
  rule: string;
}

export interface TemplateDiff {
  impact: ImpactClass | 'none';
  changes: TemplateChange[];
}

export interface VerificationRecordSummary {
  version: number;
  correctionNo: number;
  status: TemplateVerificationStatus;
  snapshotJson: string;
}

export type RevalidationState =
  | { kind: 'neverVerified' }
  | { kind: 'verified'; verifiedVersion: number; verifiedCorrectionNo: number }
  | {
      kind: 'covered' | 'recommended' | 'required';
      verifiedVersion: number;
      verifiedCorrectionNo: number;
      diff: TemplateDiff;
    };

// ── Rule table ──────────────────────────────────────────────────────────────

interface Verdict {
  impact: ImpactClass;
  rule: string;
}

/** A value compared as one whole value. */
interface LeafRule {
  kind: 'leaf';
  classify: (before: unknown, after: unknown) => Verdict;
}

/** A list whose items are matched by a key and compared field by field. */
interface ListRule {
  kind: 'list';
  spec: ListSpec;
}

/** Top-level keys that are never a change. */
interface IgnoredRule {
  kind: 'ignored';
}

type FieldRule = LeafRule | ListRule;

interface ListSpec {
  /** 'index' matches item i with item i (environmentRounds). */
  key: 'id' | 'name' | 'index';
  /** Rule when the whole list is absent on one side and an array on the other. */
  presence: Verdict;
  /** Class and reason for an item that appears on one side only. */
  addedRemoved: (item: unknown, added: boolean) => Verdict;
  /** Fields of a matched item, in table order. The match key is not listed. */
  fields: Record<string, FieldRule>;
  /** On an added/removed item, also list each item of this nested list. */
  cascade?: { field: string; spec: ListSpec };
  /** The items have no `order` field: a different relative order of the common items is a change. */
  trackOrder?: boolean;
}

const COSMETIC: ImpactClass = 'cosmetic';
const STRUCTURAL: ImpactClass = 'structural';
const COMPUTATIONAL: ImpactClass = 'computational';

const leaf = (impact: ImpactClass, rule: string): LeafRule => ({
  kind: 'leaf',
  classify: () => ({ impact, rule }),
});

/** `type` of a column: computational if either side is 'formula', else structural. */
const columnType: LeafRule = {
  kind: 'leaf',
  classify: (before, after) => ({
    impact: before === 'formula' || after === 'formula' ? COMPUTATIONAL : STRUCTURAL,
    rule: 'column type',
  }),
};

/**
 * `text` of a report block: computational when the ordered placeholder
 * expressions differ (or either side is not a string), else cosmetic.
 */
const blockText: LeafRule = {
  kind: 'leaf',
  classify: (before, after) => {
    if (typeof before !== 'string' || typeof after !== 'string') {
      return { impact: COMPUTATIONAL, rule: 'block text expression' };
    }
    const expressionsOf = (text: string): string[] => extractPlaceholders(text).map((p) => p.expression);
    const b = expressionsOf(before);
    const a = expressionsOf(after);
    const same = b.length === a.length && b.every((expression, i) => expression === a[i]);
    return same ? { impact: COSMETIC, rule: 'block text' } : { impact: COMPUTATIONAL, rule: 'block text expression' };
  },
};

const verb = (added: boolean): string => (added ? 'added' : 'removed');

const fixedAddedRemoved =
  (impact: ImpactClass, noun: string) =>
  (_item: unknown, added: boolean): Verdict => ({ impact, rule: `${noun} ${verb(added)}` });

/** A column added/removed: computational if its type is 'formula', else structural. */
const columnAddedRemoved = (item: unknown, added: boolean): Verdict => {
  if (!isPlainObject(item)) return { impact: COMPUTATIONAL, rule: 'invalid list item' };
  return own(item, 'type') === 'formula'
    ? { impact: COMPUTATIONAL, rule: `formula column ${verb(added)}` }
    : { impact: STRUCTURAL, rule: `column ${verb(added)}` };
};

/** Absent list vs present list, for a list the table gives no presence rule. */
const PRESENCE_UNNAMED: Verdict = { impact: COMPUTATIONAL, rule: 'list absent vs present' };

type Rules<T, Key extends keyof T> = { [K in Exclude<keyof T, Key>]-?: FieldRule };

const SECTION_COLUMN_RULES: Rules<RecordColumn, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  numberFormat: leaf(COSMETIC, 'number format'),
  partOfWork: leaf(COSMETIC, 'part of work'),
  order: leaf(STRUCTURAL, 'order'),
  choices: leaf(STRUCTURAL, 'choices'),
  type: columnType,
  expression: leaf(COMPUTATIONAL, 'formula expression'),
  preInput: leaf(COMPUTATIONAL, 'pre-input value'),
  unitMode: leaf(COSMETIC, 'unit mode'),
  unit: leaf(COSMETIC, 'unit'),
  unitChoices: leaf(COSMETIC, 'unit choices'),
  unitSourceColumn: leaf(COSMETIC, 'unit source column'),
  conversionEnabled: leaf(COMPUTATIONAL, 'conversion enabled'),
  conversionSourceUnit: leaf(COMPUTATIONAL, 'conversion source unit'),
};

const SECTION_COLUMNS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: columnAddedRemoved,
  fields: SECTION_COLUMN_RULES,
};

const SECTION_RULES: Rules<RecordSection, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  order: leaf(STRUCTURAL, 'order'),
  columns: { kind: 'list', spec: SECTION_COLUMNS },
};

const SECTIONS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'section'),
  fields: SECTION_RULES,
  cascade: { field: 'columns', spec: SECTION_COLUMNS },
};

const SUMMARY_RULES: Rules<SummaryField, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  numberFormat: leaf(COSMETIC, 'number format'),
  warning: leaf(COSMETIC, 'warning'),
  type: leaf(COMPUTATIONAL, 'summary type'),
  expression: leaf(COMPUTATIONAL, 'formula expression'),
};

const SUMMARY_FIELDS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(COMPUTATIONAL, 'summary field'),
  fields: SUMMARY_RULES,
  trackOrder: true,
};

const FUNCTION_RULES: Rules<CustomFunction, 'name'> = {
  params: leaf(COMPUTATIONAL, 'function parameters'),
  expression: leaf(COMPUTATIONAL, 'formula expression'),
};

const CUSTOM_FUNCTIONS: ListSpec = {
  key: 'name',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(COMPUTATIONAL, 'custom function'),
  fields: FUNCTION_RULES,
  trackOrder: true,
};

const BLOCK_COLUMN_RULES: Rules<ReportBlockColumn, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  numberFormat: leaf(COSMETIC, 'number format'),
  order: leaf(STRUCTURAL, 'order'),
  choices: leaf(STRUCTURAL, 'choices'),
  type: columnType,
  expression: leaf(COMPUTATIONAL, 'formula expression'),
  preInput: leaf(COMPUTATIONAL, 'pre-input value'),
};

const BLOCK_COLUMNS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: columnAddedRemoved,
  fields: BLOCK_COLUMN_RULES,
};

const BLOCK_RULES: Rules<ReportBlock, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  text: blockText,
  order: leaf(STRUCTURAL, 'order'),
  kind: leaf(STRUCTURAL, 'block kind'),
  defaultRowCount: leaf(STRUCTURAL, 'default row count'),
  columns: { kind: 'list', spec: BLOCK_COLUMNS },
};

const REPORT_BLOCKS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'report block'),
  fields: BLOCK_RULES,
  cascade: { field: 'columns', spec: BLOCK_COLUMNS },
};

const RECORD_INPUT_RULES: Rules<RecordInputField, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  type: leaf(STRUCTURAL, 'record input type'),
  mustBeTicked: leaf(STRUCTURAL, 'must be ticked'),
};

const RECORD_INPUTS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'record input'),
  fields: RECORD_INPUT_RULES,
  trackOrder: true,
};

const ENVIRONMENT_ROUND_RULES: Rules<EnvironmentRoundSetting, never> = {
  label: leaf(COSMETIC, 'label'),
  requiredWhen: leaf(STRUCTURAL, 'required when'),
};

const ENVIRONMENT_ROUNDS: ListSpec = {
  key: 'index',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'environment round'),
  fields: ENVIRONMENT_ROUND_RULES,
};

const DIRECTION_RULES: Rules<TemplateDirection, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  enabledBy: leaf(STRUCTURAL, 'enabled by'),
};

const DIRECTIONS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'direction'),
  fields: DIRECTION_RULES,
  trackOrder: true,
};

const DIRECTION_INPUT_RULES: Rules<DirectionInputField, 'id'> = {
  label: leaf(COSMETIC, 'label'),
};

const DIRECTION_INPUTS: ListSpec = {
  key: 'id',
  presence: PRESENCE_UNNAMED,
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'direction input'),
  fields: DIRECTION_INPUT_RULES,
  trackOrder: true,
};

const RECORD_STANDARD_RULES: Rules<RecordStandardSetting, 'id'> = {
  label: leaf(COSMETIC, 'label'),
  categories: leaf(STRUCTURAL, 'standard categories'),
};

const RECORD_STANDARDS: ListSpec = {
  key: 'id',
  presence: { impact: STRUCTURAL, rule: 'record standards absent vs present' },
  addedRemoved: fixedAddedRemoved(STRUCTURAL, 'record standard'),
  fields: RECORD_STANDARD_RULES,
  trackOrder: true,
};

const IGNORED: IgnoredRule = { kind: 'ignored' };

/** Top level, in table order (the order changes are listed in). */
const TOP_RULES: { [K in keyof RecorderTemplate]-?: FieldRule | IgnoredRule } = {
  name: leaf(COSMETIC, 'name'),
  description: leaf(COSMETIC, 'description'),
  // Phase 95A (X17): printed in the Excel Recorder header only — cosmetic.
  formCode: leaf(COSMETIC, 'form code'),
  formRevision: leaf(COSMETIC, 'form revision'),
  recordNumberFormat: leaf(COSMETIC, 'record number format'),
  equipmentTypeId: leaf(STRUCTURAL, 'equipment type'),
  equipmentTypeIds: leaf(STRUCTURAL, 'equipment types'),
  roundCount: leaf(STRUCTURAL, 'round count'),
  defaultRowCount: leaf(STRUCTURAL, 'default row count'),
  allowRowAdd: leaf(STRUCTURAL, 'allow row add'),
  standardCategories: leaf(STRUCTURAL, 'standard categories'),
  sections: { kind: 'list', spec: SECTIONS },
  summaryFields: { kind: 'list', spec: SUMMARY_FIELDS },
  customFunctions: { kind: 'list', spec: CUSTOM_FUNCTIONS },
  reportBlocks: { kind: 'list', spec: REPORT_BLOCKS },
  recordInputs: { kind: 'list', spec: RECORD_INPUTS },
  environmentRounds: { kind: 'list', spec: ENVIRONMENT_ROUNDS },
  directions: { kind: 'list', spec: DIRECTIONS },
  directionInputs: { kind: 'list', spec: DIRECTION_INPUTS },
  // Phase 88C2 (owner ruling 2026-11-30): the table only lays the boxes out —
  // cosmetic; hiding the per-direction Resolution / Unit boxes changes which
  // values a record can hold — structural.
  directionInputTable: leaf(COSMETIC, 'direction input table'),
  hideDirectionUucBoxes: leaf(STRUCTURAL, 'hide direction resolution / unit boxes'),
  recordStandards: { kind: 'list', spec: RECORD_STANDARDS },
  id: IGNORED,
  status: IGNORED,
  version: IGNORED,
  createdAt: IGNORED,
  updatedAt: IGNORED,
  createdBy: IGNORED,
  updatedBy: IGNORED,
};

const UNKNOWN_FIELD: Verdict = { impact: COMPUTATIONAL, rule: 'unknown field' };

const RANK: Record<ImpactClass | 'none', number> = { none: 0, cosmetic: 1, structural: 2, computational: 3 };

// ── Value helpers ───────────────────────────────────────────────────────────

type PlainObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is PlainObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

/** An own property only, so a key such as "constructor" never reads the prototype. */
function own(obj: PlainObject, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
}

/** Own keys whose value is not undefined (an undefined value equals an absent key). */
function definedKeys(obj: PlainObject): string[] {
  return Object.keys(obj).filter((key) => obj[key] !== undefined);
}

/**
 * Deep equality: object key order ignored, array order counts, an undefined
 * value equals an absent key, no type coercion. Dates compare by time.
 */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Number.isNaN(a) && Number.isNaN(b);
  if (a instanceof Date || b instanceof Date) {
    if (!(a instanceof Date) || !(b instanceof Date)) return false;
    const ta = a.getTime();
    const tb = b.getTime();
    return ta === tb || (Number.isNaN(ta) && Number.isNaN(tb));
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = definedKeys(a);
    const keysB = definedKeys(b);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!deepEqual(a[key], own(b, key))) return false;
    }
    return true;
  }
  return false;
}

// ── Diff ────────────────────────────────────────────────────────────────────

function joinPath(prefix: string, key: string): string {
  return prefix === '' ? key : `${prefix}.${key}`;
}

function push(changes: TemplateChange[], path: string, before: unknown, after: unknown, verdict: Verdict): void {
  changes.push({ path, before, after, impact: verdict.impact, rule: verdict.rule });
}

/**
 * Compares two objects field by field: the named fields in table order, then
 * every other key (not ignored, not the match key) sorted by name as an
 * unknown field.
 */
function diffFields(
  before: PlainObject,
  after: PlainObject,
  prefix: string,
  rules: Record<string, FieldRule | IgnoredRule>,
  matchKey: string | null,
  changes: TemplateChange[],
): void {
  for (const [field, rule] of Object.entries(rules)) {
    if (rule.kind === 'ignored') continue;
    const b = own(before, field);
    const a = own(after, field);
    const path = joinPath(prefix, field);
    if (rule.kind === 'leaf') {
      if (!deepEqual(b, a)) push(changes, path, b, a, rule.classify(b, a));
    } else {
      diffList(b, a, path, rule.spec, changes);
    }
  }

  const unknown = new Set<string>();
  for (const key of [...definedKeys(before), ...definedKeys(after)]) {
    if (key === matchKey || Object.prototype.hasOwnProperty.call(rules, key)) continue;
    unknown.add(key);
  }
  for (const key of [...unknown].sort(compareStrings)) {
    const b = own(before, key);
    const a = own(after, key);
    if (!deepEqual(b, a)) push(changes, joinPath(prefix, key), b, a, UNKNOWN_FIELD);
  }
}

/** Code-unit order: deterministic, independent of locale. */
function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

interface KeyedItem {
  key: string;
  item: unknown;
}

/**
 * The items of a list with their match keys, or null when an item has no
 * usable key (not an object, or its key is not a string).
 */
function keyedItems(list: unknown[], key: ListSpec['key']): KeyedItem[] | null {
  const out: KeyedItem[] = [];
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (key === 'index') {
      out.push({ key: String(i), item });
      continue;
    }
    if (!isPlainObject(item)) return null;
    const value = own(item, key);
    if (typeof value !== 'string') return null;
    out.push({ key: value, item });
  }
  return out;
}

function hasDuplicate(items: KeyedItem[]): boolean {
  return new Set(items.map((entry) => entry.key)).size !== items.length;
}

function diffList(before: unknown, after: unknown, path: string, spec: ListSpec, changes: TemplateChange[]): void {
  if (before === undefined && after === undefined) return;
  if ((before !== undefined && !Array.isArray(before)) || (after !== undefined && !Array.isArray(after))) {
    if (!deepEqual(before, after)) push(changes, path, before, after, { impact: COMPUTATIONAL, rule: 'not a list' });
    return;
  }
  if (deepEqual(before, after)) return;

  if (before === undefined || after === undefined) push(changes, path, before, after, spec.presence);

  const beforeItems = keyedItems(before ?? [], spec.key);
  const afterItems = keyedItems(after ?? [], spec.key);
  if (beforeItems === null || afterItems === null) {
    push(changes, path, before, after, { impact: COMPUTATIONAL, rule: 'invalid list item' });
    return;
  }
  if (hasDuplicate(beforeItems) || hasDuplicate(afterItems)) {
    push(changes, path, before, after, { impact: COMPUTATIONAL, rule: 'duplicate id' });
    return;
  }

  const beforeByKey = new Map(beforeItems.map((entry) => [entry.key, entry.item]));
  const afterKeys = new Set(afterItems.map((entry) => entry.key));
  const matchKey = spec.key === 'index' ? null : spec.key;

  for (const { key, item } of afterItems) {
    const itemPath = `${path}[${key}]`;
    if (!beforeByKey.has(key)) {
      pushAddedRemoved(changes, itemPath, undefined, item, spec, true);
      continue;
    }
    const previous = beforeByKey.get(key);
    if (isPlainObject(previous) && isPlainObject(item)) {
      diffFields(previous, item, itemPath, spec.fields, matchKey, changes);
    } else if (!deepEqual(previous, item)) {
      // Only reachable for index-matched lists, whose items need not be objects.
      push(changes, itemPath, previous, item, { impact: COMPUTATIONAL, rule: 'invalid list item' });
    }
  }
  for (const { key, item } of beforeItems) {
    if (!afterKeys.has(key)) pushAddedRemoved(changes, `${path}[${key}]`, item, undefined, spec, false);
  }

  if (spec.trackOrder) {
    const beforeCommon = beforeItems.filter((entry) => afterKeys.has(entry.key)).map((entry) => entry.key);
    const afterCommon = afterItems.filter((entry) => beforeByKey.has(entry.key)).map((entry) => entry.key);
    if (beforeCommon.some((key, i) => key !== afterCommon[i])) {
      push(changes, path, beforeCommon, afterCommon, { impact: STRUCTURAL, rule: 'item order' });
    }
  }
}

/** One change for the item, then (section, report block) one per column inside it. */
function pushAddedRemoved(
  changes: TemplateChange[],
  itemPath: string,
  before: unknown,
  after: unknown,
  spec: ListSpec,
  added: boolean,
): void {
  const item = added ? after : before;
  push(changes, itemPath, before, after, spec.addedRemoved(item, added));
  if (!spec.cascade || !isPlainObject(item)) return;

  const nestedPath = joinPath(itemPath, spec.cascade.field);
  const nested = own(item, spec.cascade.field);
  if (nested === undefined) return;
  if (!Array.isArray(nested)) {
    push(changes, nestedPath, added ? undefined : nested, added ? nested : undefined, {
      impact: COMPUTATIONAL,
      rule: 'not a list',
    });
    return;
  }
  const nestedSpec = spec.cascade.spec;
  for (let i = 0; i < nested.length; i += 1) {
    const column = nested[i];
    const id = isPlainObject(column) ? own(column, 'id') : undefined;
    const columnPath = `${nestedPath}[${typeof id === 'string' ? id : String(i)}]`;
    const verdict =
      typeof id === 'string'
        ? nestedSpec.addedRemoved(column, added)
        : { impact: COMPUTATIONAL, rule: 'invalid list item' };
    push(changes, columnPath, added ? undefined : column, added ? column : undefined, verdict);
  }
}

function highest(changes: TemplateChange[]): ImpactClass | 'none' {
  let impact: ImpactClass | 'none' = 'none';
  for (const change of changes) {
    if (RANK[change.impact] > RANK[impact]) impact = change.impact;
  }
  return impact;
}

/**
 * Every change from the verified snapshot to the current one, classed by the
 * owner-agreed rule table, and the highest class present ('none' when the two
 * are the same).
 */
export function diffTemplates(verified: unknown, current: unknown): TemplateDiff {
  const changes: TemplateChange[] = [];
  if (!isPlainObject(verified) || !isPlainObject(current)) {
    if (!deepEqual(verified, current)) {
      push(changes, '', verified, current, { impact: COMPUTATIONAL, rule: 'not an object' });
    }
  } else {
    diffFields(verified, current, '', TOP_RULES, null, changes);
  }
  return { impact: highest(changes), changes };
}

// ── Revalidation state ──────────────────────────────────────────────────────

/**
 * Whether the latest published version is covered by an approved Template
 * Verification (ADR-018 D10). Drafts and prepared records never count.
 * Throws when the snapshot of the approved record it must compare against is
 * not valid JSON.
 */
export function revalidationState(
  latestVersion: number,
  latestSnapshot: RecorderTemplate,
  records: VerificationRecordSummary[],
): RevalidationState {
  const approved = records.filter((record) => record.status === 'approved');
  if (approved.length === 0) return { kind: 'neverVerified' };

  const forLatest = approved.filter((record) => record.version === latestVersion);
  if (forLatest.length > 0) {
    const verifiedCorrectionNo = Math.max(...forLatest.map((record) => record.correctionNo));
    return { kind: 'verified', verifiedVersion: latestVersion, verifiedCorrectionNo };
  }

  let newest = approved[0];
  for (const record of approved) {
    if (
      record.version > newest.version ||
      (record.version === newest.version && record.correctionNo > newest.correctionNo)
    ) {
      newest = record;
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(newest.snapshotJson);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `The approved Template Verification of version ${newest.version}, correction ${newest.correctionNo} ` +
        `has a snapshot that is not valid JSON: ${reason}`,
    );
  }

  const diff = diffTemplates(parsed, latestSnapshot);
  const kind = diff.impact === 'computational' ? 'required' : diff.impact === 'structural' ? 'recommended' : 'covered';
  return { kind, verifiedVersion: newest.version, verifiedCorrectionNo: newest.correctionNo, diff };
}
