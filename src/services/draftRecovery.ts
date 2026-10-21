/**
 * draftRecovery.ts
 *
 * Task 5 (ADR-005: "the unintentional close handler... must never
 * auto-commit"). Local-storage-backed safety net for an in-progress Draft:
 * the debounced server autosave (`updateDraftRecord`) can lose the last few
 * keystrokes if the tab closes mid-debounce, so every change is also written
 * synchronously to localStorage. On reopening a draft, the caller compares
 * this local backup against the server's last-saved rows/environment; if
 * they differ, that is exactly the signature of an unintentional close, and
 * the caller can offer to restore it.
 *
 * `storage` is injected (rather than reading `window.localStorage` directly)
 * so this stays pure and unit-testable without a DOM environment.
 *
 * Phase 49F2: a record whose template has directions also backs up its
 * `directions` map (each direction's rows and settings). It is optional
 * everywhere: a caller that does not pass it gets exactly the backup and the
 * comparison this file made before.
 */

import type { RecordDirectionData, RecordRow, RoundEnvironment } from '../types';

export interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LocalDraftBackup {
  recordId: string;
  rows: RecordRow[];
  environment: RoundEnvironment[];
  /** Phase 49F2: present only in a backup of a record with directions. */
  directions?: Record<string, RecordDirectionData>;
  savedAt: string;
}

const KEY_PREFIX = 'lims-draft-backup:';

function keyFor(recordId: string): string {
  return `${KEY_PREFIX}${recordId}`;
}

export function saveLocalDraftBackup(
  storage: DraftStorage,
  recordId: string,
  rows: RecordRow[],
  environment: RoundEnvironment[],
  directions?: Record<string, RecordDirectionData>,
): void {
  const backup: LocalDraftBackup = directions
    ? { recordId, rows, environment, directions, savedAt: new Date().toISOString() }
    : { recordId, rows, environment, savedAt: new Date().toISOString() };
  storage.setItem(keyFor(recordId), JSON.stringify(backup));
}

export function loadLocalDraftBackup(storage: DraftStorage, recordId: string): LocalDraftBackup | null {
  const raw = storage.getItem(keyFor(recordId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.recordId === recordId &&
      Array.isArray(parsed.rows) &&
      Array.isArray(parsed.environment) &&
      typeof parsed.savedAt === 'string' &&
      (parsed.directions === undefined || isDirectionsMap(parsed.directions))
    ) {
      return parsed as LocalDraftBackup;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalDraftBackup(storage: DraftStorage, recordId: string): void {
  storage.removeItem(keyFor(recordId));
}

/**
 * True when the local backup holds content the server doesn't have — the signal an unintentional close actually happened.
 *
 * Phase 49F2: `serverDirections` is passed only for a record whose template
 * has directions; then the directions maps are compared too (a backup with
 * none counts as `{}`). Compared with object keys sorted, since a map read
 * back from Firestore need not keep the key order it was written with.
 */
export function localBackupDiffersFromServer(
  local: LocalDraftBackup,
  serverRows: RecordRow[],
  serverEnvironment: RoundEnvironment[],
  serverDirections?: Record<string, RecordDirectionData>,
): boolean {
  return (
    JSON.stringify(local.rows) !== JSON.stringify(serverRows) ||
    JSON.stringify(local.environment) !== JSON.stringify(serverEnvironment) ||
    (serverDirections !== undefined && sortedJson(local.directions ?? {}) !== sortedJson(serverDirections))
  );
}

function isDirectionsMap(value: unknown): value is Record<string, RecordDirectionData> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.values(value as Record<string, unknown>).every(
      (direction) =>
        direction !== null && typeof direction === 'object' && Array.isArray((direction as { rows?: unknown }).rows),
    )
  );
}

/** JSON with every object's keys in sorted order, so two equal maps always give the same string. */
function sortedJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner) =>
    inner !== null && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.keys(inner).sort().map((k) => [k, (inner as Record<string, unknown>)[k]]))
      : inner,
  );
}
