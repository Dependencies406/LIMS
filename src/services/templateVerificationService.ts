/**
 * templateVerificationService.ts
 *
 * Phase 80H (owner rulings V43, V46-V55; ADR-018 D11 storage pattern): the
 * Firestore side of a template verification by the new process. No screen uses
 * it yet (80I), no report (80J).
 *
 * EVIDENCE (Phase 80H2, V57-V60). A hand value comes with its calculator photo
 * in one submission (required for a numeric step, optional for a text step):
 * the service checks everything on a read, uploads the photo to Firebase
 * Storage at templateVerifications/{id}/evidence/{entryId}/{sha256} (V62) exactly as given,
 * then writes the entry in a transaction, naming the photo and the SHA-256 of
 * its bytes; if the transaction fails, the photo is removed. Deleting a draft
 * deletes its photos after the transaction (deleteLeftoverEvidence removes any
 * left behind).
 *
 * WHERE THINGS ARE.
 *   templateVerificationRanges/{templateId}  the ranges (TemplateRanges as
 *     JSON text) a new verification of the template is generated from.
 *   templateVerifications/{id}  one record per verification of a published
 *     Recorder Template version: `${templateId}_v${version}` (correctionNo 1),
 *     then `${templateId}_v${version}_c${n}` (n = 2, 3, ...) for a correction
 *     of the newest APPROVED record of the version, which `supersedes` names.
 *     One open (draft or prepared) record per version at a time.
 *   templateVerifications/{id}/entries/s{stepNo}_{n}  one hand value, never
 *     changed: a correction is the next n of the step, and the latest (highest
 *     n) is the step's value.
 *   templateVerifications/{id}/cpConfirmations/{itemKey}_{n}  one confirmation
 *     of a formula against the calibration procedure, never changed; the latest
 *     counts.
 *
 * THE ORDER OF WORK. createDraft (or createCorrection) -> saveSets, any number
 * of times -> lockSets (the plan is built from the locked sets) ->
 * confirmSample -> submitEntry in step order (V7) and submitCorrection ->
 * setCalculator, setPlatformValidationReport -> signPrepared (status
 * 'prepared') -> confirmFormula for every formula by the approver (on a draft
 * or a prepared record) -> approve (status 'approved', with the conclusion,
 * V54). A draft may be deleted with everything under it (V55); a prepared or
 * an approved record is never deleted, and an approved record never changes.
 *
 * Every function refuses here first, naming the record and the reason, and
 * then writes nothing; firestore.rules is the last line, not the only one.
 *
 * TRANSACTIONS. Every write is one runTransaction, all reads first (Firestore
 * refuses a transaction read after a write). Hand values and confirmations are
 * read BY ID inside the transaction (s{k}_1, s{k}_2, ... until one does not
 * exist), so the transaction has also read the next id as free. Three answers
 * come from outside a transaction, which cannot run a query: the published
 * version (recorderTemplateService.getVersion; a published version never
 * changes), the records of a version (createCorrection: the transaction then
 * refuses if the new correction's id exists or the corrected record is not
 * approved), and the documents found under a record (deleteDraft, deleted
 * together with the ones read by id).
 *
 * SIZE. No record is written over MAX_DOSSIER_DOCUMENT_BYTES, measured by
 * documentBytes on the record as this file returns it (dates as JSON text,
 * which is longer than a stored Timestamp). The refusal names the record and
 * its size.
 *
 * Dates are Firestore Timestamps in the stored documents (serverTimestamp()
 * for createdAt, updatedAt, setsLockedAt, sampleConfirmedAt, enteredAt and
 * confirmedAt; the client's clock for a set edit's editedAt, since a list
 * cannot hold serverTimestamp(); a signature's signedDate as given) and Date
 * here. A missing or unreadable date is an error, never replaced by "now".
 */

import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  Timestamp,
  storage,
  storageRef,
  uploadBytesResumable,
  deleteObject,
} from './firebase';
import { getMetadata, listAll } from 'firebase/storage';
import type { RecorderTemplate, RecorderTemplateVersion } from '../types';
import type {
  CpConfirmation,
  HandEntry,
  ReturnToDraftEntry,
  SetEdit,
  TemplateVerification,
  TemplateVerificationStatus,
  VerificationConclusion,
  VerificationEvidence,
  VerificationSignature,
} from '../types/templateVerification';
import { recorderTemplateService } from './recorderTemplateService';
import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './templateVerification/documentSize';
import { buildCalculationInventory, type CalculationInventory } from './templateVerification/calculationInventory';
import type { CoverageReport } from './templateVerification/mockupGenerator';
import type { MockInputSet } from './templateVerification/mockupInputSet';
import type { TemplateRanges } from './templateVerification/mockupRanges';
import type { SamplePlan } from './templateVerification/samplePlan';
import {
  EVIDENCE_ENTRY_ID_PATTERN,
  classifyEvidenceFiles,
  type EvidenceEntryState,
  type EvidenceFile,
} from './templateVerification/evidenceCleanup';
import {
  MAX_EVIDENCE_BYTES,
  evidenceFileNameOf,
  evidenceFolderOf,
  evidenceIssue,
  evidencePathOf,
  isEvidenceContentType,
  isNumericStep,
  sha256HexOf,
  type EvidenceContentType,
} from './templateVerification/verificationEvidence';
import {
  assertJsonSafe,
  buildDraftContent,
  conclusionOf,
  confirmationIdOf,
  diffSets,
  entryIdOf,
  handValueTextIssue,
  orderLikeGenerated,
  planFromSets,
  verificationIdOf,
  type DraftContent,
  type SetDifference,
} from './templateVerification/verificationRecord';

export const TEMPLATE_VERIFICATIONS_COLLECTION = 'templateVerifications';
export const TEMPLATE_VERIFICATION_RANGES_COLLECTION = 'templateVerificationRanges';
export const VERIFICATION_ENTRIES_SUBCOLLECTION = 'entries';
export const VERIFICATION_CONFIRMATIONS_SUBCOLLECTION = 'cpConfirmations';
/** The most characters (after trimming) of a calculator, Platform Validation Report, reason, CP clause, description or note. */
export const MAX_VERIFICATION_TEXT_LENGTH = 300;
/** Firestore's limit on the writes of one transaction (deleteDraft). */
export const MAX_TRANSACTION_WRITES = 500;

/** templateVerificationRanges/{templateId}, as this file returns it. */
export interface StoredTemplateRanges {
  templateId: string;
  ranges: TemplateRanges;
  updatedAt: Date;
  updatedBy: string;
}

/** What the approver states about one formula (confirmFormula). */
export interface FormulaConfirmationInput {
  /** The formula (and its template decimals) is correct per the calibration procedure. */
  conforms: boolean;
  /** The CP clause it was checked against (V41). */
  cpClause: string;
  /** What the function does: required for a function (V51), null for a column or a summary. */
  description: string | null;
  note: string | null;
  /** Why it replaces the earlier confirmation: required from the item's second confirmation, null for the first. */
  reason: string | null;
}

type StoredData = Record<string, any>;
type Transaction = Parameters<Parameters<typeof runTransaction>[1]>[0];

const NOTHING_WRITTEN = 'Nothing was written.';
const STATUSES: readonly TemplateVerificationStatus[] = ['draft', 'prepared', 'approved'];

const recordRef = (id: string) => doc(db, TEMPLATE_VERIFICATIONS_COLLECTION, id);
const rangesRef = (templateId: string) => doc(db, TEMPLATE_VERIFICATION_RANGES_COLLECTION, templateId);
const entryRef = (id: string, entryId: string) =>
  doc(db, TEMPLATE_VERIFICATIONS_COLLECTION, id, VERIFICATION_ENTRIES_SUBCOLLECTION, entryId);
const confirmationRef = (id: string, confirmationId: string) =>
  doc(db, TEMPLATE_VERIFICATIONS_COLLECTION, id, VERIFICATION_CONFIRMATIONS_SUBCOLLECTION, confirmationId);

const recordName = (id: string): string => `Template verification '${id}'`;
const rangesName = (templateId: string): string => `The ranges of template '${templateId}'`;
const reasonOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const sentence = (text: string): string => (/[.!?]$/.test(text) ? text : `${text}.`);
const quoted = (ids: readonly string[]): string => ids.map((id) => `'${id}'`).join(', ');

/** `<subject> <action>: <why>. Nothing was written.` */
function refusal(subject: string, action: string, why: string): Error {
  return new Error(`${subject} ${action}: ${sentence(why)} ${NOTHING_WRITTEN}`);
}

// -- Reading ------------------------------------------------------------------------

const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown): value is string | null => value === null || typeof value === 'string';

function unreadable(subject: string, field: string): Error {
  return new Error(`${subject} cannot be read: ${field} is missing or not of its type.`);
}

function toDate(value: unknown, field: string, subject: string): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate === 'function') {
    const date = (value as { toDate: () => unknown }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) return date;
  }
  throw new Error(`${subject} cannot be read: ${field} is not a date.`);
}

function toDateOrNull(value: unknown, field: string, subject: string): Date | null {
  return value === null ? null : toDate(value, field, subject);
}

function documentToSignature(value: unknown, field: string, subject: string): VerificationSignature | null {
  if (value === null) return null;
  if (value === undefined || typeof value !== 'object') throw unreadable(subject, field);
  const data = value as StoredData;
  if (!isText(data.signatureData) || !isText(data.signerName) || !isText(data.signedByUid)) throw unreadable(subject, field);
  if (data.signerPosition !== undefined && !isText(data.signerPosition)) throw unreadable(subject, `${field}.signerPosition`);
  return {
    signatureData: data.signatureData,
    signerName: data.signerName,
    signedDate: toDate(data.signedDate, `${field}.signedDate`, subject),
    ...(data.signerPosition !== undefined ? { signerPosition: data.signerPosition as string } : {}),
    signedByUid: data.signedByUid,
  };
}

