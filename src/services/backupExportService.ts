/**
 * Phase 85A — Backup ZIPs for Templates and Calibration Records.
 *
 * Owner rulings V53, V178-V182 (docs/PHASE_81D_STATUS.md, "Owner rulings for 85"):
 * the in-app backup held Jobs only; Templates and calibration records each get
 * their own ZIP, downloaded from Settings -> "Backup & Export".
 *
 * ZIP layout (flat, no folders):
 *   manifest.json            — kind, exportedAt, appVersion, per-collection counts
 *   <collection>.json        — one file per collection, ALWAYS present (count 0 when empty):
 *                              { collection, count, documents: [{ _docId, ...data }] }
 *
 * Reads only: no Storage, no Firestore write, no localStorage. Template
 * Verifications and their photos are Phase 85B (V183), not here.
 * Phase 85B (V189-V193): Template Verifications ZIP — buildTemplateVerificationsBackup, the only reader of Storage here.
 * Phase 86A (V194-V199): Customers & Instruments ZIP (with the Storage files its documents name, at files/<path>),
 * Users & Roles ZIP and Service Requests ZIP.
 * Phase 86B (V198-V201): Equipment Control ZIP (equipment, its five subcollections, calPlanDocuments, and the Storage
 * files the documents name by storagePath; documents with no file path are listed in files.noPath, not downloaded).
 */

import JSZip from 'jszip';
import { getFirestore, collection, getDocs, query } from 'firebase/firestore';
import { getStorage, ref, getBytes } from 'firebase/storage';
import { serializeFirestore, triggerDownload, fileTimestamp } from './driveBackupService';
import { sha256HexOf } from './templateVerification/verificationEvidence';

// ── Collections (order is the order of the manifest) ─────────────────────────

export const TEMPLATE_BACKUP_COLLECTIONS = [
  'recorderTemplates',
  'recorderTemplateVersions',
  'recorderTemplateActiveLocks',
  'pdf_templates',
  'pdfTemplateVersions',
  'pdfTemplateArchive',
] as const;

export const RECORD_BACKUP_COLLECTIONS = [
  'records',
  'recordNumberCounters',
  'certificateLayouts',
  'certificateLayoutEvents',
  'dataRecordLayouts',
  'dataRecordLayoutEvents',
] as const;

/**
 * Phase 85B: the four JSON files of the Template Verifications ZIP (this order = manifest order = file
 * stems). The two subcollections live under templateVerifications/{id} (constants in
 * templateVerificationService.ts, not imported here: that module loads the Firebase app).
 */
export const VERIFICATION_BACKUP_FILES = [
  'templateVerifications',
  'templateVerifications.entries',
  'templateVerifications.cpConfirmations',
  'templateVerificationRanges',
] as const;

/** Phase 86A: Customers & Instruments ZIP (V197). Instrument photos and log attachments go under files/. */
export const CUSTOMER_BACKUP_COLLECTIONS = ['customers', 'customerInstruments', 'customerInstrumentLogs'] as const;

/** Phase 86A: Users & Roles ZIP. No subcollection (users/{id}/notifications, /preferences) is read. */
export const USERS_ROLES_BACKUP_COLLECTIONS = ['users', 'roles'] as const;

/** Phase 86A: Service Requests ZIP. */
export const SERVICE_REQUEST_BACKUP_COLLECTIONS = ['serviceRequests'] as const;

/**
 * Phase 86B: the subcollections of equipmentControl/{equipmentId} (the names equipmentControlService.rejectRegistration
 * uses), each read by its direct path: no collectionGroup (firestore.rules has no recursive read).
 */
export const EQUIPMENT_CONTROL_SUBCOLLECTIONS = [
  'usageLogs',
  'calibrationEvents',
  'documents',
  'conversionEquations',
  'constants',
] as const;

/** Phase 86B: the seven JSON files of the Equipment Control ZIP (this order = manifest order = file stems). */
export const EQUIPMENT_BACKUP_FILES = [
  'equipmentControl',
  'equipmentControl.usageLogs',
  'equipmentControl.calibrationEvents',
  'equipmentControl.documents',
  'equipmentControl.conversionEquations',
  'equipmentControl.constants',
  'calPlanDocuments',
] as const;

