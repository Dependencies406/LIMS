/**
 * phase95aTemplateFormCode.test.ts
 *
 * Phase 95A: the two optional Recorder Template fields `formCode` and
 * `formRevision` (owner rulings A1 optional, A2 these two only, A3 revision is
 * free text). A value counts as set only when its trim() is not empty; the
 * stored / returned value is trimmed; not set = no key at all.
 *   1. create with both set -> stored and read trimmed.
 *   2. create without them -> no key stored, none read.
 *   3. Builder-style save sets, changes and clears them.
 *   4. Builder-style save of a template that never had them -> still no key.
 *   5. publish -> the version snapshot carries them; after a clear the next
 *      snapshot has no key and the first is unchanged.
 *   6. templateImpact: each field is a cosmetic top-level leaf (X17).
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
import { diffTemplates } from '../templateVerification/templateImpact';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

const NEW_KEYS = ['formCode', 'formRevision'] as const;

const withType = (template: Record<string, unknown>, equipmentTypeId: string) =>
  ({ ...template, equipmentTypeId }) as unknown as Parameters<typeof recorderTemplateService.createTemplate>[0];

/** The Builder's EditableTemplate pick (RecorderTemplateBuilderPage.tsx:98-104), now with the two new keys. */
const BUILDER_KEYS = [
  'name', 'description', 'equipmentTypeId', 'equipmentTypeIds', 'roundCount', 'defaultRowCount',
  'allowRowAdd', 'recordNumberFormat', 'sections', 'summaryFields', 'customFunctions',
  'reportBlocks', 'recordInputs', 'environmentRounds', 'directions', 'directionInputs',
  'standardCategories', 'formCode', 'formRevision',
] as const;

/** What handleSave sends: the whole draft (loaded from `read`, no normalising) plus updatedBy. */
const builderSave = async (id: string, changes: Record<string, unknown> = {}) => {
  const read = (await recorderTemplateService.getTemplateById(id))!;
  const draft = Object.fromEntries(BUILDER_KEYS.map((key) => [key, (read as any)[key]]));
  await recorderTemplateService.updateTemplate(id, { ...draft, ...changes, updatedBy: 'admin1' } as any);
};

const stored = (id: string) => store().get(`recorderTemplates/${id}`)!.data;

describe('1-2. create and read', () => {
  it('1. both set (with surrounding spaces): stored trimmed, read trimmed', async () => {
    const id = await recorderTemplateService.createTemplate(
      withType({ ...FORCE_TEMPLATE, formCode: '  FM-CAL-07 ', formRevision: ' Rev.03  ' }, 'eqForce'),
    );
    expect(stored(id).formCode).toBe('FM-CAL-07');
    expect(stored(id).formRevision).toBe('Rev.03');
    const read = (await recorderTemplateService.getTemplateById(id))!;
    expect(read.formCode).toBe('FM-CAL-07');
    expect(read.formRevision).toBe('Rev.03');
  });

  it('2. a fixture without them: no key stored, none read', async () => {
    for (const key of NEW_KEYS) expect(key in FORCE_TEMPLATE).toBe(false);
    const id = await recorderTemplateService.createTemplate(withType({ ...FORCE_TEMPLATE }, 'eqForce'));
    for (const key of NEW_KEYS) expect(key in stored(id)).toBe(false);
    const read = (await recorderTemplateService.getTemplateById(id))!;
    for (const key of NEW_KEYS) expect(key in read).toBe(false);
  });

  it('blank-only values at create count as not set (no key)', async () => {
    const id = await recorderTemplateService.createTemplate(
      withType({ ...FORCE_TEMPLATE, formCode: '   ', formRevision: '' }, 'eqForce'),
    );
    for (const key of NEW_KEYS) expect(key in stored(id)).toBe(false);
  });
});

