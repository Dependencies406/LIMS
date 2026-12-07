/**
 * Phase 85B — Template Verifications backup ZIP (backupExportService.buildTemplateVerificationsBackup).
 * Owner rulings V189-V193:
 * - every status; four JSON files (verifications, entries, cpConfirmations, ranges), always present;
 * - entries / cpConfirmations carry _verificationId + _docId, sorted by _verificationId then _docId;
 * - only the photos an entry names, at the stored evidence.path, written at photos/<verificationId>/<fileName>
 *   with STORE compression;
 * - a SHA-256 mismatch is written AND listed; a photo that cannot be downloaded is left out AND listed;
 * - no read outside the four sources; Templates / Records manifests have no `photos` key.
 *
 * `firebase/firestore` is the in-memory fake (fakeFirestore.ts) as in phase85aBackupExport.test.ts;
 * `firebase/storage` is a Map<path, bytes>; SHA-256 values are made with the real sha256HexOf.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import JSZip from 'jszip';

const collectionNames: string[] = [];
const storageFiles = new Map<string, Uint8Array>();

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
  getStorage: vi.fn(() => ({ fakeStorage: true })),
  ref: vi.fn((_storage: unknown, path: string) => ({ path })),
  getBytes: vi.fn(async (fileRef: { path: string }) => {
    const bytes = storageFiles.get(fileRef.path);
    if (bytes === undefined) throw new Error('storage/object-not-found');
    // The real getBytes resolves an ArrayBuffer.
    return bytes.slice().buffer;
  }),
}));

import * as firestoreMock from 'firebase/firestore';
import * as storageMock from 'firebase/storage';
import {
  VERIFICATION_BACKUP_FILES,
  buildTemplateVerificationsBackup,
  buildTemplatesBackup,
  buildRecordsBackup,
} from '../backupExportService';
import { sha256HexOf } from '../templateVerification/verificationEvidence';

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, any>; version: number }> }).store;

class FakeTimestamp {
  constructor(private readonly date: Date) {}
  toDate() { return this.date; }
}

function seed(path: string, data: Record<string, unknown>) {
  store.set(path, { data, version: 0 });
}

function photoBytes(label: string): Uint8Array {
  // Not a real image; the backup never decodes it. 300 bytes so DEFLATE would shrink it.
  const text = `${label}|`.repeat(300).slice(0, 300);
  return new TextEncoder().encode(text);
}

interface SeedEntryOptions {
  photo?: 'png' | 'jpg' | null;
  kind?: 'entry' | 'correction';
  /** Store these bytes in Storage instead of the bytes the sha256 is made from. */
  storedBytes?: Uint8Array;
  /** Do not put the photo in Storage at all. */
  missingInStorage?: boolean;
  extra?: Record<string, unknown>;
}

/** Seeds templateVerifications/{vid}/entries/{entryId}; returns the evidence (or null) and the stored bytes. */
async function seedEntry(vid: string, entryId: string, opts: SeedEntryOptions = {}) {
  const photo = opts.photo === undefined ? 'png' : opts.photo;
  const [, step, n] = /^s(\d+)_(\d+)$/.exec(entryId)!;
  let evidence: Record<string, unknown> | null = null;
  let bytes: Uint8Array | null = null;
  if (photo !== null) {
    bytes = photoBytes(`${vid}/${entryId}`);
    const sha256 = await sha256HexOf(bytes);
    const path = `templateVerifications/${vid}/evidence/${entryId}/${sha256}`;
    evidence = {
      path,
      fileName: `${entryId}.${photo}`,
      contentType: photo === 'png' ? 'image/png' : 'image/jpeg',
      bytes: bytes.length,
      sha256,
    };
    if (!opts.missingInStorage) storageFiles.set(path, opts.storedBytes ?? bytes);
  }
  const kind = opts.kind ?? 'entry';
  seed(`templateVerifications/${vid}/entries/${entryId}`, {
    id: entryId,
    stepNo: Number(step),
    n: Number(n),
    kind,
    valueText: '1.2345',
    correctsEntryId: kind === 'correction' ? `s${step}_${Number(n) - 1}` : null,
    reason: kind === 'correction' ? 'typing error' : null,
    enteredBy: 'Somchai',
    evidence,
    ...(opts.extra ?? {}),
  });
  return { evidence, bytes };
}

