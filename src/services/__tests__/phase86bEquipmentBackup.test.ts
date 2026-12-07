/**
 * Phase 86B — Equipment Control backup ZIP (backupExportService.buildEquipmentControlBackup).
 * Owner rulings V194-V201:
 * - every equipmentControl document whatever its status (pending and retired included);
 * - the five subcollections of each equipment, read by direct path (no collectionGroup), each child
 *   carrying _equipmentId and _docId, sorted by _equipmentId then _docId;
 * - every calPlanDocuments document;
 * - the Storage file each equipment document / plan document names by a non-empty string storagePath,
 *   at files/<stored path>, STORE, one getBytes per distinct path; a file that cannot be downloaded is left
 *   out and listed in failed; a document with no file path is not downloaded and is listed in noPath (V200);
 * - no Firestore write.
 *
 * `firebase/firestore` is the in-memory fake (fakeFirestore.ts) as in phase86aBackupExport.test.ts,
 * with the write functions wrapped in spies; `firebase/storage` is a Map<path, bytes>.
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
  return {
    ...fake,
    collection,
    getFirestore: () => fake.db,
    setDoc: vi.fn(fake.setDoc),
    addDoc: vi.fn(fake.addDoc),
    updateDoc: vi.fn(fake.updateDoc),
    deleteDoc: vi.fn(fake.deleteDoc),
    runTransaction: vi.fn(fake.runTransaction),
  };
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

vi.mock('../driveBackupService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../driveBackupService')>();
  return { ...actual, triggerDownload: vi.fn() };
});

import * as firestoreMock from 'firebase/firestore';
import * as storageMock from 'firebase/storage';
import * as driveMock from '../driveBackupService';
import {
  EQUIPMENT_CONTROL_SUBCOLLECTIONS,
  EQUIPMENT_BACKUP_FILES,
  buildEquipmentControlBackup,
  downloadEquipmentControlBackup,
} from '../backupExportService';

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, any>; version: number }> }).store;

function seed(path: string, data: Record<string, unknown>) {
  store.set(path, { data, version: 0 });
}

function fileBytes(label: string): Uint8Array {
  // 300 bytes so DEFLATE would shrink it: proves STORE was used.
  const text = `${label}|`.repeat(300).slice(0, 300);
  return new TextEncoder().encode(text);
}

function putFile(path: string): Uint8Array {
  const bytes = fileBytes(path);
  storageFiles.set(path, bytes);
  return bytes;
}

async function readJson(zip: JSZip, name: string): Promise<any> {
  const file = zip.file(name);
  expect(file, `${name} in ZIP`).not.toBeNull();
  return JSON.parse(await file!.async('string'));
}

function equipment(id: string, status: string) {
  return { id, name: `Equipment ${id}`, status };
}

function equipmentDocument(equipmentId: string, name: string, storagePath?: unknown) {
  return {
    equipmentId,
    docType: 'certificate',
    name,
    size: 300,
    type: 'application/pdf',
    url: `https://example.test/${equipmentId}/${name}`,
    ...(storagePath === undefined ? {} : { storagePath }),
    uploadedBy: 'u1',
  };
}

function planDocument(name: string, storagePath?: unknown) {
  return {
    docType: 'cal_plan',
    name,
    size: 300,
    type: 'application/pdf',
    url: `https://example.test/plan/${name}`,
    ...(storagePath === undefined ? {} : { storagePath }),
    uploadedBy: 'u1',
  };
}

const getBytesMock = () => vi.mocked(storageMock.getBytes);

beforeEach(() => {
  store.clear();
  storageFiles.clear();
  collectionNames.length = 0;
  vi.clearAllMocks();
});

describe('Phase 86B — Equipment Control backup', () => {
  it('a. ZIP has manifest.json and the seven JSON files with the right counts; every status is backed up', async () => {
    seed('equipmentControl/CAL-AAA-001', equipment('CAL-AAA-001', 'active'));
    seed('equipmentControl/CAL-AAA-002', equipment('CAL-AAA-002', 'pending'));
    seed('equipmentControl/CAL-AAA-003', equipment('CAL-AAA-003', 'retired'));
    seed('equipmentControl/CAL-AAA-001/usageLogs/u1', { note: 'used' });
    seed('equipmentControl/CAL-AAA-001/usageLogs/u2', { note: 'used again' });
    seed('equipmentControl/CAL-AAA-002/calibrationEvents/c1', { result: 'pass' });
    seed('equipmentControl/CAL-AAA-003/conversionEquations/q1', { a: 1 });
    seed('equipmentControl/CAL-AAA-003/constants/k1', { value: 2 });
    seed('calPlanDocuments/p1', planDocument('plan.pdf', 'equipmentControl/_common/cal_plan/2026-11-01_plan.pdf'));
    putFile('equipmentControl/_common/cal_plan/2026-11-01_plan.pdf');

    const build = await buildEquipmentControlBackup();
    const zip = await JSZip.loadAsync(build.bytes);

    const jsonNames = Object.keys(zip.files).filter((n) => n.endsWith('.json')).sort();
    expect(jsonNames).toEqual(['manifest.json', ...EQUIPMENT_BACKUP_FILES.map((s) => `${s}.json`)].sort());

    const expected: Record<string, number> = {
      equipmentControl: 3,
      'equipmentControl.usageLogs': 2,
      'equipmentControl.calibrationEvents': 1,
      'equipmentControl.documents': 0,
      'equipmentControl.conversionEquations': 1,
      'equipmentControl.constants': 1,
      calPlanDocuments: 1,
    };
    for (const stem of EQUIPMENT_BACKUP_FILES) {
      const json = await readJson(zip, `${stem}.json`);
      expect(json.collection).toBe(stem);
      expect(json.count, stem).toBe(expected[stem]);
      expect(json.documents).toHaveLength(expected[stem]);
    }

    const manifest = await readJson(zip, 'manifest.json');
    expect(manifest.collections).toEqual(expected);
    expect(Object.keys(manifest.collections)).toEqual([...EQUIPMENT_BACKUP_FILES]);

    const equipmentJson = await readJson(zip, 'equipmentControl.json');
    expect(equipmentJson.documents.map((d: any) => [d._docId, d.status])).toEqual([
      ['CAL-AAA-001', 'active'],
      ['CAL-AAA-002', 'pending'],
      ['CAL-AAA-003', 'retired'],
    ]);
  });

  it('b. children carry the right _equipmentId and _docId, are not mixed between equipment, and are ordered', async () => {
    seed('equipmentControl/EQ-B', equipment('EQ-B', 'active'));
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));
    for (const sub of EQUIPMENT_CONTROL_SUBCOLLECTIONS) {
      // Seeded out of order on purpose.
      seed(`equipmentControl/EQ-B/${sub}/z2`, { owner: 'B', sub });
      seed(`equipmentControl/EQ-B/${sub}/a1`, { owner: 'B', sub });
      seed(`equipmentControl/EQ-A/${sub}/m1`, { owner: 'A', sub });
    }

    const build = await buildEquipmentControlBackup();
    const zip = await JSZip.loadAsync(build.bytes);

    for (const sub of EQUIPMENT_CONTROL_SUBCOLLECTIONS) {
      const json = await readJson(zip, `equipmentControl.${sub}.json`);
      expect(json.count, sub).toBe(3);
      expect(json.documents.map((d: any) => [d._equipmentId, d._docId]), sub).toEqual([
        ['EQ-A', 'm1'],
        ['EQ-B', 'a1'],
        ['EQ-B', 'z2'],
      ]);
      for (const d of json.documents) {
        expect(d.sub, sub).toBe(sub);
        // A child of B is never listed under A, and the reverse.
        expect(d.owner, `${sub} ${d._docId}`).toBe(d._equipmentId === 'EQ-A' ? 'A' : 'B');
      }
    }
  });

  it('c. files named by storagePath are written at files/<path> with the same bytes, STORE', async () => {
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));
    seed('equipmentControl/EQ-B', equipment('EQ-B', 'active'));
    const pathA = 'equipmentControl/EQ-A/certificate/2026-11-01_certA.pdf';
    const pathB = 'equipmentControl/EQ-B/spec_sheet/2026-11-02_specB.pdf';
    const pathP = 'equipmentControl/_common/cal_plan/2026-11-03_plan.pdf';
    seed('equipmentControl/EQ-A/documents/d1', equipmentDocument('EQ-A', 'certA.pdf', pathA));
    seed('equipmentControl/EQ-B/documents/d2', equipmentDocument('EQ-B', 'specB.pdf', pathB));
    seed('calPlanDocuments/p1', planDocument('plan.pdf', pathP));
    const bytes = { [pathA]: putFile(pathA), [pathB]: putFile(pathB), [pathP]: putFile(pathP) };

    const build = await buildEquipmentControlBackup();
    const zip = await JSZip.loadAsync(build.bytes);

    const fileNames = Object.keys(zip.files).filter((n) => n.startsWith('files/') && !zip.files[n].dir).sort();
    expect(fileNames).toEqual([`files/${pathA}`, `files/${pathB}`, `files/${pathP}`].sort());
    for (const path of [pathA, pathB, pathP]) {
      const content = await zip.file(`files/${path}`)!.async('uint8array');
      expect(Array.from(content), path).toEqual(Array.from(bytes[path]));
      const data = (zip.files[`files/${path}`] as unknown as { _data: { compressedSize: number; uncompressedSize: number } })._data;
      expect(data.compressedSize, path).toBe(data.uncompressedSize);
    }

    expect(build.manifest.files).toEqual({ named: 3, written: 3, failed: [], noPath: [] });
    expect(getBytesMock()).toHaveBeenCalledTimes(3);
  });

  it('d. a path named twice is downloaded once and counted once', async () => {
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));
    seed('equipmentControl/EQ-B', equipment('EQ-B', 'active'));
    const shared = 'equipmentControl/EQ-A/certificate/2026-11-01_shared.pdf';
    seed('equipmentControl/EQ-A/documents/d1', equipmentDocument('EQ-A', 'shared.pdf', shared));
    seed('equipmentControl/EQ-B/documents/d2', equipmentDocument('EQ-B', 'shared copy.pdf', shared));
    seed('calPlanDocuments/p1', planDocument('shared again.pdf', shared));
    putFile(shared);

    const build = await buildEquipmentControlBackup();
    const zip = await JSZip.loadAsync(build.bytes);

    expect(getBytesMock()).toHaveBeenCalledTimes(1);
    expect(build.manifest.files).toEqual({ named: 1, written: 1, failed: [], noPath: [] });
    expect(zip.file(`files/${shared}`)).not.toBeNull();
    // Every naming document is still in its JSON file.
    expect((await readJson(zip, 'equipmentControl.documents.json')).count).toBe(2);
    expect((await readJson(zip, 'calPlanDocuments.json')).count).toBe(1);
  });

  it('e. a file that cannot be downloaded is left out and listed; the rest of the ZIP is written', async () => {
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));
    const good = 'equipmentControl/EQ-A/certificate/2026-11-01_good.pdf';
    const missing = 'equipmentControl/EQ-A/certificate/2026-11-01_missing.pdf';
    const plan = 'equipmentControl/_common/cal_plan/2026-11-03_plan.pdf';
    seed('equipmentControl/EQ-A/documents/d1', equipmentDocument('EQ-A', 'good.pdf', good));
    seed('equipmentControl/EQ-A/documents/d2', equipmentDocument('EQ-A', 'missing.pdf', missing));
    seed('equipmentControl/EQ-A/usageLogs/u1', { note: 'used' });
    seed('calPlanDocuments/p1', planDocument('plan.pdf', plan));
    putFile(good);
    putFile(plan);

    const build = await buildEquipmentControlBackup();
    const zip = await JSZip.loadAsync(build.bytes);

    expect(zip.file(`files/${missing}`)).toBeNull();
    expect(zip.file(`files/${good}`)).not.toBeNull();
    expect(zip.file(`files/${plan}`)).not.toBeNull();
    expect(build.manifest.files!.named).toBe(3);
    expect(build.manifest.files!.written).toBe(2);
    expect(build.manifest.files!.failed).toEqual([
      { collection: 'equipmentControl.documents', docId: 'EQ-A/d2', path: missing, error: 'storage/object-not-found' },
    ]);
    for (const stem of EQUIPMENT_BACKUP_FILES) {
      expect(zip.file(`${stem}.json`), stem).not.toBeNull();
    }
    expect(zip.file('manifest.json')).not.toBeNull();
    expect((await readJson(zip, 'equipmentControl.usageLogs.json')).count).toBe(1);
  });

  it('f. documents with storagePath absent, empty or not a string are not downloaded and are listed in noPath', async () => {
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));
    const good = 'equipmentControl/EQ-A/certificate/2026-11-01_good.pdf';
    seed('equipmentControl/EQ-A/documents/d1', equipmentDocument('EQ-A', 'good.pdf', good));
    seed('equipmentControl/EQ-A/documents/d2', equipmentDocument('EQ-A', 'old.pdf')); // absent
    seed('equipmentControl/EQ-A/documents/d3', equipmentDocument('EQ-A', 'empty.pdf', '')); // ''
    seed('calPlanDocuments/p1', planDocument('number.pdf', 42)); // not a string
    putFile(good);

    const build = await buildEquipmentControlBackup();
    const zip = await JSZip.loadAsync(build.bytes);

    expect(getBytesMock()).toHaveBeenCalledTimes(1);
    expect(getBytesMock().mock.calls.map((c) => (c[0] as unknown as { path: string }).path)).toEqual([good]);
    // No path is derived from url.
    for (const call of vi.mocked(storageMock.ref).mock.calls) {
      expect(String(call[1])).not.toMatch(/^https?:/);
    }
    expect(build.manifest.files!.named).toBe(1);
    expect(build.manifest.files!.written).toBe(1);
    expect(build.manifest.files!.failed).toEqual([]);
    expect(build.manifest.files!.noPath).toEqual([
      { collection: 'equipmentControl.documents', docId: 'EQ-A/d2', name: 'old.pdf' },
      { collection: 'equipmentControl.documents', docId: 'EQ-A/d3', name: 'empty.pdf' },
      { collection: 'calPlanDocuments', docId: 'p1', name: 'number.pdf' },
    ]);
    const documentsJson = await readJson(zip, 'equipmentControl.documents.json');
    expect(documentsJson.documents.map((d: any) => d._docId)).toEqual(['d1', 'd2', 'd3']);
    const planJson = await readJson(zip, 'calPlanDocuments.json');
    expect(planJson.documents.map((d: any) => [d._docId, d.storagePath])).toEqual([['p1', 42]]);
    const fileNames = Object.keys(zip.files).filter((n) => n.startsWith('files/') && !zip.files[n].dir);
    expect(fileNames).toEqual([`files/${good}`]);
  });

  it('g. reads exactly equipmentControl, each subcollection by direct path, and calPlanDocuments; no write', async () => {
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));
    seed('equipmentControl/EQ-B', equipment('EQ-B', 'retired'));
    seed('equipment/OLD-1', { name: 'old equipment collection' });

    await buildEquipmentControlBackup();

    const expected = [
      'equipmentControl',
      ...['EQ-A', 'EQ-B'].flatMap((id) => EQUIPMENT_CONTROL_SUBCOLLECTIONS.map((sub) => `equipmentControl/${id}/${sub}`)),
      'calPlanDocuments',
    ];
    expect([...collectionNames].sort()).toEqual([...expected].sort());
    expect(collectionNames).toHaveLength(expected.length);
    expect(collectionNames).not.toContain('equipment');

    expect(firestoreMock.setDoc).not.toHaveBeenCalled();
    expect(firestoreMock.addDoc).not.toHaveBeenCalled();
    expect(firestoreMock.updateDoc).not.toHaveBeenCalled();
    expect(firestoreMock.deleteDoc).not.toHaveBeenCalled();
    expect(firestoreMock.runTransaction).not.toHaveBeenCalled();
  });

  it('h. kind is equipmentControl and the download uses the LIMS_EquipmentControl_ prefix', async () => {
    seed('equipmentControl/EQ-A', equipment('EQ-A', 'active'));

    const build = await buildEquipmentControlBackup();
    expect(build.manifest.kind).toBe('equipmentControl');
    expect(build.manifest.appVersion).toBe('LIMS');
    expect(typeof build.manifest.exportedAt).toBe('string');

    const steps: string[] = [];
    const result = await downloadEquipmentControlBackup((s) => steps.push(s));
    expect(result.fileName).toMatch(/^LIMS_EquipmentControl_.+\.zip$/);
    expect(result.manifest.kind).toBe('equipmentControl');
    expect(driveMock.triggerDownload).toHaveBeenCalledTimes(1);
    const [blob, name] = vi.mocked(driveMock.triggerDownload).mock.calls[0];
    expect(name).toBe(result.fileName);
    expect((blob as Blob).type).toBe('application/zip');
    expect(steps).toContain('Reading equipment 1 / 1…');
  });
});
