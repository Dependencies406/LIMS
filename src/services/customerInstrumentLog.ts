import { firestoreToDate } from '../utils/dateUtils';
import type { CustomerEquipmentRow } from './customerEquipmentHistory';

/**
 * Manual work entries on a customer instrument (Phase 68B): repair, PM,
 * installation, training, retrofit or other work typed by staff, with files.
 * Edits keep the previous values as revisions (ruling R15). Only an Admin can
 * remove a file or a whole entry (R22/R23, Phase 68D). Pure: no Firebase, no React.
 */

/** Entry types in owner ruling R13 order. */
export const LOG_KINDS: { kind: string; label: string }[] = [
  { kind: 'repair', label: 'Repair' },
  { kind: 'pm', label: 'PM' },
  { kind: 'installation', label: 'Installation' },
  { kind: 'training', label: 'User Training' },
  { kind: 'retrofit', label: 'Retrofit' },
  { kind: 'other', label: 'Other' },
];

/** Work status (R14, optional): '' = not stated. */
export const WORK_STATUSES: { status: string; label: string }[] = [
  { status: '', label: '—' },
  { status: 'done', label: 'Done' },
  { status: 'pending', label: 'Pending' },
];

/** The seven fields a user types for an entry (R14). */
export interface LogInput {
  /** 'YYYY-MM-DD' */
  date: string;
  kind: string;
  /** The typed name when kind is 'other'. */
  otherLabel: string;
  description: string;
  performedBy: string;
  /** Service report / quotation / PO number. */
  referenceNo: string;
  workStatus: string;
}

export const LOG_INPUT_KEYS: (keyof LogInput)[] = [
  'date',
  'kind',
  'otherLabel',
  'description',
  'performedBy',
  'referenceNo',
  'workStatus',
];

/** The values an entry had before an edit, with who saved them and when (ISO). */
export interface LogRevision extends LogInput {
  savedAt: string;
  savedBy: string;
}

export interface LogAttachment {
  name: string;
  path: string;
  url: string;
  contentType: string;
  size: number;
  /** ISO time. */
  uploadedAt: string;
  uploadedBy: string;
}

/** A stored `customerInstrumentLogs` document. */
export interface LogEntry extends LogInput {
  id: string;
  /** The customerInstruments document id. */
  instrumentId: string;
  customerCode: string;
  attachments: LogAttachment[];
  /** Oldest first. */
  revisions: LogRevision[];
  createdAt: Date | null;
  createdBy: string;
  /** When the seven fields were last saved (adding a file does not change it). */
  updatedAt: Date | null;
  updatedBy: string;
}

export const OTHER_LABEL_FIELD = 'Other type name';

export const ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;

/** Extensions accepted when the browser gives no usable type (R16). Storage checks the type sent. */
const TYPE_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
};

/**
 * Same patterns as the storage.rules block for customerInstrumentLogs. Photos are
 * JPG, PNG or HEIC only (owner 2026-11-04): no SVG, which could run script when opened.
 */
const ACCEPTED_TYPE =
  /^(application\/pdf|image\/(jpeg|png|heic|heif)|application\/msword|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml|spreadsheetml)\..*|application\/vnd\.ms-excel)$/;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function inputOf(data: Record<string, unknown>): LogInput {
  return {
    date: str(data.date),
    kind: str(data.kind),
    otherLabel: str(data.otherLabel),
    description: str(data.description),
    performedBy: str(data.performedBy),
    referenceNo: str(data.referenceNo),
    workStatus: str(data.workStatus),
  };
}

export function logFromDoc(id: string, data: Record<string, unknown>): LogEntry {
  const attachments = Array.isArray(data.attachments) ? data.attachments.filter(isRecord) : [];
  const revisions = Array.isArray(data.revisions) ? data.revisions.filter(isRecord) : [];
  return {
    id,
    instrumentId: str(data.instrumentId),
    customerCode: str(data.customerCode),
    ...inputOf(data),
    attachments: attachments.map((a) => ({
      name: str(a.name),
      path: str(a.path),
      url: str(a.url),
      contentType: str(a.contentType),
      size: typeof a.size === 'number' ? a.size : 0,
      uploadedAt: str(a.uploadedAt),
      uploadedBy: str(a.uploadedBy),
    })),
    revisions: revisions.map((r) => ({ ...inputOf(r), savedAt: str(r.savedAt), savedBy: str(r.savedBy) })),
    // A just-saved serverTimestamp() reads as null until the server confirms it.
    createdAt: data.createdAt ? firestoreToDate(data.createdAt) : null,
    createdBy: str(data.createdBy),
    updatedAt: data.updatedAt ? firestoreToDate(data.updatedAt) : null,
    updatedBy: str(data.updatedBy),
  };
}

