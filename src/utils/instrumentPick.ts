import type { Equipment, Job } from '../types';
import { buildEquipmentRows, serialKeyOf } from '../services/customerEquipmentHistory';
import {
  buildInstrumentList,
  type CustomerInstrument,
  type InstrumentFields,
  type InstrumentListItem,
} from '../services/customerInstrumentList';

/**
 * Phase 68C — the Job form picks a job item's instrument from the customer's
 * register. Pure: no Firebase, no React.
 *
 * A pick fills only these five job-item fields. The item's `name` is its
 * calibration type and is never changed by a pick (ruling R26).
 */
export interface InstrumentFill {
  manufacturer: string;
  model: string;
  serialNumber: string;
  assetTag: string;
  machineLocation: string;
}

const FILL_KEYS: (keyof InstrumentFill)[] = ['manufacturer', 'model', 'serialNumber', 'assetTag', 'machineLocation'];

/**
 * The customer's instruments, built the same way as the customer page:
 * this customer's job rows, newest calibration first, then the register list.
 * Items without a Serial No. (`noSerialRows`) are left out.
 */
export function instrumentChoices(
  jobs: Job[],
  customerCode: string,
  instruments: CustomerInstrument[],
  today: Date
): InstrumentListItem[] {
  const rows = buildEquipmentRows(jobs, today)
    .filter((r) => r.customerCode === customerCode)
    .sort((a, b) => b.calibrationDate.localeCompare(a.calibrationDate));
  return buildInstrumentList(customerCode, rows, instruments).items;
}

/** The job-item values a pick writes (register Location → job item machineLocation). */
export function fillFromInstrument(display: InstrumentFields): InstrumentFill {
  return {
    manufacturer: display.manufacturer,
    model: display.model,
    serialNumber: display.serialNumber,
    assetTag: display.assetTag,
    machineLocation: display.location,
  };
}

/** True when any of the five fields a pick replaces already holds text (spaces count as empty). */
export function instrumentPickNeedsConfirm(item: Equipment): boolean {
  return FILL_KEYS.some((key) => String(item[key] ?? '').trim() !== '');
}

/** Items whose Name or Serial No. contains the text, ignoring case; empty text returns all. */
export function filterInstrumentChoices(items: InstrumentListItem[], text: string): InstrumentListItem[] {
  const q = text.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (i) => i.display.name.toLowerCase().includes(q) || i.display.serialNumber.toLowerCase().includes(q)
  );
}

/**
 * True when a STORED instrument of this customer already has this Serial No.
 * An instrument known only from job rows (`instrument === null`) is no clash:
 * registering it creates its document, the same as saving it on its page.
 */
export function storedSerialClash(items: InstrumentListItem[], serialNumber: string): boolean {
  const key = serialKeyOf(serialNumber);
  return key !== '' && items.some((i) => i.instrument !== null && i.serialKey === key);
}
