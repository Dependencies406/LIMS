/**
 * phase88c2TemplateFields.test.ts
 *
 * Phase 88C2 Task 4e/4f: the two optional template fields
 * `directionInputTable` and `hideDirectionUucBoxes`.
 *   e. validation: the Extensometer fixture verifies clean; each rule of
 *      validateDirectionInputTable gives its error.
 *   f. every template path keeps both fields when present and adds no key when
 *      absent: read, create, update, Builder-style save, publish (version
 *      snapshot), archive / restore / second publish, and the import script.
 *   Owner ruling 2026-11-30: templateImpact classes the table cosmetic and
 *   the hide flag structural.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type { RecorderTemplate } from '../../types';

import { vi } from 'vitest';
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { recorderTemplateService } from '../recorderTemplateService';
import { verifyTemplate } from '../recorderTemplateValidation';
import { diffTemplates } from '../templateVerification/templateImpact';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { EXTENSOMETER_TEMPLATE } from './fixtures/extensometerIso9513Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

const NEW_KEYS = ['directionInputTable', 'hideDirectionUucBoxes'];
const TABLE = EXTENSOMETER_TEMPLATE.directionInputTable!;

/** Paths of every `undefined` or `null` value — neither may appear in a written document. */
function undefinedOrNullPaths(value: unknown, path = ''): string[] {
  if (value === undefined || value === null) return [path];
  if (Array.isArray(value)) return value.flatMap((item, i) => undefinedOrNullPaths(item, `${path}[${i}]`));
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      undefinedOrNullPaths(v, path ? `${path}.${k}` : k),
    );
  }
  return [];
}

const withType = (template: RecorderTemplate, equipmentTypeId: string) =>
  ({ ...template, equipmentTypeId }) as unknown as Parameters<typeof recorderTemplateService.createTemplate>[0];

// ── e. Validation ───────────────────────────────────────────────────────────

const messages = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);
const tableMessages = (template: RecorderTemplate) =>
  messages(template).filter((m) => m.startsWith('Direction input table'));
const withTable = (table: unknown) =>
  ({ ...EXTENSOMETER_TEMPLATE, directionInputTable: table }) as unknown as RecorderTemplate;

describe('e. validation of directionInputTable', () => {
  it('the Extensometer fixture verifies clean', () => {
    expect(verifyTemplate(EXTENSOMETER_TEMPLATE)).toEqual([]);
  });

  it('absent: nothing checked (Force, Crosshead unchanged)', () => {
    expect(tableMessages(FORCE_TEMPLATE)).toEqual([]);
    expect(tableMessages(CROSSHEAD_TEMPLATE)).toEqual([]);
  });

  it('an unknown id', () => {
    const rows = [{ label: 'Set 1', inputIds: ['LE1', 'G1A', 'G1B', 'NOPE'] }];
    expect(tableMessages(withTable({ columns: TABLE.columns, rows }))).toEqual([
      "Direction input table row 'Set 1': 'NOPE' is not a direction input.",
    ]);
  });

  it('an id placed twice', () => {
    const rows = [
      { label: 'Set 1', inputIds: ['LE1', 'G1A', 'G1B', 'G1C'] },
      { label: 'Set 2', inputIds: ['LE2', 'G1A', 'G2B', 'G2C'] },
    ];
    expect(tableMessages(withTable({ columns: TABLE.columns, rows }))).toEqual([
      "Direction input table: 'G1A' is placed more than once.",
    ]);
  });

  it('a row of the wrong length', () => {
    const rows = [{ label: 'Set 1', inputIds: ['LE1', 'G1A', 'G1B'] }];
    expect(tableMessages(withTable({ columns: TABLE.columns, rows }))).toEqual([
      "Direction input table row 'Set 1' has 3 input(s) but the table has 4 column(s).",
    ]);
  });

  it('a blank heading', () => {
    const columns = ['Nominal Le (mm, 0 = not used)', ' ', 'Reading 2 (mm)', 'Reading 3 (mm)'];
    expect(tableMessages(withTable({ columns, rows: TABLE.rows }))).toEqual([
      'Direction input table column 2 has no heading.',
    ]);
  });

  it('a blank row label', () => {
    const rows = [{ label: '  ', inputIds: ['LE1', 'G1A', 'G1B', 'G1C'] }];
    expect(tableMessages(withTable({ columns: TABLE.columns, rows }))).toEqual([
      'Direction input table row 1 has no label.',
    ]);
  });

  it('no rows', () => {
    expect(tableMessages(withTable({ columns: TABLE.columns, rows: [] }))).toEqual([
      'Direction input table has no rows.',
    ]);
  });

  it('no columns (each row then has the wrong length too)', () => {
    const rows = [{ label: 'Set 1', inputIds: ['LE1'] }];
    expect(tableMessages(withTable({ columns: [], rows }))).toEqual([
      'Direction input table has no columns.',
      "Direction input table row 'Set 1' has 1 input(s) but the table has 0 column(s).",
    ]);
  });
});