function seedConfirmation(vid: string, id: string) {
  seed(`templateVerifications/${vid}/cpConfirmations/${id}`, { id, itemKey: id.replace(/_\d+$/, ''), n: 1, conforms: true });
}

async function unzip(bytes: Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort();
  const read = async (name: string) => JSON.parse(await zip.file(name)!.async('string'));
  const readBytes = async (name: string) => zip.file(name)!.async('uint8array');
  return { zip, names, read, readBytes };
}

/**
 * The ZIP's central directory, read from the raw bytes (public ZIP format, not JSZip internals):
 * name -> compression method (0 = STORE, 8 = DEFLATE), compressed and uncompressed size.
 */
function centralDirectory(bytes: Uint8Array): Map<string, { method: number; compressedSize: number; uncompressedSize: number }> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('no end of central directory record');
  const total = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const out = new Map<string, { method: number; compressedSize: number; uncompressedSize: number }>();
  for (let k = 0; k < total; k++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error(`bad central directory header at ${p}`);
    const method = view.getUint16(p + 10, true);
    const compressedSize = view.getUint32(p + 20, true);
    const uncompressedSize = view.getUint32(p + 24, true);
    const nameLength = view.getUint16(p + 28, true);
    const extraLength = view.getUint16(p + 30, true);
    const commentLength = view.getUint16(p + 32, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLength));
    out.set(name, { method, compressedSize, uncompressedSize });
    p += 46 + nameLength + extraLength + commentLength;
  }
  return out;
}

/** Two verifications (v1 approved, v2 draft), 2 entries + 1 CP confirmation each, 1 ranges doc, 1 record. */
async function seedStandard() {
  seed('templateVerifications/v2', { status: 'draft', templateName: 'Force' });
  seed('templateVerifications/v1', { status: 'approved', templateName: 'Speed' });
  await seedEntry('v1', 's1_1', { photo: 'png' });
  await seedEntry('v1', 's2_1', { photo: 'jpg' });
  await seedEntry('v2', 's1_1', { photo: 'jpg' });
  await seedEntry('v2', 's2_1', { photo: 'png' });
  seedConfirmation('v1', 'F1_1');
  seedConfirmation('v2', 'F1_1');
  seed('templateVerificationRanges/t1', { rangesJson: '{}' });
  seed('records/r1', { status: 'draft' });
}

beforeEach(() => {
  store.clear();
  storageFiles.clear();
  collectionNames.length = 0;
  vi.clearAllMocks();
});