const RECORD_TEXT_FIELDS = [
  'templateId',
  'templateName',
  'snapshotJson',
  'rangesJson',
  'generatedReportJson',
  'acceptanceCriterionJson',
  'setsJson',
  'createdBy',
  'updatedBy',
] as const;
const RECORD_TEXT_OR_NULL_FIELDS = [
  'supersedes',
  'correctionReason',
  'setsLockedBy',
  'planJson',
  'sampleConfirmedBy',
  'calculatorUsed',
  'platformValidationReport',
  'conclusionJson',
] as const;
const RECORD_NUMBER_FIELDS = ['version', 'correctionNo', 'seed'] as const;

function documentToVerification(data: StoredData, id: string): TemplateVerification {
  const subject = recordName(id);
  for (const field of RECORD_TEXT_FIELDS) if (!isText(data[field])) throw unreadable(subject, field);
  for (const field of RECORD_TEXT_OR_NULL_FIELDS) if (!isTextOrNull(data[field])) throw unreadable(subject, field);
  for (const field of RECORD_NUMBER_FIELDS) if (typeof data[field] !== 'number') throw unreadable(subject, field);
  if (!STATUSES.includes(data.status)) throw unreadable(subject, 'status');
  if (!Array.isArray(data.setEdits)) throw unreadable(subject, 'setEdits');
  // V116: records stored before 80J2 have no cpCode field; missing reads as null.
  if (data.cpCode !== undefined && !isTextOrNull(data.cpCode)) throw unreadable(subject, 'cpCode');
  return {
    id,
    templateId: data.templateId,
    templateName: data.templateName,
    version: data.version,
    correctionNo: data.correctionNo,
    supersedes: data.supersedes,
    correctionReason: data.correctionReason,
    status: data.status,
    snapshotJson: data.snapshotJson,
    rangesJson: data.rangesJson,
    seed: data.seed,
    generatedReportJson: data.generatedReportJson,
    acceptanceCriterionJson: data.acceptanceCriterionJson,
    setsJson: data.setsJson,
    setEdits: data.setEdits.map((edit: StoredData, i: number): SetEdit => {
      const field = `setEdits[${i}]`;
      if (
        edit === null ||
        typeof edit !== 'object' ||
        !isText(edit.setId) ||
        !isText(edit.path) ||
        !isText(edit.originalJson) ||
        !isText(edit.valueJson) ||
        !isText(edit.editedBy)
      ) {
        throw unreadable(subject, field);
      }
      return {
        setId: edit.setId,
        path: edit.path,
        originalJson: edit.originalJson,
        valueJson: edit.valueJson,
        editedBy: edit.editedBy,
        editedAt: toDate(edit.editedAt, `${field}.editedAt`, subject),
      };
    }),
    setsLockedAt: toDateOrNull(data.setsLockedAt, 'setsLockedAt', subject),
    setsLockedBy: data.setsLockedBy,
    planJson: data.planJson,
    sampleConfirmedAt: toDateOrNull(data.sampleConfirmedAt, 'sampleConfirmedAt', subject),
    sampleConfirmedBy: data.sampleConfirmedBy,
    calculatorUsed: data.calculatorUsed,
    platformValidationReport: data.platformValidationReport,
    cpCode: data.cpCode === undefined ? null : data.cpCode,
    preparedSignature: documentToSignature(data.preparedSignature, 'preparedSignature', subject),
    approvedSignature: documentToSignature(data.approvedSignature, 'approvedSignature', subject),
    conclusionJson: data.conclusionJson,
    ...(data.returnsToDraft !== undefined ? { returnsToDraft: documentToReturns(data.returnsToDraft, subject) } : {}),
    createdAt: toDate(data.createdAt, 'createdAt', subject),
    createdBy: data.createdBy,
    updatedAt: toDate(data.updatedAt, 'updatedAt', subject),
    updatedBy: data.updatedBy,
  };
}

/** App fix 42: the record's returns to draft, each entry checked. */
function documentToReturns(value: unknown, subject: string): ReturnToDraftEntry[] {
  if (!Array.isArray(value)) throw unreadable(subject, 'returnsToDraft');
  return value.map((entry: StoredData, i: number): ReturnToDraftEntry => {
    if (
      entry === null ||
      typeof entry !== 'object' ||
      !isText(entry.reason) ||
      !isText(entry.byUid) ||
      !isText(entry.at) ||
      !isText(entry.preparerUid)
    ) {
      throw unreadable(subject, `returnsToDraft[${i}]`);
    }
    return { reason: entry.reason, byUid: entry.byUid, at: entry.at, preparerUid: entry.preparerUid };
  });
}

function documentToEntry(data: StoredData, entryId: string, recordId: string): HandEntry {
  const subject = `Hand value '${entryId}' of ${recordName(recordId)}`;
  if (!Number.isInteger(data.stepNo) || !Number.isInteger(data.n) || entryIdOf(data.stepNo, data.n) !== entryId) {
    throw unreadable(subject, 'stepNo or n');
  }
  if (data.kind !== 'entry' && data.kind !== 'correction') throw unreadable(subject, 'kind');
  if (!isText(data.valueText)) throw unreadable(subject, 'valueText');
  if (!isTextOrNull(data.correctsEntryId)) throw unreadable(subject, 'correctsEntryId');
  if (!isTextOrNull(data.reason)) throw unreadable(subject, 'reason');
  if (!isText(data.enteredBy)) throw unreadable(subject, 'enteredBy');
  const enteredAt = toDate(data.enteredAt, 'enteredAt', subject);
  return {
    id: entryId,
    stepNo: data.stepNo,
    n: data.n,
    kind: data.kind,
    valueText: data.valueText,
    correctsEntryId: data.correctsEntryId,
    reason: data.reason,
    enteredBy: data.enteredBy,
    enteredAt,
    evidence: documentToEvidence(data.evidence, entryId, recordId, subject),
  };
}

const EVIDENCE_KEYS = ['bytes', 'contentType', 'fileName', 'path', 'sha256'] as const;
const SHA256_PATTERN = /^[0-9A-F]{64}$/;

/** An entry's `evidence`: present; null, or exactly the five keys naming this entry's photo. */
function documentToEvidence(value: unknown, entryId: string, recordId: string, subject: string): VerificationEvidence | null {
  if (value === null) return null;
  if (value === undefined || typeof value !== 'object' || Array.isArray(value)) throw unreadable(subject, 'evidence');
  const data = value as StoredData;
  if (Object.keys(data).sort().join(',') !== EVIDENCE_KEYS.join(',')) throw unreadable(subject, 'evidence');
  if (!isEvidenceContentType(data.contentType)) throw unreadable(subject, 'evidence');
  if (!isText(data.sha256) || !SHA256_PATTERN.test(data.sha256)) throw unreadable(subject, 'evidence');
  if (data.path !== evidencePathOf(recordId, entryId, data.sha256)) throw unreadable(subject, 'evidence');
  if (data.fileName !== evidenceFileNameOf(entryId, data.contentType)) throw unreadable(subject, 'evidence');
  if (!Number.isInteger(data.bytes) || data.bytes < 1 || data.bytes > MAX_EVIDENCE_BYTES) throw unreadable(subject, 'evidence');
  return { path: data.path, fileName: data.fileName, contentType: data.contentType, bytes: data.bytes, sha256: data.sha256 };
}

function documentToConfirmation(data: StoredData, confirmationId: string, recordId: string): CpConfirmation {
  const subject = `Formula confirmation '${confirmationId}' of ${recordName(recordId)}`;
  if (!isText(data.itemKey) || !Number.isInteger(data.n) || confirmationIdOf(data.itemKey, data.n) !== confirmationId) {
    throw unreadable(subject, 'itemKey or n');
  }
  if (typeof data.conforms !== 'boolean') throw unreadable(subject, 'conforms');
  if (!isText(data.cpClause)) throw unreadable(subject, 'cpClause');
  if (!isText(data.numberFormatJson)) throw unreadable(subject, 'numberFormatJson');
  if (!isTextOrNull(data.description)) throw unreadable(subject, 'description');
  if (!isTextOrNull(data.note)) throw unreadable(subject, 'note');
  if (!isTextOrNull(data.reason)) throw unreadable(subject, 'reason');
  if (!isText(data.confirmedBy)) throw unreadable(subject, 'confirmedBy');
  return {
    id: confirmationId,
    itemKey: data.itemKey,
    n: data.n,
    conforms: data.conforms,
    cpClause: data.cpClause,
    numberFormatJson: data.numberFormatJson,
    description: data.description,
    note: data.note,
    reason: data.reason,
    confirmedBy: data.confirmedBy,
    confirmedAt: toDate(data.confirmedAt, 'confirmedAt', subject),
  };
}

function documentToRanges(data: StoredData, templateId: string): StoredTemplateRanges {
  const subject = `The ranges stored for template '${templateId}'`;
  if (data.templateId !== templateId) throw unreadable(subject, 'templateId');
  if (!isText(data.rangesJson)) throw unreadable(subject, 'rangesJson');
  if (!isText(data.updatedBy)) throw unreadable(subject, 'updatedBy');
  let ranges: TemplateRanges;
  try {
    ranges = JSON.parse(data.rangesJson) as TemplateRanges;
  } catch {
    throw unreadable(subject, 'rangesJson');
  }
  if (ranges === null || typeof ranges !== 'object' || typeof ranges.templateId !== 'string') {
    throw unreadable(subject, 'the templateId inside rangesJson');
  }
  if (ranges.templateId !== templateId) {
    throw new Error(`${subject} cannot be used: they are the ranges of template '${ranges.templateId}'.`);
  }
  return { templateId, ranges, updatedAt: toDate(data.updatedAt, 'updatedAt', subject), updatedBy: data.updatedBy };
}

