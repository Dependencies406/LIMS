/**
 * phase80i2bEvidenceCleanup.test.ts
 *
 * Phase 80I2B Task 1b - the gate: classifyEvidenceFiles never puts a photo an
 * entry names in `remove`, and every photo it puts in `remove` is one
 * storage.rules (:136-142, the draft case :138-141) lets anyone signed in delete.
 *
 *   i.   a named photo is never removed, whatever its age;
 *   ii.  the 8 combinations of entry state x age, and the unrecognised paths;
 *   iii. 500 seeded random files: each `remove` file satisfies the rule's delete
 *        condition recomputed by hand, each `named` file does not.
 * Task 4b - templateVerificationService.deleteUnnamedEvidence, on this file's own
 * Firestore and Storage fakes (FAKE below; fakeStorage.ts is not used).
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RECENT_EVIDENCE_MS,
  classifyEvidenceFiles,
  type EvidenceEntryState,
  type EvidenceFile,
} from '../templateVerification/evidenceCleanup';

// -- This file's fakes (Task 4b) ----------------------------------------------------------------

const FAKE = vi.hoisted(() => {
  const docs = new Map<string, Record<string, unknown>>();
  /** Storage: path -> timeCreated (ISO). */
  const files = new Map<string, string>();
  const failDelete = new Set<string>();
  const calls = { listAll: 0, getMetadata: 0, deleteObject: [] as string[] };
  /** Called before each delete (a test may write an entry "meanwhile"). */
  const hooks = { beforeDelete: (_path: string) => {}, beforeGetDoc: (_path: string) => {} };
  const notUsed = (name: string) => () => {
    throw new Error(`${name} is not used by deleteUnnamedEvidence`);
  };
  return { docs, files, failDelete, calls, hooks, notUsed };
});

vi.mock('../firebase', () => ({
  db: { fake: 'db' },
  storage: { fake: 'storage' },
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  getDoc: async (ref: { path: string }) => {
    FAKE.hooks.beforeGetDoc(ref.path);
    const data = FAKE.docs.get(ref.path);
    return { exists: () => data !== undefined, data: () => data };
  },
  storageRef: (_storage: unknown, path: string) => ({ fullPath: path }),
  deleteObject: async (ref: { fullPath: string }) => {
    FAKE.hooks.beforeDelete(ref.fullPath);
    FAKE.calls.deleteObject.push(ref.fullPath);
    if (FAKE.failDelete.has(ref.fullPath)) throw new Error('storage/unauthorized');
    FAKE.files.delete(ref.fullPath);
  },
  collection: FAKE.notUsed('collection'),
  getDocs: FAKE.notUsed('getDocs'),
  setDoc: FAKE.notUsed('setDoc'),
  updateDoc: FAKE.notUsed('updateDoc'),
  deleteDoc: FAKE.notUsed('deleteDoc'),
  query: FAKE.notUsed('query'),
  orderBy: FAKE.notUsed('orderBy'),
  where: FAKE.notUsed('where'),
  onSnapshot: FAKE.notUsed('onSnapshot'),
  runTransaction: FAKE.notUsed('runTransaction'),
  serverTimestamp: FAKE.notUsed('serverTimestamp'),
  Timestamp: { now: FAKE.notUsed('Timestamp.now') },
  uploadBytesResumable: FAKE.notUsed('uploadBytesResumable'),
}));

vi.mock('firebase/storage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('firebase/storage')>()),
  listAll: async (ref: { fullPath: string }) => {
    FAKE.calls.listAll += 1;
    const prefix = `${ref.fullPath}/`;
    const items: Array<{ fullPath: string }> = [];
    const folders = new Set<string>();
    for (const path of FAKE.files.keys()) {
      if (!path.startsWith(prefix)) continue;
      const rest = path.slice(prefix.length);
      const slash = rest.indexOf('/');
      if (slash < 0) items.push({ fullPath: path });
      else folders.add(`${prefix}${rest.slice(0, slash)}`);
    }
    return { items, prefixes: [...folders].map((fullPath) => ({ fullPath })) };
  },
  getMetadata: async (ref: { fullPath: string }) => {
    FAKE.calls.getMetadata += 1;
    const timeCreated = FAKE.files.get(ref.fullPath);
    if (timeCreated === undefined) throw new Error('storage/object-not-found');
    return { fullPath: ref.fullPath, timeCreated };
  },
}));

