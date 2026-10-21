/**
 * Phase 50G3 — an Admin resets a PDF template's versions (pdfTemplateService.resetVersions).
 * - the live content becomes the only version, _v1 (reset, by the Admin); the template gets
 *   currentVersion 1 and nothing else (content and updatedAt unchanged);
 * - the next save is Version 2 (no recordedLater _v1); a second reset replaces the reset line;
 * - refused, with the store unchanged, when any certificateLayoutEvents document names the
 *   template as templateId or as fromTemplateId; another template's event does not block;
 * - already at Version 1, unknown id, and a save since the list was read: refused, nothing written.
 *
 * `firebase/firestore` is the in-memory fake, with the same two additions as
 * phase50g1PdfTemplateVersions.test.ts (Timestamp class, setDoc merge).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  class Timestamp {
    constructor(private readonly date: Date) {}
    toDate() { return this.date; }
    static now() { return new Timestamp(new Date()); }
    static fromDate(d: Date) { return new Timestamp(d); }
  }
  const setDoc = async (ref: { path: string }, data: Record<string, unknown>, options?: { merge?: boolean }) => {
    const existing = options?.merge ? fake.store.get(ref.path)?.data ?? {} : {};
    return fake.setDoc(ref as never, { ...existing, ...data });
  };
  return { ...fake, Timestamp, setDoc };
});

vi.mock('../firebase', () => ({ db: {} }));

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, any>; version: number }> }).store;

const SOMCHAI = { uid: 'u1', name: 'Somchai' };
const ADMIN = { uid: 'admin-1', name: 'Admin One' };
const ADMIN_2 = { uid: 'admin-2', name: 'Admin Two' };

// Phase 54B correction (owner decision 2026-10-20)
const USED_MESSAGE =
  'This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead.';

function newTemplate(overrides: Partial<PdfTemplate> = {}): Omit<PdfTemplate, 'id'> {
  return {
    name: 'Job request',
    description: '',
    scope: 'jobs',
    pageSize: 'A4',
    orientation: 'portrait',
    elements: [],
    metadata: { author: 'author-1' },
    ...overrides,
  };
}

const paths = (prefix: string) => [...store.keys()].filter((p) => p.startsWith(prefix)).sort();
const data = (path: string) => store.get(path)?.data;
/** Every path, document and write counter, as text: "byte-identical" before/after. */
const snapshot = () => JSON.stringify([...store.entries()]);

/** A template saved twice after creation: versions _v1 (recordedLater), _v2, _v3; currentVersion 3. */
async function templateAtV3(): Promise<string> {
  const id = await pdfTemplateService.createTemplate(newTemplate());
  await pdfTemplateService.updateTemplate(id, { name: 'Job request 2' }, SOMCHAI);
  const elements = [{ id: 'e1', type: 'text', x: 1, y: 2, width: 10, height: 5, content: 'Final' }];
  await pdfTemplateService.updateTemplate(id, { name: 'Job request 3', elements: elements as never }, SOMCHAI);
  return id;
}

function addEvent(eventId: string, fields: Record<string, unknown>) {
  store.set(`certificateLayoutEvents/${eventId}`, {
    data: {
      recordId: 'rec-1',
      action: 'locked',
      templateName: 'Some template',
      version: 1,
      at: '2026-10-16T08:00:00.000Z',
      byUid: 'u9',
      byName: 'Someone',
      ...fields,
    },
    version: 0,
  });
}

beforeEach(() => {
  store.clear();
});