describe('Phase 85B — Template Verifications backup: files and documents', () => {
  it('a. holds manifest.json, the four JSON files and the photo files only; counts 2 / 4 / 2 / 1; no records file', async () => {
    await seedStandard();

    const { bytes, manifest } = await buildTemplateVerificationsBackup();
    const { names, read } = await unzip(bytes);

    expect(names).toEqual([
      'manifest.json',
      ...VERIFICATION_BACKUP_FILES.map((s) => `${s}.json`),
      'photos/v1/s1_1.png',
      'photos/v1/s2_1.jpg',
      'photos/v2/s1_1.jpg',
      'photos/v2/s2_1.png',
    ].sort());
    expect(manifest.kind).toBe('templateVerifications');
    expect(manifest.appVersion).toBe('LIMS');
    expect(Number.isNaN(Date.parse(manifest.exportedAt))).toBe(false);
    expect(Object.keys(manifest.collections)).toEqual([...VERIFICATION_BACKUP_FILES]);
    expect(manifest.collections).toEqual({
      templateVerifications: 2,
      'templateVerifications.entries': 4,
      'templateVerifications.cpConfirmations': 2,
      templateVerificationRanges: 1,
    });
    for (const stem of VERIFICATION_BACKUP_FILES) {
      const file = await read(`${stem}.json`);
      expect(file.collection).toBe(stem);
      expect(file.count).toBe(manifest.collections[stem]);
      expect(file.documents).toHaveLength(file.count);
    }
    // Every status: the draft and the approved verification.
    const verifications = (await read('templateVerifications.json')).documents;
    expect(verifications.map((d: any) => [d._docId, d.status])).toEqual([['v1', 'approved'], ['v2', 'draft']]);
    expect(names.some((n) => n.startsWith('records'))).toBe(false);
    // manifest.json inside the ZIP is the returned manifest.
    expect(await read('manifest.json')).toEqual(manifest);
    expect(manifest.photos).toEqual({ named: 4, written: 4, failed: [], sha256Mismatch: [] });
  });

  it('b. entries / cpConfirmations carry _verificationId and _docId, sorted by _verificationId then _docId; Timestamp -> ISO', async () => {
    seed('templateVerifications/vB', { status: 'prepared' });
    seed('templateVerifications/vA', { status: 'draft' });
    const at = new Date('2026-11-20T03:04:05.000Z');
    await seedEntry('vB', 's2_1', { photo: null });
    await seedEntry('vB', 's10_1', { photo: null });
    await seedEntry('vA', 's2_1', { photo: null, extra: { enteredAt: new FakeTimestamp(at) } });
    await seedEntry('vA', 's1_1', { photo: null });
    seedConfirmation('vB', 'F2_1');
    seedConfirmation('vA', 'F9_1');
    seedConfirmation('vA', 'F10_1');

    const { bytes } = await buildTemplateVerificationsBackup();
    const { read } = await unzip(bytes);
    const entries = (await read('templateVerifications.entries.json')).documents;
    const confirmations = (await read('templateVerifications.cpConfirmations.json')).documents;

    // Code-unit order (as toDocuments): 's10_1' < 's2_1', 'F10_1' < 'F9_1'.
    expect(entries.map((d: any) => [d._verificationId, d._docId])).toEqual([
      ['vA', 's1_1'], ['vA', 's2_1'], ['vB', 's10_1'], ['vB', 's2_1'],
    ]);
    expect(confirmations.map((d: any) => [d._verificationId, d._docId])).toEqual([
      ['vA', 'F10_1'], ['vA', 'F9_1'], ['vB', 'F2_1'],
    ]);
    for (const d of [...entries, ...confirmations]) {
      expect(typeof d._verificationId).toBe('string');
      expect(typeof d._docId).toBe('string');
    }
    // The first two keys are _verificationId, _docId.
    expect(Object.keys(entries[0]).slice(0, 2)).toEqual(['_verificationId', '_docId']);
    expect(entries[1].enteredAt).toBe('2026-11-20T03:04:05.000Z');
    expect(entries[1].valueText).toBe('1.2345');
  });
});

