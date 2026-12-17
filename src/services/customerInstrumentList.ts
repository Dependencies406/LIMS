import {
  serialKeyOf,
  summarizeMachines,
  summarizeMachinesByCustomer,
  type CustomerEquipmentRow,
  type CustomerEquipmentSummary,
  type EquipmentRowStatus,
  type EquipmentSummary,
} from './customerEquipmentHistory';
import type { InstrumentPhotos } from './customerInstrumentPhotos';

/**
 * The customer instrument register (Phase 68): one item per instrument, keyed
 * on the customer's Serial No., with its calibrations inside it as history.
 * Pure: no Firebase, no React.
 */

/** The ten fields a user types for an instrument (owner ruling R2). */
export interface InstrumentFields {
  name: string;
  dossierNo: string;
  serialNumber: string;
  assetTag: string;
  manufacturer: string;
  model: string;
  /** Manufacturer's code type, e.g. BT-2TXM. */
  type: string;
  location: string;
  softwareName: string;
  softwareVersion: string;
}

/** A stored `customerInstruments` document. */
export interface CustomerInstrument extends InstrumentFields {
  id: string;
  customerCode: string;
  /** serialKeyOf(serialNumber) — the same key the job rows group on. */
  serialKey: string;
  /** dossierKeyOf(dossierNo) — unique across all customers (ruling R3). */
  dossierKey: string;
  createdAt?: Date | null;
  createdBy?: string;
  updatedAt?: Date | null;
  updatedBy?: string;
  /** Instrument + nameplate photos, appended, never removed (Phase 68A). */
  photos?: InstrumentPhotos;
  /**
   * App fix 13 (owner, 2026-12-16): the serial keys this instrument had before an Admin changed its
   * Serial No.; job rows under them stay in its history.
   */
  previousSerialKeys?: string[];
  /** App fix 13: each Serial No. change, oldest first (who, old value, new value). */
  serialChanges?: SerialChange[];
}

/** App fix 13: one change of a saved instrument's Serial No. by an Admin. */
export interface SerialChange {
  oldSerial: string;
  newSerial: string;
  oldSerialKey: string;
  newSerialKey: string;
  byUid: string;
  byName: string;
  /** ISO time (serverTimestamp() is not allowed inside arrays). */
  at: string;
}

/** The fields in display order, with their labels (* = required). */
export const INSTRUMENT_FIELDS: { key: keyof InstrumentFields; label: string; required: boolean }[] = [
  { key: 'name', label: 'Machine/Equipment Name', required: true },
  { key: 'dossierNo', label: 'Dossier No.', required: true },
  { key: 'serialNumber', label: 'Serial No.', required: true },
  { key: 'assetTag', label: 'Asset Tag/ID', required: false },
  { key: 'manufacturer', label: 'Manufacturer', required: true },
  { key: 'model', label: 'Model', required: true },
  { key: 'type', label: 'Type', required: false },
  { key: 'location', label: 'Location', required: true },
  { key: 'softwareName', label: 'Software name', required: false },
  { key: 'softwareVersion', label: 'Software version', required: false },
];

export const REQUIRED_INSTRUMENT_FIELDS = INSTRUMENT_FIELDS.filter((f) => f.required);