/** The values as saved: trimmed; the Other name only kept for kind 'other'. */
export function cleanLogInput(input: LogInput): LogInput {
  const kind = input.kind.trim();
  return {
    date: input.date.trim(),
    kind,
    otherLabel: kind === 'other' ? input.otherLabel.trim() : '',
    description: input.description.trim(),
    performedBy: input.performedBy.trim(),
    referenceNo: input.referenceNo.trim(),
    workStatus: input.workStatus.trim(),
  };
}

/** Labels of the required fields that are empty (R14; Other needs its name, R13). */
export function missingLogFields(input: LogInput): string[] {
  const clean = cleanLogInput(input);
  const missing: string[] = [];
  if (!DATE_ONLY.test(clean.date)) missing.push('Date');
  if (!LOG_KINDS.some((k) => k.kind === clean.kind)) missing.push('Type');
  if (clean.kind === 'other' && clean.otherLabel === '') missing.push(OTHER_LABEL_FIELD);
  if (clean.description === '') missing.push('Description');
  return missing;
}

/** The type as shown: its label, the typed name for Other, "Other" for an unknown kind. */
export function kindLabel(entry: Pick<LogInput, 'kind' | 'otherLabel'>): string {
  if (entry.kind === 'other') return entry.otherLabel.trim() || 'Other';
  return LOG_KINDS.find((k) => k.kind === entry.kind)?.label ?? 'Other';
}

export function workStatusLabel(status: string): string {
  return WORK_STATUSES.find((s) => s.status === status)?.label ?? '—';
}

/** The content type to upload with, or '' when the file is not accepted. */
export function attachmentContentType(file: { name: string; type: string }): string {
  if (ACCEPTED_TYPE.test(file.type)) return file.type;
  const dot = file.name.lastIndexOf('.');
  const extension = dot === -1 ? '' : file.name.slice(dot + 1).toLowerCase();
  return TYPE_BY_EXTENSION[extension] ?? '';
}

/** PDF, JPG/PNG/HEIC photo, Word or Excel (by type or extension), at most 20 MB. */
export function isAcceptedAttachment(file: { name: string; type: string; size: number }): boolean {
  return file.size <= ATTACHMENT_MAX_BYTES && attachmentContentType(file) !== '';
}

export function attachmentStoragePath(logId: string, name: string, nowMs: number): string {
  return `customerInstrumentLogs/${logId}/${nowMs}_${name.replace(/[^A-Za-z0-9._-]/g, '_')}`;
}

/**
 * The name filled into "Performed by" for a new entry (R20): first + last name,
 * else the display name, else the email, else ''.
 */
export function performerName(
  user: { firstName?: string; lastName?: string; displayName?: string; email?: string } | null | undefined
): string {
  if (!user) return '';
  const full = `${(user.firstName ?? '').trim()} ${(user.lastName ?? '').trim()}`.trim();
  return full || (user.displayName ?? '').trim() || (user.email ?? '').trim();
}

/**
 * The stored `attachments` list without the file at `path` (R23). Works on the
 * raw stored list, so extra keys on the other files are kept; a copy is returned.
 */
export function attachmentsWithout(raw: unknown, path: string): unknown[] {
  const list = Array.isArray(raw) ? raw : [];
  return list.filter((a) => !(isRecord(a) && a.path === path));
}

/** "350 KB", "4.2 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** True when any of the seven fields differs after trimming. */
export function logChanged(a: LogInput, b: LogInput): boolean {
  return LOG_INPUT_KEYS.some((key) => a[key].trim() !== b[key].trim());
}

/** The entry's current values as a revision, saved by whoever saved them last. */
export function revisionOf(entry: LogEntry): LogRevision {
  const savedAt = entry.updatedAt ?? entry.createdAt;
  return {
    date: entry.date,
    kind: entry.kind,
    otherLabel: entry.otherLabel,
    description: entry.description,
    performedBy: entry.performedBy,
    referenceNo: entry.referenceNo,
    workStatus: entry.workStatus,
    savedAt: savedAt ? savedAt.toISOString() : '',
    savedBy: entry.updatedBy || entry.createdBy,
  };
}

export type HistoryItem =
  | { source: 'calibration'; date: string; row: CustomerEquipmentRow }
  | { source: 'log'; date: string; entry: LogEntry };

/**
 * Calibrations and manual entries in one list: newest date first, undated last;
 * on the same date calibrations come first, then entries newest-created first.
 */
export function mergeHistory(historyRows: CustomerEquipmentRow[], logs: LogEntry[]): HistoryItem[] {
  const items: HistoryItem[] = [
    ...historyRows.map((row) => ({ source: 'calibration' as const, date: row.calibrationDate, row })),
    ...logs.map((entry) => ({ source: 'log' as const, date: DATE_ONLY.test(entry.date) ? entry.date : '', entry })),
  ];
  return items.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    if (a.source !== b.source) return a.source === 'calibration' ? -1 : 1;
    if (a.source === 'log' && b.source === 'log') {
      return (b.entry.createdAt?.getTime() ?? Infinity) - (a.entry.createdAt?.getTime() ?? Infinity) || 0;
    }
    return 0;
  });
}
