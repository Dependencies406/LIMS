/**
 * Phase 97A — Customers list as a formatted Excel workbook (one sheet, "Customers").
 * Pure: rows are written in the order given (the order the list shows them).
 */

import ExcelJS from 'exceljs';
import type { Customer } from '../../types';
import { addListSheet, type ListColumn } from './listWorkbook';

export interface CustomerCounts {
  total: number;
  dueSoon: number;
  overdue: number;
}

export interface CustomersWorkbookInput {
  customers: Customer[];
  /** Per-customer instrument counts by customerCode; undefined when not available. */
  counts?: Map<string, CustomerCounts>;
  dueSoonDays: number;
  /** Title block (buildTitleLines). */
  title: string[];
}

export const CUSTOMERS_SHEET_NAME = 'Customers';
export const COUNTS_NOT_AVAILABLE = 'Instrument counts not available';

export const customerColumns = (dueSoonDays: number): ListColumn[] => [
  { header: 'Code', key: 'code', width: 14, kind: 'text' },
  { header: 'Name', key: 'name', width: 40, kind: 'text' },
  { header: 'Instruments', key: 'instruments', width: 12, kind: 'number' },
  { header: `Due ≤ ${dueSoonDays} days`, key: 'dueSoon', width: 14, kind: 'number' },
  { header: 'Overdue', key: 'overdue', width: 10, kind: 'number' },
  { header: 'Contact', key: 'contact', width: 24, kind: 'text' },
  { header: 'Contact phone', key: 'phone', width: 16, kind: 'text' },
  { header: 'Email', key: 'email', width: 28, kind: 'text' },
  { header: 'Office phone', key: 'officePhone', width: 16, kind: 'text' },
  { header: 'Tax ID', key: 'taxId', width: 16, kind: 'text' },
  { header: 'Address', key: 'address', width: 45, kind: 'text' },
  { header: 'Active', key: 'active', width: 8, kind: 'text' },
  { header: 'Created', key: 'created', width: 12, kind: 'date' },
];

export function buildCustomersWorkbook(input: CustomersWorkbookInput): ExcelJS.Workbook {
  const { customers, counts, dueSoonDays, title } = input;
  const workbook = new ExcelJS.Workbook();

  const titleLines = counts ? [...title] : [...title, COUNTS_NOT_AVAILABLE];

  const rows = customers.map((c) => {
    // Same as the list: a customer with no entry in the counts has 0 / 0 / 0.
    const n = counts ? counts.get(c.customerCode) : undefined;
    return {
      code: c.customerCode,
      name: c.name,
      instruments: counts ? (n?.total ?? 0) : undefined,
      dueSoon: counts ? (n?.dueSoon ?? 0) : undefined,
      overdue: counts ? (n?.overdue ?? 0) : undefined,
      contact: c.contact,
      phone: c.phone,
      email: c.email,
      officePhone: c.officePhone,
      taxId: c.taxId,
      address: c.address,
      active: typeof c.isActive !== 'boolean' ? '' : c.isActive ? 'Yes' : 'No',
      created: c.createdAt,
    };
  });

  addListSheet(workbook, {
    sheetName: CUSTOMERS_SHEET_NAME,
    titleLines,
    columns: customerColumns(dueSoonDays),
    rows,
  });

  return workbook;
}