// ── Types ─────────────────────────────────────────────────────────────────────

/** Phase 85B: the calculator photos of a Template Verifications ZIP (V190-V192). */
export interface VerificationPhotoSummary {
  /** Entries whose evidence is not null. */
  named: number;
  /** Photo files in the ZIP (= named - failed.length). */
  written: number;
  /** Photos that could not be downloaded (or hashed): not in the ZIP. */
  failed: Array<{ verificationId: string; entryId: string; path: string; error: string }>;
  /** Photos whose bytes do not hash to evidence.sha256: still in the ZIP. */
  sha256Mismatch: Array<{ verificationId: string; entryId: string; path: string; expected: string; actual: string }>;
}

/** Phase 86A: the Storage files named by the documents of a Customers & Instruments ZIP. */
export interface StorageFileSummary {
  /** Distinct Storage paths named by the documents. */
  named: number;
  /** Files in the ZIP (= named - failed.length). */
  written: number;
  /** Files that could not be downloaded: not in the ZIP. */
  failed: Array<{ collection: string; docId: string; path: string; error: string }>;
  /** Phase 86B (Equipment Control only, V200): documents with no file path, not downloaded. */
  noPath?: Array<{ collection: string; docId: string; name: string }>;
}

export interface BackupManifest {
  kind:
    | 'templates'
    | 'records'
    | 'templateVerifications'
    | 'customers'
    | 'usersRoles'
    | 'serviceRequests'
    | 'equipmentControl';
  exportedAt: string;
  appVersion: 'LIMS';
  /** Document count written per collection, in the order of the collection list. */
  collections: Record<string, number>;
  /** Records backup only. */
  includeVoided?: boolean;
  /** Records backup only: voided records not written (0 when includeVoided). */
  voidedLeftOut?: number;
  /** Template Verifications backup only. */
  photos?: VerificationPhotoSummary;
  /** Customers & Instruments (Phase 86A) and Equipment Control (Phase 86B) backups only. */
  files?: StorageFileSummary;
}

export interface BackupBuild {
  bytes: Uint8Array;
  manifest: BackupManifest;
}

export interface BackupDownloadResult {
  fileName: string;
  manifest: BackupManifest;
  fileSizeKb: number;
}

export interface RecordsBackupOptions {
  includeVoided: boolean;
  onProgress?: (step: string) => void;
}

type BackupDocument = Record<string, unknown> & { _docId: string };

// ── Build ─────────────────────────────────────────────────────────────────────

async function readCollection(name: string): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
  // No where / orderBy: the whole collection is read and sorted in code.
  const snapshot = await getDocs(query(collection(getFirestore(), name)));
  return snapshot.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
}

function toDocuments(docs: Array<{ id: string; data: Record<string, unknown> }>): BackupDocument[] {
  return docs
    .map((d) => ({ _docId: d.id, ...(serializeFirestore(d.data) as Record<string, unknown>) }))
    .sort((a, b) => (a._docId < b._docId ? -1 : a._docId > b._docId ? 1 : 0));
}

async function buildBackup(
  names: readonly string[],
  onProgress: ((step: string) => void) | undefined,
  /** Returns false for a document that must not be written. */
  keep: (collectionName: string, data: Record<string, unknown>) => boolean,
): Promise<{
  zip: JSZip;
  collections: Record<string, number>;
  leftOut: number;
  /** Phase 86A: the written documents per collection (as in the JSON files). */
  documents: Record<string, BackupDocument[]>;
}> {
  const zip = new JSZip();
  const collections: Record<string, number> = {};
  const written: Record<string, BackupDocument[]> = {};
  let leftOut = 0;

  for (const name of names) {
    onProgress?.(`Reading ${name}…`);
    const raw = await readCollection(name);
    const kept = raw.filter((d) => keep(name, d.data));
    leftOut += raw.length - kept.length;
    const documents = toDocuments(kept);
    collections[name] = documents.length;
    written[name] = documents;
    zip.file(
      `${name}.json`,
      JSON.stringify({ collection: name, count: documents.length, documents }, null, 2),
    );
  }

  return { zip, collections, leftOut, documents: written };
}

