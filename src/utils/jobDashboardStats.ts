/**
 * Phase 93 — Jobs page "Overview" tab: the numbers behind the job dashboard.
 *
 * Pure: no Firebase, no React, no `new Date()` (today is passed in), no date
 * parsing of stored strings (months come from the yyyy-mm-dd text directly, so
 * no time zone can shift a job into the wrong month).
 *
 * Counting rules (Phase 93 prompt, Task 2 a-g):
 *  a. Void and Superseded jobs are not counted anywhere; `totals.excludedCount` says how many.
 *  b. byStatus: Pending, Proceeding, In Progress, Completed, Halt (zeros kept), then
 *     "Other" for any other value, only when > 0. Rows sum to the counted total.
 *  c. byStaff: one row per person (uid and legacy name of the same user merge, like
 *     staffPerformanceService), "Unassigned" last. Each row: count (total) and open
 *     (status is not Completed).
 *  d. byMonth: received date (stored in `startDate`), the 12 months ending with today's
 *     month, plus Earlier / Later / No received date. All of these sum to the counted total.
 *  e. byCustomer: top 10 by count, then one "Others (n customers)" row.
 *  f. byEquipmentType (Phase 93 correction): each item (job.equipment entry) goes to ONE group:
 *     1. equipmentTypeId (trimmed) → that type (its name, active or not; else "Unknown type (<id>)");
 *     2. else the item name, trimmed, equal to the name of the first ACTIVE type in input order
 *        (exact, case-sensitive, type name not trimmed — the same rule as record creation's
 *        getConfigByEquipmentName) → that type's row;
 *     3. else a non-blank name → its own "<name> (name only)" row (so misspellings show);
 *     4. else "Type not set".
 *     Rows: count = items, instruments = distinct customer + serial (an empty serial is its own
 *     instrument). Order: typed rows, then name-only rows (each count desc, label), then "Type
 *     not set". The list comes from the data only.
 *  g. totals: counted jobs, excluded jobs, items, unique instruments (over all items).
 */

import type { Job, User } from '../types';
import { matchUserFromAssignedStaffValue } from '../services/userService';
import { serialKeyOf } from '../services/customerEquipmentHistory';

export interface DashboardRow {
  key: string;
  label: string;
  count: number;
}

export interface StaffDashboardRow extends DashboardRow {
  /** Jobs whose status is not 'Completed'. `count` is the total. */
  open: number;
}

export interface MonthDashboard {
  /** The 12 months ending with today's month, oldest first; key "yyyy-mm". */
  rows: DashboardRow[];
  /** Received date in a month before the 12-month window. */
  earlier: number;
  /** Received date in a month after today's month. */
  later: number;
  /** startDate missing or not yyyy-mm-dd. */
  noReceivedDate: number;
}

export interface EquipmentTypeDashboardRow extends DashboardRow {
  /** Distinct instruments (customer + serial number) among this row's items. `count` is items. */
  instruments: number;
}

export interface JobDashboardStats {
  totals: {
    countedJobs: number;
    excludedCount: number;
    totalItems: number;
    /** Distinct instruments (customer + serial number) over all items of counted jobs. */
    totalInstruments: number;
  };
  byStatus: DashboardRow[];
  byStaff: StaffDashboardRow[];
  byMonth: MonthDashboard;
  byCustomer: DashboardRow[];
  byEquipmentType: EquipmentTypeDashboardRow[];
}

export interface JobDashboardInput {
  jobs: Job[];
  customers: { customerCode: string; name?: string }[];
  users: User[];
  equipmentTypes: { id: string; name: string; isActive: boolean }[];
  today: Date;
}

/** UI wording (also used by the view and the tests). */
export const DASHBOARD_LABELS = {
  other: 'Other',
  unassigned: 'Unassigned',
  earlier: 'Earlier',
  later: 'Later',
  noReceivedDate: 'No received date',
  typeNotSet: 'Type not set',
  unknownType: (id: string) => `Unknown type (${id})`,
  nameOnly: (name: string) => `${name} (name only)`,
  othersCustomers: (n: number) => `Others (${n} ${n === 1 ? 'customer' : 'customers'})`,
  noCustomerCode: 'No customer code',
} as const;

export const STATUS_ORDER = ['Pending', 'Proceeding', 'In Progress', 'Completed', 'Halt'] as const;
const EXCLUDED_STATUSES = new Set<string>(['Void', 'Superseded']);
const CUSTOMER_TOP_N = 10;

export const OTHER_STATUS_KEY = '__other__';
export const UNASSIGNED_KEY = '__unassigned__';
export const OTHER_CUSTOMERS_KEY = '__others__';
export const TYPE_NOT_SET_KEY = '__type_not_set__';

