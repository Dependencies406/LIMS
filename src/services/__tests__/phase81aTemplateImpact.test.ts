/**
 * Phase 81A — template impact class: version diff + revalidation state.
 * Pure: no Firebase. Variants are built from the three fixtures with structuredClone.
 */

import { describe, expect, it } from 'vitest';
import type { RecorderTemplate } from '../../types';
import {
  diffTemplates,
  revalidationState,
  type ImpactClass,
  type VerificationRecordSummary,
} from '../templateVerification/templateImpact';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';

// Tests mutate deep paths freely; the module itself takes `unknown`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type T = any;

const FIXTURES: Array<[string, RecorderTemplate]> = [
  ['Force Rev.3', FORCE_REV3_TEMPLATE],
  ['Crosshead Rev.2', CROSSHEAD_REV2_TEMPLATE],
  ['Crosshead Speed certificate', CROSSHEAD_SPEED_CERT_TEMPLATE],
];

const clone = <V>(value: V): V => structuredClone(value);

const section = (t: T, id: string): T => t.sections.find((s: T) => s.id === id);
const column = (t: T, sectionId: string, id: string): T =>
  section(t, sectionId).columns.find((c: T) => c.id === id);
const byId = (list: T[], id: string): T => list.find((item: T) => item.id === id);
const reverseKeys = (obj: T): T => Object.fromEntries(Object.entries(obj).reverse());

/** A table report block with one number and one formula column, for the block-column rows. */
const TABLE_BLOCK = {
  id: 'BUD',
  label: 'Budget',
  order: 99,
  kind: 'table',
  defaultRowCount: 3,
  columns: [
    { id: 'N', label: 'Number', order: 0, type: 'number' },
    { id: 'C', label: 'Computed', order: 1, type: 'formula', expression: 'BUD_N * 2' },
  ],
};
const addTableBlock = (t: T): void => {
  t.reportBlocks.push(clone(TABLE_BLOCK));
};
const block = (t: T, id: string): T => byId(t.reportBlocks, id);
const blockColumn = (t: T, blockId: string, id: string): T => byId(block(t, blockId).columns, id);

// ── a-c ─────────────────────────────────────────────────────────────────────

describe('a: each fixture vs its own clone', () => {
  it.each(FIXTURES)('%s → none, 0 changes', (_name, fixture) => {
    expect(diffTemplates(fixture, clone(fixture))).toEqual({ impact: 'none', changes: [] });
  });
});

describe('b: each fixture vs its JSON round trip (dates and undefined keys ignored)', () => {
  it.each(FIXTURES)('%s → none', (_name, fixture) => {
    const parsed = JSON.parse(JSON.stringify(fixture));
    expect(typeof parsed.createdAt).toBe('string');
    expect(diffTemplates(parsed, fixture)).toEqual({ impact: 'none', changes: [] });
    expect(diffTemplates(fixture, parsed)).toEqual({ impact: 'none', changes: [] });
  });

  it('a key whose value is undefined equals an absent key, at the top and inside a column', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.description = undefined;
    current.sections[0].columns[0].unit = undefined;
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({ impact: 'none', changes: [] });
  });
});

describe('c: object key order does not count', () => {
  it('key order of nested objects reversed → none', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.recordNumberFormat = reverseKeys(current.recordNumberFormat);
    current.sections = current.sections.map((s: T) =>
      reverseKeys({ ...s, columns: s.columns.map((c: T) => reverseKeys(c)) }),
    );
    current.environmentRounds = current.environmentRounds.map((r: T) => reverseKeys(r));
    const reversed = reverseKeys(current);
    expect(Object.keys(reversed)[0]).not.toBe(Object.keys(FORCE_REV3_TEMPLATE)[0]);
    expect(diffTemplates(FORCE_REV3_TEMPLATE, reversed)).toEqual({ impact: 'none', changes: [] });
  });

  it('array order still counts in a value compared whole (requiredWhen reversed → a change)', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.environmentRounds[6].requiredWhen.reverse();
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => c.path)).toEqual([
      'environmentRounds[6].requiredWhen',
    ]);
  });
});

// ── d: one test per rule-table property ─────────────────────────────────────

interface PropertyCase {
  name: string;
  base?: RecorderTemplate;
  setup?: (t: T) => void;
  path: string;
  /** Reads the changed value; `before` and `after` are expected to be this read on each side. */
  read: (t: T) => unknown;
  write: (t: T) => void;
  impact: ImpactClass;
  rule: string;
}

const F1 = (t: T): T => column(t, 'M', 'F1');
const PT = (t: T): T => column(t, 'M', 'PT');