// ── f. Save paths ──────────────────────────────────────────────────────────

/** The Builder's EditableTemplate pick (RecorderTemplateBuilderPage.tsx:98-104), which never has the new keys. */
const BUILDER_KEYS = [
  'name', 'description', 'equipmentTypeId', 'equipmentTypeIds', 'roundCount', 'defaultRowCount',
  'allowRowAdd', 'recordNumberFormat', 'sections', 'summaryFields', 'customFunctions',
  'reportBlocks', 'recordInputs', 'environmentRounds', 'directions', 'directionInputs',
  'standardCategories',
] as const;

describe('f. the Extensometer fields survive every template path', () => {
  it('create, read, Builder-style save, publish (version snapshot and getVersion)', async () => {
    const id = await recorderTemplateService.createTemplate(withType(EXTENSOMETER_TEMPLATE, 'eqExt'));
    const stored = store().get(`recorderTemplates/${id}`)!.data;
    expect(stored.directionInputTable).toEqual(TABLE);
    expect(stored.hideDirectionUucBoxes).toBe(true);

    const read = (await recorderTemplateService.getTemplateById(id))!;
    expect(read.directionInputTable).toEqual(TABLE);
    expect(read.hideDirectionUucBoxes).toBe(true);

    // handleSave sends only the EditableTemplate pick, plus updatedBy.
    const builderDraft = Object.fromEntries(BUILDER_KEYS.map((key) => [key, (read as any)[key]]));
    await recorderTemplateService.updateTemplate(id, { ...builderDraft, name: 'Extensometer ISO 9513', updatedBy: 'admin1' } as any);
    const afterSave = store().get(`recorderTemplates/${id}`)!.data;
    expect(afterSave.directionInputTable).toEqual(TABLE);
    expect(afterSave.hideDirectionUucBoxes).toBe(true);

    await recorderTemplateService.publishTemplate(id, 'admin1');
    const snapshot = store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot;
    expect(snapshot.directionInputTable).toEqual(TABLE);
    expect(snapshot.hideDirectionUucBoxes).toBe(true);
    const version = (await recorderTemplateService.getVersion(id, 1))!;
    expect(version.snapshot.directionInputTable).toEqual(TABLE);
    expect(version.snapshot.hideDirectionUucBoxes).toBe(true);
  });

  it('archive, restore and a second publish keep them', async () => {
    const id = await recorderTemplateService.createTemplate(withType(EXTENSOMETER_TEMPLATE, 'eqExt'));
    await recorderTemplateService.publishTemplate(id, 'admin1');
    await recorderTemplateService.archiveTemplate(id, 'admin1');
    await recorderTemplateService.restoreTemplate(id, 'admin1');
    await recorderTemplateService.publishTemplate(id, 'admin1');
    const snapshot = store().get(`recorderTemplateVersions/${id}_v2`)!.data.snapshot;
    expect(snapshot.directionInputTable).toEqual(TABLE);
    expect(snapshot.hideDirectionUucBoxes).toBe(true);
  });

  it('updateTemplate writes them when given (false is kept as false)', async () => {
    const id = await recorderTemplateService.createTemplate(withType(FORCE_TEMPLATE, 'eqForce'));
    await recorderTemplateService.updateTemplate(id, { directionInputTable: TABLE, hideDirectionUucBoxes: false });
    const stored = store().get(`recorderTemplates/${id}`)!.data;
    expect(stored.directionInputTable).toEqual(TABLE);
    expect(stored.hideDirectionUucBoxes).toBe(false);
    expect((await recorderTemplateService.getTemplateById(id))!.hideDirectionUucBoxes).toBe(false);
  });

  it('the import script writes them', () => {
    const document = buildTemplateDocument(EXTENSOMETER_TEMPLATE, 'eqExt', 'admin1', () => 'TS');
    expect(document.directionInputTable).toEqual(TABLE);
    expect(document.hideDirectionUucBoxes).toBe(true);
    expect(undefinedOrNullPaths(document)).toEqual([]);
  });
});