async function getVerification(id: string): Promise<TemplateVerification | null> {
  const snapshot = await getDoc(recordRef(id));
  return snapshot.exists() ? documentToVerification(snapshot.data() as StoredData, id) : null;
}

/** The record after a write that has just succeeded. */
async function readBack(id: string): Promise<TemplateVerification> {
  const record = await getVerification(id);
  if (record === null) throw new Error(`${recordName(id)} was written but cannot be read back.`);
  return record;
}

/** Every record of the template, by version, then correction number. */
async function listForTemplate(templateId: string): Promise<TemplateVerification[]> {
  const snapshot = await getDocs(query(collection(db, TEMPLATE_VERIFICATIONS_COLLECTION), where('templateId', '==', templateId)));
  return snapshot.docs
    .map((d) => documentToVerification(d.data() as StoredData, d.id))
    .sort((a, b) => a.version - b.version || a.correctionNo - b.correctionNo);
}

/** Every hand value of the record (entries and corrections), by step, then n. */
async function getEntries(id: string): Promise<HandEntry[]> {
  const snapshot = await getDocs(
    query(collection(db, TEMPLATE_VERIFICATIONS_COLLECTION, id, VERIFICATION_ENTRIES_SUBCOLLECTION)),
  );
  return snapshot.docs
    .map((d) => documentToEntry(d.data() as StoredData, d.id, id))
    .sort((a, b) => a.stepNo - b.stepNo || a.n - b.n);
}

/** Every formula confirmation of the record, by item key, then n. */
async function getConfirmations(id: string): Promise<CpConfirmation[]> {
  const snapshot = await getDocs(
    query(collection(db, TEMPLATE_VERIFICATIONS_COLLECTION, id, VERIFICATION_CONFIRMATIONS_SUBCOLLECTION)),
  );
  return snapshot.docs
    .map((d) => documentToConfirmation(d.data() as StoredData, d.id, id))
    .sort((a, b) => (a.itemKey < b.itemKey ? -1 : a.itemKey > b.itemKey ? 1 : a.n - b.n));
}

async function getRanges(templateId: string): Promise<StoredTemplateRanges | null> {
  const snapshot = await getDoc(rangesRef(templateId));
  return snapshot.exists() ? documentToRanges(snapshot.data() as StoredData, templateId) : null;
}

/** Ids of the documents under `id`/`subcollection`. A query: not part of any transaction. */
async function idsUnder(id: string, subcollection: string): Promise<string[]> {
  const snapshot = await getDocs(query(collection(db, TEMPLATE_VERIFICATIONS_COLLECTION, id, subcollection)));
  return snapshot.docs.map((d) => d.id);
}

// -- Checks shared by the writes ----------------------------------------------------

function requireDocumentId(value: unknown, what: string, subject: string, action: string): void {
  if (typeof value !== 'string' || value === '' || value.includes('/')) {
    throw refusal(subject, action, `${what} ${JSON.stringify(value) ?? String(value)} is not a document id`);
  }
}

function requireUid(uid: unknown, subject: string, action: string): void {
  if (typeof uid !== 'string' || uid === '') throw refusal(subject, action, 'no signed-in user was given');
}

function requireVersion(version: unknown, subject: string, action: string): void {
  if (!Number.isInteger(version) || (version as number) < 1) {
    throw refusal(subject, action, `the version ${String(version)} is not a whole number of 1 or more`);
  }
}

/** The text trimmed; refuses anything but text of 1 to MAX_VERIFICATION_TEXT_LENGTH characters after trimming. */
function trimmedText(value: unknown, what: string, subject: string, action: string): string {
  if (typeof value !== 'string') throw refusal(subject, action, `${what} is not text`);
  const text = value.trim();
  if (text === '') throw refusal(subject, action, `${what} is blank`);
  if (text.length > MAX_VERIFICATION_TEXT_LENGTH) {
    throw refusal(subject, action, `${what} is ${text.length} characters, over the ${MAX_VERIFICATION_TEXT_LENGTH} allowed`);
  }
  return text;
}

function existingRecord(snapshot: { exists(): boolean; data(): StoredData | undefined }, id: string, action: string): TemplateVerification {
  if (!snapshot.exists()) throw refusal(recordName(id), action, 'it does not exist');
  return documentToVerification(snapshot.data() as StoredData, id);
}

function refuseUnlessStatus(record: TemplateVerification, allowed: readonly TemplateVerificationStatus[], action: string): void {
  if (allowed.includes(record.status)) return;
  const why =
    record.status === 'approved'
      ? 'it is approved, and an approved record never changes (start a correction instead)'
      : record.status === 'prepared'
        ? 'it is prepared (signed by the preparer), and only a draft can be changed or deleted'
        : 'it is a draft; the preparer signs it first';
  throw refusal(recordName(record.id), action, why);
}

const atBy = (at: Date | null, by: string | null): string => `at ${at ? at.toISOString() : '(no date)'} by '${by ?? '(nobody)'}'`;

function refuseUnlessUnlocked(record: TemplateVerification, action: string): void {
  if (record.setsLockedAt !== null) {
    throw refusal(
      recordName(record.id),
      action,
      `its test sets were locked ${atBy(record.setsLockedAt, record.setsLockedBy)}, and locked sets never change`,
    );
  }
}

/** The plan of a record whose test sets are locked. */
function planOf(record: TemplateVerification, action: string): SamplePlan {
  if (record.setsLockedAt === null || record.planJson === null) {
    throw refusal(recordName(record.id), action, 'its test sets are not locked yet, so it has no plan');
  }
  return JSON.parse(record.planJson) as SamplePlan;
}

/** The plan of a record whose sample is confirmed (hand values may be entered). */
function confirmedPlanOf(record: TemplateVerification, action: string): SamplePlan {
  const plan = planOf(record, action);
  if (record.sampleConfirmedAt === null) {
    throw refusal(recordName(record.id), action, 'its sample (the plan) is not confirmed yet');
  }
  return plan;
}

function inventoryOf(record: TemplateVerification): CalculationInventory {
  return buildCalculationInventory(JSON.parse(record.snapshotJson) as RecorderTemplate);
}

function refuseStepOutsidePlan(record: TemplateVerification, plan: SamplePlan, stepNo: number, action: string): void {
  if (stepNo < 1 || stepNo > plan.steps.length) {
    throw refusal(recordName(record.id), action, `its plan has steps 1 to ${plan.steps.length}`);
  }
}

function refuseOverSize(record: TemplateVerification, action: string): void {
  const bytes = documentBytes(record);
  if (bytes > MAX_DOSSIER_DOCUMENT_BYTES) {
    throw refusal(
      recordName(record.id),
      action,
      `the record would be ${bytes} bytes, over the ${MAX_DOSSIER_DOCUMENT_BYTES} a record document may hold`,
    );
  }
}

/** The signature as stored: refuses one that is not the caller's or lacks a drawing, a name or a date. */
function checkedSignature(signature: unknown, uid: string, subject: string, action: string): VerificationSignature {
  if (signature === null || typeof signature !== 'object') throw refusal(subject, action, 'no signature was given');
  const { signatureData, signerName, signedDate, signerPosition, signedByUid } = signature as Partial<VerificationSignature>;
  if (signedByUid !== uid) {
    throw refusal(subject, action, `the signature is of user '${String(signedByUid)}', not of the user signing ('${uid}')`);
  }
  if (typeof signatureData !== 'string' || signatureData === '') throw refusal(subject, action, 'the signature has no drawing');
  if (typeof signerName !== 'string' || signerName.trim() === '') throw refusal(subject, action, 'the signature has no signer name');
  if (!(signedDate instanceof Date) || Number.isNaN(signedDate.getTime())) {
    throw refusal(subject, action, 'the signature has no valid date');
  }
  if (signerPosition !== undefined && typeof signerPosition !== 'string') {
    throw refusal(subject, action, 'the signer position is not text');
  }
  return {
    signatureData,
    signerName,
    signedDate,
    ...(signerPosition !== undefined ? { signerPosition } : {}),
    signedByUid: uid,
  };
}

function signatureToDocument(signature: VerificationSignature): StoredData {
  return {
    signatureData: signature.signatureData,
    signerName: signature.signerName,
    signedDate: Timestamp.fromDate(signature.signedDate),
    ...(signature.signerPosition !== undefined ? { signerPosition: signature.signerPosition } : {}),
    signedByUid: signature.signedByUid,
  };
}

function setEditToDocument(edit: SetEdit): StoredData {
  return {
    setId: edit.setId,
    path: edit.path,
    originalJson: edit.originalJson,
    valueJson: edit.valueJson,
    editedBy: edit.editedBy,
    editedAt: Timestamp.fromDate(edit.editedAt),
  };
}

/** Every entry of step `stepNo`, read by id inside the transaction: s{k}_1, s{k}_2, ... until one does not exist. */
async function stepEntries(transaction: Transaction, id: string, stepNo: number): Promise<HandEntry[]> {
  const entries: HandEntry[] = [];
  for (let n = 1; ; n += 1) {
    const entryId = entryIdOf(stepNo, n);
    const snapshot = await transaction.get(entryRef(id, entryId));
    if (!snapshot.exists()) return entries;
    entries.push(documentToEntry(snapshot.data() as StoredData, entryId, id));
  }
}