import { templateVerificationService } from '../templateVerificationService';

const ID = 'tplForce_v2';
const NOW = new Date('2026-11-20T08:00:00.000Z');
const SHA_A = 'A'.repeat(64);
const SHA_B = 'B'.repeat(64);

const pathOf = (entryId: string, sha256: string, id = ID) => `templateVerifications/${id}/evidence/${entryId}/${sha256}`;
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const file = (path: string, ageMs: number): EvidenceFile => ({ path, timeCreated: ago(ageMs) });

/** The list a single file lands in. */
function listOf(files: EvidenceFile[], entries: Map<string, EvidenceEntryState>): string {
  const result = classifyEvidenceFiles(ID, files, entries, NOW);
  const lists = (['remove', 'named', 'recent', 'unrecognised'] as const).filter((key) => result[key].length > 0);
  expect(lists).toHaveLength(1);
  return lists[0];
}

/**
 * storage.rules :136-141 for a signed-in, non-admin caller on a DRAFT record (the record exists, status 'draft'):
 *   !exists(entry) || entry.evidence == null || entry.evidence.sha256 != sha256
 * Recomputed here by hand, independently of the module.
 */
function ruleAllowsDelete(path: string, entries: Map<string, EvidenceEntryState>): boolean {
  const parts = path.split('/');
  const entryId = parts[3];
  const sha256 = parts[4];
  const entry = entries.get(entryId) ?? null;
  if (entry === null) return true;
  if (entry.evidence === null) return true;
  return entry.evidence.sha256 !== sha256;
}

describe('80I2B 1b i - a photo its entry names is never removed', () => {
  it.each([
    ['0 s', 0],
    ['9 min 59 s', 9 * 60_000 + 59_000],
    ['10 min', 10 * 60_000],
    ['1 day', 24 * 3_600_000],
  ])('age %s: named', (_label, age) => {
    const entries = new Map<string, EvidenceEntryState>([['s1_1', { evidence: { sha256: SHA_A } }]]);
    const result = classifyEvidenceFiles(ID, [file(pathOf('s1_1', SHA_A), age)], entries, NOW);
    expect(result).toEqual({ remove: [], named: [pathOf('s1_1', SHA_A)], recent: [], unrecognised: [] });
  });
});