/** Dossier No. as compared for uniqueness: trimmed, upper case. */
export function dossierKeyOf(value: unknown): string {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

/** Labels of the required fields that are empty or only spaces. */
export function missingRequiredFields(display: InstrumentFields): string[] {
  return REQUIRED_INSTRUMENT_FIELDS.filter((f) => display[f.key].trim() === '').map((f) => f.label);
}

export interface InstrumentListItem {
  serialKey: string;
  /** The stored document, or null when the instrument is known only from job items. */
  instrument: CustomerInstrument | null;
  /** Stored values; without a document, the newest calibration's values. */
  display: InstrumentFields;
  /** Distinct calibration types (job item names) of the latest rows, sorted. */
  calibrationTypes: string[];
  /** The latest row of each calibration type. */
  latestRows: CustomerEquipmentRow[];
  /** Every row of this serial, newest calibration first, undated last. */
  historyRows: CustomerEquipmentRow[];
  /** Most urgent of the latest rows: overdue > due-soon > not-due > no-date. */
  status: EquipmentRowStatus;
  /** Earliest due date of the dated latest rows, '' if none. */
  nextDueDate: string;
  /** Labels of the required fields still empty. */
  missing: string[];
}

const URGENCY: EquipmentRowStatus[] = ['overdue', 'due-soon', 'not-due', 'no-date'];

function displayFromRow(row: CustomerEquipmentRow | undefined): InstrumentFields {
  return {
    name: row?.equipmentName ?? '',
    dossierNo: '',
    serialNumber: row?.serialNumber ?? '',
    assetTag: row?.assetTag ?? '',
    manufacturer: row?.manufacturer ?? '',
    model: row?.model ?? '',
    type: '',
    location: row?.machineLocation ?? '',
    softwareName: '',
    softwareVersion: '',
  };
}

function displayFromInstrument(instrument: CustomerInstrument): InstrumentFields {
  return {
    name: instrument.name,
    dossierNo: instrument.dossierNo,
    serialNumber: instrument.serialNumber,
    assetTag: instrument.assetTag,
    manufacturer: instrument.manufacturer,
    model: instrument.model,
    type: instrument.type,
    location: instrument.location,
    softwareName: instrument.softwareName,
    softwareVersion: instrument.softwareVersion,
  };
}

/**
 * One item per Serial No. found in this customer's rows or stored instruments.
 * Rows and instruments of other customers are ignored (customer code only —
 * never a name match). Rows without a Serial No. come back as `noSerialRows`.
 */
export function buildInstrumentList(
  customerCode: string,
  rows: CustomerEquipmentRow[],
  instruments: CustomerInstrument[]
): { items: InstrumentListItem[]; noSerialRows: CustomerEquipmentRow[] } {
  // Newest calibration first; '' (undated) sorts last.
  const ownRows = rows
    .filter((r) => customerCode !== '' && r.customerCode === customerCode)
    .sort((a, b) => b.calibrationDate.localeCompare(a.calibrationDate));

  const rowsBySerial = new Map<string, CustomerEquipmentRow[]>();
  const noSerialRows: CustomerEquipmentRow[] = [];
  for (const row of ownRows) {
    const key = serialKeyOf(row.serialNumber);
    if (!key) {
      noSerialRows.push(row);
      continue;
    }
    const list = rowsBySerial.get(key);
    if (list) list.push(row);
    else rowsBySerial.set(key, [row]);
  }

  const storedBySerial = new Map<string, CustomerInstrument>();
  for (const instrument of instruments) {
    if (customerCode === '' || instrument.customerCode !== customerCode) continue;
    const key = instrument.serialKey || serialKeyOf(instrument.serialNumber);
    if (key && !storedBySerial.has(key)) storedBySerial.set(key, instrument);
  }

  // App fix 13: job rows under a serial an Admin changed belong to the instrument's new serial.
  for (const [key, instrument] of storedBySerial) {
    for (const previous of instrument.previousSerialKeys ?? []) {
      if (previous === key || storedBySerial.has(previous)) continue;
      const moved = rowsBySerial.get(previous);
      if (!moved) continue;
      rowsBySerial.delete(previous);
      const list = [...(rowsBySerial.get(key) ?? []), ...moved].sort((a, b) =>
        b.calibrationDate.localeCompare(a.calibrationDate)
      );
      rowsBySerial.set(key, list);
    }
  }

  const keys = new Set([...rowsBySerial.keys(), ...storedBySerial.keys()]);
  const items: InstrumentListItem[] = [];
  for (const serialKey of keys) {
    const historyRows = rowsBySerial.get(serialKey) ?? [];
    const latestRows = historyRows.filter((r) => r.isLatest);
    const instrument = storedBySerial.get(serialKey) ?? null;
    const display = instrument ? displayFromInstrument(instrument) : displayFromRow(historyRows[0]);

    let status: EquipmentRowStatus = 'no-date';
    for (const row of latestRows) {
      const rank = URGENCY.indexOf(row.status);
      if (rank !== -1 && rank < URGENCY.indexOf(status)) status = row.status;
    }

    const dueDates = latestRows.map((r) => r.dueDate).filter((d) => d !== '').sort();

    items.push({
      serialKey,
      instrument,
      display,
      calibrationTypes: [...new Set(latestRows.map((r) => r.equipmentName))].sort((a, b) => a.localeCompare(b)),
      latestRows,
      historyRows,
      status,
      nextDueDate: dueDates[0] ?? '',
      missing: missingRequiredFields(display),
    });
  }

  items.sort(
    (a, b) => a.display.name.localeCompare(b.display.name) || a.serialKey.localeCompare(b.serialKey)
  );
  return { items, noSerialRows };
}

/**
 * Customer codes of the stored instruments not yet counted from job rows
 * (Phase 68E, R31): one entry per customer + Serial No. for which no latest row
 * of that customer and serial has a status other than 'no-date'. An instrument
 * without a customer code or Serial No. is left out.
 */
function registerOnlyCustomerCodes(rows: CustomerEquipmentRow[], instruments: CustomerInstrument[]): string[] {
  const dated = new Set<string>();
  for (const row of rows) {
    if (!row.isLatest || row.status === 'no-date') continue;
    const serialKey = serialKeyOf(row.serialNumber);
    if (row.customerCode === '' || serialKey === '') continue;
    dated.add(`${row.customerCode}\u0000${serialKey}`);
  }

  const seen = new Set<string>();
  const codes: string[] = [];
  for (const instrument of instruments) {
    const serialKey = instrument.serialKey || serialKeyOf(instrument.serialNumber);
    if (instrument.customerCode === '' || serialKey === '') continue;
    const key = `${instrument.customerCode}\u0000${serialKey}`;
    if (dated.has(key) || seen.has(key)) continue;
    seen.add(key);
    codes.push(instrument.customerCode);
  }
  return codes;
}

/**
 * summarizeMachines(rows), plus one to Total for each stored instrument with no
 * calibration counted yet (Phase 68E, R31). Overdue / due-soon / not-due unchanged.
 */
export function summarizeInstruments(
  rows: CustomerEquipmentRow[],
  instruments: CustomerInstrument[]
): EquipmentSummary {
  const summary = summarizeMachines(rows);
  return { ...summary, total: summary.total + registerOnlyCustomerCodes(rows, instruments).length };
}

/**
 * summarizeMachinesByCustomer(rows), plus the register-only instruments in each
 * customer's Total (Phase 68E, R31). A customer with only register-only
 * instruments gets an entry with zero overdue / due-soon, named from its job
 * rows if it has any, else '' (nothing shows the name). Same sort as
 * summarizeMachinesByCustomer.
 */
export function summarizeInstrumentsByCustomer(
  rows: CustomerEquipmentRow[],
  instruments: CustomerInstrument[]
): CustomerEquipmentSummary[] {
  const byCustomer = new Map<string, CustomerEquipmentSummary>(
    summarizeMachinesByCustomer(rows).map((s) => [s.customerCode, { ...s }])
  );
  for (const customerCode of registerOnlyCustomerCodes(rows, instruments)) {
    const entry = byCustomer.get(customerCode);
    if (entry) {
      entry.total += 1;
      continue;
    }
    // The name comes from this customer's job rows (e.g. undated ones), else ''.
    const customerName = rows.find((r) => r.customerCode === customerCode && r.customerName)?.customerName ?? '';
    byCustomer.set(customerCode, { customerCode, customerName, total: 1, overdue: 0, dueSoon: 0 });
  }

  return [...byCustomer.values()].sort(
    (a, b) =>
      b.overdue - a.overdue ||
      b.dueSoon - a.dueSoon ||
      a.customerCode.localeCompare(b.customerCode)
  );
}