const PROPERTY_CASES: PropertyCase[] = [
  // Top level
  { name: 'name', path: 'name', read: (t) => t.name, write: (t) => { t.name = 'Renamed'; }, impact: 'cosmetic', rule: 'name' },
  { name: 'description', path: 'description', read: (t) => t.description, write: (t) => { t.description = 'Now described'; }, impact: 'cosmetic', rule: 'description' },
  { name: 'recordNumberFormat.separator', path: 'recordNumberFormat', read: (t) => t.recordNumberFormat, write: (t) => { t.recordNumberFormat.separator = '/'; }, impact: 'cosmetic', rule: 'record number format' },
  { name: 'recordNumberFormat.numberPadding', path: 'recordNumberFormat', read: (t) => t.recordNumberFormat, write: (t) => { t.recordNumberFormat.numberPadding = 5; }, impact: 'cosmetic', rule: 'record number format' },
  { name: 'equipmentTypeId', path: 'equipmentTypeId', read: (t) => t.equipmentTypeId, write: (t) => { t.equipmentTypeId = 'ET-2'; }, impact: 'structural', rule: 'equipment type' },
  { name: 'equipmentTypeIds', path: 'equipmentTypeIds', read: (t) => t.equipmentTypeIds, write: (t) => { t.equipmentTypeIds = ['ET-2']; }, impact: 'structural', rule: 'equipment types' },
  { name: 'roundCount', path: 'roundCount', read: (t) => t.roundCount, write: (t) => { t.roundCount = 17; }, impact: 'structural', rule: 'round count' },
  { name: 'defaultRowCount', path: 'defaultRowCount', read: (t) => t.defaultRowCount, write: (t) => { t.defaultRowCount = 11; }, impact: 'structural', rule: 'default row count' },
  { name: 'allowRowAdd', path: 'allowRowAdd', read: (t) => t.allowRowAdd, write: (t) => { t.allowRowAdd = false; }, impact: 'structural', rule: 'allow row add' },
  { name: 'standardCategories', base: CROSSHEAD_REV2_TEMPLATE, path: 'standardCategories', read: (t) => t.standardCategories, write: (t) => { t.standardCategories = ['DMN', 'ELC']; }, impact: 'structural', rule: 'standard categories' },

  // sections
  { name: 'section label', path: 'sections[M].label', read: (t) => section(t, 'M').label, write: (t) => { section(t, 'M').label = 'Readings'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'section order', path: 'sections[M].order', read: (t) => section(t, 'M').order, write: (t) => { section(t, 'M').order = 5; }, impact: 'structural', rule: 'order' },

  // section columns
  { name: 'column label', path: 'sections[M].columns[PT].label', read: (t) => PT(t).label, write: (t) => { PT(t).label = 'Point'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'column numberFormat', path: 'sections[M].columns[F1].numberFormat', read: (t) => F1(t).numberFormat, write: (t) => { F1(t).numberFormat = { notation: 'fixed', decimals: 3 }; }, impact: 'cosmetic', rule: 'number format' },
  { name: 'column partOfWork', path: 'sections[M].columns[F1].partOfWork', read: (t) => F1(t).partOfWork, write: (t) => { F1(t).partOfWork = 'helperValues'; }, impact: 'cosmetic', rule: 'part of work' },
  { name: 'column order', path: 'sections[M].columns[PT].order', read: (t) => PT(t).order, write: (t) => { PT(t).order = 100; }, impact: 'structural', rule: 'order' },
  { name: 'column choices', path: 'sections[M].columns[PT].choices', read: (t) => PT(t).choices, write: (t) => { PT(t).choices = ['a', 'b']; }, impact: 'structural', rule: 'choices' },
  { name: 'column type number → text', path: 'sections[M].columns[PT].type', read: (t) => PT(t).type, write: (t) => { PT(t).type = 'text'; }, impact: 'structural', rule: 'column type' },
  { name: 'column type formula → number', path: 'sections[M].columns[F1].type', read: (t) => F1(t).type, write: (t) => { F1(t).type = 'number'; }, impact: 'computational', rule: 'column type' },
  { name: 'column expression', path: 'sections[M].columns[F1].expression', read: (t) => F1(t).expression, write: (t) => { F1(t).expression = `${F1(t).expression} + 0`; }, impact: 'computational', rule: 'formula expression' },
  { name: 'column preInput', path: 'sections[M].columns[PT].preInput', read: (t) => PT(t).preInput, write: (t) => { PT(t).preInput = 5; }, impact: 'computational', rule: 'pre-input value' },
  { name: 'column unitMode', path: 'sections[M].columns[PT].unitMode', read: (t) => PT(t).unitMode, write: (t) => { PT(t).unitMode = 'fixed'; }, impact: 'cosmetic', rule: 'unit mode' },
  { name: 'column unit', path: 'sections[M].columns[PT].unit', read: (t) => PT(t).unit, write: (t) => { PT(t).unit = 'kN'; }, impact: 'cosmetic', rule: 'unit' },
  { name: 'column unitChoices', path: 'sections[M].columns[PT].unitChoices', read: (t) => PT(t).unitChoices, write: (t) => { PT(t).unitChoices = ['N', 'kN']; }, impact: 'cosmetic', rule: 'unit choices' },
  { name: 'column unitSourceColumn', path: 'sections[M].columns[PT].unitSourceColumn', read: (t) => PT(t).unitSourceColumn, write: (t) => { PT(t).unitSourceColumn = 'M_U1'; }, impact: 'cosmetic', rule: 'unit source column' },
  { name: 'column conversionEnabled', path: 'sections[M].columns[F1].conversionEnabled', read: (t) => F1(t).conversionEnabled, write: (t) => { F1(t).conversionEnabled = true; }, impact: 'computational', rule: 'conversion enabled' },
  { name: 'column conversionSourceUnit', path: 'sections[M].columns[F1].conversionSourceUnit', read: (t) => F1(t).conversionSourceUnit, write: (t) => { F1(t).conversionSourceUnit = 'mV/V'; }, impact: 'computational', rule: 'conversion source unit' },

  // summaryFields
  { name: 'summary label', path: 'summaryFields[FN].label', read: (t) => byId(t.summaryFields, 'FN').label, write: (t) => { byId(t.summaryFields, 'FN').label = 'Max force'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'summary numberFormat', path: 'summaryFields[FN].numberFormat', read: (t) => byId(t.summaryFields, 'FN').numberFormat, write: (t) => { byId(t.summaryFields, 'FN').numberFormat = { notation: 'scientific', decimals: 2 }; }, impact: 'cosmetic', rule: 'number format' },
  { name: 'summary warning', path: 'summaryFields[FN].warning', read: (t) => byId(t.summaryFields, 'FN').warning, write: (t) => { byId(t.summaryFields, 'FN').warning = 'Check it'; }, impact: 'cosmetic', rule: 'warning' },
  { name: 'summary type', path: 'summaryFields[FN].type', read: (t) => byId(t.summaryFields, 'FN').type, write: (t) => { byId(t.summaryFields, 'FN').type = 'text'; }, impact: 'computational', rule: 'summary type' },
  { name: 'summary expression', path: 'summaryFields[FN].expression', read: (t) => byId(t.summaryFields, 'FN').expression, write: (t) => { byId(t.summaryFields, 'FN').expression = '1'; }, impact: 'computational', rule: 'formula expression' },

  // customFunctions
  { name: 'function params', path: 'customFunctions[sig2].params', read: (t) => t.customFunctions.find((f: T) => f.name === 'sig2').params, write: (t) => { t.customFunctions.find((f: T) => f.name === 'sig2').params = ['y']; }, impact: 'computational', rule: 'function parameters' },
  { name: 'function expression', path: 'customFunctions[sig2].expression', read: (t) => t.customFunctions.find((f: T) => f.name === 'sig2').expression, write: (t) => { t.customFunctions.find((f: T) => f.name === 'sig2').expression = 'x'; }, impact: 'computational', rule: 'formula expression' },

  // reportBlocks
  { name: 'block label', path: 'reportBlocks[MODE].label', read: (t) => block(t, 'MODE').label, write: (t) => { block(t, 'MODE').label = 'Mode text'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'block text', path: 'reportBlocks[MODE].text', read: (t) => block(t, 'MODE').text, write: (t) => { block(t, 'MODE').text = `Mode: ${block(t, 'MODE').text} (as recorded)`; }, impact: 'cosmetic', rule: 'block text' },
  { name: 'block order', path: 'reportBlocks[MODE].order', read: (t) => block(t, 'MODE').order, write: (t) => { block(t, 'MODE').order = 50; }, impact: 'structural', rule: 'order' },
  { name: 'block kind', path: 'reportBlocks[MODE].kind', read: (t) => block(t, 'MODE').kind, write: (t) => { block(t, 'MODE').kind = 'table'; }, impact: 'structural', rule: 'block kind' },
  { name: 'block defaultRowCount', path: 'reportBlocks[MODE].defaultRowCount', read: (t) => block(t, 'MODE').defaultRowCount, write: (t) => { block(t, 'MODE').defaultRowCount = 4; }, impact: 'structural', rule: 'default row count' },

  // report block columns (a table block added to both sides first)
  { name: 'block column label', setup: addTableBlock, path: 'reportBlocks[BUD].columns[N].label', read: (t) => blockColumn(t, 'BUD', 'N').label, write: (t) => { blockColumn(t, 'BUD', 'N').label = 'Count'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'block column numberFormat', setup: addTableBlock, path: 'reportBlocks[BUD].columns[C].numberFormat', read: (t) => blockColumn(t, 'BUD', 'C').numberFormat, write: (t) => { blockColumn(t, 'BUD', 'C').numberFormat = { notation: 'fixed', decimals: 1 }; }, impact: 'cosmetic', rule: 'number format' },
  { name: 'block column order', setup: addTableBlock, path: 'reportBlocks[BUD].columns[N].order', read: (t) => blockColumn(t, 'BUD', 'N').order, write: (t) => { blockColumn(t, 'BUD', 'N').order = 7; }, impact: 'structural', rule: 'order' },
  { name: 'block column choices', setup: addTableBlock, path: 'reportBlocks[BUD].columns[N].choices', read: (t) => blockColumn(t, 'BUD', 'N').choices, write: (t) => { blockColumn(t, 'BUD', 'N').choices = ['x']; }, impact: 'structural', rule: 'choices' },
  { name: 'block column type number → selection', setup: addTableBlock, path: 'reportBlocks[BUD].columns[N].type', read: (t) => blockColumn(t, 'BUD', 'N').type, write: (t) => { blockColumn(t, 'BUD', 'N').type = 'selection'; }, impact: 'structural', rule: 'column type' },
  { name: 'block column type formula → number', setup: addTableBlock, path: 'reportBlocks[BUD].columns[C].type', read: (t) => blockColumn(t, 'BUD', 'C').type, write: (t) => { blockColumn(t, 'BUD', 'C').type = 'number'; }, impact: 'computational', rule: 'column type' },
  { name: 'block column expression', setup: addTableBlock, path: 'reportBlocks[BUD].columns[C].expression', read: (t) => blockColumn(t, 'BUD', 'C').expression, write: (t) => { blockColumn(t, 'BUD', 'C').expression = 'BUD_N * 3'; }, impact: 'computational', rule: 'formula expression' },
  { name: 'block column preInput', setup: addTableBlock, path: 'reportBlocks[BUD].columns[N].preInput', read: (t) => blockColumn(t, 'BUD', 'N').preInput, write: (t) => { blockColumn(t, 'BUD', 'N').preInput = '2'; }, impact: 'computational', rule: 'pre-input value' },

  // recordInputs
  { name: 'record input label', path: 'recordInputs[TENS].label', read: (t) => byId(t.recordInputs, 'TENS').label, write: (t) => { byId(t.recordInputs, 'TENS').label = 'Tension done'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'record input type', path: 'recordInputs[TENS].type', read: (t) => byId(t.recordInputs, 'TENS').type, write: (t) => { byId(t.recordInputs, 'TENS').type = 'text'; }, impact: 'structural', rule: 'record input type' },
  { name: 'record input mustBeTicked', path: 'recordInputs[INS1].mustBeTicked', read: (t) => byId(t.recordInputs, 'INS1').mustBeTicked, write: (t) => { byId(t.recordInputs, 'INS1').mustBeTicked = false; }, impact: 'structural', rule: 'must be ticked' },

  // environmentRounds (by index)
  { name: 'environment round label', path: 'environmentRounds[0].label', read: (t) => t.environmentRounds[0].label, write: (t) => { t.environmentRounds[0].label = 'Start'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'environment round requiredWhen', path: 'environmentRounds[0].requiredWhen', read: (t) => t.environmentRounds[0].requiredWhen, write: (t) => { t.environmentRounds[0].requiredWhen = ['TENS', 'REV']; }, impact: 'structural', rule: 'required when' },

  // directions
  { name: 'direction label', path: 'directions[T].label', read: (t) => byId(t.directions, 'T').label, write: (t) => { byId(t.directions, 'T').label = 'Pull'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'direction enabledBy', path: 'directions[T].enabledBy', read: (t) => byId(t.directions, 'T').enabledBy, write: (t) => { byId(t.directions, 'T').enabledBy = 'COMP'; }, impact: 'structural', rule: 'enabled by' },

  // directionInputs
  { name: 'direction input label', path: 'directionInputs[Z1].label', read: (t) => byId(t.directionInputs, 'Z1').label, write: (t) => { byId(t.directionInputs, 'Z1').label = 'Zero 1'; }, impact: 'cosmetic', rule: 'label' },

  // recordStandards (Speed fixture holds one)
  { name: 'record standard label', base: CROSSHEAD_SPEED_CERT_TEMPLATE, path: 'recordStandards[SW].label', read: (t) => byId(t.recordStandards, 'SW').label, write: (t) => { byId(t.recordStandards, 'SW').label = 'Timer'; }, impact: 'cosmetic', rule: 'label' },
  { name: 'record standard categories', base: CROSSHEAD_SPEED_CERT_TEMPLATE, path: 'recordStandards[SW].categories', read: (t) => byId(t.recordStandards, 'SW').categories, write: (t) => { byId(t.recordStandards, 'SW').categories = ['ELC', 'TMR']; }, impact: 'structural', rule: 'standard categories' },
];

describe('d: one change per rule-table property', () => {
  it.each(PROPERTY_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const verified: T = clone(c.base ?? FORCE_REV3_TEMPLATE);
    c.setup?.(verified);
    const current: T = clone(verified);
    c.write(current);
    const before = c.read(verified);
    const after = c.read(current);
    expect(after).not.toEqual(before);

    const diff = diffTemplates(verified, current);
    expect(diff.changes).toEqual([{ path: c.path, before, after, impact: c.impact, rule: c.rule }]);
    expect(diff.impact).toBe(c.impact);
  });

  it.each(['id', 'status', 'version', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'])(
    'ignored top-level key %s → never a change',
    (key) => {
      const current: T = clone(FORCE_REV3_TEMPLATE);
      const values: Record<string, unknown> = {
        id: 'other-id',
        status: 'archived',
        version: 9,
        createdAt: new Date('2027-01-01T00:00:00Z'),
        updatedAt: new Date('2027-01-02T00:00:00Z'),
        createdBy: 'someone',
        updatedBy: 'someone else',
      };
      current[key] = values[key];
      expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({ impact: 'none', changes: [] });
    },
  );
});

// ── e: added / removed ──────────────────────────────────────────────────────

describe('e: added / removed items', () => {
  const formulaColumn = { id: 'NEWF', label: 'New formula', order: 60, type: 'formula', expression: 'M_PT * 2' };
  const numberColumn = { id: 'NEWN', label: 'New number', order: 61, type: 'number' };

  it('formula column added → computational', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    section(current, 'M').columns.push(clone(formulaColumn));
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [{ path: 'sections[M].columns[NEWF]', before: undefined, after: formulaColumn, impact: 'computational', rule: 'formula column added' }],
    });
  });

  it('formula column removed → computational', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    section(current, 'M').columns = section(current, 'M').columns.filter((c: T) => c.id !== 'F1');
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [{ path: 'sections[M].columns[F1]', before: F1(FORCE_REV3_TEMPLATE), after: undefined, impact: 'computational', rule: 'formula column removed' }],
    });
  });

  it('number column added → structural', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    section(current, 'M').columns.push(clone(numberColumn));
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'structural',
      changes: [{ path: 'sections[M].columns[NEWN]', before: undefined, after: numberColumn, impact: 'structural', rule: 'column added' }],
    });
  });

  it('number column removed → structural', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    section(current, 'M').columns = section(current, 'M').columns.filter((c: T) => c.id !== 'PT');
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'structural',
      changes: [{ path: 'sections[M].columns[PT]', before: PT(FORCE_REV3_TEMPLATE), after: undefined, impact: 'structural', rule: 'column removed' }],
    });
  });

  it('summary field added and removed → computational', () => {
    const added: T = clone(FORCE_REV3_TEMPLATE);
    const field = { id: 'NEWS', label: 'New', type: 'number', expression: '1' };
    added.summaryFields.push(clone(field));
    expect(diffTemplates(FORCE_REV3_TEMPLATE, added).changes).toEqual([
      { path: 'summaryFields[NEWS]', before: undefined, after: field, impact: 'computational', rule: 'summary field added' },
    ]);
    expect(diffTemplates(added, FORCE_REV3_TEMPLATE).changes).toEqual([
      { path: 'summaryFields[NEWS]', before: field, after: undefined, impact: 'computational', rule: 'summary field removed' },
    ]);
  });

  it('custom function added and removed → computational', () => {
    const added: T = clone(FORCE_REV3_TEMPLATE);
    const fn = { name: 'twice', params: ['x'], expression: 'x * 2' };
    added.customFunctions.push(clone(fn));
    expect(diffTemplates(FORCE_REV3_TEMPLATE, added).changes).toEqual([
      { path: 'customFunctions[twice]', before: undefined, after: fn, impact: 'computational', rule: 'custom function added' },
    ]);
    expect(diffTemplates(added, FORCE_REV3_TEMPLATE).changes).toEqual([
      { path: 'customFunctions[twice]', before: fn, after: undefined, impact: 'computational', rule: 'custom function removed' },
    ]);
  });

  it('a section holding a formula column added → section change (structural) + column change (computational)', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    const newSection = { id: 'X', label: 'Extra', order: 1, columns: [clone(formulaColumn)] };
    current.sections.push(clone(newSection));
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [
        { path: 'sections[X]', before: undefined, after: newSection, impact: 'structural', rule: 'section added' },
        { path: 'sections[X].columns[NEWF]', before: undefined, after: formulaColumn, impact: 'computational', rule: 'formula column added' },
      ],
    });
  });

  it('a section removed → one change for the section and one per column, in column order', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.sections = [];
    const verifiedSection = section(FORCE_REV3_TEMPLATE, 'M');
    const diff = diffTemplates(FORCE_REV3_TEMPLATE, current);
    expect(diff.impact).toBe('computational');
    expect(diff.changes).toHaveLength(1 + verifiedSection.columns.length);
    expect(diff.changes[0]).toEqual({ path: 'sections[M]', before: verifiedSection, after: undefined, impact: 'structural', rule: 'section removed' });
    expect(diff.changes.slice(1).map((c) => c.path)).toEqual(
      verifiedSection.columns.map((c: T) => `sections[M].columns[${c.id}]`),
    );
    expect(diff.changes[1]).toEqual({ path: 'sections[M].columns[PT]', before: PT(FORCE_REV3_TEMPLATE), after: undefined, impact: 'structural', rule: 'column removed' });
    expect(diff.changes.find((c) => c.path === 'sections[M].columns[F1]')?.impact).toBe('computational');
  });

  it('a table report block added → block change (structural) + one change per column by the column rule', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    addTableBlock(current);
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [
        { path: 'reportBlocks[BUD]', before: undefined, after: TABLE_BLOCK, impact: 'structural', rule: 'report block added' },
        { path: 'reportBlocks[BUD].columns[N]', before: undefined, after: TABLE_BLOCK.columns[0], impact: 'structural', rule: 'column added' },
        { path: 'reportBlocks[BUD].columns[C]', before: undefined, after: TABLE_BLOCK.columns[1], impact: 'computational', rule: 'formula column added' },
      ],
    });
  });

  it('a text report block removed → structural (no columns inside)', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.reportBlocks = current.reportBlocks.filter((b: T) => b.id !== 'REM');
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'structural',
      changes: [{ path: 'reportBlocks[REM]', before: block(FORCE_REV3_TEMPLATE, 'REM'), after: undefined, impact: 'structural', rule: 'report block removed' }],
    });
  });

  it('report block column added / removed inside a kept block → by the column rule', () => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    addTableBlock(verified);
    const current: T = clone(verified);
    block(current, 'BUD').columns = [];
    expect(diffTemplates(verified, current).changes).toEqual([
      { path: 'reportBlocks[BUD].columns[N]', before: TABLE_BLOCK.columns[0], after: undefined, impact: 'structural', rule: 'column removed' },
      { path: 'reportBlocks[BUD].columns[C]', before: TABLE_BLOCK.columns[1], after: undefined, impact: 'computational', rule: 'formula column removed' },
    ]);
  });

  const STRUCTURAL_LISTS: Array<[string, RecorderTemplate, (t: T) => void, string, string]> = [
    ['record input', FORCE_REV3_TEMPLATE, (t) => t.recordInputs.push({ id: 'NEWI', label: 'New', type: 'checkbox' }), 'recordInputs[NEWI]', 'record input added'],
    ['environment round', FORCE_REV3_TEMPLATE, (t) => t.environmentRounds.push({ label: 'Extra' }), 'environmentRounds[16]', 'environment round added'],
    ['direction', FORCE_REV3_TEMPLATE, (t) => t.directions.push({ id: 'S', label: 'Shear', enabledBy: 'TENS' }), 'directions[S]', 'direction added'],
    ['direction input', FORCE_REV3_TEMPLATE, (t) => t.directionInputs.push({ id: 'Z4', label: 'Zero 4' }), 'directionInputs[Z4]', 'direction input added'],
    ['record standard', CROSSHEAD_SPEED_CERT_TEMPLATE, (t) => t.recordStandards.push({ id: 'TH', label: 'Thermometer', categories: ['TMP'] }), 'recordStandards[TH]', 'record standard added'],
  ];

  it.each(STRUCTURAL_LISTS)('%s added and removed → structural', (_name, base, add, path, rule) => {
    const added: T = clone(base);
    add(added);
    const forward = diffTemplates(base, added);
    expect(forward.impact).toBe('structural');
    expect(forward.changes).toHaveLength(1);
    expect(forward.changes[0]).toMatchObject({ path, before: undefined, impact: 'structural', rule });
    const backward = diffTemplates(added, base);
    expect(backward.changes).toHaveLength(1);
    expect(backward.changes[0]).toMatchObject({ path, after: undefined, impact: 'structural', rule: rule.replace('added', 'removed') });
  });

  it('a changed id is a removal plus an addition', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    byId(current.directionInputs, 'Z3').id = 'Z9';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => [c.path, c.rule])).toEqual([
      ['directionInputs[Z9]', 'direction input added'],
      ['directionInputs[Z3]', 'direction input removed'],
    ]);
  });

  it('items listed in current order, then items only in verified, in verified order', () => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.directionInputs = [
      { id: 'Z3', label: 'Zero after Run 3 (renamed)' },
      { id: 'A1', label: 'Added 1' },
    ];
    expect(diffTemplates(verified, current).changes.map((c) => c.path)).toEqual([
      'directionInputs[Z3].label',
      'directionInputs[A1]',
      'directionInputs[Z1]',
      'directionInputs[Z2]',
    ]);
  });
});

