/**
 * Phase 86A — Customers & Instruments, Users & Roles and Service Requests backup ZIPs
 * (backupExportService.buildCustomersBackup / buildUsersRolesBackup / buildServiceRequestsBackup).
 * Owner rulings V194-V199:
 * - every document of each collection (inactive customers and portalCode included, nothing masked);
 * - Customers & Instruments: every file a customerInstruments photo (any kind, hidden included) or a
 *   customerInstrumentLogs attachment names, at files/<stored path>, STORE, one getBytes per distinct path;
 *   a file that cannot be downloaded is left out and listed, and the ZIP continues;
 * - Users & Roles / Service Requests: no Storage read, no subcollection read;
 * - no Firestore write.
 *
 * `firebase/firestore` is the in-memory fake (fakeFirestore.ts) as in phase85bVerificationBackup.test.ts,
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
  CUSTOMER_BACKUP_COLLECTIONS,
  USERS_ROLES_BACKUP_COLLECTIONS,
  SERVICE_REQUEST_BACKUP_COLLECTIONS,
  buildCustomersBackup,
  buildUsersRolesBackup,
  buildServiceRequestsBackup,
  downloadCustomersBackup,
  downloadUsersRolesBackup,
  downloadServiceRequestsBackup,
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

async function unzip(bytes: Uint8Array): Promise<JSZip> {
  return JSZip.loadAsync(bytes);
}

async function readJson(zip: JSZip, name: string): Promise<any> {
  const file = zip.file(name);
  expect(file, `${name} in ZIP`).not.toBeNull();
  return JSON.parse(await file!.async('string'));
}

function photo(path: string, extra: Record<string, unknown> = {}) {
  return { storagePath: path, url: `https://example.test/${path}`, uploadedAt: '2026-11-01T00:00:00.000Z', uploadedBy: 'u1', ...extra };
}

function attachment(path: string, name: string) {
  return {
    name,
    path,
    url: `https://example.test/${path}`,
    contentType: 'application/pdf',
    size: 300,
    uploadedAt: '2026-11-02T00:00:00.000Z',
    uploadedBy: 'u1',
  };
}

const P1 = 'customerInstruments/ci1/photos/instrument_1000.jpg';
const P2 = 'customerInstruments/ci1/photos/instrument_2000.jpg';
const P3 = 'customerInstruments/ci1/photos/nameplate_3000.jpg';
const A1 = 'customerInstrumentLogs/log1/4000_report.pdf';
const A2 = 'customerInstrumentLogs/log1/5000_photo_1.jpg';

/** Two customers (one inactive), one instrument with 3 photos (one hidden), one log with 2 attachments. */
function seedCustomers() {
  seed('customers/c1', { customerCode: 'CM-1', name: 'Active Co', isActive: true, portalCode: 'PC-111111' });
  seed('customers/c2', { customerCode: 'CM-2', name: 'Old Co', isActive: false, portalCode: 'PC-222222' });
  seed('customerInstruments/ci1', {
    customerCode: 'CM-1',
    serialNumber: 'SN1',
    photos: {
      instrument: [photo(P1, { hidden: true }), photo(P2)],
      nameplate: [photo(P3)],
    },
  });
  seed('customerInstrumentLogs/log1', {
    instrumentId: 'ci1',
    customerCode: 'CM-1',
    attachments: [attachment(A1, 'report.pdf'), attachment(A2, 'photo (1).jpg')],
  });
}

beforeEach(() => {
  store.clear();
  storageFiles.clear();
  collectionNames.length = 0;
  vi.clearAllMocks();
});

