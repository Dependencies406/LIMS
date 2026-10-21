/**
 * Phase 48F — pdfTemplateService stores and loads a template's module (`scope`).
 * - create → get keeps scope; update with a scope → get keeps it;
 * - update without a scope leaves the stored scope alone;
 * - a document with no scope loads as undefined (unassigned stays unassigned);
 * - duplicate keeps scope.
 *
 * `firebase/firestore` is the in-memory fake, with two additions the service needs:
 * Timestamp is a class (the service checks `instanceof Timestamp`), and
 * `setDoc(..., { merge: true })` merges like real Firestore.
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

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, unknown>; version: number }> }).store;

function newTemplate(overrides: Partial<PdfTemplate> = {}): Omit<PdfTemplate, 'id'> {
  return {
    name: 'Job request',
    description: '',
    pageSize: 'A4',
    orientation: 'portrait',
    elements: [],
    ...overrides,
  };
}

beforeEach(() => {
  store.clear();
});

describe('pdfTemplateService — Phase 48F scope', () => {
  it('create → get keeps scope', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate({ scope: 'jobs' }));
    expect(store.get(`pdf_templates/${id}`)?.data.scope).toBe('jobs');
    const loaded = await pdfTemplateService.getTemplate(id);
    expect(loaded?.scope).toBe('jobs');
  });

  it('create without a scope stores no scope field', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    expect('scope' in (store.get(`pdf_templates/${id}`)?.data ?? {})).toBe(false);
    expect((await pdfTemplateService.getTemplate(id))?.scope).toBeUndefined();
  });

  it('update with a scope → get keeps it', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    await pdfTemplateService.updateTemplate(id, { scope: 'staff' });
    expect((await pdfTemplateService.getTemplate(id))?.scope).toBe('staff');
  });

  it('update without a scope leaves the stored scope alone', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate({ scope: 'documents' }));
    await pdfTemplateService.updateTemplate(id, { name: 'Renamed' });
    const loaded = await pdfTemplateService.getTemplate(id);
    expect(loaded?.name).toBe('Renamed');
    expect(loaded?.scope).toBe('documents');
  });

  it('a document with no scope loads as undefined', async () => {
    store.set('pdf_templates/legacy', {
      data: { name: 'Legacy', pageSize: 'A4', elements: [] },
      version: 0,
    });
    const loaded = await pdfTemplateService.getTemplate('legacy');
    expect(loaded?.name).toBe('Legacy');
    expect(loaded?.scope).toBeUndefined();
    const all = await pdfTemplateService.getAllTemplates();
    expect(all.find((t) => t.id === 'legacy')?.scope).toBeUndefined();
  });

  it('duplicate keeps scope', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate({ scope: 'calibrationRecords' }));
    const copyId = await pdfTemplateService.duplicateTemplate(id);
    const copy = await pdfTemplateService.getTemplate(copyId);
    expect(copy?.name).toBe('Job request Copy');
    expect(copy?.scope).toBe('calibrationRecords');
  });

  it('duplicate of an unassigned template stays unassigned', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate());
    const copyId = await pdfTemplateService.duplicateTemplate(id);
    expect((await pdfTemplateService.getTemplate(copyId))?.scope).toBeUndefined();
  });
});