// ── f: column type ──────────────────────────────────────────────────────────

describe('f: column type changes', () => {
  it('number → text → structural', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    PT(current).type = 'text';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'structural',
      changes: [{ path: 'sections[M].columns[PT].type', before: 'number', after: 'text', impact: 'structural', rule: 'column type' }],
    });
  });

  it('number → formula → computational', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    PT(current).type = 'formula';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [{ path: 'sections[M].columns[PT].type', before: 'number', after: 'formula', impact: 'computational', rule: 'column type' }],
    });
  });
});

// ── g: unknown keys ─────────────────────────────────────────────────────────

describe('g: a key not named by the table → computational, "unknown field"', () => {
  it('at the top level', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.hiddenSetting = 3;
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [{ path: 'hiddenSetting', before: undefined, after: 3, impact: 'computational', rule: 'unknown field' }],
    });
  });

  it('inside a column', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    PT(current).roundingMode = 'up';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [{ path: 'sections[M].columns[PT].roundingMode', before: undefined, after: 'up', impact: 'computational', rule: 'unknown field' }],
    });
  });

  it('inside an environment round, and listed after the named keys, sorted by name', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.environmentRounds[1].zeta = 1;
    current.environmentRounds[1].alpha = 2;
    current.environmentRounds[1].label = 'Relabelled';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['environmentRounds[1].label', 'cosmetic', 'label'],
      ['environmentRounds[1].alpha', 'computational', 'unknown field'],
      ['environmentRounds[1].zeta', 'computational', 'unknown field'],
    ]);
  });
});

