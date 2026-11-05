/**
 * certificateStandards.ts
 *
 * Phase 49H. The certificate's "Reference Standards" table (Excel Report
 * A64:Q71): one line per device, the temperature instrument first. Built only
 * from what a committed record froze, never from live equipment, so a later
 * edit to Equipment Control cannot change an issued certificate.
 *
 * Nothing prints this yet; Stage 3 will. A missing value is "-", never an
 * invented default.
 */

import type {
  CalibrationRecord,
  EnvironmentInstrumentSnapshot,
  EquipmentRecord,
  RecordStandardSnapshot,
  ReferenceStandardSnapshot,
} from '../types';

export interface CertificateStandardLine {
  equipmentId: string;
  name: string;
  calibratedRange: string;
  serialNumber: string;
  dueDate?: Date;
  traceability: string;
  /** Phase 61B (ASTM E2309 15.1.5): the frozen manufacturer. Absent when nothing was frozen. */
  manufacturer?: string;
}

const MISSING = '-';

/** Trimmed text, or "-" when blank or absent. */
function textOrMissing(value: string | undefined | null): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed ? trimmed : MISSING;
}

/** Parses an equipment record's ISO date field, or undefined when unset/invalid. */
function toDateOrUndefined(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Freezes the picked temperature instrument for a committed record. A key is
 * written only for a value that exists, so Firestore never sees `undefined`
 * and a blank field is never stored as "".
 */
export function toEnvironmentInstrumentSnapshot(equipment: EquipmentRecord): EnvironmentInstrumentSnapshot {
  const capacity = equipment.capacity?.trim();
  const serialNumber = equipment.serialNumber?.trim();
  const traceability = equipment.traceability?.trim();
  // Phase 61A (ASTM E2309 15.1.5): written only when typed, like traceability.
  const manufacturer = equipment.manufacturer?.trim();
  const calibrationDate = toDateOrUndefined(equipment.lastCalibrationDate);
  const dueDate = toDateOrUndefined(equipment.nextCalibrationDate);
  return {
    equipmentId: equipment.id,
    name: equipment.name ?? '',
    ...(capacity ? { capacity } : {}),
    ...(serialNumber ? { serialNumber } : {}),
    ...(calibrationDate ? { calibrationDate } : {}),
    ...(dueDate ? { dueDate } : {}),
    ...(traceability ? { traceability } : {}),
    ...(manufacturer ? { manufacturer } : {}),
    capturedAt: new Date(),
  };
}

/**
 * Phase 67A: freezes a per-record standard (e.g. the stopwatch) for a
 * committed record — exactly what the temperature instrument's snapshot
 * holds, plus the equipment's constants as `loadEquipmentConstants` read them
 * (`{ k1: n, … }`, the map `STD_K*` uses). `constants` is always written, `{}`
 * when there are none (owner ruling R2); a missing constant never blocks.
 */
export function toRecordStandardSnapshot(
  equipment: EquipmentRecord,
  constants: Record<string, number>,
): RecordStandardSnapshot {
  return { ...toEnvironmentInstrumentSnapshot(equipment), constants: { ...constants } };
}

/** "2–20 kN" (en dash, numbers as String(n)), or null when either end is unknown. */
function rangeText(snapshot: ReferenceStandardSnapshot): string | null {
  const { rangeMin, rangeMax } = snapshot;
  if (typeof rangeMin !== 'number' || !Number.isFinite(rangeMin)) return null;
  if (typeof rangeMax !== 'number' || !Number.isFinite(rangeMax)) return null;
  const unit = (snapshot.outputUnit ?? '').trim();
  return `${String(rangeMin)}–${String(rangeMax)}${unit ? ` ${unit}` : ''}`;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * H4/H5: every range one device was used with, joined by ", ".
 *
 * Starts in equation-id order. When every known range is in the same
 * outputUnit they are sorted smallest first (rangeMin, then rangeMax);
 * when units differ the equation-id order is kept, because numbers in N and
 * kN cannot be compared as they stand. The same range text twice (e.g. a
 * tension and a compression equation for one range) prints once.
 */
function calibratedRange(snapshots: ReferenceStandardSnapshot[]): string {
  const ranged = snapshots
    .slice()
    .sort((a, b) => compareText(a.equationId, b.equationId))
    .filter((snapshot) => rangeText(snapshot) !== null);

  const units = new Set(ranged.map((snapshot) => (snapshot.outputUnit ?? '').trim()));
  if (units.size === 1) {
    ranged.sort((a, b) => a.rangeMin! - b.rangeMin! || a.rangeMax! - b.rangeMax!);
  }

  const texts: string[] = [];
  for (const snapshot of ranged) {
    const text = rangeText(snapshot)!;
    if (!texts.includes(text)) texts.push(text);
  }
  return texts.length > 0 ? texts.join(', ') : MISSING;
}

function instrumentLine(instrument: EnvironmentInstrumentSnapshot): CertificateStandardLine {
  const manufacturer = instrument.manufacturer?.trim();
  return {
    equipmentId: instrument.equipmentId,
    name: textOrMissing(instrument.name),
    // H6: the thermometer's range is its Capacity.
    calibratedRange: textOrMissing(instrument.capacity),
    serialNumber: textOrMissing(instrument.serialNumber),
    ...(instrument.dueDate ? { dueDate: instrument.dueDate } : {}),
    traceability: textOrMissing(instrument.traceability),
    ...(manufacturer ? { manufacturer } : {}),
  };
}

function deviceLine(equipmentId: string, snapshots: ReferenceStandardSnapshot[]): CertificateStandardLine {
  // All snapshots of one device were captured from the same equipment
  // document at the same commit, so the device fields agree; take the first
  // in equation-id order so the choice is stable.
  const first = snapshots.slice().sort((a, b) => compareText(a.equationId, b.equationId))[0];
  const manufacturer = first.manufacturer?.trim();
  return {
    equipmentId,
    // A snapshot written before 49H has no equipmentName: fall back to its displayName.
    name: textOrMissing(first.equipmentName ?? first.displayName),
    calibratedRange: calibratedRange(snapshots),
    serialNumber: textOrMissing(first.serialNumber),
    ...(first.dueDate ? { dueDate: first.dueDate } : {}),
    traceability: textOrMissing(first.traceability),
    ...(manufacturer ? { manufacturer } : {}),
  };
}

/**
 * Phase 67C: what a printed line is — the temperature instrument, a
 * per-record standard (e.g. the stopwatch), or a row-standard device.
 */
export type CertificateStandardKind = 'environment' | 'recordStandard' | 'device';

/**
 * A line with its kind, carried BESIDE the line (owner ruling 2026-10-30,
 * Option A) so every CertificateStandardLine stays exactly what it was.
 */
export interface CertificateStandardEntry {
  kind: CertificateStandardKind;
  line: CertificateStandardLine;
}

type CertificateStandardsRecord = Pick<
  CalibrationRecord,
  'environmentInstrument' | 'standardSnapshots' | 'recordStandardSnapshots'
>;

/**
 * The lines Stage 3 prints, each with its kind: the temperature instrument
 * first (when the record has one), then each per-record standard by its
 * record-standard id ascending (printed as the thermometer is, Capacity as its
 * range), then one line per force device, by equipment id ascending.
 */
export function certificateStandardsEntries(record: CertificateStandardsRecord): CertificateStandardEntry[] {
  const entries: CertificateStandardEntry[] = [];
  if (record.environmentInstrument) {
    entries.push({ kind: 'environment', line: instrumentLine(record.environmentInstrument) });
  }

  const recordStandards = record.recordStandardSnapshots ?? {};
  for (const id of Object.keys(recordStandards).sort(compareText)) {
    entries.push({ kind: 'recordStandard', line: instrumentLine(recordStandards[id]) });
  }

  const byDevice = new Map<string, ReferenceStandardSnapshot[]>();
  for (const snapshot of Object.values(record.standardSnapshots ?? {})) {
    const list = byDevice.get(snapshot.equipmentId) ?? [];
    list.push(snapshot);
    byDevice.set(snapshot.equipmentId, list);
  }
  for (const equipmentId of [...byDevice.keys()].sort(compareText)) {
    entries.push({ kind: 'device', line: deviceLine(equipmentId, byDevice.get(equipmentId)!) });
  }
  return entries;
}

/** The lines alone, in `certificateStandardsEntries` order. */
export function certificateStandardsList(record: CertificateStandardsRecord): CertificateStandardLine[] {
  return certificateStandardsEntries(record).map((entry) => entry.line);
}