describe('Phase 86A — Customers & Instruments ZIP', () => {
  it('a: manifest + three JSON files with the right counts; inactive customer and portalCode kept', async () => {
    seedCustomers();
    for (const p of [P1, P2, P3, A1, A2]) putFile(p);

    const build = await buildCustomersBackup();
    const zip = await unzip(build.bytes);

    const manifest = await readJson(zip, 'manifest.json');
    expect(manifest.kind).toBe('customers');
    expect(manifest.appVersion).toBe('LIMS');
    expect(typeof manifest.exportedAt).toBe('string');
    expect(manifest.collections).toEqual({ customers: 2, customerInstruments: 1, customerInstrumentLogs: 1 });
    expect(Object.keys(manifest.collections)).toEqual([...CUSTOMER_BACKUP_COLLECTIONS]);

    const customers = await readJson(zip, 'customers.json');
    expect(customers.collection).toBe('customers');
    expect(customers.count).toBe(2);
    const old = customers.documents.find((d: any) => d._docId === 'c2');
    expect(old).toMatchObject({ isActive: false, portalCode: 'PC-222222' });
    expect(customers.documents.find((d: any) => d._docId === 'c1').portalCode).toBe('PC-111111');

    expect((await readJson(zip, 'customerInstruments.json')).count).toBe(1);
    expect((await readJson(zip, 'customerInstrumentLogs.json')).count).toBe(1);

    // Only the three collections were read (no subcollection).
    expect([...new Set(collectionNames)]).toEqual([...CUSTOMER_BACKUP_COLLECTIONS]);
  });

  it('b: 5 files at files/<path>, bytes as getBytes returned, STORE; manifest.files named 5 written 5', async () => {
    seedCustomers();
    const expected = new Map<string, Uint8Array>();
    for (const p of [P1, P2, P3, A1, A2]) expected.set(p, putFile(p));

    const build = await buildCustomersBackup();
    const zip = await unzip(build.bytes);

    const fileEntries = Object.keys(zip.files).filter((n) => n.startsWith('files/') && !zip.files[n].dir).sort();
    expect(fileEntries).toEqual([P1, P2, P3, A1, A2].map((p) => `files/${p}`).sort());
    for (const [p, bytes] of expected) {
      const got = await zip.file(`files/${p}`)!.async('uint8array');
      expect(Array.from(got)).toEqual(Array.from(bytes));
      // STORE: compressed size equals the original size.
      const raw = (zip.files[`files/${p}`] as unknown as { _data: { compressedSize: number; uncompressedSize: number } })._data;
      expect(raw.compressedSize).toBe(raw.uncompressedSize);
    }

    expect(build.manifest.files).toEqual({ named: 5, written: 5, failed: [] });
    expect((await readJson(zip, 'manifest.json')).files).toEqual({ named: 5, written: 5, failed: [] });
    expect(storageMock.getBytes).toHaveBeenCalledTimes(5);
  });

  it('c: a path named twice is downloaded once and counted once', async () => {
    seedCustomers();
    // The log names P3 again (the same Storage path as the instrument nameplate photo).
    seed('customerInstrumentLogs/log2', { instrumentId: 'ci1', attachments: [attachment(P3, 'nameplate.jpg')] });
    for (const p of [P1, P2, P3, A1, A2]) putFile(p);

    const build = await buildCustomersBackup();
    const calledPaths = vi.mocked(storageMock.getBytes).mock.calls.map((c) => (c[0] as unknown as { path: string }).path);
    expect(calledPaths.filter((p) => p === P3)).toHaveLength(1);
    expect(storageMock.getBytes).toHaveBeenCalledTimes(5);
    expect(build.manifest.files).toEqual({ named: 5, written: 5, failed: [] });
  });

  it('d: a file getBytes rejects is absent and listed; other files and all JSON are written', async () => {
    seedCustomers();
    for (const p of [P1, P2, P3, A2]) putFile(p); // A1 is not in Storage

    const build = await buildCustomersBackup();
    const zip = await unzip(build.bytes);

    expect(zip.file(`files/${A1}`)).toBeNull();
    for (const p of [P1, P2, P3, A2]) expect(zip.file(`files/${p}`)).not.toBeNull();
    for (const name of ['manifest.json', 'customers.json', 'customerInstruments.json', 'customerInstrumentLogs.json']) {
      expect(zip.file(name)).not.toBeNull();
    }
    expect(build.manifest.files).toEqual({
      named: 5,
      written: 4,
      failed: [{ collection: 'customerInstrumentLogs', docId: 'log1', path: A1, error: 'storage/object-not-found' }],
    });
  });

  it('e: no photos / no attachments / malformed elements add no file and no failure', async () => {
    seed('customers/c1', { customerCode: 'CM-1' });
    seed('customerInstruments/ci0', { customerCode: 'CM-1' }); // no photos
    seed('customerInstruments/ci1', {
      photos: {
        instrument: [null, 'just-a-string', { url: 'x' }, { storagePath: 42 }, ['nested']],
        nameplate: 'not-a-list',
        other: { storagePath: 'not/in/a/list.jpg' },
      },
    });
    seed('customerInstruments/ci2', { photos: ['customerInstruments/ci2/photos/x.jpg'] }); // photos not an object of lists
    seed('customerInstrumentLogs/log0', { instrumentId: 'ci0' }); // no attachments
    seed('customerInstrumentLogs/log1', { attachments: [null, { name: 'a.pdf' }, { path: 7 }, 'path-string'] });
    seed('customerInstrumentLogs/log2', { attachments: { path: 'customerInstrumentLogs/log2/x.pdf' } }); // not a list

    const build = await buildCustomersBackup();
    const zip = await unzip(build.bytes);

    expect(storageMock.getBytes).not.toHaveBeenCalled();
    expect(build.manifest.files).toEqual({ named: 0, written: 0, failed: [] });
    expect(Object.keys(zip.files).some((n) => n.startsWith('files/'))).toBe(false);
    expect(build.manifest.collections).toEqual({ customers: 1, customerInstruments: 3, customerInstrumentLogs: 3 });
  });
});