// ── h: duplicate ids ────────────────────────────────────────────────────────

describe('h: duplicate key on one side → one change for the whole list', () => {
  it('duplicate column id', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    const columns = section(current, 'M').columns;
    columns.push({ ...clone(columns[0]), label: 'Second PT' });
    const diff = diffTemplates(FORCE_REV3_TEMPLATE, current);
    expect(diff).toEqual({
      impact: 'computational',
      changes: [
        {
          path: 'sections[M].columns',
          before: section(FORCE_REV3_TEMPLATE, 'M').columns,
          after: columns,
          impact: 'computational',
          rule: 'duplicate id',
        },
      ],
    });
  });

  it('duplicate custom-function name on the verified side', () => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    verified.customFunctions.push(clone(verified.customFunctions[0]));
    const diff = diffTemplates(verified, FORCE_REV3_TEMPLATE);
    expect(diff.changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['customFunctions', 'computational', 'duplicate id'],
    ]);
  });
});

// ── i: absent vs [] ─────────────────────────────────────────────────────────

describe('i: an absent array is not equal to []', () => {
  it('absent recordStandards vs [] → one structural change', () => {
    expect('recordStandards' in FORCE_REV3_TEMPLATE).toBe(false);
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.recordStandards = [];
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'structural',
      changes: [{ path: 'recordStandards', before: undefined, after: [], impact: 'structural', rule: 'record standards absent vs present' }],
    });
  });

  it('[] vs absent recordStandards → the same change the other way', () => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    verified.recordStandards = [];
    expect(diffTemplates(verified, FORCE_REV3_TEMPLATE).changes).toEqual([
      { path: 'recordStandards', before: [], after: undefined, impact: 'structural', rule: 'record standards absent vs present' },
    ]);
  });
});