describe('80I2B 1b ii - every entry state x age, and the unrecognised paths', () => {
  const states: Array<[string, EvidenceEntryState]> = [
    ['entry missing', null],
    ['evidence null', { evidence: null }],
    ['other sha256', { evidence: { sha256: SHA_B } }],
    ['same sha256', { evidence: { sha256: SHA_A } }],
  ];
  const ages: Array<[string, number]> = [
    ['< 10 min', RECENT_EVIDENCE_MS - 1],
    ['>= 10 min', RECENT_EVIDENCE_MS],
  ];
  const expected: Record<string, Record<string, string>> = {
    'entry missing': { '< 10 min': 'recent', '>= 10 min': 'remove' },
    'evidence null': { '< 10 min': 'recent', '>= 10 min': 'remove' },
    'other sha256': { '< 10 min': 'recent', '>= 10 min': 'remove' },
    'same sha256': { '< 10 min': 'named', '>= 10 min': 'named' },
  };
  for (const [stateName, state] of states) {
    for (const [ageName, age] of ages) {
      it(`${stateName}, ${ageName}: ${expected[stateName][ageName]}`, () => {
        const entries = new Map<string, EvidenceEntryState>([['s3_2', state]]);
        expect(listOf([file(pathOf('s3_2', SHA_A), age)], entries)).toBe(expected[stateName][ageName]);
      });
    }
  }

  it.each([
    ['a file of another record id', pathOf('s1_1', SHA_A, 'tplForce_v3')],
    ['a file directly under evidence/', `templateVerifications/${ID}/evidence/${SHA_A}`],
    ['a lower-case sha256', pathOf('s1_1', 'a'.repeat(64))],
    ['an entryId s0_1', pathOf('s0_1', SHA_A)],
    ['an entryId not in entries', pathOf('s9_1', SHA_A)],
    ['a deeper path', `${pathOf('s1_1', SHA_A)}/x`],
  ])('%s: unrecognised (even when old)', (_label, path) => {
    const entries = new Map<string, EvidenceEntryState>([
      ['s1_1', null],
      ['s0_1', null],
    ]);
    expect(listOf([file(path, 24 * 3_600_000)], entries)).toBe('unrecognised');
  });

  it('an unreadable timeCreated is kept as recent, never removed', () => {
    const entries = new Map<string, EvidenceEntryState>([['s1_1', null]]);
    const result = classifyEvidenceFiles(ID, [{ path: pathOf('s1_1', SHA_A), timeCreated: new Date(Number.NaN) }], entries, NOW);
    expect(result.recent).toEqual([pathOf('s1_1', SHA_A)]);
  });

  it('sorts each list by path and does not change its inputs', () => {
    const files = [file(pathOf('s2_1', SHA_B), RECENT_EVIDENCE_MS), file(pathOf('s1_1', SHA_B), RECENT_EVIDENCE_MS)];
    const entries = new Map<string, EvidenceEntryState>([
      ['s1_1', null],
      ['s2_1', { evidence: null }],
    ]);
    const filesBefore = JSON.stringify(files);
    const entriesBefore = JSON.stringify([...entries]);
    const result = classifyEvidenceFiles(ID, files, entries, NOW);
    expect(result.remove).toEqual([pathOf('s1_1', SHA_B), pathOf('s2_1', SHA_B)]);
    expect(JSON.stringify(files)).toBe(filesBefore);
    expect(JSON.stringify([...entries])).toBe(entriesBefore);
  });
});