async function finish(zip: JSZip, manifest: BackupManifest, onProgress?: (step: string) => void): Promise<BackupBuild> {
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  onProgress?.('Compressing…');
  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  return { bytes, manifest };
}

/** Templates ZIP: Recorder Templates and PDF templates, with every version. */
export async function buildTemplatesBackup(onProgress?: (step: string) => void): Promise<BackupBuild> {
  const { zip, collections } = await buildBackup(TEMPLATE_BACKUP_COLLECTIONS, onProgress, () => true);
  const manifest: BackupManifest = {
    kind: 'templates',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
  };
  return finish(zip, manifest, onProgress);
}

/**
 * Records ZIP. Voided records (status 'voided', ADR-016) are left out of
 * records.json unless includeVoided; every other collection is written in full.
 */
export async function buildRecordsBackup(options: RecordsBackupOptions): Promise<BackupBuild> {
  const { includeVoided, onProgress } = options;
  const { zip, collections, leftOut } = await buildBackup(
    RECORD_BACKUP_COLLECTIONS,
    onProgress,
    (name, data) => includeVoided || name !== 'records' || data.status !== 'voided',
  );
  const manifest: BackupManifest = {
    kind: 'records',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
    includeVoided,
    voidedLeftOut: includeVoided ? 0 : leftOut,
  };
  return finish(zip, manifest, onProgress);
}

type VerificationChildDocument = BackupDocument & { _verificationId: string };

/** One subcollection under templateVerifications/{verificationId}: direct path, no collectionGroup. */
async function readVerificationChildren(
  verificationId: string,
  sub: 'entries' | 'cpConfirmations',
): Promise<VerificationChildDocument[]> {
  const snapshot = await getDocs(query(collection(getFirestore(), 'templateVerifications', verificationId, sub)));
  return snapshot.docs.map((d) => ({
    _verificationId: verificationId,
    _docId: d.id,
    ...(serializeFirestore(d.data() as Record<string, unknown>) as Record<string, unknown>),
  }));
}

function byVerificationThenDoc(a: VerificationChildDocument, b: VerificationChildDocument): number {
  if (a._verificationId !== b._verificationId) return a._verificationId < b._verificationId ? -1 : 1;
  return a._docId < b._docId ? -1 : a._docId > b._docId ? 1 : 0;
}

function writeJson(zip: JSZip, stem: string, documents: unknown[]): void {
  zip.file(`${stem}.json`, JSON.stringify({ collection: stem, count: documents.length, documents }, null, 2));
}

/**
 * Template Verifications ZIP (Phase 85B, V189-V193): every verification (any status), its entries and
 * CP confirmations, the ranges, and the calculator photo each entry names at
 * photos/<verificationId>/<evidence.fileName> (STORE). A photo whose bytes do not hash to
 * evidence.sha256 is written and listed; a photo that cannot be downloaded is left out and listed.
 */