describe('Phase 85B — Template Verifications backup: photos', () => {
  it('c. a photo is at photos/<verificationId>/<fileName>, bytes equal the stored bytes, compression STORE', async () => {
    seed('templateVerifications/v1', { status: 'approved' });
    const { bytes: stored } = await seedEntry('v1', 's1_1', { photo: 'jpg' });

    const { bytes } = await buildTemplateVerificationsBackup();
    const { readBytes } = await unzip(bytes);

    expect(Array.from(await readBytes('photos/v1/s1_1.jpg'))).toEqual(Array.from(stored!));
    const dir = centralDirectory(bytes);
    const photo = dir.get('photos/v1/s1_1.jpg')!;
    expect(photo.method).toBe(0); // STORE
    expect(photo.compressedSize).toBe(photo.uncompressedSize);
    expect(photo.uncompressedSize).toBe(stored!.length);
    // The JSON files are still DEFLATE (as 85A).
    expect(dir.get('templateVerifications.entries.json')!.method).toBe(8);
    expect(dir.get('manifest.json')!.method).toBe(8);
  });

  it('d. a correction (s3_2) and the entry it corrects (s3_1) both have their photo written', async () => {
    seed('templateVerifications/v1', { status: 'draft' });
    const first = await seedEntry('v1', 's3_1', { photo: 'png' });
    const correction = await seedEntry('v1', 's3_2', { photo: 'jpg', kind: 'correction' });

    const { bytes, manifest } = await buildTemplateVerificationsBackup();
    const { names, read, readBytes } = await unzip(bytes);

    expect(names).toContain('photos/v1/s3_1.png');
    expect(names).toContain('photos/v1/s3_2.jpg');
    expect(Array.from(await readBytes('photos/v1/s3_1.png'))).toEqual(Array.from(first.bytes!));
    expect(Array.from(await readBytes('photos/v1/s3_2.jpg'))).toEqual(Array.from(correction.bytes!));
    const entries = (await read('templateVerifications.entries.json')).documents;
    expect(entries.find((d: any) => d._docId === 's3_2')).toMatchObject({ kind: 'correction', correctsEntryId: 's3_1' });
    expect(manifest.photos).toMatchObject({ named: 2, written: 2 });
  });

  it('e. an entry with evidence null: no photo, not in failed, not counted in named', async () => {
    seed('templateVerifications/v1', { status: 'draft' });
    await seedEntry('v1', 's1_1', { photo: 'png' });
    await seedEntry('v1', 's2_1', { photo: null });

    const { bytes, manifest } = await buildTemplateVerificationsBackup();
    const { names, read } = await unzip(bytes);

    expect(names.filter((n) => n.startsWith('photos/'))).toEqual(['photos/v1/s1_1.png']);
    expect(manifest.photos).toEqual({ named: 1, written: 1, failed: [], sha256Mismatch: [] });
    // The entry itself is still in the entries file, with evidence null.
    const entries = (await read('templateVerifications.entries.json')).documents;
    expect(entries.find((d: any) => d._docId === 's2_1').evidence).toBeNull();
  });

  it('f. stored bytes that do not hash to evidence.sha256: written anyway, listed in sha256Mismatch, not in failed', async () => {
    seed('templateVerifications/v1', { status: 'approved' });
    const other = photoBytes('a different photo');
    const { evidence } = await seedEntry('v1', 's1_1', { photo: 'png', storedBytes: other });
    await seedEntry('v1', 's2_1', { photo: 'png' });

    const { bytes, manifest } = await buildTemplateVerificationsBackup();
    const { readBytes, read } = await unzip(bytes);

    expect(Array.from(await readBytes('photos/v1/s1_1.png'))).toEqual(Array.from(other));
    expect(manifest.photos!.sha256Mismatch).toEqual([{
      verificationId: 'v1',
      entryId: 's1_1',
      path: evidence!.path,
      expected: evidence!.sha256,
      actual: await sha256HexOf(other),
    }]);
    expect(manifest.photos!.failed).toEqual([]);
    expect(manifest.photos).toMatchObject({ named: 2, written: 2 });
    expect((await read('manifest.json')).photos.sha256Mismatch).toHaveLength(1);
  });

  it('g. a photo missing in Storage: not in the ZIP, listed in failed; other photos and all JSON files written', async () => {
    seed('templateVerifications/v1', { status: 'approved' });
    seed('templateVerificationRanges/t1', { rangesJson: '{}' });
    seedConfirmation('v1', 'F1_1');
    await seedEntry('v1', 's1_1', { photo: 'png' });
    const { evidence } = await seedEntry('v1', 's2_1', { photo: 'jpg', missingInStorage: true });
    await seedEntry('v1', 's3_1', { photo: 'png' });

    const { bytes, manifest } = await buildTemplateVerificationsBackup();
    const { names, read } = await unzip(bytes);

    expect(names).not.toContain('photos/v1/s2_1.jpg');
    expect(names.filter((n) => n.startsWith('photos/'))).toEqual(['photos/v1/s1_1.png', 'photos/v1/s3_1.png']);
    for (const stem of VERIFICATION_BACKUP_FILES) expect(names).toContain(`${stem}.json`);
    expect(manifest.collections).toEqual({
      templateVerifications: 1,
      'templateVerifications.entries': 3,
      'templateVerifications.cpConfirmations': 1,
      templateVerificationRanges: 1,
    });
    expect(manifest.photos).toEqual({
      named: 3,
      written: 2,
      failed: [{ verificationId: 'v1', entryId: 's2_1', path: evidence!.path, error: 'storage/object-not-found' }],
      sha256Mismatch: [],
    });
    expect((await read('manifest.json')).photos.failed).toHaveLength(1);
  });

  it('h. getBytes once per named photo with the exact evidence.path; never for evidence null; only the four sources read', async () => {
    await seedStandard();
    await seedEntry('v2', 's3_1', { photo: null });
    seed('jobs/j1', { title: 'Job' });
    seed('recorderTemplates/t1', { name: 'T' });
    // A Storage file no entry names (a leftover) is never read.
    storageFiles.set('templateVerifications/v1/evidence/s9_1/LEFTOVER', photoBytes('leftover'));

    const { bytes } = await buildTemplateVerificationsBackup();
    const { read, names } = await unzip(bytes);
    const entries = (await read('templateVerifications.entries.json')).documents;
    const expectedPaths = entries.filter((d: any) => d.evidence !== null).map((d: any) => d.evidence.path);

    expect(expectedPaths).toHaveLength(4);
    expect(vi.mocked(storageMock.getBytes).mock.calls.map((c) => (c[0] as unknown as { path: string }).path)).toEqual(expectedPaths);
    expect(vi.mocked(storageMock.ref).mock.calls.map((c) => c[1])).toEqual(expectedPaths);
    // Neither the leftover file nor the evidence-null entry v2/s3_1 gives a photo.
    expect(names.some((n) => n.includes('s9_1') || n.startsWith('photos/v2/s3_1'))).toBe(false);
    expect(names.filter((n) => n.startsWith('photos/'))).toHaveLength(4);

    expect(collectionNames).toEqual([
      'templateVerifications',
      'templateVerifications/v1/entries',
      'templateVerifications/v1/cpConfirmations',
      'templateVerifications/v2/entries',
      'templateVerifications/v2/cpConfirmations',
      'templateVerificationRanges',
    ]);
  });

  it('i. empty database: the four files exist with count 0; photos { named 0, written 0, failed [], sha256Mismatch [] }', async () => {
    const { bytes, manifest } = await buildTemplateVerificationsBackup();
    const { names, read } = await unzip(bytes);

    expect(names).toEqual(['manifest.json', ...VERIFICATION_BACKUP_FILES.map((s) => `${s}.json`)].sort());
    for (const stem of VERIFICATION_BACKUP_FILES) {
      expect(await read(`${stem}.json`)).toEqual({ collection: stem, count: 0, documents: [] });
      expect(manifest.collections[stem]).toBe(0);
    }
    expect(manifest.photos).toEqual({ named: 0, written: 0, failed: [], sha256Mismatch: [] });
    expect(storageMock.getBytes).not.toHaveBeenCalled();
  });

  it('j. Templates and Records manifests have no `photos` key', async () => {
    const t = await buildTemplatesBackup();
    const r = await buildRecordsBackup({ includeVoided: false });

    expect(t.manifest).not.toHaveProperty('photos');
    expect(r.manifest).not.toHaveProperty('photos');
    expect(await (await unzip(t.bytes)).read('manifest.json')).not.toHaveProperty('photos');
    expect(await (await unzip(r.bytes)).read('manifest.json')).not.toHaveProperty('photos');
  });

  it('onProgress: verifications, one line per verification, ranges, one line per photo, then "Compressing…"', async () => {
    await seedStandard();
    const steps: string[] = [];
    await buildTemplateVerificationsBackup((s) => steps.push(s));
    expect(steps).toEqual([
      'Reading templateVerifications…',
      'Reading entries and CP confirmations (1 / 2)…',
      'Reading entries and CP confirmations (2 / 2)…',
      'Reading templateVerificationRanges…',
      'Downloading photo 1 / 4…',
      'Downloading photo 2 / 4…',
      'Downloading photo 3 / 4…',
      'Downloading photo 4 / 4…',
      'Compressing…',
    ]);
  });
});