// ── j: overall impact ───────────────────────────────────────────────────────

describe('j: overall impact is the highest class present', () => {
  it('cosmetic only → cosmetic', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.name = 'X';
    PT(current).label = 'Y';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).impact).toBe('cosmetic');
  });

  it('cosmetic + structural → structural', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.name = 'X';
    current.roundCount = 2;
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).impact).toBe('structural');
  });

  it('cosmetic + structural + computational → computational, changes listed in table order', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    F1(current).expression = '0';
    current.roundCount = 2;
    current.name = 'X';
    const diff = diffTemplates(FORCE_REV3_TEMPLATE, current);
    expect(diff.impact).toBe('computational');
    expect(diff.changes.map((c) => [c.path, c.impact])).toEqual([
      ['name', 'cosmetic'],
      ['roundCount', 'structural'],
      ['sections[M].columns[F1].expression', 'computational'],
    ]);
  });
});

// ── k: revalidationState ────────────────────────────────────────────────────

describe('k: revalidationState', () => {
  const latest = (): T => ({ ...clone(FORCE_REV3_TEMPLATE), status: 'active', version: 3 });
  const record = (
    version: number,
    correctionNo: number,
    status: VerificationRecordSummary['status'],
    snapshot: unknown,
  ): VerificationRecordSummary => ({
    version,
    correctionNo,
    status,
    snapshotJson: typeof snapshot === 'string' ? snapshot : JSON.stringify(snapshot),
  });
  const v2 = (change?: (t: T) => void): T => {
    const t: T = { ...clone(FORCE_REV3_TEMPLATE), status: 'active', version: 2 };
    change?.(t);
    return t;
  };

  it('no records → neverVerified', () => {
    expect(revalidationState(3, latest(), [])).toEqual({ kind: 'neverVerified' });
  });

  it('only draft / prepared records → neverVerified', () => {
    const records = [record(3, 1, 'draft', latest()), record(3, 1, 'prepared', latest()), record(2, 1, 'prepared', v2())];
    expect(revalidationState(3, latest(), records)).toEqual({ kind: 'neverVerified' });
  });

  it('approved for the latest version → verified, with its highest approved correctionNo', () => {
    const records = [
      record(3, 1, 'approved', latest()),
      record(3, 2, 'approved', latest()),
      record(3, 3, 'draft', latest()),
      record(2, 4, 'approved', v2()),
    ];
    expect(revalidationState(3, latest(), records)).toEqual({ kind: 'verified', verifiedVersion: 3, verifiedCorrectionNo: 2 });
  });

  it('approved v2, latest v3 identical → covered, diff none', () => {
    expect(revalidationState(3, latest(), [record(2, 1, 'approved', v2())])).toEqual({
      kind: 'covered',
      verifiedVersion: 2,
      verifiedCorrectionNo: 1,
      diff: { impact: 'none', changes: [] },
    });
  });

  it('cosmetic change since → covered', () => {
    const state = revalidationState(3, latest(), [record(2, 1, 'approved', v2((t) => { t.name = 'Old name'; }))]);
    expect(state.kind).toBe('covered');
    if (state.kind !== 'covered') throw new Error('unreachable');
    expect(state.diff.impact).toBe('cosmetic');
    expect(state.diff.changes.map((c) => c.path)).toEqual(['name']);
  });

  it('structural change since → recommended', () => {
    const state = revalidationState(3, latest(), [record(2, 1, 'approved', v2((t) => { t.roundCount = 4; }))]);
    expect(state).toMatchObject({ kind: 'recommended', verifiedVersion: 2, verifiedCorrectionNo: 1, diff: { impact: 'structural' } });
  });

  it('computational change since → required', () => {
    const state = revalidationState(3, latest(), [record(2, 1, 'approved', v2((t) => { F1(t).expression = '0'; }))]);
    expect(state).toMatchObject({ kind: 'required', verifiedVersion: 2, verifiedCorrectionNo: 1, diff: { impact: 'computational' } });
  });

  it('v2 approved c1 and c2 with different snapshots → c2 is used (records in any order)', () => {
    const c1 = record(2, 1, 'approved', v2((t) => { F1(t).expression = '0'; }));
    const c2 = record(2, 2, 'approved', v2((t) => { t.name = 'Old name'; }));
    const older = record(1, 5, 'approved', v2((t) => { t.roundCount = 1; }));
    const draftC3 = record(2, 3, 'draft', 'not json either');
    const state = revalidationState(3, latest(), [c2, older, draftC3, c1]);
    expect(state).toMatchObject({ kind: 'covered', verifiedVersion: 2, verifiedCorrectionNo: 2, diff: { impact: 'cosmetic' } });
  });

  it('invalid snapshotJson → throws, naming the version and correction', () => {
    expect(() => revalidationState(3, latest(), [record(2, 4, 'approved', '{not json')])).toThrow(
      /version 2, correction 4/,
    );
  });
});