describe('3-4. Builder-style save', () => {
  it('3. sets, changes and clears them (cleared to "" and to "   ")', async () => {
    const id = await recorderTemplateService.createTemplate(withType({ ...FORCE_TEMPLATE }, 'eqForce'));

    await builderSave(id, { formCode: ' FM-CAL-07 ', formRevision: '03' });
    let read = (await recorderTemplateService.getTemplateById(id))!;
    expect(read.formCode).toBe('FM-CAL-07');
    expect(read.formRevision).toBe('03');

    await builderSave(id, { formCode: 'FM-CAL-08', formRevision: 'A' });
    read = (await recorderTemplateService.getTemplateById(id))!;
    expect(read.formCode).toBe('FM-CAL-08');
    expect(read.formRevision).toBe('A');

    await builderSave(id, { formCode: '', formRevision: '   ' });
    read = (await recorderTemplateService.getTemplateById(id))!;
    for (const key of NEW_KEYS) expect(key in read).toBe(false);
    // The live document keeps '' (Task 2c); a read treats it as not set.
    expect(stored(id).formCode).toBe('');
    expect(stored(id).formRevision).toBe('');
  });

  it('4. a template that never had them, draft keys undefined: still no key', async () => {
    const id = await recorderTemplateService.createTemplate(withType({ ...FORCE_TEMPLATE }, 'eqForce'));
    const keysBefore = Object.keys(stored(id)).sort();
    await builderSave(id);
    for (const key of NEW_KEYS) expect(key in stored(id)).toBe(false);
    expect(Object.keys(stored(id)).sort()).toEqual(keysBefore);
  });
});

describe('5. publish', () => {
  it('the snapshot carries the set values; after a clear the next snapshot has no key; v1 unchanged', async () => {
    const id = await recorderTemplateService.createTemplate(withType({ ...FORCE_TEMPLATE }, 'eqForce'));
    await builderSave(id, { formCode: 'FM-CAL-07', formRevision: 'Rev.03' });

    await recorderTemplateService.publishTemplate(id, 'admin1');
    const snap1 = store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot;
    expect(snap1.formCode).toBe('FM-CAL-07');
    expect(snap1.formRevision).toBe('Rev.03');
    const v1 = (await recorderTemplateService.getVersion(id, 1))!;
    expect(v1.snapshot.formCode).toBe('FM-CAL-07');
    expect(v1.snapshot.formRevision).toBe('Rev.03');
    const snap1Copy = JSON.parse(JSON.stringify(snap1));

    await builderSave(id, { formCode: '', formRevision: '' });
    await recorderTemplateService.publishTemplate(id, 'admin1');
    const snap2 = store().get(`recorderTemplateVersions/${id}_v2`)!.data.snapshot;
    for (const key of NEW_KEYS) expect(key in snap2).toBe(false);
    const v2 = (await recorderTemplateService.getVersion(id, 2))!;
    for (const key of NEW_KEYS) expect(key in v2.snapshot).toBe(false);

    const snap1After = store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot;
    expect(JSON.parse(JSON.stringify(snap1After))).toEqual(snap1Copy);
    const v1After = (await recorderTemplateService.getVersion(id, 1))!;
    expect(v1After.snapshot.formCode).toBe('FM-CAL-07');
    expect(v1After.snapshot.formRevision).toBe('Rev.03');
  });

  it('a template without them publishes a snapshot without them', async () => {
    const id = await recorderTemplateService.createTemplate(withType({ ...FORCE_TEMPLATE }, 'eqForce'));
    await builderSave(id);
    await recorderTemplateService.publishTemplate(id, 'admin1');
    const snap = store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot;
    for (const key of NEW_KEYS) expect(key in snap).toBe(false);
  });
});

describe('6. templateImpact: form code / revision are cosmetic top-level leaves', () => {
  const base = { ...FORCE_TEMPLATE } as Record<string, unknown>;
  const changes = (before: Record<string, unknown>, after: Record<string, unknown>) => {
    const diff = diffTemplates(before as unknown as RecorderTemplate, after as unknown as RecorderTemplate);
    return { impact: diff.impact, changes: diff.changes.map((c) => [c.path, c.impact, c.rule]) };
  };

  for (const [field, rule] of [['formCode', 'form code'], ['formRevision', 'form revision']] as const) {
    it(`${field}: changed`, () => {
      expect(changes({ ...base, [field]: 'X1' }, { ...base, [field]: 'X2' })).toEqual({
        impact: 'cosmetic',
        changes: [[field, 'cosmetic', rule]],
      });
    });

    it(`${field}: added from absent`, () => {
      expect(changes(base, { ...base, [field]: 'X1' })).toEqual({
        impact: 'cosmetic',
        changes: [[field, 'cosmetic', rule]],
      });
    });

    it(`${field}: removed to absent`, () => {
      expect(changes({ ...base, [field]: 'X1' }, base)).toEqual({
        impact: 'cosmetic',
        changes: [[field, 'cosmetic', rule]],
      });
    });
  }

  it('no change: impact none', () => {
    const withBoth = { ...base, formCode: 'FM-CAL-07', formRevision: 'Rev.03' };
    expect(changes(withBoth, { ...withBoth })).toEqual({ impact: 'none', changes: [] });
  });
});
