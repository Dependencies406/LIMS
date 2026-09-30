/**
 * equipmentRegisterCsv.ts
 *
 * Builds the LAB-FM-QP-05-003 register export: one row per (equipment,
 * conversion equation) pair, and a single row for equipment that has no
 * equation, with that row's coefficient cells left as '-'.
 *
 * Constant columns are the UNION of the keys actually present in the data,
 * never a fixed list and never a numeric range derived from the largest key.
 * A constant the laboratory adds later therefore gets a column by
 * construction. The previous version sized the columns as k1..k{max} and
 * looked each cell up by an exact `k{n}` match, so any key that did not fit
 * that shape produced no column, no cell and no warning — the constant was
 * simply absent from the file.
 *
 * Pure and Firestore-free on purpose: this is the part worth testing, and it
 * used to live inline in EquipmentDashboardPage where nothing could reach it.
 */

import type {
  ConversionEquation,
  EquipmentConstant,
  EquipmentRecord,
  EquipmentStatus,
} from '../types';
import { canonicalConstantKey, orderConstantKeys } from './equipmentConstantKeys';

/** Max polynomial degree is 5 (ConversionEquation.degree), so 5 power columns cover every equation. */
export const MAX_COEFF_DEGREE = 5;

export interface EquipmentRegisterEntry {
  equipment: EquipmentRecord;
  equations: ConversionEquation[];
  constants: EquipmentConstant[];
}

export interface EquipmentRegisterCsv {
  headers: string[];
  rows: string[][];
}

const BASE_HEADERS = [
  'ID', 'Name', 'Capacity', 'Category', 'Serial No.', 'Location', 'Custodian',
  'Status', 'Last Cal.', 'Next Cal.',
  'Equation Name', 'Input Unit', 'Output Unit',
  'Constant',
];

export function buildEquipmentRegisterCsv(
  entries: EquipmentRegisterEntry[],
  getStatusLabel: (status: EquipmentStatus) => string,
): EquipmentRegisterCsv {
  const constantKeys = orderConstantKeys(
    entries.flatMap((entry) => entry.constants.map((c) => c.key)),
  );

  const headers = [
    ...BASE_HEADERS,
    ...Array.from({ length: MAX_COEFF_DEGREE }, (_, i) => `Coeff x^${i + 1}`),
    ...constantKeys.map((key) => `${key} Value`),
  ];

  const rows: string[][] = [];

  for (const { equipment: e, equations, constants } of entries) {
    const baseInfo = [
      e.name, e.capacity || '', e.category, e.serialNumber, e.location,
      e.custodianName || e.custodian,
      getStatusLabel(e.status),
      e.lastCalibrationDate || '', e.nextCalibrationDate || '',
    ];

    // Constants belong to the DEVICE, not to one calibrated range (ADR-021
    // D1), so every equation row of a multi-range transducer repeats them.
    const byKey = new Map<string, string>();
    for (const c of constants) {
      const key = canonicalConstantKey(c.key);
      if (!byKey.has(key)) byKey.set(key, c.rawValue);
    }
    const constantCells = constantKeys.map((key) => byKey.get(key) ?? '-');

    if (equations.length === 0) {
      rows.push([
        e.id, ...baseInfo,
        '-', '-', '-',
        '-',
        ...Array.from({ length: MAX_COEFF_DEGREE }, () => '-'),
        ...constantCells,
      ]);
      continue;
    }

    for (const eq of equations) {
      // coefficients[0] = highest-degree term, last = constant term (ADR-014 D6).
      const constantTerm = eq.coefficients[eq.degree]?.raw ?? '-';
      const coeffByPower = Array.from({ length: MAX_COEFF_DEGREE }, (_, i) => {
        const power = i + 1;
        if (power > eq.degree) return '-';
        return eq.coefficients[eq.degree - power]?.raw ?? '-';
      });

      rows.push([
        `${e.id} - ${eq.name}`, ...baseInfo,
        eq.name, eq.inputUnit || '-', eq.outputUnit || '-',
        constantTerm,
        ...coeffByPower,
        ...constantCells,
      ]);
    }
  }

  return { headers, rows };
}

/** Serialise to CSV text. Embedded quotes are doubled, per RFC 4180. */
export function toCsvText({ headers, rows }: EquipmentRegisterCsv): string {
  return [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}
