/**
 * excelRecorderImportService.ts
 *
 * Phase 95D1: saves an Excel Recorder import. The file replaces the Draft's
 * content (X21); the Job item values the user confirmed are written to the
 * Job (X9/X16, D2); the original file is stored as the lab's original
 * observations (ISO/IEC 17025:2017 7.5) and can never be overwritten or
 * deleted (D4); every import is kept on the record (D5).
 *
 * `prepareExcelImport` reads and checks a file and writes nothing (95D2 shows
 * its refusals and differences). `saveExcelImport` stores the original file,
 * then writes the Draft, the import entry and the confirmed Job item changes
 * in ONE transaction, after running the 95C check again inside it on the
 * record and Job read there — or writes nothing at all.
 *
 * Not used here on purpose: updateDraftRecord, jobService.updateJob and
 * jobLoggingService (each is a separate write; the save is one transaction).
 * No Storage object is ever deleted here (D4), not even after a failed save.
 */

import { getMetadata } from 'firebase/storage';
import type { EquipmentRecord, ExcelImportInfo, ExcelImportJobItemChange, Job, RecorderTemplate, CalibrationRecord } from '../../types';
import type { StandardOption } from '../referenceStandardOptions';
import { calibrationRecordService, directionsToDocument, documentToRecord } from '../calibrationRecordService';
import { jobService } from '../jobService';
import { firestoreToDate } from '../../utils/dateUtils';
import { db, storage, storageRef, uploadBytesResumable, doc, collection, runTransaction, serverTimestamp } from '../firebase';
import { sha256HexOf } from '../templateVerification/verificationEvidence';
import { readExcelRecorderWorkbook, type ExcelReadProblem, type ExcelRecorderFile } from './excelRecorderReader';
import {
  checkExcelRecorderImport,
  type DraftUpdate,
  type ExcelImportCheckResult,
  type JobItemDifference,
} from './excelRecorderImportCheck';

// ── Constants and small pure helpers ─────────────────────────────────────────

/** Largest file an import accepts: 10 MiB (the Storage rule allows the same, X4/D4). */
export const EXCEL_IMPORT_MAX_BYTES = 10 * 1024 * 1024;

/** The content type the original file is stored with (the Storage rule requires it). */
export const XLSX_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Where the original file of an import is stored (D4): named by the SHA-256 of
 * its bytes, so the same bytes always land at the same path and an object there
 * is never replaced (the Storage rule refuses update and delete).
 */
export function excelImportPathOf(recordId: string, sha256: string): string {
  return `records/${recordId}/excelImports/${sha256}`;
}

/**
 * D3 (owner ruling 2026-12-08): a BLANK UUC resolution / UUC unit in the file
 * is "not typed" — not a difference; the Job item value is kept. Drops those;
 * a calibration date difference is never dropped (a blank date is already
 * refused, C4). Order kept.
 */
export function importableDifferences(differences: JobItemDifference[]): JobItemDifference[] {
  return differences.filter(
    (difference) => !((difference.field === 'uucResolution' || difference.field === 'uucUnit') && difference.fileValue === ''),
  );
}

/** X12: the exportId of the record's last import (D5: `excelImports` is oldest first), or undefined. */
export function lastImportedExportId(record: Pick<CalibrationRecord, 'excelImports'>): string | undefined {
  const imports = record.excelImports ?? [];
  return imports.length > 0 ? imports[imports.length - 1].exportId : undefined;
}

/**
 * The Firestore update data `calibrationRecordService.updateDraftRecord`
 * builds from the same eight fields (calibrationRecordService.ts
 * updateDraftRecord): each field only when it is not `undefined`, and
 * `directions` through `directionsToDocument`. Same keys, same values — the
 * Phase 95D1 gate test proves it against updateDraftRecord itself (X21).
 */