describe('Phase 86A — Users & Roles and Service Requests ZIPs', () => {
  it('f: Users & Roles has users.json and roles.json only; no notifications; no Storage read', async () => {
    seed('users/u1', { email: 'a@example.test', role: 'admin' });
    seed('users/u2', { email: 'b@example.test', role: 'staff' });
    seed('users/u1/notifications/n1', { text: 'hello' });
    seed('users/u1/preferences/p1', { theme: 'dark' });
    seed('roles/admin', { name: 'admin', permissions: ['all'] });
    seed('customers/c1', { customerCode: 'CM-1' });

    const build = await buildUsersRolesBackup();
    const zip = await unzip(build.bytes);

    expect(Object.keys(zip.files).sort()).toEqual(['manifest.json', 'roles.json', 'users.json']);
    const users = await readJson(zip, 'users.json');
    expect(users.count).toBe(2);
    expect(users.documents.map((d: any) => d._docId)).toEqual(['u1', 'u2']);
    expect(JSON.stringify(users)).not.toContain('hello');
    expect((await readJson(zip, 'roles.json')).count).toBe(1);
    expect(build.manifest.collections).toEqual({ users: 2, roles: 1 });
    expect([...new Set(collectionNames)]).toEqual([...USERS_ROLES_BACKUP_COLLECTIONS]);
    expect(storageMock.getBytes).not.toHaveBeenCalled();
    expect(build.manifest.files).toBeUndefined();
  });

  it('f: Service Requests has serviceRequests.json only; no Storage read', async () => {
    seed('serviceRequests/r1', { status: 'new', attachments: [attachment('serviceRequests/r1/a.pdf', 'a.pdf')] });
    seed('serviceRequests/r2', { status: 'done' });
    seed('jobs/j1/serviceRequests/x1', { status: 'nested' });

    const build = await buildServiceRequestsBackup();
    const zip = await unzip(build.bytes);

    expect(Object.keys(zip.files).sort()).toEqual(['manifest.json', 'serviceRequests.json']);
    expect((await readJson(zip, 'serviceRequests.json')).count).toBe(2);
    expect(build.manifest.collections).toEqual({ serviceRequests: 2 });
    expect([...new Set(collectionNames)]).toEqual([...SERVICE_REQUEST_BACKUP_COLLECTIONS]);
    expect(storageMock.getBytes).not.toHaveBeenCalled();
    expect(build.manifest.files).toBeUndefined();
  });

  it('g: kinds and download file names', async () => {
    expect((await buildCustomersBackup()).manifest.kind).toBe('customers');
    expect((await buildUsersRolesBackup()).manifest.kind).toBe('usersRoles');
    expect((await buildServiceRequestsBackup()).manifest.kind).toBe('serviceRequests');

    const c = await downloadCustomersBackup();
    const u = await downloadUsersRolesBackup();
    const s = await downloadServiceRequestsBackup();
    expect(c.fileName).toMatch(/^LIMS_CustomersInstruments_.+\.zip$/);
    expect(u.fileName).toMatch(/^LIMS_UsersRoles_.+\.zip$/);
    expect(s.fileName).toMatch(/^LIMS_ServiceRequests_.+\.zip$/);
    expect(c.manifest.kind).toBe('customers');
    expect(u.manifest.kind).toBe('usersRoles');
    expect(s.manifest.kind).toBe('serviceRequests');

    const names = vi.mocked(driveMock.triggerDownload).mock.calls.map((call) => call[1]);
    expect(names).toEqual([c.fileName, u.fileName, s.fileName]);
  });

  it('h: no Firestore write by any of the three builders', async () => {
    seedCustomers();
    for (const p of [P1, P2, P3, A1, A2]) putFile(p);
    seed('users/u1', { role: 'admin' });
    seed('roles/admin', { name: 'admin' });
    seed('serviceRequests/r1', { status: 'new' });

    await buildCustomersBackup();
    await buildUsersRolesBackup();
    await buildServiceRequestsBackup();

    expect(firestoreMock.setDoc).not.toHaveBeenCalled();
    expect(firestoreMock.addDoc).not.toHaveBeenCalled();
    expect(firestoreMock.updateDoc).not.toHaveBeenCalled();
    expect(firestoreMock.deleteDoc).not.toHaveBeenCalled();
    expect(firestoreMock.runTransaction).not.toHaveBeenCalled();
    expect('writeBatch' in firestoreMock).toBe(false);
  });
});