const RECEIVED_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const compareLabels = (a: string, b: string): number => {
  const byLocale = a.localeCompare(b, 'en', { sensitivity: 'base' });
  if (byLocale !== 0) return byLocale;
  return a < b ? -1 : a > b ? 1 : 0;
};

const byCountDescThenLabel = (a: DashboardRow, b: DashboardRow): number =>
  b.count - a.count || compareLabels(a.label, b.label);

/** Same formula as JobModal's formatUserDirectoryName: first + last, else displayName, else email. */
export const staffDisplayName = (u: User): string => {
  const full = `${u.firstName || ''} ${u.lastName || ''}`.trim();
  if (full) return full;
  return (u.displayName || '').trim() || u.email || '';
};

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));

/** "2026-01" → "Jan 2026" (from the text; no Date). */
export const monthLabel = (key: string): string => {
  const [y, m] = key.split('-');
  const idx = Number(m) - 1;
  return idx >= 0 && idx < 12 ? `${MONTH_NAMES[idx]} ${y}` : key;
};

/** The 12 "yyyy-mm" keys ending with today's month (local calendar), oldest first. */
const monthWindow = (today: Date): string[] => {
  let year = today.getFullYear();
  let month = today.getMonth() + 1; // 1-12
  const keys: string[] = [];
  for (let i = 0; i < 12; i++) {
    keys.push(`${year}-${pad2(month)}`);
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  return keys.reverse();
};

export function computeJobDashboardStats(input: JobDashboardInput): JobDashboardStats {
  const { jobs, customers, users, equipmentTypes, today } = input;

  // a. counted vs excluded
  const counted: Job[] = [];
  let excludedCount = 0;
  for (const job of jobs) {
    if (EXCLUDED_STATUSES.has(job.status as string)) excludedCount += 1;
    else counted.push(job);
  }

  // b. byStatus
  const statusCounts = new Map<string, number>(STATUS_ORDER.map((s) => [s, 0]));
  let otherStatus = 0;
  for (const job of counted) {
    const s = job.status as string;
    if (statusCounts.has(s)) statusCounts.set(s, (statusCounts.get(s) ?? 0) + 1);
    else otherStatus += 1;
  }
  const byStatus: DashboardRow[] = STATUS_ORDER.map((s) => ({
    key: s,
    label: s,
    count: statusCounts.get(s) ?? 0,
  }));
  if (otherStatus > 0) {
    byStatus.push({ key: OTHER_STATUS_KEY, label: DASHBOARD_LABELS.other, count: otherStatus });
  }

  // c. byStaff
  const staffRows = new Map<string, StaffDashboardRow>();
  let unassigned: StaffDashboardRow | null = null;
  for (const job of counted) {
    const raw = typeof job.assignedStaff === 'string' ? job.assignedStaff.trim() : '';
    const isOpen = job.status !== 'Completed';
    if (!raw) {
      if (!unassigned) {
        unassigned = { key: UNASSIGNED_KEY, label: DASHBOARD_LABELS.unassigned, count: 0, open: 0 };
      }
      unassigned.count += 1;
      if (isOpen) unassigned.open += 1;
      continue;
    }
    const user = matchUserFromAssignedStaffValue(raw, users);
    const key = user ? user.uid : raw;
    let row = staffRows.get(key);
    if (!row) {
      const label = (user && staffDisplayName(user)) || raw;
      row = { key, label, count: 0, open: 0 };
      staffRows.set(key, row);
    }
    row.count += 1;
    if (isOpen) row.open += 1;
  }
  const byStaff: StaffDashboardRow[] = [...staffRows.values()].sort(byCountDescThenLabel);
  if (unassigned) byStaff.push(unassigned);

  // d. byMonth (received date = startDate)
  const windowKeys = monthWindow(today);
  const firstKey = windowKeys[0];
  const lastKey = windowKeys[windowKeys.length - 1];
  const monthCounts = new Map<string, number>(windowKeys.map((k) => [k, 0]));
  let earlier = 0;
  let later = 0;
  let noReceivedDate = 0;
  for (const job of counted) {
    const start = job.startDate;
    if (typeof start !== 'string' || !RECEIVED_DATE_RE.test(start)) {
      noReceivedDate += 1;
      continue;
    }
    const key = start.slice(0, 7);
    if (key < firstKey) earlier += 1;
    else if (key > lastKey) later += 1;
    else monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
  }
  const byMonth: MonthDashboard = {
    rows: windowKeys.map((k) => ({ key: k, label: monthLabel(k), count: monthCounts.get(k) ?? 0 })),
    earlier,
    later,
    noReceivedDate,
  };

  // e. byCustomer
  const customerName = new Map<string, string>();
  for (const c of customers) {
    if (c && typeof c.customerCode === 'string' && c.name) customerName.set(c.customerCode, c.name);
  }
  const customerRows = new Map<string, DashboardRow>();
  for (const job of counted) {
    const code = typeof job.customerCode === 'string' ? job.customerCode : '';
    let row = customerRows.get(code);
    if (!row) {
      row = { key: code, label: customerName.get(code) || code || DASHBOARD_LABELS.noCustomerCode, count: 0 };
      customerRows.set(code, row);
    }
    row.count += 1;
  }
  const allCustomers = [...customerRows.values()].sort(byCountDescThenLabel);
  const byCustomer = allCustomers.slice(0, CUSTOMER_TOP_N);
  const rest = allCustomers.slice(CUSTOMER_TOP_N);
  if (rest.length > 0) {
    byCustomer.push({
      key: OTHER_CUSTOMERS_KEY,
      label: DASHBOARD_LABELS.othersCustomers(rest.length),
      count: rest.reduce((sum, r) => sum + r.count, 0),
    });
  }

  // f. byEquipmentType (items, not jobs) + unique instruments
  const typeName = new Map<string, string>();
  for (const t of equipmentTypes) {
    if (t && typeof t.id === 'string') typeName.set(t.id, t.name);
  }
  /** Name → id of the FIRST active type with exactly that name (input order), like getConfigByEquipmentName. */
  const activeTypeIdByName = new Map<string, string>();
  for (const t of equipmentTypes) {
    if (t && t.isActive === true && typeof t.id === 'string' && typeof t.name === 'string') {
      if (!activeTypeIdByName.has(t.name)) activeTypeIdByName.set(t.name, t.id);
    }
  }
  interface TypeGroup {
    row: EquipmentTypeDashboardRow;
    keys: Set<string>;
  }
  const typedGroups = new Map<string, TypeGroup>();
  const nameOnlyGroups = new Map<string, TypeGroup>();
  const typeNotSet: TypeGroup = {
    row: { key: TYPE_NOT_SET_KEY, label: DASHBOARD_LABELS.typeNotSet, count: 0, instruments: 0 },
    keys: new Set<string>(),
  };
  const allInstrumentKeys = new Set<string>();
  let totalItems = 0;
  let serialless = 0;
  for (const job of counted) {
    if (!Array.isArray(job.equipment)) continue;
    const customerCode = typeof job.customerCode === 'string' ? job.customerCode.trim() : '';
    const customerName = typeof job.customerName === 'string' ? job.customerName : '';
    const ownerKey = customerCode || `NAME:${customerName.trim().toUpperCase()}`;
    for (const item of job.equipment) {
      totalItems += 1;
      const obj = item && typeof item === 'object' ? item : undefined;

      // Instrument identity: owner + serial; an empty serial is its own instrument (never merged).
      const serialKey = serialKeyOf(obj?.serialNumber);
      const instrumentKey = serialKey
        ? `${ownerKey}\u0000${serialKey}`
        : `${ownerKey}\u0000\u0001${(serialless += 1)}`;
      allInstrumentKeys.add(instrumentKey);

      // Resolve the item to ONE group (steps 1-4).
      const rawId = obj?.equipmentTypeId;
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      const name = String(obj?.name ?? '').trim();
      let group: TypeGroup;
      const matchedId = id || (name ? activeTypeIdByName.get(name) : undefined);
      if (matchedId) {
        let g = typedGroups.get(matchedId);
        if (!g) {
          const typeLabel = typeName.get(matchedId);
          g = {
            row: { key: matchedId, label: typeLabel || DASHBOARD_LABELS.unknownType(matchedId), count: 0, instruments: 0 },
            keys: new Set<string>(),
          };
          typedGroups.set(matchedId, g);
        }
        group = g;
      } else if (name) {
        let g = nameOnlyGroups.get(name);
        if (!g) {
          g = {
            row: { key: `name:${name}`, label: DASHBOARD_LABELS.nameOnly(name), count: 0, instruments: 0 },
            keys: new Set<string>(),
          };
          nameOnlyGroups.set(name, g);
        }
        group = g;
      } else {
        group = typeNotSet;
      }
      group.row.count += 1;
      group.keys.add(instrumentKey);
    }
  }
  const finishRows = (groups: Iterable<TypeGroup>): EquipmentTypeDashboardRow[] =>
    [...groups]
      .map((g) => ({ ...g.row, instruments: g.keys.size }))
      .sort(byCountDescThenLabel);
  const byEquipmentType: EquipmentTypeDashboardRow[] = [
    ...finishRows(typedGroups.values()),
    ...finishRows(nameOnlyGroups.values()),
  ];
  if (typeNotSet.row.count > 0) {
    byEquipmentType.push({ ...typeNotSet.row, instruments: typeNotSet.keys.size });
  }

  return {
    totals: { countedJobs: counted.length, excludedCount, totalItems, totalInstruments: allInstrumentKeys.size },
    byStatus,
    byStaff,
    byMonth,
    byCustomer,
    byEquipmentType,
  };
}