export function draftWriteOf(update: DraftUpdate): Record<string, unknown> {
  const updateData: Record<string, unknown> = {};
  if (update.environment !== undefined) updateData.environment = update.environment;
  if (update.rows !== undefined) updateData.rows = update.rows;
  if (update.reportUnit !== undefined) updateData.reportUnit = update.reportUnit;
  if (update.columnUnits !== undefined) updateData.columnUnits = update.columnUnits;
  if (update.recordInputs !== undefined) updateData.recordInputs = update.recordInputs;
  if (update.directions !== undefined) updateData.directions = directionsToDocument(update.directions);
  if (update.environmentInstrumentId !== undefined) updateData.environmentInstrumentId = update.environmentInstrumentId;
  if (update.recordStandardIds !== undefined) updateData.recordStandardIds = update.recordStandardIds;
  return updateData;
}

// ── Types ────────────────────────────────────────────────────────────────────

/**
 * The lists the check needs. `template` is the record's PINNED version
 * snapshot; the three lists as the record page builds them.
 */
export type ExcelImportListsInput = {
  template: RecorderTemplate;
  standardOptions: StandardOption[];
  temperatureInstruments: EquipmentRecord[];
  recordStandardEquipment: EquipmentRecord[];
};

type SaveStage = 'input' | 'read' | 'check' | 'confirm' | 'storage' | 'save';
type SaveProblem = { code: string; message: string; sheet?: string; cell?: string };
type SaveFailure = { ok: false; stage: SaveStage; problems: SaveProblem[] };

/** The Job item field each difference writes (types/index.ts Equipment). */
const JOB_ITEM_FIELD: Record<ExcelImportJobItemChange['field'], 'calibrationDate' | 'resolution' | 'unit'> = {
  calibrationDate: 'calibrationDate',
  uucResolution: 'resolution',
  uucUnit: 'unit',
};

const reasonOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const codeOf = (error: unknown): string | undefined =>
  error !== null && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : undefined;

const problemsOf = (list: Array<{ code: string; message: string; sheet?: string; cell?: string }>): SaveProblem[] =>
  list.map((problem) => ({
    code: problem.code,
    message: problem.message,
    ...(problem.sheet !== undefined ? { sheet: problem.sheet } : {}),
    ...(problem.cell !== undefined ? { cell: problem.cell } : {}),
  }));

const differenceKey = (difference: JobItemDifference): string =>
  JSON.stringify([difference.field, difference.fileValue, difference.jobItemValue]);

/** D2: the same differences — same length, each equal on field, fileValue and jobItemValue; order ignored. */
function sameDifferences(confirmed: JobItemDifference[], expected: JobItemDifference[]): boolean {
  if (!Array.isArray(confirmed) || confirmed.length !== expected.length) return false;
  const left = confirmed.map(differenceKey).sort();
  const right = expected.map(differenceKey).sort();
  return left.every((key, i) => key === right[i]);
}

const describeDifferences = (differences: JobItemDifference[]): string =>
  differences.map((d) => `${d.label}: file "${d.fileValue}", Job item "${d.jobItemValue}"`).join('; ');

/** The Job as jobService.getJobById maps it (jobService.ts getJobById), from a document read in the transaction. */
function jobFromDocument(id: string, data: any): Job {
  return {
    id,
    ...data,
    createdAt: firestoreToDate(data.createdAt),
    updatedAt: firestoreToDate(data.updatedAt),
    deletedAt: data.deletedAt ? firestoreToDate(data.deletedAt) : undefined,
  } as Job;
}

// ── Prepare: read and check, write nothing ───────────────────────────────────

/**
 * Reads the file, loads the record (getRecordById) and its Job (getJobById;
 * "Job not found" -> null) and runs the 95C check with the record's last
 * imported exportId (X12). Writes nothing. The differences returned are
 * already filtered by `importableDifferences` (D3). A record that is not found
 * returns stage 'check', RECORD_NOT_FOUND. A failure to load throws.
 */
export async function prepareExcelImport(
  input: { recordId: string; bytes: Uint8Array } & ExcelImportListsInput,
): Promise<
  | { ok: false; stage: 'read'; problems: ExcelReadProblem[] }
  | { ok: false; stage: 'check'; problems: Array<{ code: 'RECORD_NOT_FOUND'; message: string }> }
  | { ok: true; file: ExcelRecorderFile; check: ExcelImportCheckResult }
