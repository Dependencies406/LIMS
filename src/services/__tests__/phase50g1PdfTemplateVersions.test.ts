/**
 * Phase 50G1 — PDF template versions and archive (pdfTemplateService).
 * - create writes the template only; it is version 1 with no version document;
 * - every update writes version n+1 (and, the first time, the stored content as version 1);
 * - a version, once written, never changes; an unknown id writes nothing;
 * - archive / restore touch only pdfTemplateArchive; getAllTemplates reports `archived`;
 * - getTemplate still loads an archived template; a duplicate starts at version 1.
 *
 * `firebase/firestore` is the in-memory fake, with the same two additions as
 * pdfTemplateService.phase48f.test.ts (Timestamp class, setDoc merge).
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
const TimestampClass = (firestoreMock as unknown as { Timestamp: { fromDate: (d: Date) => unknown } }).Timestamp;

const SOMCHAI = { uid: 'u1', name: 'Somchai' };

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
const clone = <T>(v: T): T => structuredClone(v);

beforeEach(() => {
  store.clear();
});

describe('Phase 50G1 — versions', () => {
  it('1. create writes only pdf_templates/<id>; no version doc; metadata.version 1', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    expect([...store.keys()]).toEqual([`pdf_templates/${id}`]);
    expect('currentVersion' in data(`pdf_templates/${id}`)!).toBe(false);
    expect((await pdfTemplateService.getTemplate(id))?.metadata?.version).toBe(1);
  });

  it('2. first update: _v1 = the original content (recordedLater), _v2 = merged content with who; currentVersion 2', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    const originalSavedAt = data(`pdf_templates/${id}`)!.updatedAt.toDate().toISOString();

    const elements = [{ id: 'e1', type: 'text', x: 1, y: 2, width: 10, height: 5, content: 'Hi' }];
    await pdfTemplateService.updateTemplate(id, { name: 'Job request v2', elements: elements as never }, SOMCHAI);

    expect(paths('pdfTemplateVersions/')).toEqual([
      `pdfTemplateVersions/${id}_v1`,
      `pdfTemplateVersions/${id}_v2`,
    ]);

    const v1 = data(`pdfTemplateVersions/${id}_v1`)!;
    expect(v1).toEqual({
      templateId: id,
      version: 1,
      content: {
        name: 'Job request',
        description: '',
        scope: 'jobs',
        pageSize: 'A4',
        orientation: 'portrait',
        elements: [],
      },
      savedByUid: 'author-1',
      savedByName: '',
      savedAt: originalSavedAt,
      recordedLater: true,
    });

    const v2 = data(`pdfTemplateVersions/${id}_v2`)!;
    expect(v2.templateId).toBe(id);
    expect(v2.version).toBe(2);
    expect(v2.content).toEqual({
      name: 'Job request v2',
      description: '',
      scope: 'jobs',
      pageSize: 'A4',
      orientation: 'portrait',
      elements,
    });
    expect(v2.savedByUid).toBe('u1');
    expect(v2.savedByName).toBe('Somchai');
    expect(Number.isNaN(Date.parse(v2.savedAt))).toBe(false);
    expect('recordedLater' in v2).toBe(false);

    const stored = data(`pdf_templates/${id}`)!;
    expect(stored.currentVersion).toBe(2);
    expect(stored.name).toBe('Job request v2');
    expect(stored.elements).toEqual(elements);
    const loaded = await pdfTemplateService.getTemplate(id);
    expect(loaded?.metadata?.version).toBe(2);
    expect(loaded?.name).toBe('Job request v2');
  });

  it('3. second update adds only _v3; _v1 and _v2 unchanged', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    await pdfTemplateService.updateTemplate(id, { name: 'B' }, SOMCHAI);
    const v1 = clone(data(`pdfTemplateVersions/${id}_v1`));
    const v2 = clone(data(`pdfTemplateVersions/${id}_v2`));

    await pdfTemplateService.updateTemplate(id, { description: 'third' }, { uid: 'u2', name: 'Malee' });

    expect(paths('pdfTemplateVersions/')).toEqual([
      `pdfTemplateVersions/${id}_v1`,
      `pdfTemplateVersions/${id}_v2`,
      `pdfTemplateVersions/${id}_v3`,
    ]);
    expect(data(`pdfTemplateVersions/${id}_v1`)).toStrictEqual(v1);
    expect(data(`pdfTemplateVersions/${id}_v2`)).toStrictEqual(v2);
    const v3 = data(`pdfTemplateVersions/${id}_v3`)!;
    expect(v3.version).toBe(3);
    expect(v3.content.name).toBe('B');
    expect(v3.content.description).toBe('third');
    expect(v3.savedByName).toBe('Malee');
    expect(data(`pdf_templates/${id}`)!.currentVersion).toBe(3);
  });

  it('4. a legacy document (no currentVersion) → first update makes _v1 = that content', async () => {
    const createdAt = new Date('2025-01-02T03:04:05.000Z');
    const legacy = {
      name: 'Legacy',
      description: 'old',
      pageSize: 'A4',
      pagePattern: 'page-of-total',
      backgroundPdf: 'bg.pdf',
      elements: [{ id: 'x' }],
      pages: [{ id: 'p1', elements: [{ id: 'x' }] }],
      createdAt: TimestampClass.fromDate(createdAt),
    };
    store.set('pdf_templates/legacy', { data: legacy, version: 0 });

    await pdfTemplateService.updateTemplate('legacy', { name: 'Legacy 2' }, SOMCHAI);

    expect(data('pdfTemplateVersions/legacy_v1')).toEqual({
      templateId: 'legacy',
      version: 1,
      content: {
        name: 'Legacy',
        description: 'old',
        pageSize: 'A4',
        pagePattern: 'page-of-total',
        backgroundPdf: 'bg.pdf',
        elements: [{ id: 'x' }],
        pages: [{ id: 'p1', elements: [{ id: 'x' }] }],
      },
      // No author and no updatedAt: the uid is '' and the time is createdAt.
      savedByUid: '',
      savedByName: '',
      savedAt: createdAt.toISOString(),
      recordedLater: true,
    });
    expect(data('pdfTemplateVersions/legacy_v2')!.content.name).toBe('Legacy 2');
    expect(data('pdf_templates/legacy')!.currentVersion).toBe(2);
  });

  it('5. update of an unknown id throws and writes nothing', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    const before = clone([...store.entries()]);
    await expect(pdfTemplateService.updateTemplate('nope', { name: 'X' }, SOMCHAI)).rejects.toThrow(
      'Template nope not found'
    );
    expect(clone([...store.entries()])).toStrictEqual(before);
    expect(paths('pdfTemplateVersions/')).toEqual([]);
    expect(id).toBeTruthy();
  });

  it('6. getVersions: this template only, newest first', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    const other = await pdfTemplateService.createTemplate(newTemplate({ name: 'Other' }));
    for (const name of ['b', 'c', 'd']) {
      await pdfTemplateService.updateTemplate(id, { name }, SOMCHAI);
    }
    await pdfTemplateService.updateTemplate(other, { name: 'o' }, SOMCHAI);

    const versions = await pdfTemplateService.getVersions(id);
    expect(versions.map((v) => v.version)).toEqual([4, 3, 2, 1]);
    expect(versions.map((v) => v.id)).toEqual([`${id}_v4`, `${id}_v3`, `${id}_v2`, `${id}_v1`]);
    expect(versions.every((v) => v.templateId === id)).toBe(true);
    expect(await pdfTemplateService.getVersions('none')).toEqual([]);
  });

  it('update without savedBy records empty who (still a version)', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    await pdfTemplateService.updateTemplate(id, { name: 'B' });
    const v2 = data(`pdfTemplateVersions/${id}_v2`)!;
    expect(v2.savedByUid).toBe('');
    expect(v2.savedByName).toBe('');
  });
});

describe('Phase 50G1 — archive', () => {
  it('7. archive → archived true, template untouched, no version; restore → false; who/when stored', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    const keep = await pdfTemplateService.createTemplate(newTemplate({ name: 'Keep' }));
    // The store replaces an entry on every write, so the same entry object = never written.
    const templateBefore = store.get(`pdf_templates/${id}`);

    await pdfTemplateService.archiveTemplate(id, SOMCHAI);

    let all = await pdfTemplateService.getAllTemplates();
    expect(all.find((t) => t.id === id)?.archived).toBe(true);
    expect(all.find((t) => t.id === keep)?.archived).toBe(false);
    expect(store.get(`pdf_templates/${id}`)).toBe(templateBefore);
    expect(paths('pdfTemplateVersions/')).toEqual([]);
    const archiveDoc = data(`pdfTemplateArchive/${id}`)!;
    expect(archiveDoc.archived).toBe(true);
    expect(archiveDoc.changedByUid).toBe('u1');
    expect(archiveDoc.changedByName).toBe('Somchai');
    expect(Number.isNaN(Date.parse(archiveDoc.changedAt))).toBe(false);

    await pdfTemplateService.restoreTemplate(id, { uid: 'u2', name: 'Malee' });

    all = await pdfTemplateService.getAllTemplates();
    expect(all.find((t) => t.id === id)?.archived).toBe(false);
    expect(data(`pdfTemplateArchive/${id}`)).toMatchObject({
      archived: false,
      changedByUid: 'u2',
      changedByName: 'Malee',
    });
    expect(store.get(`pdf_templates/${id}`)).toBe(templateBefore);
    expect(paths('pdfTemplateVersions/')).toEqual([]);
  });

  it('8. getTemplate still returns an archived template', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    await pdfTemplateService.archiveTemplate(id, SOMCHAI);
    const loaded = await pdfTemplateService.getTemplate(id);
    expect(loaded?.id).toBe(id);
    expect(loaded?.name).toBe('Job request');
  });

  it('9. duplicate of a template at version 3 → the copy is version 1 with no version docs', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    await pdfTemplateService.updateTemplate(id, { name: 'Job request' }, SOMCHAI);
    await pdfTemplateService.updateTemplate(id, { description: 'x' }, SOMCHAI);
    expect((await pdfTemplateService.getTemplate(id))?.metadata?.version).toBe(3);

    const copyId = await pdfTemplateService.duplicateTemplate(id);

    const copy = await pdfTemplateService.getTemplate(copyId);
    expect(copy?.metadata?.version).toBe(1);
    expect('currentVersion' in data(`pdf_templates/${copyId}`)!).toBe(false);
    expect(paths(`pdfTemplateVersions/${copyId}_`)).toEqual([]);
    expect(await pdfTemplateService.getVersions(copyId)).toEqual([]);
  });
});
