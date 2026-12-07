/**
 * Phase 85A — Templates and Calibration Records backup ZIPs (backupExportService).
 * - each build writes manifest.json + one <collection>.json per listed collection, flat;
 * - Timestamps become ISO strings, documents carry _docId and are sorted by it;
 * - voided records are left out unless includeVoided; the other collections are always full;
 * - neither build reads a collection outside its own list (no `jobs`), and nothing reads Storage.
 *
 * `firebase/firestore` is the in-memory fake (fakeFirestore.ts), plus getFirestore and a
 * `collection` wrapper that records every collection name asked for.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import JSZip from 'jszip';

const collectionNames: string[] = [];

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  const collection = (db: unknown, ...segments: string[]) => {
    collectionNames.push(segments.join('/'));
    return fake.collection(db, ...segments);
  };
  return { ...fake, collection, getFirestore: () => fake.db };
});

vi.mock('firebase/storage', () => ({
  getStorage: vi.fn(),
  ref: vi.fn(),
  getBytes: vi.fn(),
}));

import * as firestoreMock from 'firebase/firestore';
import * as storageMock from 'firebase/storage';
import {
  TEMPLATE_BACKUP_COLLECTIONS,
  RECORD_BACKUP_COLLECTIONS,
  buildTemplatesBackup,
  buildRecordsBackup,
} from '../backupExportService';

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, any>; version: number }> }).store;

class FakeTimestamp {
  constructor(private readonly date: Date) {}
  toDate() { return this.date; }
}

function seed(collectionName: string, id: string, data: Record<string, unknown>) {
  store.set(`${collectionName}/${id}`, { data, version: 0 });
}

async function unzip(bytes: Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files).sort();
  const read = async (name: string) => JSON.parse(await zip.file(name)!.async('string'));
  return { zip, names, read };
}

beforeEach(() => {
  store.clear();
  collectionNames.length = 0;
  vi.clearAllMocks();
});

describe('Phase 85A — Templates backup', () => {
  it('a. holds exactly manifest.json + the 6 template files, each count 2; no records or jobs', async () => {
    for (const name of TEMPLATE_BACKUP_COLLECTIONS) {
      seed(name, 'b', { title: `${name} b` });
      seed(name, 'a', { title: `${name} a` });
    }
    seed('records', 'r1', { status: 'draft' });
    seed('jobs', 'j1', { title: 'Job' });

    const { bytes, manifest } = await buildTemplatesBackup();
    const { names, read } = await unzip(bytes);

    expect(names).toEqual(['manifest.json', ...TEMPLATE_BACKUP_COLLECTIONS.map((n) => `${n}.json`)].sort());
    for (const name of TEMPLATE_BACKUP_COLLECTIONS) {
      const file = await read(`${name}.json`);
      expect(file.collection).toBe(name);
      expect(file.count).toBe(2);
      expect(file.documents).toHaveLength(2);
      expect(manifest.collections[name]).toBe(2);
    }
    expect(names).not.toContain('records.json');
    expect(names.some((n) => n.startsWith('jobs'))).toBe(false);
  });

  it('b. a Timestamp, top level and nested in an array of objects, comes out as its ISO string', async () => {
    const top = new Date('2026-11-01T08:30:00.000Z');
    const nested = new Date('2026-11-02T09:45:00.000Z');
    seed('recorderTemplates', 't1', {
      updatedAt: new FakeTimestamp(top),
      history: [{ at: new FakeTimestamp(nested), by: 'Somchai' }],
    });

    const { bytes } = await buildTemplatesBackup();
    const { read } = await unzip(bytes);
    const doc = (await read('recorderTemplates.json')).documents[0];

    expect(doc.updatedAt).toBe('2026-11-01T08:30:00.000Z');
    expect(doc.history).toEqual([{ at: '2026-11-02T09:45:00.000Z', by: 'Somchai' }]);
  });

  it('c. each document carries _docId; documents are sorted by _docId', async () => {
    seed('pdf_templates', 'zeta', { name: 'Z' });
    seed('pdf_templates', 'alpha', { name: 'A' });
    seed('pdf_templates', 'Mid', { name: 'M' });

    const { bytes } = await buildTemplatesBackup();
    const { read } = await unzip(bytes);
    const docs = (await read('pdf_templates.json')).documents;

    expect(docs.map((d: any) => d._docId)).toEqual(['Mid', 'alpha', 'zeta']);
    expect(docs.map((d: any) => d.name)).toEqual(['M', 'A', 'Z']);
  });
});

describe('Phase 85A — Records backup', () => {
  function seedRecords() {
    seed('records', 'r1', { status: 'draft' });
    seed('records', 'r2', { status: 'approved' });
    seed('records', 'r3', { status: 'voided' });
    for (const name of RECORD_BACKUP_COLLECTIONS.filter((n) => n !== 'records')) {
      seed(name, 'x1', { status: 'voided', note: `${name} 1` });
      seed(name, 'x2', { note: `${name} 2` });
    }
  }

  it('d. includeVoided false: voided record left out; voidedLeftOut 1; the other five collections complete', async () => {
    seedRecords();
    const { bytes, manifest } = await buildRecordsBackup({ includeVoided: false });
    const { names, read } = await unzip(bytes);

    const records = await read('records.json');
    expect(records.count).toBe(2);
    expect(records.documents.map((d: any) => d._docId)).toEqual(['r1', 'r2']);
    expect(records.documents.some((d: any) => d.status === 'voided')).toBe(false);
    expect(manifest.voidedLeftOut).toBe(1);
    expect(manifest.includeVoided).toBe(false);

    for (const name of RECORD_BACKUP_COLLECTIONS.filter((n) => n !== 'records')) {
      const file = await read(`${name}.json`);
      expect(file.count).toBe(2);
      expect(manifest.collections[name]).toBe(2);
    }
    expect(names).toEqual(['manifest.json', ...RECORD_BACKUP_COLLECTIONS.map((n) => `${n}.json`)].sort());
  });

  it('e. includeVoided true: count 3, voidedLeftOut 0', async () => {
    seedRecords();
    const { bytes, manifest } = await buildRecordsBackup({ includeVoided: true });
    const { read } = await unzip(bytes);

    const records = await read('records.json');
    expect(records.count).toBe(3);
    expect(records.documents.map((d: any) => d.status)).toEqual(['draft', 'approved', 'voided']);
    expect(manifest.collections.records).toBe(3);
    expect(manifest.voidedLeftOut).toBe(0);
    expect(manifest.includeVoided).toBe(true);
  });

  it('f. an empty collection still has its file with count 0 and documents []', async () => {
    seed('records', 'r1', { status: 'draft' });
    const { bytes, manifest } = await buildRecordsBackup({ includeVoided: false });
    const { read } = await unzip(bytes);

    const empty = await read('dataRecordLayoutEvents.json');
    expect(empty).toEqual({ collection: 'dataRecordLayoutEvents', count: 0, documents: [] });
    expect(manifest.collections.dataRecordLayoutEvents).toBe(0);

    const { bytes: tBytes } = await buildTemplatesBackup();
    const t = await unzip(tBytes);
    expect(await t.read('pdfTemplateArchive.json')).toEqual({ collection: 'pdfTemplateArchive', count: 0, documents: [] });
  });
});

describe('Phase 85A — manifest and reads', () => {
  it('g. manifest: kind, appVersion LIMS, collections in the stated order, exportedAt parses as a date', async () => {
    const t = await buildTemplatesBackup();
    const r = await buildRecordsBackup({ includeVoided: false });

    expect(t.manifest.kind).toBe('templates');
    expect(r.manifest.kind).toBe('records');
    expect(t.manifest.appVersion).toBe('LIMS');
    expect(r.manifest.appVersion).toBe('LIMS');
    expect(Object.keys(t.manifest.collections)).toEqual([...TEMPLATE_BACKUP_COLLECTIONS]);
    expect(Object.keys(r.manifest.collections)).toEqual([...RECORD_BACKUP_COLLECTIONS]);
    expect(Number.isNaN(Date.parse(t.manifest.exportedAt))).toBe(false);
    expect(Number.isNaN(Date.parse(r.manifest.exportedAt))).toBe(false);
    expect(t.manifest).not.toHaveProperty('includeVoided');
    expect(t.manifest).not.toHaveProperty('voidedLeftOut');

    // The manifest.json inside the ZIP is the returned manifest.
    const inZip = await (await unzip(r.bytes)).read('manifest.json');
    expect(inZip).toEqual(r.manifest);
  });

  it('h. neither build reads jobs or any collection outside its list; nothing reads Storage', async () => {
    seed('jobs', 'j1', { title: 'Job' });

    await buildTemplatesBackup();
    expect(collectionNames).toEqual([...TEMPLATE_BACKUP_COLLECTIONS]);

    collectionNames.length = 0;
    await buildRecordsBackup({ includeVoided: true });
    expect(collectionNames).toEqual([...RECORD_BACKUP_COLLECTIONS]);

    expect(storageMock.getStorage).not.toHaveBeenCalled();
    expect(storageMock.getBytes).not.toHaveBeenCalled();
  });

  it('onProgress: one "Reading <collection>…" per collection, then "Compressing…"', async () => {
    const steps: string[] = [];
    await buildRecordsBackup({ includeVoided: false, onProgress: (s) => steps.push(s) });
    expect(steps).toEqual([...RECORD_BACKUP_COLLECTIONS.map((n) => `Reading ${n}…`), 'Compressing…']);
  });
});