describe('Phase 50G3 — resetVersions', () => {
  it('1. v3 template → only _v1 remains: live content, reset, by the Admin; template currentVersion 1, content/updatedAt unchanged', async () => {
    const id = await templateAtV3();
    expect(paths('pdfTemplateVersions/')).toEqual([
      `pdfTemplateVersions/${id}_v1`,
      `pdfTemplateVersions/${id}_v2`,
      `pdfTemplateVersions/${id}_v3`,
    ]);
    const liveContent = data(`pdfTemplateVersions/${id}_v3`)!.content;
    const templateBefore = { ...data(`pdf_templates/${id}`)! };
    const updatedAtBefore = templateBefore.updatedAt.toDate().toISOString();

    const before = Date.now();
    await pdfTemplateService.resetVersions(id, ADMIN);

    expect(paths('pdfTemplateVersions/')).toEqual([`pdfTemplateVersions/${id}_v1`]);
    const v1 = data(`pdfTemplateVersions/${id}_v1`)!;
    expect(Object.keys(v1).sort()).toEqual(
      ['content', 'reset', 'savedAt', 'savedByName', 'savedByUid', 'templateId', 'version'].sort()
    );
    expect(v1.templateId).toBe(id);
    expect(v1.version).toBe(1);
    expect(v1.reset).toBe(true);
    expect('recordedLater' in v1).toBe(false);
    expect(v1.savedByUid).toBe('admin-1');
    expect(v1.savedByName).toBe('Admin One');
    expect(Date.parse(v1.savedAt)).toBeGreaterThanOrEqual(before - 1);
    expect(v1.content).toStrictEqual(liveContent);
    expect(v1.content.name).toBe('Job request 3');

    const templateAfter = data(`pdf_templates/${id}`)!;
    expect(templateAfter.currentVersion).toBe(1);
    expect({ ...templateAfter, currentVersion: templateBefore.currentVersion }).toStrictEqual(templateBefore);
    expect(templateAfter.updatedAt.toDate().toISOString()).toBe(updatedAtBefore);
    expect((await pdfTemplateService.getTemplate(id))?.metadata?.version).toBe(1);
  });

  it('2. getTemplateAtVersion(id, 1) returns the reset content', async () => {
    const id = await templateAtV3();
    await pdfTemplateService.resetVersions(id, ADMIN);
    const atV1 = await pdfTemplateService.getTemplateAtVersion(id, 1);
    const live = await pdfTemplateService.getTemplate(id);
    expect(atV1?.name).toBe('Job request 3');
    expect(atV1?.elements).toEqual(live?.elements);
    expect(atV1?.metadata?.version).toBe(1);
    expect(await pdfTemplateService.getTemplateAtVersion(id, 3)).toBeNull();
  });

  it('3. the next save writes _v2 and currentVersion 2; _v1 stays the reset line (no recordedLater _v1)', async () => {
    const id = await templateAtV3();
    await pdfTemplateService.resetVersions(id, ADMIN);
    const v1 = structuredClone(data(`pdfTemplateVersions/${id}_v1`));

    await pdfTemplateService.updateTemplate(id, { name: 'After reset' }, SOMCHAI);

    expect(paths('pdfTemplateVersions/')).toEqual([
      `pdfTemplateVersions/${id}_v1`,
      `pdfTemplateVersions/${id}_v2`,
    ]);
    expect(data(`pdfTemplateVersions/${id}_v1`)).toStrictEqual(v1);
    const v2 = data(`pdfTemplateVersions/${id}_v2`)!;
    expect(v2.version).toBe(2);
    expect(v2.content.name).toBe('After reset');
    expect('recordedLater' in v2).toBe(false);
    expect(data(`pdf_templates/${id}`)!.currentVersion).toBe(2);
  });

  it('4. a second reset replaces the reset line (latest Admin only)', async () => {
    const id = await templateAtV3();
    await pdfTemplateService.resetVersions(id, ADMIN);
    await pdfTemplateService.updateTemplate(id, { name: 'After reset' }, SOMCHAI);
    await pdfTemplateService.resetVersions(id, ADMIN_2);

    expect(paths('pdfTemplateVersions/')).toEqual([`pdfTemplateVersions/${id}_v1`]);
    const v1 = data(`pdfTemplateVersions/${id}_v1`)!;
    expect(v1.savedByUid).toBe('admin-2');
    expect(v1.savedByName).toBe('Admin Two');
    expect(v1.reset).toBe(true);
    expect(v1.content.name).toBe('After reset');
    expect(data(`pdf_templates/${id}`)!.currentVersion).toBe(1);
  });

  it('5. an event with templateId == id → refused; store byte-identical', async () => {
    const id = await templateAtV3();
    addEvent(`rec-1_1_locked`, { templateId: id });
    const before = snapshot();
    await expect(pdfTemplateService.resetVersions(id, ADMIN)).rejects.toThrow(USED_MESSAGE);
    expect(snapshot()).toBe(before);
  });

  it('6. an event naming it only as fromTemplateId (certificate since changed away) → refused; store byte-identical', async () => {
    const id = await templateAtV3();
    addEvent(`rec-1_2_changed`, {
      action: 'changed',
      templateId: 'another-template',
      fromTemplateId: id,
      fromTemplateName: 'Job request 3',
      fromVersion: 3,
    });
    const before = snapshot();
    await expect(pdfTemplateService.resetVersions(id, ADMIN)).rejects.toThrow(USED_MESSAGE);
    expect(snapshot()).toBe(before);
  });

  it('7. an event for ANOTHER template does not block the reset', async () => {
    const id = await templateAtV3();
    addEvent(`rec-1_1_locked`, { templateId: 'another-template' });
    addEvent(`rec-2_2_changed`, { action: 'changed', templateId: 'third', fromTemplateId: 'another-template' });
    await pdfTemplateService.resetVersions(id, ADMIN);
    expect(paths('pdfTemplateVersions/')).toEqual([`pdfTemplateVersions/${id}_v1`]);
    expect(paths('certificateLayoutEvents/')).toHaveLength(2);
  });

  it('8. currentVersion 1 → "already at Version 1"; nothing written', async () => {
    const id = await templateAtV3();
    await pdfTemplateService.resetVersions(id, ADMIN);
    const before = snapshot();
    await expect(pdfTemplateService.resetVersions(id, ADMIN_2)).rejects.toThrow('This template is already at Version 1.');
    expect(snapshot()).toBe(before);
  });

  it('9. currentVersion missing (never saved since version history) → "already at Version 1"; nothing written', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    const before = snapshot();
    await expect(pdfTemplateService.resetVersions(id, ADMIN)).rejects.toThrow('This template is already at Version 1.');
    expect(snapshot()).toBe(before);
  });

  it('10. unknown id → throws; nothing written', async () => {
    await templateAtV3();
    const before = snapshot();
    await expect(pdfTemplateService.resetVersions('nope', ADMIN)).rejects.toThrow('Template nope not found');
    expect(snapshot()).toBe(before);
  });

  it('11. currentVersion above the highest listed version → "just saved by someone else"; nothing written', async () => {
    const id = await templateAtV3();
    const path = `pdf_templates/${id}`;
    const entry = store.get(path)!;
    store.set(path, { data: { ...entry.data, currentVersion: 4 }, version: entry.version + 1 });
    const before = snapshot();
    await expect(pdfTemplateService.resetVersions(id, ADMIN)).rejects.toThrow(
      'This template was just saved by someone else. Close History and try again.'
    );
    expect(snapshot()).toBe(before);
  });
});