// ── l: no mutation ──────────────────────────────────────────────────────────

describe('l: inputs are not mutated', () => {
  it('diffTemplates leaves both inputs unchanged', () => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.name = 'X';
    current.sections.push({ id: 'X', label: 'X', order: 1, columns: [{ id: 'C', label: 'C', order: 0, type: 'formula', expression: '1' }] });
    section(current, 'M').columns.reverse();
    current.unknownThing = { a: 1 };
    const verifiedJson = JSON.stringify(verified);
    const currentJson = JSON.stringify(current);
    const diff = diffTemplates(verified, current);
    expect(diff.changes.length).toBeGreaterThan(0);
    expect(JSON.stringify(verified)).toBe(verifiedJson);
    expect(JSON.stringify(current)).toBe(currentJson);
  });

  it('revalidationState leaves the snapshot and the records unchanged', () => {
    const snapshot: T = { ...clone(FORCE_REV3_TEMPLATE), version: 3 };
    const older: T = clone(FORCE_REV3_TEMPLATE);
    older.roundCount = 2;
    const records: VerificationRecordSummary[] = [
      { version: 2, correctionNo: 2, status: 'approved', snapshotJson: JSON.stringify(older) },
      { version: 2, correctionNo: 1, status: 'approved', snapshotJson: JSON.stringify(FORCE_REV3_TEMPLATE) },
      { version: 1, correctionNo: 1, status: 'draft', snapshotJson: '{}' },
    ];
    const snapshotJson = JSON.stringify(snapshot);
    const recordsJson = JSON.stringify(records);
    expect(revalidationState(3, snapshot, records).kind).toBe('recommended');
    expect(JSON.stringify(snapshot)).toBe(snapshotJson);
    expect(JSON.stringify(records)).toBe(recordsJson);
  });
});

