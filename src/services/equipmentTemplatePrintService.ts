/**
 * Equipment Template Print Service (Phase 99A)
 *
 * Builds the data context a PDF template needs to print the Equipment
 * Control forms (Equipment Register, Equipment Control Record, Equipment
 * Usage Log), validates a template against it and renders it. Modelled on
 * documentsTemplatePrintService.
 *
 * It receives the rows from the caller; it reads nothing but the company
 * info and the company logo. It writes nothing. Form name, form no., revision
 * and effective date are typed in the template (owner ruling R2): the
 * Document index is never read — the context carries `documentIndexItems: []`
 * so the renderer does not fetch it either.
 *
 * No context key starts with `equipment.` or `measurements.`: pdfDataResolver
 * gives those keys to a job's items.
 *
 * A blank labEquipment field is "—" (never "" or undefined), so it is not
 * reported as missing data — the old forms print "—" and never ask. A date is
 * a local Date ("YYYY-MM-DD" read by parseDateStringAsLocal), or "—" when
 * blank or unreadable. Counts are strings, so 0 prints.
 */

import type { PdfTemplate } from '../modules/pdf-template-builder/types';
import type { CalibrationEvent, EquipmentRecord, EquipmentStatus, UsageLog } from '../types';
import { pdfTemplateRenderer } from './pdfTemplateRenderer';
import { pdfDataResolver, type MissingDataReport } from './pdfDataResolver';
import { getCompanyInfo, formatCompanyAddress } from './companyInfoService';
import { resolveCompanyLogo } from './companyLogo';
import { equipmentService } from './equipmentControlService';
import { parseDateStringAsLocal } from '../utils/dateUtils';

export type EquipmentPrintData =
  | { kind: 'register'; equipment: EquipmentRecord[] }
  | { kind: 'record'; equipment: EquipmentRecord; calibrationEvents: CalibrationEvent[] }
  | { kind: 'usageLog'; equipment: EquipmentRecord; logs: UsageLog[]; dateFrom?: string; dateTo?: string };

/** A date field: a local Date, or "—" when blank or unreadable. */
export type EquipmentContextDate = Date | '—';

export interface LabEquipmentContext {
  id: string;
  name: string;
  category: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  /** Status label, e.g. "Due Soon". */
  status: string;
  capacity: string;
  traceability: string;
  usageRange: string;
  usageCriteria: string;
  location: string;
  registrationDate: EquipmentContextDate;
  /** Custodian's name, else e-mail. */
  custodian: string;
  /** "Yes" / "No". */
  externalProvider: string;
  /** "2 user(s)", or "—". */
  authorizedUsers: string;
  /** "Yes" / "No". */
  requiresCalibration: string;
  /** "24 months", or "—". */
  calibrationInterval: string;
  calibrationProcedure: string;
  lastCalibrationDate: EquipmentContextDate;
  nextCalibrationDate: EquipmentContextDate;
  notes: string;
  /** kind 'record' only: the rows of a calibrationHistory table. */
  calibrationEvents?: CalibrationEvent[];
}

export interface EquipmentPrintContext {
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    fax: string;
    logo: string;
    taxId: string;
    registrationNumber: string;
    businessLicense: string;
  };
  footer: { text: string; page_number: number; total_pages: number };
  equipmentForm: { printDate: Date };
  /** Always []: stops the renderer reading the Document index (R2). */
  documentIndexItems: [];
  /** kind 'register' only. */
  equipmentRegister?: { list: EquipmentRecord[]; count: string };
  /** kind 'record' and 'usageLog'. */
  labEquipment?: LabEquipmentContext;
  /** kind 'usageLog' only. */
  usageLogs?: {
    list: UsageLog[];
    total: string;
    pass: string;
    fail: string;
    /** "67%". */
    passRate: string;
    /** "All dates", or "<from> – <to>" in DD/MM/YYYY with "—" for an open end. */
    period: string;
  };
}

function text(value: unknown): string {
  return typeof value === 'string' && value.trim() !== '' ? value : '—';
}

function contextDate(value: unknown): EquipmentContextDate {
  if (typeof value !== 'string' || !value) return '—';
  const date = parseDateStringAsLocal(value);
  return isNaN(date.getTime()) ? '—' : date;
}