describe('f. a template without them gets no new key (Force, Crosshead)', () => {
  for (const [name, template] of [['Force', FORCE_TEMPLATE], ['Crosshead', CROSSHEAD_TEMPLATE]] as const) {
    it(`${name}: create, read, Builder-style save, publish, import — no new key, no undefined, no null`, async () => {
      const id = await recorderTemplateService.createTemplate(withType(template, 'eq1'));
      const created = store().get(`recorderTemplates/${id}`)!.data;
      const createdKeys = Object.keys(created).sort();
      for (const key of NEW_KEYS) expect(key in created).toBe(false);
      expect(undefinedOrNullPaths(created)).toEqual([]);

      const read = (await recorderTemplateService.getTemplateById(id))!;
      for (const key of NEW_KEYS) expect(key in read).toBe(false);

      const builderDraft = Object.fromEntries(BUILDER_KEYS.map((key) => [key, (read as any)[key]]));
      await recorderTemplateService.updateTemplate(id, { ...builderDraft, updatedBy: 'admin1' } as any);
      const saved = store().get(`recorderTemplates/${id}`)!.data;
      expect(Object.keys(saved).sort()).toEqual(createdKeys);

      await recorderTemplateService.publishTemplate(id, 'admin1');
      const snapshot = store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot;
      for (const key of NEW_KEYS) expect(key in snapshot).toBe(false);
      expect(undefinedOrNullPaths(snapshot)).toEqual([]);
      const version = (await recorderTemplateService.getVersion(id, 1))!;
      for (const key of NEW_KEYS) expect(key in version.snapshot).toBe(false);

      const document = buildTemplateDocument(template, 'eq1', 'admin1', () => 'TS');
      for (const key of NEW_KEYS) expect(key in document).toBe(false);
      expect(undefinedOrNullPaths(document)).toEqual([]);
    });
  }
});

// ── Owner ruling: impact classes ───────────────────────────────────────────

describe('templateImpact classes the new fields as ruled', () => {
  const before = { ...EXTENSOMETER_TEMPLATE } as Record<string, unknown>;
  delete before.directionInputTable;
  delete before.hideDirectionUucBoxes;

  it('directionInputTable: cosmetic', () => {
    const after = { ...before, directionInputTable: TABLE };
    const diff = diffTemplates(before as unknown as RecorderTemplate, after as unknown as RecorderTemplate);
    expect(diff.changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['directionInputTable', 'cosmetic', 'direction input table'],
    ]);
  });

  it('hideDirectionUucBoxes: structural', () => {
    const after = { ...before, hideDirectionUucBoxes: true };
    const diff = diffTemplates(before as unknown as RecorderTemplate, after as unknown as RecorderTemplate);
    expect(diff.changes.map((c) => [c.path, c.impact, c.rule])).toEqual([
      ['hideDirectionUucBoxes', 'structural', 'hide direction resolution / unit boxes'],
    ]);
  });
});