/** Every confirmation of the item, read by id inside the transaction: {key}_1, {key}_2, ... until one does not exist. */
async function itemConfirmations(transaction: Transaction, id: string, itemKey: string): Promise<CpConfirmation[]> {
  const confirmations: CpConfirmation[] = [];
  for (let n = 1; ; n += 1) {
    const confirmationId = confirmationIdOf(itemKey, n);
    const snapshot = await transaction.get(confirmationRef(id, confirmationId));
    if (!snapshot.exists()) return confirmations;
    confirmations.push(documentToConfirmation(snapshot.data() as StoredData, confirmationId, id));
  }
}

/** The published version the record is of: refuses a version that is not published or not what it says it is. */
async function publishedVersion(templateId: string, version: number, subject: string, action: string): Promise<RecorderTemplateVersion> {
  const published = await recorderTemplateService.getVersion(templateId, version);
  if (published === null) throw refusal(subject, action, `version ${version} of template '${templateId}' is not published`);
  if (
    published.templateId !== templateId ||
    published.version !== version ||
    published.snapshot.id !== templateId ||
    published.snapshot.version !== version
  ) {
    throw refusal(
      subject,
      action,
      `the published version document '${published.id}' is not version ${version} of template '${templateId}' ` +
        `(it holds template '${published.snapshot.id}', version ${String(published.snapshot.version)})`,
    );
  }
  return published;
}

/** The ranges a new record is generated from: refuses when none are stored for the template. */
function rangesFrom(snapshot: { exists(): boolean; data(): StoredData | undefined }, templateId: string, id: string, action: string): TemplateRanges {
  if (!snapshot.exists()) {
    throw refusal(
      recordName(id),
      action,
      `no ranges are stored for template '${templateId}' (${TEMPLATE_VERIFICATION_RANGES_COLLECTION}/${templateId}); save the ranges first`,
    );
  }
  try {
    return documentToRanges(snapshot.data() as StoredData, templateId).ranges;
  } catch (error) {
    throw refusal(recordName(id), action, reasonOf(error));
  }
}

interface DraftArguments {
  id: string;
  published: RecorderTemplateVersion;
  ranges: TemplateRanges;
  correctionNo: number;
  supersedes: string | null;
  correctionReason: string | null;
  uid: string;
  action: string;
}

/** The stored document of a new draft: the content generated afresh (V18 refusal included), nothing else filled in. */
function draftDocument(args: DraftArguments): StoredData {
  const { id, published, ranges, correctionNo, supersedes, correctionReason, uid, action } = args;
  let content: DraftContent;
  try {
    content = buildDraftContent(published.snapshot, ranges);
  } catch (error) {
    throw refusal(recordName(id), action, reasonOf(error));
  }
  const now = new Date();
  const record: TemplateVerification = {
    id,
    templateId: published.templateId,
    templateName: published.snapshot.name,
    version: published.version,
    correctionNo,
    supersedes,
    correctionReason,
    status: 'draft',
    ...content,
    setEdits: [],
    setsLockedAt: null,
    setsLockedBy: null,
    planJson: null,
    sampleConfirmedAt: null,
    sampleConfirmedBy: null,
    calculatorUsed: null,
    platformValidationReport: null,
    cpCode: null,
    preparedSignature: null,
    approvedSignature: null,
    conclusionJson: null,
    createdAt: now,
    createdBy: uid,
    updatedAt: now,
    updatedBy: uid,
  };
  refuseOverSize(record, action);
  return {
    templateId: record.templateId,
    templateName: record.templateName,
    version: record.version,
    correctionNo,
    supersedes,
    correctionReason,
    status: 'draft',
    snapshotJson: content.snapshotJson,
    rangesJson: content.rangesJson,
    seed: content.seed,
    generatedReportJson: content.generatedReportJson,
    acceptanceCriterionJson: content.acceptanceCriterionJson,
    setsJson: content.setsJson,
    setEdits: [],
    setsLockedAt: null,
    setsLockedBy: null,
    planJson: null,
    sampleConfirmedAt: null,
    sampleConfirmedBy: null,
    calculatorUsed: null,
    platformValidationReport: null,
    cpCode: null,
    preparedSignature: null,
    approvedSignature: null,
    conclusionJson: null,
    createdAt: serverTimestamp(),
    createdBy: uid,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

// -- Ranges -------------------------------------------------------------------------

/** Stores the ranges a new verification of the template is generated from (replacing any earlier ones). */
async function saveRanges(templateId: string, ranges: TemplateRanges, uid: string): Promise<StoredTemplateRanges> {
  const subject = rangesName(templateId);
  const action = 'were not saved';
  requireDocumentId(templateId, 'the template id', subject, action);
  requireUid(uid, subject, action);
  if (ranges === null || typeof ranges !== 'object' || Array.isArray(ranges)) throw refusal(subject, action, 'no ranges were given');
  if (ranges.templateId !== templateId) {
    throw refusal(subject, action, `they are the ranges of template '${String(ranges.templateId)}'`);
  }
  try {
    assertJsonSafe(ranges, 'The range set');
  } catch (error) {
    throw refusal(subject, action, reasonOf(error));
  }
  const rangesJson = JSON.stringify(ranges);
  const bytes = documentBytes({ templateId, rangesJson, updatedAt: new Date(), updatedBy: uid });
  if (bytes > MAX_DOSSIER_DOCUMENT_BYTES) {
    throw refusal(subject, action, `the document would be ${bytes} bytes, over the ${MAX_DOSSIER_DOCUMENT_BYTES} a document may hold`);
  }
  await runTransaction(db, async (transaction) => {
    transaction.set(rangesRef(templateId), { templateId, rangesJson, updatedAt: serverTimestamp(), updatedBy: uid });
  });
  const stored = await getRanges(templateId);
  if (stored === null) throw new Error(`${subject} were written but cannot be read back.`);
  return stored;
}

// -- Creating a record --------------------------------------------------------------

/** The first verification of a published version: `${templateId}_v${version}`, generated from the stored ranges. */
async function createDraft(templateId: string, version: number, uid: string): Promise<TemplateVerification> {
  const action = 'was not created';
  const early = `A template verification of template '${String(templateId)}' version ${String(version)}`;
  requireDocumentId(templateId, 'the template id', early, action);
  requireVersion(version, early, action);
  const id = verificationIdOf(templateId, version, 1);
  requireUid(uid, recordName(id), action);
  const published = await publishedVersion(templateId, version, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const rangesSnapshot = await transaction.get(rangesRef(templateId));
    const current = await transaction.get(recordRef(id));
    if (current.exists()) {
      const status = (current.data() as StoredData).status;
      throw refusal(recordName(id), action, `it already exists (status '${String(status)}')`);
    }
    const ranges = rangesFrom(rangesSnapshot, templateId, id, action);
    transaction.set(
      recordRef(id),
      draftDocument({ id, published, ranges, correctionNo: 1, supersedes: null, correctionReason: null, uid, action }),
    );
  });
  return readBack(id);
}

/**
 * A correction of the newest approved record of the version (ADR-018 D11):
 * `${templateId}_v${version}_c${n}`, generated afresh from the stored ranges.
 * Nothing is copied from the corrected record (whether entries or confirmations
 * should be is not decided).
 */
async function createCorrection(templateId: string, version: number, reason: string, uid: string): Promise<TemplateVerification> {
  const action = 'was not created';
  const subject = `A correction of template '${String(templateId)}' version ${String(version)}`;
  requireDocumentId(templateId, 'the template id', subject, action);
  requireVersion(version, subject, action);
  requireUid(uid, subject, action);
  const correctionReason = trimmedText(reason, 'the reason for the correction', subject, action);
  const records = (await listForTemplate(templateId)).filter((record) => record.version === version);
  const open = records.filter((record) => record.status !== 'approved');
  if (open.length > 0) {
    throw refusal(
      subject,
      action,
      `${open.map((record) => `'${record.id}' (${record.status})`).join(', ')} is not approved yet; ` +
        'one open record per version: approve or delete it first',
    );
  }
  const approved = records.filter((record) => record.status === 'approved');
  if (approved.length === 0) throw refusal(subject, action, 'the version has no approved record to correct');
  const newest = approved.reduce((a, b) => (b.correctionNo > a.correctionNo ? b : a));
  const correctionNo = 1 + Math.max(...records.map((record) => record.correctionNo));
  const id = verificationIdOf(templateId, version, correctionNo);
  const published = await publishedVersion(templateId, version, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const rangesSnapshot = await transaction.get(rangesRef(templateId));
    const current = await transaction.get(recordRef(id));
    const supersededSnapshot = await transaction.get(recordRef(newest.id));
    if (current.exists()) throw refusal(recordName(id), action, 'it already exists; reload and try again');
    if (!supersededSnapshot.exists()) throw refusal(recordName(id), action, `the record it corrects, '${newest.id}', no longer exists`);
    const superseded = documentToVerification(supersededSnapshot.data() as StoredData, newest.id);
    if (superseded.status !== 'approved' || superseded.templateId !== templateId || superseded.version !== version) {
      throw refusal(recordName(id), action, `the record it corrects, '${newest.id}', is not an approved record of this version`);
    }
    const ranges = rangesFrom(rangesSnapshot, templateId, id, action);
    transaction.set(
      recordRef(id),
      draftDocument({ id, published, ranges, correctionNo, supersedes: newest.id, correctionReason, uid, action }),
    );
  });
  return readBack(id);
}

// -- The test sets ------------------------------------------------------------------