> {
  const read = await readExcelRecorderWorkbook(input.bytes);
  if (!read.ok) return { ok: false, stage: 'read', problems: read.problems };
  const record = await calibrationRecordService.getRecordById(input.recordId);
  if (!record) {
    return {
      ok: false,
      stage: 'check',
      problems: [{ code: 'RECORD_NOT_FOUND', message: `The record "${input.recordId}" is not found: nothing can be imported into it.` }],
    };
  }
  let job: Job | null;
  try {
    job = await jobService.getJobById(record.jobId);
  } catch (error) {
    if (reasonOf(error) !== 'Job not found') throw error;
    job = null;
  }
  const check = await checkExcelRecorderImport({
    file: read.file,
    record,
    template: input.template,
    job,
    standardOptions: input.standardOptions,
    temperatureInstruments: input.temperatureInstruments,
    recordStandardEquipment: input.recordStandardEquipment,
    alreadyImportedExportId: lastImportedExportId(record),
  });
  return { ok: true, file: read.file, check: { ...check, differences: importableDifferences(check.differences) } };
}

// ── Storage: the original file (D4) ──────────────────────────────────────────

/**
 * Stores the original bytes at `path` unless an earlier failed save already
 * stored the very same bytes there (same SHA-256 and size: reused). Never
 * overwrites or deletes an object (D4).
 */
async function storeOriginalFile(path: string, bytes: Uint8Array, sha256: string): Promise<{ ok: true } | SaveFailure> {
  const ref = storageRef(storage, path);
  const storageFailure = (code: string, message: string): SaveFailure => ({ ok: false, stage: 'storage', problems: [{ code, message }] });
  let existing: { size: number; customMetadata?: Record<string, string> } | null = null;
  try {
    existing = await getMetadata(ref);
  } catch (error) {
    if (codeOf(error) !== 'storage/object-not-found') {
      return storageFailure('STORAGE_FAILED', `The original file could not be checked in Storage at '${path}': ${reasonOf(error)}. Nothing was written.`);
    }
  }
  if (existing !== null) {
    if (existing.customMetadata?.sha256 === sha256 && existing.size === bytes.length) return { ok: true };
    return storageFailure(
      'STORED_FILE_MISMATCH',
      `Storage already holds a different file at '${path}' (stored SHA-256 "${existing.customMetadata?.sha256 ?? ''}", ` +
        `${existing.size} bytes; this file ${sha256}, ${bytes.length} bytes). It cannot be replaced (D4). Nothing was written.`,
    );
  }
  let storedSize: number;
  try {
    const snapshot = await uploadBytesResumable(ref, bytes, { contentType: XLSX_CONTENT_TYPE, customMetadata: { sha256 } });
    storedSize = snapshot.metadata.size;
  } catch (error) {
    return storageFailure('STORAGE_FAILED', `The original file could not be stored at '${path}': ${reasonOf(error)}. Nothing was written.`);
  }
  if (storedSize !== bytes.length) {
    return storageFailure(
      'STORED_SIZE_MISMATCH',
      `The original file was stored at '${path}' with ${storedSize} bytes, not the ${bytes.length} given. ` +
        `The stored file stays in Storage and cannot be removed (D4). Nothing else was written.`,
    );
  }
  return { ok: true };
}

// ── Save ─────────────────────────────────────────────────────────────────────

/**
 * Saves an import, in this order (each stage stops the save; English
 * messages; never throws for a refusal, only for a programming error):
 *   1. input   — uid and recordId non-empty, bytes 1..EXCEL_IMPORT_MAX_BYTES, fileName non-empty after trim;
 *   2. read / check — prepareExcelImport (read problems: 'read'; any refusal, a missing record or a load
 *                failure: 'check', all listed);
 *   3. confirm — D2: `confirmedDifferences` must be exactly the check's differences (order ignored), else
 *                nothing is written;
 *   4. storage — D4: the original file at excelImportPathOf(recordId, SHA-256), reused if the same bytes are
 *                already there, never replaced or deleted;
 *   5. save    — ONE transaction: reads the record and its Job, runs the 95C check again on them, then writes
 *                the Draft (draftWriteOf, X21) with the new `excelImports` entry (D5), and — only when there is
 *                a confirmed change — the Job item (X9/X16) and a jobLogs entry, together or not at all.
 */