/** mulberry32: a small seeded generator, so the 500 cases are the same on every run. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('80I2B 1b iii - 500 seeded random files against the storage.rules delete condition', () => {
  it('every removed file may be deleted by the rule; no named file may', () => {
    const random = seeded(80_2_2);
    const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
    // A small pool of SHA-256 values, so files and entries often share one.
    const shas = ['0', '1', '2', '3', '4', '5'].map((c) => c.repeat(64));
    const entryIds = Array.from({ length: 20 }, (_, i) => `s${Math.floor(i / 4) + 1}_${(i % 4) + 1}`);
    const entries = new Map<string, EvidenceEntryState>();
    for (const entryId of entryIds) {
      const r = random();
      entries.set(entryId, r < 0.25 ? null : r < 0.45 ? { evidence: null } : { evidence: { sha256: pick(shas) } });
    }
    // Ages from 1 minute in the future (a server clock ahead) to 20 minutes old. A path may repeat: the
    // classifier judges each file on its own.
    const files: EvidenceFile[] = Array.from({ length: 500 }, () => ({
      path: pathOf(pick(entryIds), pick(shas)),
      timeCreated: ago(Math.floor(random() * 2 * RECENT_EVIDENCE_MS) - 60_000),
    }));
    const result = classifyEvidenceFiles(ID, files, entries, NOW);
    expect(result.remove.length + result.named.length + result.recent.length + result.unrecognised.length).toBe(500);
    for (const path of result.remove) expect(ruleAllowsDelete(path, entries), path).toBe(true);
    for (const path of result.named) expect(ruleAllowsDelete(path, entries), path).toBe(false);
    // Recent files: only unnamed ones (a named file is in `named` whatever its age).
    for (const path of result.recent) expect(ruleAllowsDelete(path, entries), path).toBe(true);
    expect(result.unrecognised).toEqual([]);
    expect(result.remove.length).toBeGreaterThan(0);
    expect(result.named.length).toBeGreaterThan(0);
    expect(result.recent.length).toBeGreaterThan(0);
    console.info(
      `80I2B 1b iii: 500 files -> remove ${result.remove.length}, named ${result.named.length}, recent ${result.recent.length}, unrecognised ${result.unrecognised.length}`,
    );
  });
});

// -- Task 4b - deleteUnnamedEvidence ------------------------------------------------------------

describe('80I2B 4b - deleteUnnamedEvidence (this file\'s Firestore and Storage fakes)', () => {
  const RID = 'tplForce_v2';
  const UID = 'prep1';
  const at = new Date('2026-11-19T03:00:00.000Z');
  const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
  const photo = (entryId: string, sha: string) => `templateVerifications/${RID}/evidence/${entryId}/${sha}`;

  function storeRecord(status: 'draft' | 'prepared' | 'approved'): void {
    FAKE.docs.set(`templateVerifications/${RID}`, {
      templateId: 'tplForce',
      templateName: 'Force',
      version: 2,
      correctionNo: 1,
      supersedes: null,
      correctionReason: null,
      status,
      snapshotJson: '{}',
      rangesJson: '{}',
      seed: 1,
      generatedReportJson: '{}',
      acceptanceCriterionJson: '{}',
      setsJson: '[]',
      setEdits: [],
      setsLockedAt: at,
      setsLockedBy: UID,
      planJson: '{"steps":[]}',
      sampleConfirmedAt: at,
      sampleConfirmedBy: UID,
      calculatorUsed: null,
      platformValidationReport: null,
      preparedSignature: null,
      approvedSignature: null,
      conclusionJson: null,
      createdAt: at,
      createdBy: UID,
      updatedAt: at,
      updatedBy: UID,
    });
  }

  function storeEntry(entryId: string, sha: string | null): void {
    const [stepNo, n] = entryId.slice(1).split('_').map(Number);
    FAKE.docs.set(`templateVerifications/${RID}/entries/${entryId}`, {
      stepNo,
      n,
      kind: n === 1 ? 'entry' : 'correction',
      valueText: '1',
      correctsEntryId: n === 1 ? null : `s${stepNo}_${n - 1}`,
      reason: n === 1 ? null : 'A reason.',
      enteredBy: UID,
      enteredAt: at,
      evidence:
        sha === null
          ? null
          : { path: photo(entryId, sha), fileName: `${entryId}.png`, contentType: 'image/png', bytes: 10, sha256: sha },
    });
  }

  beforeEach(() => {
    FAKE.docs.clear();
    FAKE.files.clear();
    FAKE.failDelete.clear();
    FAKE.calls.listAll = 0;
    FAKE.calls.getMetadata = 0;
    FAKE.calls.deleteObject = [];
    FAKE.hooks.beforeDelete = () => {};
    FAKE.hooks.beforeGetDoc = () => {};
  });

  it('keeps a named photo, deletes an unnamed old one, keeps a recent one; counts', async () => {
    storeRecord('draft');
    storeEntry('s1_1', SHA_A);
    FAKE.files.set(photo('s1_1', SHA_A), minutesAgo(60)); // named by s1_1
    FAKE.files.set(photo('s1_1', SHA_B), minutesAgo(60)); // s1_1 names another photo: unnamed, old
    FAKE.files.set(photo('s2_1', SHA_A), minutesAgo(60)); // no entry s2_1: unnamed, old
    FAKE.files.set(photo('s3_1', SHA_A), minutesAgo(2)); // no entry, 2 minutes old: recent
    const result = await templateVerificationService.deleteUnnamedEvidence(RID, UID);
    expect(result).toEqual({ deleted: 2, named: 1, recent: 1, unrecognised: [] });
    expect(FAKE.calls.deleteObject.sort()).toEqual([photo('s1_1', SHA_B), photo('s2_1', SHA_A)].sort());
    expect([...FAKE.files.keys()].sort()).toEqual([photo('s1_1', SHA_A), photo('s3_1', SHA_A)].sort());
  });

  it('an entry with evidence null names nothing: its old photo is deleted', async () => {
    storeRecord('draft');
    storeEntry('s4_1', null);
    FAKE.files.set(photo('s4_1', SHA_A), minutesAgo(30));
    expect(await templateVerificationService.deleteUnnamedEvidence(RID, UID)).toEqual({ deleted: 1, named: 0, recent: 0, unrecognised: [] });
  });

  it('a file outside the entry-folder pattern is kept and reported', async () => {
    storeRecord('draft');
    const odd = `templateVerifications/${RID}/evidence/${SHA_A}`;
    FAKE.files.set(odd, minutesAgo(90));
    expect(await templateVerificationService.deleteUnnamedEvidence(RID, UID)).toEqual({ deleted: 0, named: 0, recent: 0, unrecognised: [odd] });
    expect(FAKE.calls.deleteObject).toEqual([]);
  });

  it('an entry written between the first read and the delete keeps its photo', async () => {
    storeRecord('draft');
    FAKE.files.set(photo('s5_1', SHA_A), minutesAgo(30));
    // The first read of entries/s5_1 finds nothing; the submission writes it before the second (the re-read).
    let reads = 0;
    FAKE.hooks.beforeGetDoc = (path) => {
      if (path !== `templateVerifications/${RID}/entries/s5_1`) return;
      reads += 1;
      if (reads === 2) storeEntry('s5_1', SHA_A);
    };
    const result = await templateVerificationService.deleteUnnamedEvidence(RID, UID);
    expect(reads).toBe(2);
    expect(result).toEqual({ deleted: 0, named: 1, recent: 0, unrecognised: [] });
    expect(FAKE.calls.deleteObject).toEqual([]);
  });

  it('a delete that fails is thrown, naming the file and the counts', async () => {
    storeRecord('draft');
    FAKE.files.set(photo('s6_1', SHA_A), minutesAgo(30));
    FAKE.files.set(photo('s7_1', SHA_A), minutesAgo(30));
    FAKE.failDelete.add(photo('s7_1', SHA_A));
    await expect(templateVerificationService.deleteUnnamedEvidence(RID, UID)).rejects.toThrow(
      `Template verification '${RID}': 1 unused calculator photo(s) deleted, 0 kept (named by a hand value), ` +
        `0 kept (stored less than 10 minutes ago), but these could not be deleted: '${photo('s7_1', SHA_A)}' (storage/unauthorized).`,
    );
  });

  it.each([
    ['a missing record', null, /does not exist; the photos of a deleted draft are removed with deleteLeftoverEvidence\. Nothing was written\.$/],
    ['a prepared record', 'prepared' as const, /it is prepared \(signed by the preparer\), and only a draft can be changed or deleted\. Nothing was written\.$/],
    ['an approved record', 'approved' as const, /it is approved, and an approved record never changes/],
  ])('%s is refused; nothing is listed or deleted', async (_label, status, message) => {
    if (status !== null) storeRecord(status);
    FAKE.files.set(photo('s1_1', SHA_A), minutesAgo(60));
    await expect(templateVerificationService.deleteUnnamedEvidence(RID, UID)).rejects.toThrow(message);
    expect(FAKE.calls.listAll).toBe(0);
    expect(FAKE.calls.getMetadata).toBe(0);
    expect(FAKE.calls.deleteObject).toEqual([]);
    expect(FAKE.files.size).toBe(1);
  });

  it('refuses a blank uid and a bad id before reading anything', async () => {
    await expect(templateVerificationService.deleteUnnamedEvidence(RID, '')).rejects.toThrow(/no signed-in user was given/);
    await expect(templateVerificationService.deleteUnnamedEvidence('a/b', UID)).rejects.toThrow(/is not a document id/);
    expect(FAKE.calls.listAll).toBe(0);
  });
});