export async function buildTemplateVerificationsBackup(onProgress?: (step: string) => void): Promise<BackupBuild> {
  const zip = new JSZip();

  onProgress?.('Reading templateVerifications…');
  const verifications = toDocuments(await readCollection('templateVerifications'));

  const entries: VerificationChildDocument[] = [];
  const confirmations: VerificationChildDocument[] = [];
  for (let i = 0; i < verifications.length; i++) {
    onProgress?.(`Reading entries and CP confirmations (${i + 1} / ${verifications.length})…`);
    const id = verifications[i]._docId;
    entries.push(...(await readVerificationChildren(id, 'entries')));
    confirmations.push(...(await readVerificationChildren(id, 'cpConfirmations')));
  }
  entries.sort(byVerificationThenDoc);
  confirmations.sort(byVerificationThenDoc);

  onProgress?.('Reading templateVerificationRanges…');
  const ranges = toDocuments(await readCollection('templateVerificationRanges'));

  const files: Record<(typeof VERIFICATION_BACKUP_FILES)[number], unknown[]> = {
    templateVerifications: verifications,
    'templateVerifications.entries': entries,
    'templateVerifications.cpConfirmations': confirmations,
    templateVerificationRanges: ranges,
  };
  const collections: Record<string, number> = {};
  for (const stem of VERIFICATION_BACKUP_FILES) {
    writeJson(zip, stem, files[stem]);
    collections[stem] = files[stem].length;
  }

  // Photos: only those an entry names (V190), at the path the entry stores, one at a time.
  const named = entries.filter((e) => e.evidence !== null && e.evidence !== undefined);
  const photos: VerificationPhotoSummary = { named: named.length, written: 0, failed: [], sha256Mismatch: [] };
  for (let k = 0; k < named.length; k++) {
    const entry = named[k];
    const evidence = entry.evidence as { path: string; fileName: string; sha256: string };
    onProgress?.(`Downloading photo ${k + 1} / ${named.length}…`);
    try {
      const bytes = new Uint8Array(await getBytes(ref(getStorage(), evidence.path)));
      const actual = await sha256HexOf(bytes);
      if (actual !== evidence.sha256) {
        photos.sha256Mismatch.push({
          verificationId: entry._verificationId,
          entryId: entry._docId,
          path: evidence.path,
          expected: evidence.sha256,
          actual,
        });
      }
      // JPEG / PNG are already compressed.
      zip.file(`photos/${entry._verificationId}/${evidence.fileName}`, bytes, { compression: 'STORE' });
      photos.written++;
    } catch (err) {
      photos.failed.push({
        verificationId: entry._verificationId,
        entryId: entry._docId,
        path: evidence.path,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const manifest: BackupManifest = {
    kind: 'templateVerifications',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
    photos,
  };
  return finish(zip, manifest, onProgress);
}

// ── Phase 86A: Customers & Instruments, Users & Roles, Service Requests ───────

type NamedFile = { collection: string; docId: string; path: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/**
 * The Storage paths the documents name, first naming kept: every element of every array under
 * customerInstruments.photos (any key, hidden ones included) with a string storagePath, then every
 * element of customerInstrumentLogs.attachments with a string path. The path text is the stored string.
 */
function namedCustomerFiles(documents: Record<string, BackupDocument[]>): NamedFile[] {
  const files: NamedFile[] = [];
  const seen = new Set<string>();
  const add = (collectionName: string, docId: string, path: string) => {
    if (seen.has(path)) return;
    seen.add(path);
    files.push({ collection: collectionName, docId, path });
  };

  for (const instrument of documents.customerInstruments ?? []) {
    const photos = instrument.photos;
    if (!isPlainObject(photos)) continue;
    for (const list of Object.values(photos)) {
      if (!Array.isArray(list)) continue;
      for (const element of list) {
        if (isPlainObject(element) && typeof element.storagePath === 'string') {
          add('customerInstruments', instrument._docId, element.storagePath);
        }
      }
    }
  }

  for (const log of documents.customerInstrumentLogs ?? []) {
    const attachments = log.attachments;
    if (!Array.isArray(attachments)) continue;
    for (const element of attachments) {
      if (isPlainObject(element) && typeof element.path === 'string') {
        add('customerInstrumentLogs', log._docId, element.path);
      }
    }
  }

  return files;
}

/**
 * Customers & Instruments ZIP (Phase 86A, V194-V199): every customer (inactive ones and portalCode
 * included), instrument and instrument log, and each Storage file those documents name, at
 * files/<path> (STORE), downloaded one at a time. A file that cannot be downloaded is left out and listed.
 */
export async function buildCustomersBackup(onProgress?: (step: string) => void): Promise<BackupBuild> {
  const { zip, collections, documents } = await buildBackup(CUSTOMER_BACKUP_COLLECTIONS, onProgress, () => true);

  const named = namedCustomerFiles(documents);
  const files: StorageFileSummary = { named: named.length, written: 0, failed: [] };
  for (let k = 0; k < named.length; k++) {
    const file = named[k];
    onProgress?.(`Downloading file ${k + 1} / ${named.length}…`);
    try {
      const bytes = new Uint8Array(await getBytes(ref(getStorage(), file.path)));
      // Photos and office files are already compressed.
      zip.file(`files/${file.path}`, bytes, { compression: 'STORE' });
      files.written++;
    } catch (err) {
      files.failed.push({
        collection: file.collection,
        docId: file.docId,
        path: file.path,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const manifest: BackupManifest = {
    kind: 'customers',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
    files,
  };
  return finish(zip, manifest, onProgress);
}

/** Users & Roles ZIP (Phase 86A): users and roles documents only. Passwords live in Firebase Authentication. */
export async function buildUsersRolesBackup(onProgress?: (step: string) => void): Promise<BackupBuild> {
  const { zip, collections } = await buildBackup(USERS_ROLES_BACKUP_COLLECTIONS, onProgress, () => true);
  const manifest: BackupManifest = {
    kind: 'usersRoles',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
  };
  return finish(zip, manifest, onProgress);
}

/** Service Requests ZIP (Phase 86A). */
export async function buildServiceRequestsBackup(onProgress?: (step: string) => void): Promise<BackupBuild> {
  const { zip, collections } = await buildBackup(SERVICE_REQUEST_BACKUP_COLLECTIONS, onProgress, () => true);
  const manifest: BackupManifest = {
    kind: 'serviceRequests',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
  };
  return finish(zip, manifest, onProgress);
}

// ── Phase 86B: Equipment Control ──────────────────────────────────────────────

type EquipmentChildDocument = BackupDocument & { _equipmentId: string };

/** One subcollection under equipmentControl/{equipmentId}: direct path, no collectionGroup. */
async function readEquipmentChildren(
  equipmentId: string,
  sub: (typeof EQUIPMENT_CONTROL_SUBCOLLECTIONS)[number],
): Promise<EquipmentChildDocument[]> {
  const snapshot = await getDocs(query(collection(getFirestore(), 'equipmentControl', equipmentId, sub)));
  return snapshot.docs.map((d) => ({
    _equipmentId: equipmentId,
    _docId: d.id,
    ...(serializeFirestore(d.data() as Record<string, unknown>) as Record<string, unknown>),
  }));
}

function byEquipmentThenDoc(a: EquipmentChildDocument, b: EquipmentChildDocument): number {
  if (a._equipmentId !== b._equipmentId) return a._equipmentId < b._equipmentId ? -1 : 1;
  return a._docId < b._docId ? -1 : a._docId > b._docId ? 1 : 0;
}

/**
 * Equipment Control ZIP (Phase 86B, V198-V201): every equipment (any status, pending and retired included), its
 * usage logs, calibration events, documents, conversion equations and constants, every calibration plan document,
 * and each Storage file an equipment document or plan document names by `storagePath`, at files/<path> (STORE),
 * downloaded one at a time. A document with no file path is not downloaded and is listed in files.noPath (no path
 * is derived from `url`); a file that cannot be downloaded is left out and listed in files.failed.
 */
export async function buildEquipmentControlBackup(onProgress?: (step: string) => void): Promise<BackupBuild> {
  const zip = new JSZip();

  onProgress?.('Reading equipmentControl…');
  const equipment = toDocuments(await readCollection('equipmentControl'));

  const children: Record<(typeof EQUIPMENT_CONTROL_SUBCOLLECTIONS)[number], EquipmentChildDocument[]> = {
    usageLogs: [],
    calibrationEvents: [],
    documents: [],
    conversionEquations: [],
    constants: [],
  };
  for (let i = 0; i < equipment.length; i++) {
    onProgress?.(`Reading equipment ${i + 1} / ${equipment.length}…`);
    const equipmentId = equipment[i]._docId;
    for (const sub of EQUIPMENT_CONTROL_SUBCOLLECTIONS) {
      children[sub].push(...(await readEquipmentChildren(equipmentId, sub)));
    }
  }
  for (const sub of EQUIPMENT_CONTROL_SUBCOLLECTIONS) children[sub].sort(byEquipmentThenDoc);

  onProgress?.('Reading calPlanDocuments…');
  const planDocuments = toDocuments(await readCollection('calPlanDocuments'));

  const jsonFiles: Record<(typeof EQUIPMENT_BACKUP_FILES)[number], unknown[]> = {
    equipmentControl: equipment,
    'equipmentControl.usageLogs': children.usageLogs,
    'equipmentControl.calibrationEvents': children.calibrationEvents,
    'equipmentControl.documents': children.documents,
    'equipmentControl.conversionEquations': children.conversionEquations,
    'equipmentControl.constants': children.constants,
    calPlanDocuments: planDocuments,
  };
  const collections: Record<string, number> = {};
  for (const stem of EQUIPMENT_BACKUP_FILES) {
    writeJson(zip, stem, jsonFiles[stem]);
    collections[stem] = jsonFiles[stem].length;
  }

  // Files (V200, V201): only the paths the documents store; no listing of a Storage folder.
  const named: NamedFile[] = [];
  const seen = new Set<string>();
  const noPath: Array<{ collection: string; docId: string; name: string }> = [];
  const consider = (collectionName: string, docId: string, document: BackupDocument) => {
    const path = document.storagePath;
    if (typeof path === 'string' && path !== '') {
      if (seen.has(path)) return;
      seen.add(path);
      named.push({ collection: collectionName, docId, path });
    } else {
      noPath.push({ collection: collectionName, docId, name: typeof document.name === 'string' ? document.name : '' });
    }
  };
  for (const document of children.documents) {
    consider('equipmentControl.documents', `${document._equipmentId}/${document._docId}`, document);
  }
  for (const document of planDocuments) {
    consider('calPlanDocuments', document._docId, document);
  }

  const files: StorageFileSummary = { named: named.length, written: 0, failed: [], noPath };
  for (let k = 0; k < named.length; k++) {
    const file = named[k];
    onProgress?.(`Downloading file ${k + 1} / ${named.length}…`);
    try {
      const bytes = new Uint8Array(await getBytes(ref(getStorage(), file.path)));
      // PDFs and office files are already compressed.
      zip.file(`files/${file.path}`, bytes, { compression: 'STORE' });
      files.written++;
    } catch (err) {
      files.failed.push({
        collection: file.collection,
        docId: file.docId,
        path: file.path,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const manifest: BackupManifest = {
    kind: 'equipmentControl',
    exportedAt: new Date().toISOString(),
    appVersion: 'LIMS',
    collections,
    files,
  };
  return finish(zip, manifest, onProgress);
}

// ── Download ──────────────────────────────────────────────────────────────────

function download(build: BackupBuild, fileName: string): BackupDownloadResult {
  triggerDownload(new Blob([build.bytes as BlobPart], { type: 'application/zip' }), fileName);
  return { fileName, manifest: build.manifest, fileSizeKb: Math.round(build.bytes.length / 1024) };
}

export async function downloadTemplatesBackup(onProgress?: (step: string) => void): Promise<BackupDownloadResult> {
  const build = await buildTemplatesBackup(onProgress);
  return download(build, `LIMS_Templates_${fileTimestamp()}.zip`);
}

export async function downloadRecordsBackup(options: RecordsBackupOptions): Promise<BackupDownloadResult> {
  const build = await buildRecordsBackup(options);
  return download(build, `LIMS_Records_${fileTimestamp()}.zip`);
}

export async function downloadTemplateVerificationsBackup(
  onProgress?: (step: string) => void,
): Promise<BackupDownloadResult> {
  const build = await buildTemplateVerificationsBackup(onProgress);
  return download(build, `LIMS_TemplateVerifications_${fileTimestamp()}.zip`);
}

export async function downloadCustomersBackup(onProgress?: (step: string) => void): Promise<BackupDownloadResult> {
  const build = await buildCustomersBackup(onProgress);
  return download(build, `LIMS_CustomersInstruments_${fileTimestamp()}.zip`);
}

export async function downloadUsersRolesBackup(onProgress?: (step: string) => void): Promise<BackupDownloadResult> {
  const build = await buildUsersRolesBackup(onProgress);
  return download(build, `LIMS_UsersRoles_${fileTimestamp()}.zip`);
}

export async function downloadServiceRequestsBackup(
  onProgress?: (step: string) => void,
): Promise<BackupDownloadResult> {
  const build = await buildServiceRequestsBackup(onProgress);
  return download(build, `LIMS_ServiceRequests_${fileTimestamp()}.zip`);
}

export async function downloadEquipmentControlBackup(
  onProgress?: (step: string) => void,
): Promise<BackupDownloadResult> {
  const build = await buildEquipmentControlBackup(onProgress);
  return download(build, `LIMS_EquipmentControl_${fileTimestamp()}.zip`);
}