function ddmmyyyy(value: string | undefined): string {
  const date = contextDate(value);
  if (date === '—') return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function yesNo(value: unknown): string {
  return value ? 'Yes' : 'No';
}

function labEquipmentContext(e: EquipmentRecord): LabEquipmentContext {
  return {
    id: text(e.id),
    name: text(e.name),
    category: text(e.category),
    manufacturer: text(e.manufacturer),
    model: text(e.model),
    serialNumber: text(e.serialNumber),
    status: e.status ? text(equipmentService.getStatusLabel(e.status as EquipmentStatus)) : '—',
    capacity: text(e.capacity),
    traceability: text(e.traceability),
    usageRange: text(e.usageRange),
    usageCriteria: text(e.usageCriteria),
    location: text(e.location),
    registrationDate: contextDate(e.registrationDate),
    custodian: text(e.custodianName || e.custodian),
    externalProvider: yesNo(e.externalProvider),
    authorizedUsers: e.authorizedUsers?.length ? `${e.authorizedUsers.length} user(s)` : '—',
    requiresCalibration: yesNo(e.requiresCalibration),
    calibrationInterval: e.calibrationInterval ? `${e.calibrationInterval} months` : '—',
    calibrationProcedure: text(e.calibrationProcedure),
    lastCalibrationDate: contextDate(e.lastCalibrationDate),
    nextCalibrationDate: contextDate(e.nextCalibrationDate),
    notes: text(e.notes),
  };
}

function usageLogsContext(logs: UsageLog[], dateFrom?: string, dateTo?: string): NonNullable<EquipmentPrintContext['usageLogs']> {
  const total = logs.length;
  const pass = logs.filter((l) => l.overallResult === 'pass').length;
  const fail = total - pass;
  const passRate = total ? Math.round((pass / total) * 100) : 0;
  return {
    list: logs,
    total: String(total),
    pass: String(pass),
    fail: String(fail),
    passRate: `${passRate}%`,
    period: dateFrom || dateTo ? `${ddmmyyyy(dateFrom)} – ${ddmmyyyy(dateTo)}` : 'All dates',
  };
}

/** The data context for one equipment form. Reads the company info and logo only. */
export async function buildContext(data: EquipmentPrintData): Promise<EquipmentPrintContext> {
  try {
    const companyInfo = await getCompanyInfo();
    const companyAddress = companyInfo?.address ? formatCompanyAddress(companyInfo.address) : '';
    const context: EquipmentPrintContext = {
      company: {
        name: companyInfo?.companyName || '',
        address: companyAddress,
        phone: companyInfo?.contactInfo?.phone || '',
        email: companyInfo?.contactInfo?.email || '',
        website: companyInfo?.contactInfo?.website || '',
        fax: companyInfo?.contactInfo?.fax || '',
        logo: await resolveCompanyLogo(companyInfo),
        taxId: companyInfo?.additionalInfo?.taxId || '',
        registrationNumber: companyInfo?.additionalInfo?.registrationNumber || '',
        businessLicense: companyInfo?.additionalInfo?.businessLicense || '',
      },
      footer: {
        text: '',
        page_number: 1,
        total_pages: 1,
      },
      equipmentForm: { printDate: new Date() },
      documentIndexItems: [],
    };

    if (data.kind === 'register') {
      const list = Array.isArray(data.equipment) ? data.equipment : [];
      context.equipmentRegister = { list, count: String(list.length) };
    } else if (data.kind === 'record') {
      context.labEquipment = {
        ...labEquipmentContext(data.equipment),
        calibrationEvents: Array.isArray(data.calibrationEvents) ? data.calibrationEvents : [],
      };
    } else {
      context.labEquipment = labEquipmentContext(data.equipment);
      context.usageLogs = usageLogsContext(Array.isArray(data.logs) ? data.logs : [], data.dateFrom, data.dateTo);
    }
    return context;
  } catch (e) {
    throw new Error('Failed to load equipment data for print.');
  }
}

export async function validateTemplate(
  template: PdfTemplate,
  data: EquipmentPrintData,
): Promise<MissingDataReport[]> {
  const context = await buildContext(data);
  return pdfDataResolver.validateTemplate(template, context as any);
}

export async function generatePdfBlob(
  template: PdfTemplate,
  data: EquipmentPrintData,
  options: { continueWithNA?: boolean } = {},
): Promise<{ blob: Blob; missingData: MissingDataReport[] }> {
  const context = await buildContext(data);
  const result = await pdfTemplateRenderer.renderTemplateWithContext(template, context as any, {
    showMissingDataAsNA: options.continueWithNA ?? false,
    missingDataLabel: 'N/A',
  });
  return {
    blob: result.pdf.output('blob'),
    missingData: result.missingData,
  };
}

export const equipmentTemplatePrintService = { buildContext, validateTemplate, generatePdfBlob };