// ── m: owner rulings V158-V160 (81A correction) ─────────────────────────────

describe('m1: report block text — placeholder expressions (V158)', () => {
  const textChange = (before: string, after: string, id: string) => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    const current: T = clone(FORCE_REV3_TEMPLATE);
    block(verified, id).text = before;
    block(current, id).text = after;
    return diffTemplates(verified, current);
  };

  it('Force block ENV: ROUND(AVERAGE → ROUND(MAX → one change, computational, "block text expression"', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    const before: string = block(FORCE_REV3_TEMPLATE, 'ENV').text;
    const after = before.replace('ROUND(AVERAGE', 'ROUND(MAX');
    expect(after).not.toBe(before);
    block(current, 'ENV').text = after;
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({
      impact: 'computational',
      changes: [{ path: 'reportBlocks[ENV].text', before, after, impact: 'computational', rule: 'block text expression' }],
    });
  });

  it('a placeholder added → computational', () => {
    const diff = textChange('Mode: {DIR_NAME}', 'Mode: {DIR_NAME} {DIR_UNIT}', 'MODE');
    expect(diff.changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['reportBlocks[MODE].text', 'computational', 'block text expression'],
    ]);
  });

  it('a placeholder removed → computational', () => {
    const diff = textChange('Mode: {DIR_NAME} {DIR_UNIT}', 'Mode: {DIR_NAME}', 'MODE');
    expect(diff.impact).toBe('computational');
    expect(diff.changes.map((c) => c.rule)).toEqual(['block text expression']);
  });

  it('two placeholders swapped → computational', () => {
    const diff = textChange('{NUMTEXT(UUC_RES)} {UUC_UNIT}', '{UUC_UNIT} {NUMTEXT(UUC_RES)}', 'RES');
    expect(diff.impact).toBe('computational');
    expect(diff.changes.map((c) => c.rule)).toEqual(['block text expression']);
  });

  it('the Force RES text with its two placeholders swapped → computational', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    const before: string = block(FORCE_REV3_TEMPLATE, 'RES').text;
    block(current, 'RES').text = 'Machine Resolution, r:   {UUC_UNIT} {NUMTEXT(UUC_RES)}';
    expect(block(current, 'RES').text).not.toBe(before);
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => [c.impact, c.rule])).toEqual([
      ['computational', 'block text expression'],
    ]);
  });

  it('spaces inside the braces → cosmetic, "block text"', () => {
    const diff = textChange('Mode: {DIR_NAME}', 'Mode: { DIR_NAME }', 'MODE');
    expect(diff.changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['reportBlocks[MODE].text', 'cosmetic', 'block text'],
    ]);
  });

  it('words outside the braces only → cosmetic, "block text"', () => {
    const diff = textChange('Machine Resolution, r:   {NUMTEXT(UUC_RES)} {UUC_UNIT}', 'Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}.', 'RES');
    expect(diff.impact).toBe('cosmetic');
    expect(diff.changes.map((c) => c.rule)).toEqual(['block text']);
  });

  it('text with no placeholder on either side, reworded → cosmetic', () => {
    const diff = textChange('Plain words', 'Other plain words', 'MODE');
    expect(diff.changes.map((c) => [c.impact, c.rule])).toEqual([['cosmetic', 'block text']]);
  });

  it('text removed (not a string on one side) → computational, "block text expression"', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    delete block(current, 'MODE').text;
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => [c.impact, c.rule])).toEqual([
      ['computational', 'block text expression'],
    ]);
  });
});