export async function saveExcelImport(
  input: {
    recordId: string;
    fileName: string;
    bytes: Uint8Array;
    confirmedDifferences: JobItemDifference[];
    user: { uid: string; name: string };
  } & ExcelImportListsInput,
): Promise<{ ok: true; info: ExcelImportInfo } | SaveFailure> {
  const fail = (stage: SaveStage, problems: SaveProblem[]): SaveFailure => ({ ok: false, stage, problems });

  // 1. input
  const inputProblems: SaveProblem[] = [];
  if (typeof input.user?.uid !== 'string' || input.user.uid.trim() === '') {
    inputProblems.push({ code: 'USER_MISSING', message: 'No signed-in user: sign in again, then import.' });
  }
  if (typeof input.recordId !== 'string' || input.recordId.trim() === '') {
    inputProblems.push({ code: 'RECORD_ID_MISSING', message: 'No record is named: open the record, then import.' });
  }
  if (!(input.bytes instanceof Uint8Array) || input.bytes.length === 0) {
    inputProblems.push({ code: 'FILE_EMPTY', message: 'The file is empty: pick the Excel file again.' });
  } else if (input.bytes.length > EXCEL_IMPORT_MAX_BYTES) {
    inputProblems.push({
      code: 'FILE_TOO_LARGE',
      message: `The file is ${input.bytes.length} bytes; an import takes at most ${EXCEL_IMPORT_MAX_BYTES} bytes (10 MiB).`,
    });
  }
  if (typeof input.fileName !== 'string' || input.fileName.trim() === '') {
    inputProblems.push({ code: 'FILE_NAME_BLANK', message: 'The file has no name: pick the Excel file again.' });
  }
  if (inputProblems.length > 0) return fail('input', inputProblems);

  const { recordId, template, standardOptions, temperatureInstruments, recordStandardEquipment } = input;
  const lists = { standardOptions, temperatureInstruments, recordStandardEquipment };
  // A copy: the bytes hashed, read, stored and checked are the same, whatever the caller does with its array.
  const bytes = new Uint8Array(input.bytes);

  // 2. read + check
  let prepared: Awaited<ReturnType<typeof prepareExcelImport>>;
  try {
    prepared = await prepareExcelImport({ recordId, bytes, template, ...lists });
  } catch (error) {
    return fail('check', [{ code: 'LOAD_FAILED', message: `The record or its Job could not be loaded: ${reasonOf(error)}. Nothing was written.` }]);
  }
  if (!prepared.ok) return fail(prepared.stage, problemsOf(prepared.problems));
  const { file, check } = prepared;
  if (check.refusals.length > 0) return fail('check', problemsOf(check.refusals));
  if (!check.draftUpdate) throw new Error('saveExcelImport: the check gave no draftUpdate although it refused nothing.');

  // 3. confirm (D2)
  const confirmed = input.confirmedDifferences;
  if (!sameDifferences(confirmed, check.differences)) {
    return fail('confirm', [
      {
        code: 'DIFFERENCES_NOT_CONFIRMED',
        message:
          `Every difference between the file and the Job item must be confirmed (${check.differences.length}: ` +
          `${describeDifferences(check.differences) || 'none'}). The import was cancelled: nothing was written.`,
      },
    ]);
  }

  // 4. storage (D4)
  const sha256 = await sha256HexOf(bytes);
  const storagePath = excelImportPathOf(recordId, sha256);
  const stored = await storeOriginalFile(storagePath, bytes, sha256);
  if (!stored.ok) return stored;
  const storedFileNote =
    `The original file stays in Storage at '${storagePath}', referenced by no record (it can never be removed, D4); ` +
    `importing the same file again reuses it.`;

  // 5. save — ONE transaction
  const recordRef = doc(db, 'records', recordId);
  let outcome: { ok: true; info: ExcelImportInfo } | { ok: false; problems: SaveProblem[] };
  try {
    outcome = await runTransaction(db, async (transaction) => {
      // a. every read before any write
      const recordSnap = await transaction.get(recordRef);
      if (!recordSnap.exists()) {
        return { ok: false as const, problems: [{ code: 'RECORD_NOT_FOUND', message: `The record "${recordId}" is not found any more.` }] };
      }
      const recordData = recordSnap.data() as any;
      const jobRef = doc(db, 'jobs', recordData.jobId);
      const jobSnap = await transaction.get(jobRef);

      // b. mapped as getRecordById / getJobById map them
      const recordNow = documentToRecord(recordData, recordSnap.id);
      const jobData = jobSnap.exists() ? (jobSnap.data() as any) : null;
      const jobNow = jobData ? jobFromDocument(jobSnap.id, jobData) : null;

      // c. the 95C check again, on what this transaction read
      const again = await checkExcelRecorderImport({
        file,
        record: recordNow,
        template,
        job: jobNow,
        ...lists,
        alreadyImportedExportId: lastImportedExportId(recordNow),
      });
      if (again.refusals.length > 0) return { ok: false as const, problems: problemsOf(again.refusals) };
      if (!sameDifferences(importableDifferences(again.differences), confirmed)) {
        return {
          ok: false as const,
          problems: [
            {
              code: 'JOB_ITEM_CHANGED_SINCE_CHECK',
              message: 'The Job item was changed while the file was being saved: check the file again. Nothing was written to the record or the Job.',
            },
          ],
        };
      }
      if (!again.draftUpdate) throw new Error('saveExcelImport: the check gave no draftUpdate although it refused nothing.');

      // d. the record: the Draft content and the import entry, nothing else
      const jobItemChanges: ExcelImportJobItemChange[] = confirmed.map((difference) => ({
        field: difference.field,
        label: difference.label,
        from: difference.jobItemValue,
        to: difference.fileValue,
      }));
      const info: ExcelImportInfo = {
        exportId: file.meta.exportId,
        importedAt: new Date().toISOString(),
        importedBy: input.user.uid,
        importedByName: input.user.name,
        fileName: input.fileName,
        storagePath,
        sha256,
        bytes: bytes.length,
        templateVersion: recordNow.templateVersion,
        performedBy: again.performedBy.trim(),
        recordRemark: again.recordRemark.trim(),
        jobItemChanges,
      };
      const storedImports = Array.isArray(recordData.excelImports) ? recordData.excelImports : [];
      transaction.update(recordRef, { ...draftWriteOf(again.draftUpdate), excelImports: [...storedImports, info] });

      // e. the Job item and its log, only when there is a confirmed change
      if (jobItemChanges.length > 0) {
        const equipment = (jobData?.equipment ?? []) as any[];
        const index = equipment.findIndex((item) => item?.id === recordNow.itemId);
        if (index < 0) throw new Error('saveExcelImport: the Job item the check found is not in the Job document.');
        const changedItem = { ...equipment[index] };
        for (const change of jobItemChanges) changedItem[JOB_ITEM_FIELD[change.field]] = change.to;
        transaction.update(jobRef, {
          equipment: equipment.map((item, i) => (i === index ? changedItem : item)),
          updatedAt: serverTimestamp(),
        });
        // Shaped as jobLoggingService.logJobAction writes it (X9: recorded as coming from the import).
        transaction.set(doc(collection(db, 'jobLogs')), {
          jobId: recordNow.jobId,
          action: 'excelImport.jobItemUpdated',
          details: { recordId, itemId: recordNow.itemId, exportId: info.exportId, sha256, changes: jobItemChanges },
          userId: input.user.uid,
          userName: input.user.name,
          userEmail: '',
          timestamp: serverTimestamp(),
        });
      }
      return { ok: true as const, info };
    });
  } catch (error) {
    return fail('save', [{ code: 'SAVE_FAILED', message: `The import could not be saved: ${reasonOf(error)}. ${storedFileNote}` }]);
  }
  if (!outcome.ok) return fail('save', outcome.problems);

  // 6.
  return { ok: true, info: outcome.info };
}