/**
 * Stores edited test sets: one SetEdit per value that differs from the generated
 * set (an earlier SetEdit of the same value is kept with its editedBy and
 * editedAt). Refuses another set list or a changed set shape (diffSets).
 */
async function saveSets(id: string, sets: MockInputSet[], uid: string): Promise<TemplateVerification> {
  const action = 'cannot take edited test sets';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  if (!Array.isArray(sets)) throw refusal(recordName(id), action, 'the sets are not a list');
  const editedAt = new Date();
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    refuseUnlessStatus(record, ['draft'], action);
    refuseUnlessUnlocked(record, action);
    const generated = (JSON.parse(record.generatedReportJson) as CoverageReport).sets.map(({ set }) => set);
    let differences: SetDifference[];
    let ordered: MockInputSet[];
    try {
      differences = diffSets(generated, sets);
      ordered = orderLikeGenerated(generated, sets);
    } catch (error) {
      throw refusal(recordName(id), action, reasonOf(error));
    }
    const earlier = new Map(record.setEdits.map((edit) => [JSON.stringify([edit.setId, edit.path]), edit]));
    const setEdits: SetEdit[] = differences.map((difference) => {
      const kept = earlier.get(JSON.stringify([difference.setId, difference.path]));
      return kept !== undefined && kept.valueJson === difference.valueJson && kept.originalJson === difference.originalJson
        ? kept
        : { ...difference, editedBy: uid, editedAt };
    });
    const setsJson = JSON.stringify(ordered);
    refuseOverSize({ ...record, setsJson, setEdits, updatedAt: new Date(), updatedBy: uid }, action);
    transaction.update(recordRef(id), {
      setsJson,
      setEdits: setEdits.map(setEditToDocument),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readBack(id);
}

/** Locks the test sets and stores the plan built from them; refuses sets that no longer cover every outcome. */
async function lockSets(id: string, uid: string): Promise<TemplateVerification> {
  const action = 'cannot have its test sets locked';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    refuseUnlessStatus(record, ['draft'], action);
    refuseUnlessUnlocked(record, action);
    let plan: SamplePlan;
    try {
      plan = planFromSets(
        JSON.parse(record.snapshotJson) as RecorderTemplate,
        JSON.parse(record.setsJson) as MockInputSet[],
        JSON.parse(record.generatedReportJson) as CoverageReport,
      );
    } catch (error) {
      throw refusal(recordName(id), action, `no plan can be built from its test sets: ${reasonOf(error)}`);
    }
    const planJson = JSON.stringify(plan);
    const now = new Date();
    refuseOverSize({ ...record, planJson, setsLockedAt: now, setsLockedBy: uid, updatedAt: now, updatedBy: uid }, action);
    transaction.update(recordRef(id), {
      setsLockedAt: serverTimestamp(),
      setsLockedBy: uid,
      planJson,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readBack(id);
}

/** The preparer has looked at the plan built from the locked sets; hand values may be entered from now on. */
async function confirmSample(id: string, uid: string): Promise<TemplateVerification> {
  const action = 'cannot have its sample confirmed';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    refuseUnlessStatus(record, ['draft'], action);
    planOf(record, action);
    if (record.sampleConfirmedAt !== null) {
      throw refusal(recordName(id), action, `the sample was confirmed already, ${atBy(record.sampleConfirmedAt, record.sampleConfirmedBy)}`);
    }
    const now = new Date();
    refuseOverSize({ ...record, sampleConfirmedAt: now, sampleConfirmedBy: uid, updatedAt: now, updatedBy: uid }, action);
    transaction.update(recordRef(id), {
      sampleConfirmedAt: serverTimestamp(),
      sampleConfirmedBy: uid,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readBack(id);
}

// -- The texts of a draft -----------------------------------------------------------

type DraftTextField = 'calculatorUsed' | 'platformValidationReport' | 'correctionReason';

async function setDraftText(id: string, field: DraftTextField, what: string, text: string, uid: string): Promise<TemplateVerification> {
  const action = `cannot take ${what}`;
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const value = trimmedText(text, what, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    refuseUnlessStatus(record, ['draft'], action);
    if (field === 'correctionReason' && record.correctionNo === 1) {
      throw refusal(recordName(id), action, 'it is the first verification of its version, not a correction; only a correction has a reason');
    }
    refuseOverSize({ ...record, [field]: value, updatedAt: new Date(), updatedBy: uid }, action);
    transaction.update(recordRef(id), { [field]: value, updatedAt: serverTimestamp(), updatedBy: uid });
  });
  return readBack(id);
}

/** The calculator the hand values were worked out on (V46: it shows at least 10 digits). */
const setCalculator = (id: string, text: string, uid: string) => setDraftText(id, 'calculatorUsed', 'the calculator used', text, uid);
/** The Platform Validation Report the verification relies on (R64). */
const setPlatformValidationReport = (id: string, text: string, uid: string) =>
  setDraftText(id, 'platformValidationReport', 'the Platform Validation Report', text, uid);
/** The reason of a correction (a correction record only). */
const setCorrectionReason = (id: string, text: string, uid: string) =>
  setDraftText(id, 'correctionReason', 'the reason for the correction', text, uid);

/**
 * V116: the CP code and issue (e.g. "SCS-CP-01 Issue 3"), saved while the record is a draft or prepared; approve
 * needs it (V117) and leaves it as it is, so it is frozen from then on. The rules allow it only to a holder of
 * templateVerification.approve.
 */
async function setCpCode(id: string, text: string, uid: string): Promise<TemplateVerification> {
  const action = 'cannot take the CP code';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const value = trimmedText(text, 'the CP code', recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    refuseUnlessStatus(record, ['draft', 'prepared'], action);
    refuseOverSize({ ...record, cpCode: value, updatedAt: new Date(), updatedBy: uid }, action);
    transaction.update(recordRef(id), { cpCode: value, updatedAt: serverTimestamp(), updatedBy: uid });
  });
  return readBack(id);
}

// -- Hand values ----------------------------------------------------------------------

async function readEntry(id: string, entryId: string): Promise<HandEntry> {
  const snapshot = await getDoc(entryRef(id, entryId));
  if (!snapshot.exists()) throw new Error(`Hand value '${entryId}' of ${recordName(id)} was written but cannot be read back.`);
  return documentToEntry(snapshot.data() as StoredData, entryId, id);
}

type DocumentRead = { exists(): boolean; data(): StoredData | undefined };

/** Every entry of step `stepNo` read now, outside a transaction (the pre-check of a correction): s{k}_1, s{k}_2, ... */
async function stepEntriesNow(id: string, stepNo: number): Promise<HandEntry[]> {
  const entries: HandEntry[] = [];
  for (let n = 1; ; n += 1) {
    const entryId = entryIdOf(stepNo, n);
    const snapshot = await getDoc(entryRef(id, entryId));
    if (!snapshot.exists()) return entries;
    entries.push(documentToEntry(snapshot.data() as StoredData, entryId, id));
  }
}

/** 80H's checks of a first hand value, on the documents read (before the upload, and again in the transaction). */
function checkedEntryPlan(
  id: string,
  stepNo: number,
  entryId: string,
  action: string,
  recordSnapshot: DocumentRead,
  existing: DocumentRead,
  previous: DocumentRead | null,
): SamplePlan {
  const record = existingRecord(recordSnapshot, id, action);
  refuseUnlessStatus(record, ['draft'], action);
  const plan = confirmedPlanOf(record, action);
  refuseStepOutsidePlan(record, plan, stepNo, action);
  if (existing.exists()) {
    throw refusal(recordName(id), action, `the step has a hand value already ('${entryId}'), which never changes; enter a correction instead`);
  }
  if (previous !== null && !previous.exists()) {
    throw refusal(recordName(id), action, `step ${stepNo - 1} has no hand value yet; hand values are entered in step order (V7)`);
  }
  return plan;
}

/** 80H's checks of a correction, on the record and the step's chain read (before the upload, and again in the transaction). */
function checkedCorrectionPlan(id: string, stepNo: number, action: string, recordSnapshot: DocumentRead, entries: HandEntry[]): SamplePlan {
  const record = existingRecord(recordSnapshot, id, action);
  refuseUnlessStatus(record, ['draft'], action);
  const plan = confirmedPlanOf(record, action);
  refuseStepOutsidePlan(record, plan, stepNo, action);
  if (entries.length === 0) throw refusal(recordName(id), action, 'the step has no hand value to correct');
  return plan;
}

/** A calculator photo that may be stored. */
interface CheckedPhoto {
  file: Blob;
  contentType: EvidenceContentType;
}

/** V58: a numeric step needs its photo; a text step may have one. Undefined is refused (null means none). */
function checkedPhoto(evidence: unknown, plan: SamplePlan, stepNo: number, id: string, action: string): CheckedPhoto | null {
  if (evidence === undefined) throw refusal(recordName(id), action, 'the photo is not given; pass null for none');
  if (evidence === null) {
    const step = plan.steps.find((candidate) => candidate.stepNo === stepNo);
    if (step !== undefined && isNumericStep(step)) {
      throw refusal(recordName(id), action, `step ${stepNo} is a number; its calculator photo is required (V58)`);
    }
    return null;
  }
  const file = evidence as Blob;
  if (typeof file !== 'object' || typeof file.arrayBuffer !== 'function' || typeof file.type !== 'string' || typeof file.size !== 'number') {
    throw refusal(recordName(id), action, 'the calculator photo is not a file (a Blob)');
  }
  const issue = evidenceIssue(file);
  if (issue !== null) throw refusal(recordName(id), action, issue);
  return { file, contentType: file.type as EvidenceContentType };
}

/** Removes an uploaded photo (best effort); the sentence says whether it was removed. */
async function photoRemoval(path: string): Promise<string> {
  try {
    await deleteObject(storageRef(storage, path));
    return `The calculator photo uploaded to '${path}' was removed.`;
  } catch (error) {
    return `The calculator photo uploaded to '${path}' could not be removed (${reasonOf(error)}); deleting the draft (deleteDraft) removes it.`;
  }
}

/** Uploads the photo exactly as given, with its SHA-256 as custom metadata; refuses (and removes it) if the stored size differs. */
async function storePhoto(id: string, entryId: string, photo: CheckedPhoto, action: string): Promise<VerificationEvidence> {
  const bytes = new Uint8Array(await photo.file.arrayBuffer());
  const sha256 = await sha256HexOf(bytes);
  const path = evidencePathOf(id, entryId, sha256);
  let storedSize: number;
  try {
    const snapshot = await uploadBytesResumable(storageRef(storage, path), bytes, { contentType: photo.contentType, customMetadata: { sha256 } });
    storedSize = snapshot.metadata.size;
  } catch (error) {
    throw refusal(recordName(id), action, `the calculator photo could not be stored at '${path}': ${reasonOf(error)}`);
  }
  if (storedSize !== bytes.length) {
    const removal = await photoRemoval(path);
    throw new Error(
      `${recordName(id)} ${action}: the calculator photo was stored with ${storedSize} bytes, not the ${bytes.length} given. ` +
        `${removal} The hand value was not written.`,
    );
  }
  return { path, fileName: evidenceFileNameOf(entryId, photo.contentType), contentType: photo.contentType, bytes: bytes.length, sha256 };
}

/**
 * The transaction failed after the upload: the photo is removed (best effort) and the error says so. Not when
 * the stored entry of this id names this very file (V62: an identical photo sent twice); that file is kept.
 */
async function withPhotoRemoved(error: unknown, id: string, entryId: string, path: string): Promise<Error> {
  let removal: string;
  try {
    const snapshot = await getDoc(entryRef(id, entryId));
    const evidence: unknown = snapshot.exists() ? (snapshot.data() as StoredData).evidence : null;
    const named = evidence !== null && typeof evidence === 'object' && (evidence as StoredData).path === path;
    removal = named
      ? `The calculator photo uploaded to '${path}' was kept: the stored entry '${entryId}' names it.`
      : await photoRemoval(path);
  } catch (readError) {
    removal =
      `The calculator photo uploaded to '${path}' could not be removed (its entry '${entryId}' could not be read: ${reasonOf(readError)}); ` +
      'deleting the draft (deleteDraft) removes it.';
  }
  if (error instanceof Error) {
    error.message = `${error.message} ${removal}`;
    return error;
  }
  return new Error(`${reasonOf(error)} ${removal}`);
}

/**
 * The first hand value of a step, in step order (V7), exactly as typed; never
 * changed afterwards. With its calculator photo (V58, V59): required for a
 * numeric step, null for none on a text step.
 */
async function submitEntry(id: string, stepNo: number, valueText: string, uid: string, evidence: Blob | null): Promise<HandEntry> {
  const action = `cannot take a hand value for step ${String(stepNo)}`;
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  if (!Number.isInteger(stepNo) || stepNo < 1) throw refusal(recordName(id), action, 'the step number is not a whole number of 1 or more');
  const issue = handValueTextIssue(valueText);
  if (issue !== null) throw refusal(recordName(id), action, `the hand value cannot be stored as typed: ${issue}`);
  const entryId = entryIdOf(stepNo, 1);
  // The pre-check: 80H's transaction checks on a read, before any upload.
  const [recordNow, existingNow, previousNow] = await Promise.all([
    getDoc(recordRef(id)),
    getDoc(entryRef(id, entryId)),
    stepNo > 1 ? getDoc(entryRef(id, entryIdOf(stepNo - 1, 1))) : Promise.resolve(null),
  ]);
  const plan = checkedEntryPlan(id, stepNo, entryId, action, recordNow, existingNow, previousNow);
  const photo = checkedPhoto(evidence, plan, stepNo, id, action);
  const stored = photo === null ? null : await storePhoto(id, entryId, photo, action);
  try {
    await runTransaction(db, async (transaction) => {
      const recordSnapshot = await transaction.get(recordRef(id));
      const existing = await transaction.get(entryRef(id, entryId));
      const previous = stepNo > 1 ? await transaction.get(entryRef(id, entryIdOf(stepNo - 1, 1))) : null;
      checkedEntryPlan(id, stepNo, entryId, action, recordSnapshot, existing, previous);
      transaction.set(entryRef(id, entryId), {
        stepNo,
        n: 1,
        kind: 'entry',
        valueText,
        correctsEntryId: null,
        reason: null,
        enteredBy: uid,
        enteredAt: serverTimestamp(),
        evidence: stored === null ? null : { ...stored },
      });
    });
  } catch (error) {
    if (stored === null) throw error;
    throw await withPhotoRemoved(error, id, entryId, stored.path);
  }
  return readEntry(id, entryId);
}

/**
 * A new value for a step that has one: entry n = latest + 1, with the reason;
 * the latest is the step's value. With its own calculator photo (V59):
 * required for a numeric step, null for none on a text step.
 */
async function submitCorrection(
  id: string,
  stepNo: number,
  valueText: string,
  reason: string,
  uid: string,
  evidence: Blob | null,
): Promise<HandEntry> {
  const action = `cannot take a correction of step ${String(stepNo)}`;
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  if (!Number.isInteger(stepNo) || stepNo < 1) throw refusal(recordName(id), action, 'the step number is not a whole number of 1 or more');
  const issue = handValueTextIssue(valueText);
  if (issue !== null) throw refusal(recordName(id), action, `the hand value cannot be stored as typed: ${issue}`);
  const why = trimmedText(reason, 'the reason for the correction', recordName(id), action);
  // The pre-check: 80H's transaction checks on a read, before any upload; the entry id from the chain read now.
  const [recordNow, chainNow] = await Promise.all([getDoc(recordRef(id)), stepEntriesNow(id, stepNo)]);
  const plan = checkedCorrectionPlan(id, stepNo, action, recordNow, chainNow);
  const photo = checkedPhoto(evidence, plan, stepNo, id, action);
  const n = chainNow[chainNow.length - 1].n + 1;
  const entryId = entryIdOf(stepNo, n);
  const stored = photo === null ? null : await storePhoto(id, entryId, photo, action);
  try {
    await runTransaction(db, async (transaction) => {
      const recordSnapshot = await transaction.get(recordRef(id));
      const entries = await stepEntries(transaction, id, stepNo);
      checkedCorrectionPlan(id, stepNo, action, recordSnapshot, entries);
      const latest = entries[entries.length - 1];
      if (latest.n + 1 !== n) throw refusal(recordName(id), action, `another correction of step ${stepNo} was entered meanwhile`);
      transaction.set(entryRef(id, entryId), {
        stepNo,
        n,
        kind: 'correction',
        valueText,
        correctsEntryId: latest.id,
        reason: why,
        enteredBy: uid,
        enteredAt: serverTimestamp(),
        evidence: stored === null ? null : { ...stored },
      });
    });
  } catch (error) {
    if (stored === null) throw error;
    throw await withPhotoRemoved(error, id, entryId, stored.path);
  }
  return readEntry(id, entryId);
}

// -- Formula confirmations ------------------------------------------------------------

/**
 * A confirmation of one formula of the snapshot's inventory against the
 * calibration procedure (V41, V43, V51): n = latest + 1, with a reason from
 * the second one on. On a draft or a prepared record.
 */
async function confirmFormula(id: string, itemKey: string, input: FormulaConfirmationInput, uid: string): Promise<CpConfirmation> {
  const action = `cannot take a confirmation of formula '${String(itemKey)}'`;
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  requireDocumentId(itemKey, 'the formula key', recordName(id), action);
  if (input === null || typeof input !== 'object') throw refusal(recordName(id), action, 'no confirmation was given');
  if (typeof input.conforms !== 'boolean') throw refusal(recordName(id), action, 'whether the formula conforms is not yes or no');
  const cpClause = trimmedText(input.cpClause, 'the CP clause', recordName(id), action);
  const note = input.note === null ? null : trimmedText(input.note, 'the note', recordName(id), action);
  let confirmationId = '';
  await runTransaction(db, async (transaction) => {
    const recordSnapshot = await transaction.get(recordRef(id));
    const confirmations = await itemConfirmations(transaction, id, itemKey);
    const record = existingRecord(recordSnapshot, id, action);
    refuseUnlessStatus(record, ['draft', 'prepared'], action);
    const item = inventoryOf(record).items.find((candidate) => candidate.key === itemKey);
    if (item === undefined) throw refusal(recordName(id), action, `the template's inventory has no formula '${itemKey}'`);
    let description: string | null = null;
    if (item.kind === 'function') {
      description = trimmedText(input.description, 'the description of the function (V51)', recordName(id), action);
    } else if (input.description !== null) {
      throw refusal(recordName(id), action, `'${itemKey}' is a ${item.kind}, not a function, so it has no description (give null)`);
    }
    const n = confirmations.length === 0 ? 1 : confirmations[confirmations.length - 1].n + 1;
    let reason: string | null = null;
    if (n === 1) {
      if (input.reason !== null) throw refusal(recordName(id), action, 'the first confirmation of a formula has no reason (give null)');
    } else {
      reason = trimmedText(input.reason, `the reason it replaces confirmation ${n - 1}`, recordName(id), action);
    }
    confirmationId = confirmationIdOf(itemKey, n);
    transaction.set(confirmationRef(id, confirmationId), {
      itemKey,
      n,
      conforms: input.conforms,
      cpClause,
      numberFormatJson: JSON.stringify(item.numberFormat ?? null),
      description,
      note,
      reason,
      confirmedBy: uid,
      confirmedAt: serverTimestamp(),
    });
  });
  const snapshot = await getDoc(confirmationRef(id, confirmationId));
  if (!snapshot.exists()) throw new Error(`Formula confirmation '${confirmationId}' of ${recordName(id)} was written but cannot be read back.`);
  return documentToConfirmation(snapshot.data() as StoredData, confirmationId, id);
}

// -- Signing ----------------------------------------------------------------------------

/**
 * The preparer signs: every step has a hand value, the latest value of every
 * numeric step has its calculator photo (V58), the calculator and the Platform
 * Validation Report are filled in.
 */
async function signPrepared(id: string, signature: VerificationSignature, uid: string): Promise<TemplateVerification> {
  const action = 'cannot be signed by the preparer';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const signed = checkedSignature(signature, uid, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const recordSnapshot = await transaction.get(recordRef(id));
    const record = existingRecord(recordSnapshot, id, action);
    const steps = record.planJson === null ? [] : (JSON.parse(record.planJson) as SamplePlan).steps;
    const chains = await Promise.all(steps.map((step) => stepEntries(transaction, id, step.stepNo)));
    refuseUnlessStatus(record, ['draft'], action);
    confirmedPlanOf(record, action);
    const missing = steps.filter((_, i) => chains[i].length === 0).map((step) => step.stepNo);
    if (missing.length > 0) throw refusal(recordName(id), action, `these steps have no hand value: ${missing.join(', ')}`);
    const withoutPhoto = steps
      .filter((step, i) => isNumericStep(step) && chains[i][chains[i].length - 1].evidence === null)
      .map((step) => step.stepNo);
    if (withoutPhoto.length > 0) {
      throw refusal(recordName(id), action, `these number steps have no calculator photo: ${withoutPhoto.join(', ')}`);
    }
    if (record.calculatorUsed === null || record.calculatorUsed.trim() === '') {
      throw refusal(recordName(id), action, 'the calculator used is not filled in');
    }
    if (record.platformValidationReport === null || record.platformValidationReport.trim() === '') {
      throw refusal(recordName(id), action, 'the Platform Validation Report it relies on is not filled in (R64)');
    }
    if (record.correctionNo >= 2 && (record.correctionReason === null || record.correctionReason.trim() === '')) {
      throw refusal(recordName(id), action, 'it is a correction without a reason');
    }
    refuseOverSize({ ...record, status: 'prepared', preparedSignature: signed, updatedAt: new Date(), updatedBy: uid }, action);
    transaction.update(recordRef(id), {
      status: 'prepared',
      preparedSignature: signatureToDocument(signed),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readBack(id);
}

/**
 * The approver signs (V43, V49, V54): not the preparer, entered no hand value,
 * and every formula has a confirmation against the CP (by any holder of approve; 2026-11-27). Writes the conclusion
 * from the latest hand values and confirmations, read by id in the transaction.
 * V117 (80J2): the record needs a saved CP code (checked last); the stored cpCode is left as it is.
 */
async function approve(id: string, signature: VerificationSignature, uid: string): Promise<TemplateVerification> {
  const action = 'cannot be approved';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const signed = checkedSignature(signature, uid, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const recordSnapshot = await transaction.get(recordRef(id));
    const record = existingRecord(recordSnapshot, id, action);
    const steps = record.planJson === null ? [] : (JSON.parse(record.planJson) as SamplePlan).steps;
    const inventory = inventoryOf(record);
    const [entryChains, confirmationChains] = await Promise.all([
      Promise.all(steps.map((step) => stepEntries(transaction, id, step.stepNo))),
      Promise.all(inventory.items.map((item) => itemConfirmations(transaction, id, item.key))),
    ]);
    refuseUnlessStatus(record, ['prepared'], action);
    const plan = confirmedPlanOf(record, action);
    const preparer = record.preparedSignature?.signedByUid ?? null;
    if (preparer === null) throw refusal(recordName(id), action, 'it has no signature of its preparer');
    if (uid === preparer) throw refusal(recordName(id), action, `'${uid}' signed it as its preparer, and the approver is someone else (V49)`);
    const entries = entryChains.flat();
    const enteredByApprover = entries.filter((entry) => entry.enteredBy === uid).map((entry) => entry.id);
    if (enteredByApprover.length > 0) {
      throw refusal(recordName(id), action, `'${uid}' entered hand values (${quoted(enteredByApprover)}), and the approver enters none (V43)`);
    }
    const unconfirmed = inventory.items.filter((_, i) => confirmationChains[i].length === 0).map((item) => item.key);
    if (unconfirmed.length > 0) {
      throw refusal(recordName(id), action, `these formulas have no confirmation against the CP: ${unconfirmed.join(', ')}`);
    }
    // 2026-11-27 (owner): any holder of approve may confirm a formula, the preparer included; the approver
    // no longer has to hold the latest confirmation of every formula. Every formula still needs one (above).
    let conclusion: VerificationConclusion;
    try {
      conclusion = conclusionOf(plan, entries, confirmationChains.flat(), inventory);
    } catch (error) {
      throw refusal(recordName(id), action, reasonOf(error));
    }
    // App fix 42 (owner, 2026-12-16): a record whose conclusion is NOT all agree is never approved.
    if (!conclusion.allAgree) {
      throw refusal(recordName(id), action, notAllAgreeReason(conclusion));
    }
    const conclusionJson = JSON.stringify(conclusion);
    refuseOverSize(
      { ...record, status: 'approved', approvedSignature: signed, conclusionJson, updatedAt: new Date(), updatedBy: uid },
      action,
    );
    if (record.cpCode === null || record.cpCode.trim() === '') {
      throw refusal(recordName(id), action, 'the CP code is not saved; the approver saves it in the formula confirmation section (V117)');
    }
    transaction.update(recordRef(id), {
      status: 'approved',
      approvedSignature: signatureToDocument(signed),
      conclusionJson,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readBack(id);
}

/** App fix 42: why a NOT all agree record is not approved, naming the steps and formulas. */
export function notAllAgreeReason(conclusion: VerificationConclusion): string {
  const parts: string[] = [];
  if (conclusion.stepsDisagree.length > 0) parts.push(`steps that do not agree: ${conclusion.stepsDisagree.join(', ')}`);
  if (conclusion.itemsNotConforming.length > 0) parts.push(`formulas that do not conform to the CP: ${conclusion.itemsNotConforming.join(', ')}`);
  return (
    `its conclusion is NOT all agree (${parts.join('; ')}); send it back to draft and correct the hand value, ` +
    'or fix the template and verify its new version (app fix 42)'
  );
}

/**
 * App fix 42 (owner, 2026-12-16): a prepared record goes back to draft with a reason, by a holder of
 * templateVerification.prepare or .approve. The preparer's signature is removed; the hand values, the formula
 * confirmations, the sets, the plan and the CP code stay. The return is kept in returnsToDraft.
 */
async function returnToDraft(id: string, reason: string, uid: string): Promise<TemplateVerification> {
  const action = 'cannot be sent back to draft';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const text = trimmedText(reason, 'the reason', recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    refuseUnlessStatus(record, ['prepared'], action);
    const preparerUid = record.preparedSignature?.signedByUid ?? '';
    const entry: ReturnToDraftEntry = { reason: text, byUid: uid, at: new Date().toISOString(), preparerUid };
    const returnsToDraft = [...(record.returnsToDraft ?? []), entry];
    refuseOverSize({ ...record, status: 'draft', preparedSignature: null, returnsToDraft, updatedAt: new Date(), updatedBy: uid }, action);
    transaction.update(recordRef(id), {
      status: 'draft',
      preparedSignature: null,
      returnsToDraft,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readBack(id);
}

// -- Deleting a draft -------------------------------------------------------------------

/**
 * Deletes a draft (V55: also one with hand values and confirmations) with every
 * hand value and confirmation under it (those read by id and any other found
 * there), in one transaction; refuses when that is over 500 writes.
 */
async function deleteDraft(id: string, uid: string): Promise<void> {
  const action = 'cannot be deleted';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  await runTransaction(db, async (transaction) => {
    const record = existingRecord(await transaction.get(recordRef(id)), id, action);
    const steps = record.planJson === null ? [] : (JSON.parse(record.planJson) as SamplePlan).steps;
    const itemKeys = inventoryOf(record).items.map((item) => item.key);
    const [entryChains, confirmationChains] = await Promise.all([
      Promise.all(steps.map((step) => stepEntries(transaction, id, step.stepNo))),
      Promise.all(itemKeys.map((itemKey) => itemConfirmations(transaction, id, itemKey))),
    ]);
    const [entriesFound, confirmationsFound] = await Promise.all([
      idsUnder(id, VERIFICATION_ENTRIES_SUBCOLLECTION),
      idsUnder(id, VERIFICATION_CONFIRMATIONS_SUBCOLLECTION),
    ]);
    refuseUnlessStatus(record, ['draft'], action);
    const entryIds = new Set([...entryChains.flat().map((entry) => entry.id), ...entriesFound]);
    const confirmationIds = new Set([...confirmationChains.flat().map((confirmation) => confirmation.id), ...confirmationsFound]);
    const writes = entryIds.size + confirmationIds.size + 1;
    if (writes > MAX_TRANSACTION_WRITES) {
      throw refusal(
        recordName(id),
        action,
        `that is ${writes} deletions (${entryIds.size} hand values, ${confirmationIds.size} formula confirmations and the record), ` +
          `over the ${MAX_TRANSACTION_WRITES} writes one transaction may make`,
      );
    }
    for (const entryId of entryIds) transaction.delete(entryRef(id, entryId));
    for (const confirmationId of confirmationIds) transaction.delete(confirmationRef(id, confirmationId));
    transaction.delete(recordRef(id));
  });
  // V60: its calculator photos go with it, after the transaction (Storage is not part of it).
  const left = await deleteEvidenceFiles(id);
  if (left.listError !== null) {
    throw new Error(
      `${recordName(id)} was deleted with its hand values and confirmations, but its calculator photos under ` +
        `'${evidenceFolderOf(id)}' could not be listed (${left.listError}); remove them with deleteLeftoverEvidence.`,
    );
  }
  if (left.failed.length > 0) {
    throw new Error(
      `${recordName(id)} was deleted with its hand values and confirmations, but these calculator photos could not be deleted: ` +
        `${left.failed.map((file) => `'${file.path}' (${file.reason})`).join(', ')}; remove them with deleteLeftoverEvidence.`,
    );
  }
}

/**
 * Deletes every file of the record's evidence folder: those directly under it (none are written since V62) and
 * those in each entry folder (V62); says which could not be deleted, and which entry folder could not be listed.
 */
async function deleteEvidenceFiles(id: string): Promise<{ deleted: number; failed: Array<{ path: string; reason: string }>; listError: string | null }> {
  let listed: { items: Array<{ fullPath: string }>; prefixes: Array<{ fullPath: string }> };
  try {
    listed = await listAll(storageRef(storage, evidenceFolderOf(id)));
  } catch (error) {
    return { deleted: 0, failed: [], listError: reasonOf(error) };
  }
  const folders = await Promise.allSettled(listed.prefixes.map((prefix) => listAll(storageRef(storage, prefix.fullPath))));
  const unlisted = folders.flatMap((result, i) =>
    result.status === 'rejected' ? [{ path: listed.prefixes[i].fullPath, reason: reasonOf(result.reason) }] : [],
  );
  const paths = [
    ...listed.items.map((item) => item.fullPath),
    ...folders.flatMap((result) => (result.status === 'fulfilled' ? result.value.items.map((item) => item.fullPath) : [])),
  ].sort();
  const results = await Promise.allSettled(paths.map((path) => deleteObject(storageRef(storage, path))));
  const failed = results.flatMap((result, i) =>
    result.status === 'rejected' ? [{ path: paths[i], reason: reasonOf(result.reason) }] : [],
  );
  return { deleted: paths.length - failed.length, failed: [...unlisted, ...failed], listError: null };
}

/**
 * Removes the calculator photos left after a draft was deleted (V60: a delete
 * that failed after deleteDraft's transaction). Refuses while the record
 * exists. Returns how many files it deleted.
 */
async function deleteLeftoverEvidence(id: string, uid: string): Promise<number> {
  const action = 'cannot have its leftover calculator photos deleted';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const snapshot = await getDoc(recordRef(id));
  if (snapshot.exists()) throw refusal(recordName(id), action, 'it still exists; delete the draft with deleteDraft');
  const result = await deleteEvidenceFiles(id);
  if (result.listError !== null) {
    throw new Error(`${recordName(id)}: the calculator photos under '${evidenceFolderOf(id)}' could not be listed (${result.listError}).`);
  }
  if (result.failed.length > 0) {
    throw new Error(
      `${recordName(id)}: ${result.deleted} calculator photo(s) deleted, but these could not be deleted: ` +
        `${result.failed.map((file) => `'${file.path}' (${file.reason})`).join(', ')}.`,
    );
  }
  return result.deleted;
}

/** What deleteUnnamedEvidence did: how many photos it deleted and kept, and the files it did not recognise. */
export interface UnnamedEvidenceResult {
  deleted: number;
  /** Kept: a stored hand value names them. */
  named: number;
  /** Kept: stored less than 10 minutes ago (a submission may be about to name them). */
  recent: number;
  /** Kept: not a calculator-photo path of this record, or its hand value could not be read. */
  unrecognised: string[];
}

/** The entry of one entry folder as classifyEvidenceFiles takes it; undefined when it cannot be read (its files are kept). */
async function evidenceEntryState(id: string, entryId: string): Promise<EvidenceEntryState | undefined> {
  const snapshot = await getDoc(entryRef(id, entryId));
  if (!snapshot.exists()) return null;
  try {
    const entry = documentToEntry(snapshot.data() as StoredData, entryId, id);
    return { evidence: entry.evidence === null ? null : { sha256: entry.evidence.sha256 } };
  } catch {
    return undefined;
  }
}

/**
 * 80I2B (V79 a): deletes the calculator photos of an OPEN draft that no stored
 * hand value names (a submission whose photo was stored but whose entry was not
 * written): exactly the draft case of the storage.rules delete rule. Never a
 * photo an entry names, nor one stored less than 10 minutes ago
 * (classifyEvidenceFiles). Lists the folder, reads each photo's timeCreated,
 * then each entry folder's entry; each photo to delete has its entry read once
 * more just before its delete. Refuses a record that does not exist (use
 * deleteLeftoverEvidence) or is not a draft; a listing or read error is thrown
 * before anything is deleted.
 */
async function deleteUnnamedEvidence(id: string, uid: string): Promise<UnnamedEvidenceResult> {
  const action = 'cannot have its unused calculator photos deleted';
  requireDocumentId(id, 'the record id', recordName(String(id)), action);
  requireUid(uid, recordName(id), action);
  const snapshot = await getDoc(recordRef(id));
  if (!snapshot.exists()) {
    throw refusal(recordName(id), action, 'it does not exist; the photos of a deleted draft are removed with deleteLeftoverEvidence');
  }
  refuseUnlessStatus(documentToVerification(snapshot.data() as StoredData, id), ['draft'], action);
  const stage = async <T>(what: string, work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw new Error(`${recordName(id)}: ${what} (${reasonOf(error)}). Nothing was deleted.`);
    }
  };
  const folder = evidenceFolderOf(id);
  const listed = await stage(`the calculator photos under '${folder}' could not be listed`, () => listAll(storageRef(storage, folder)));
  const inFolders = await stage(`an entry folder under '${folder}' could not be listed`, () =>
    Promise.all(listed.prefixes.map((prefix) => listAll(storageRef(storage, prefix.fullPath)))),
  );
  const paths = [...listed.items.map((item) => item.fullPath), ...inFolders.flatMap((list) => list.items.map((item) => item.fullPath))];
  const files: EvidenceFile[] = await stage('the date of a calculator photo could not be read', () =>
    Promise.all(
      paths.map(async (path) => ({ path, timeCreated: new Date((await getMetadata(storageRef(storage, path))).timeCreated) })),
    ),
  );
  // The entry folders: only names an entry id can have are read (any other folder's files stay unrecognised).
  const entryIds = listed.prefixes
    .map((prefix) => prefix.fullPath.slice(prefix.fullPath.lastIndexOf('/') + 1))
    .filter((name) => EVIDENCE_ENTRY_ID_PATTERN.test(name));
  const states = await stage('a hand value could not be read', () =>
    Promise.all(entryIds.map((entryId) => evidenceEntryState(id, entryId))),
  );
  const entries = new Map<string, EvidenceEntryState>();
  entryIds.forEach((entryId, i) => {
    const state = states[i];
    if (state !== undefined) entries.set(entryId, state);
  });
  const sorted = classifyEvidenceFiles(id, files, entries, new Date());
  // Read once more right before the delete: an entry written since the first read keeps its photo.
  const results = await Promise.allSettled(
    sorted.remove.map(async (path) => {
      const [entryId, sha256] = path.split('/').slice(-2);
      const now = await evidenceEntryState(id, entryId);
      if (now === undefined) return 'unrecognised' as const;
      if (now !== null && now.evidence !== null && now.evidence.sha256 === sha256) return 'named' as const;
      await deleteObject(storageRef(storage, path));
      return 'deleted' as const;
    }),
  );
  const outcome = (value: string) => sorted.remove.filter((_, i) => results[i].status === 'fulfilled' && (results[i] as PromiseFulfilledResult<string>).value === value);
  const deleted = outcome('deleted').length;
  const failed = results.flatMap((r, i) => (r.status === 'rejected' ? [`'${sorted.remove[i]}' (${reasonOf(r.reason)})`] : []));
  const named = sorted.named.length + outcome('named').length;
  const recent = sorted.recent.length;
  const unrecognised = [...sorted.unrecognised, ...outcome('unrecognised')].sort();
  if (failed.length > 0) {
    throw new Error(
      `${recordName(id)}: ${deleted} unused calculator photo(s) deleted, ${named} kept (named by a hand value), ` +
        `${recent} kept (stored less than 10 minutes ago), but these could not be deleted: ${failed.join(', ')}.`,
    );
  }
  return { deleted, named, recent, unrecognised };
}

export const templateVerificationService = {
  getRanges,
  saveRanges,
  createDraft,
  createCorrection,
  saveSets,
  lockSets,
  confirmSample,
  setCalculator,
  setPlatformValidationReport,
  setCorrectionReason,
  setCpCode,
  submitEntry,
  submitCorrection,
  confirmFormula,
  signPrepared,
  approve,
  returnToDraft,
  deleteDraft,
  deleteLeftoverEvidence,
  deleteUnnamedEvidence,
  get: getVerification,
  listForTemplate,
  getEntries,
  getConfirmations,
};