describe('m2: unit labels are cosmetic, conversion stays computational (V159)', () => {
  it('unitMode + unit + unitChoices + unitSourceColumn together → cosmetic, four changes', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    Object.assign(PT(current), { unitMode: 'fixed', unit: 'kN', unitChoices: ['N', 'kN'], unitSourceColumn: 'M_U1' });
    const diff = diffTemplates(FORCE_REV3_TEMPLATE, current);
    expect(diff.impact).toBe('cosmetic');
    expect(diff.changes.map((c) => [c.path, c.rule])).toEqual([
      ['sections[M].columns[PT].unitMode', 'unit mode'],
      ['sections[M].columns[PT].unit', 'unit'],
      ['sections[M].columns[PT].unitChoices', 'unit choices'],
      ['sections[M].columns[PT].unitSourceColumn', 'unit source column'],
    ]);
  });

  it('conversionEnabled and conversionSourceUnit are still computational', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    F1(current).conversionEnabled = true;
    F1(current).conversionSourceUnit = 'mV/V';
    const diff = diffTemplates(FORCE_REV3_TEMPLATE, current);
    expect(diff.impact).toBe('computational');
    expect(diff.changes.map((c) => [c.impact, c.rule])).toEqual([
      ['computational', 'conversion enabled'],
      ['computational', 'conversion source unit'],
    ]);
  });
});

describe('m3: item order in lists without an order field (V160)', () => {
  const ORDER_LISTS: Array<[string, RecorderTemplate, string, ((t: T) => void) | undefined]> = [
    ['summaryFields', FORCE_REV3_TEMPLATE, 'id', undefined],
    ['customFunctions', FORCE_REV3_TEMPLATE, 'name', undefined],
    ['recordInputs', FORCE_REV3_TEMPLATE, 'id', undefined],
    ['directions', FORCE_REV3_TEMPLATE, 'id', undefined],
    ['directionInputs', FORCE_REV3_TEMPLATE, 'id', undefined],
    [
      'recordStandards',
      CROSSHEAD_SPEED_CERT_TEMPLATE,
      'id',
      (t) => t.recordStandards.push({ id: 'TH', label: 'Thermometer', categories: ['TMP'] }),
    ],
  ];

  const swapFirstTwo = (list: T[]): void => {
    [list[0], list[1]] = [list[1], list[0]];
  };

  it.each(ORDER_LISTS)('%s: two common items swapped → one change at the list path', (name, base, keyField, setup) => {
    const verified: T = clone(base);
    setup?.(verified);
    expect(verified[name].length).toBeGreaterThanOrEqual(2);
    const current: T = clone(verified);
    swapFirstTwo(current[name]);

    const beforeKeys = verified[name].map((item: T) => item[keyField]);
    const afterKeys = current[name].map((item: T) => item[keyField]);
    expect(afterKeys).not.toEqual(beforeKeys);

    expect(diffTemplates(verified, current)).toEqual({
      impact: 'structural',
      changes: [{ path: name, before: beforeKeys, after: afterKeys, impact: 'structural', rule: 'item order' }],
    });
  });

  it('customFunctions: the keys are the function names', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    swapFirstTwo(current.customFunctions);
    const [first, second] = FORCE_REV3_TEMPLATE.customFunctions!.map((f) => f.name);
    const change = diffTemplates(FORCE_REV3_TEMPLATE, current).changes[0];
    expect(change.before).toEqual(expect.arrayContaining([first, second]));
    expect((change.before as string[])[0]).toBe(first);
    expect((change.after as string[])[0]).toBe(second);
  });

  it('a swap plus an added item → the added-item change, then the item-order change (common keys only)', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    swapFirstTwo(current.summaryFields);
    const field = { id: 'NEWS', label: 'New', type: 'number', expression: '1' };
    current.summaryFields.push(clone(field));
    const verifiedKeys = FORCE_REV3_TEMPLATE.summaryFields!.map((f) => f.id);
    const swappedKeys = [verifiedKeys[1], verifiedKeys[0], ...verifiedKeys.slice(2)];
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes).toEqual([
      { path: 'summaryFields[NEWS]', before: undefined, after: field, impact: 'computational', rule: 'summary field added' },
      { path: 'summaryFields', before: verifiedKeys, after: swappedKeys, impact: 'structural', rule: 'item order' },
    ]);
  });

  it('an item removed with the rest keeping their order → no item-order change', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    current.directionInputs = current.directionInputs.filter((d: T) => d.id !== 'Z2');
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => c.rule)).toEqual(['direction input removed']);
  });

  it('the item-order change is listed after the field changes of its list', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    swapFirstTwo(current.directionInputs);
    byId(current.directionInputs, 'Z3').label = 'Zero 3 (renamed)';
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => [c.path, c.rule])).toEqual([
      ['directionInputs[Z3].label', 'label'],
      ['directionInputs', 'item order'],
    ]);
  });

  it('a reorder inside a list that has a duplicate id → only the "duplicate id" change', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    swapFirstTwo(current.summaryFields);
    current.summaryFields.push(clone(current.summaryFields[0]));
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current).changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['summaryFields', 'computational', 'duplicate id'],
    ]);
  });

  it('sections, columns and report blocks are not tracked by position (they have order)', () => {
    const current: T = clone(FORCE_REV3_TEMPLATE);
    section(current, 'M').columns.reverse();
    current.reportBlocks.reverse();
    expect(diffTemplates(FORCE_REV3_TEMPLATE, current)).toEqual({ impact: 'none', changes: [] });
  });

  it('environmentRounds swapped → index match: field changes only, no "item order"', () => {
    const verified: T = clone(FORCE_REV3_TEMPLATE);
    verified.environmentRounds[0].label = 'Round A';
    verified.environmentRounds[1].label = 'Round B';
    const current: T = clone(verified);
    swapFirstTwo(current.environmentRounds);
    const changes = diffTemplates(verified, current).changes;
    expect(changes.length).toBeGreaterThan(0);
    expect(changes.some((c) => c.rule === 'item order')).toBe(false);
    expect(changes.map((c) => c.path)).toContain('environmentRounds[0].label');
    expect(changes.map((c) => c.path)).toContain('environmentRounds[1].label');
    expect(changes.every((c) => /^environmentRounds\[[01]\]\.(label|requiredWhen)$/.test(c.path))).toBe(true);
    const label0 = changes.find((c) => c.path === 'environmentRounds[0].label');
    expect(label0).toMatchObject({ before: 'Round A', after: 'Round B', impact: 'cosmetic', rule: 'label' });
  });
});
