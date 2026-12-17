/**
 * Lab Equipment Section — PDF Template Builder (Phase 99B)
 *
 * The lab's OWN equipment (Equipment Control module), for the three Equipment
 * forms: Equipment register, Equipment control record, Equipment usage log.
 * Not the customer's instruments: those are the 'equipment' section (a job's items).
 *
 * The keys are the ones equipmentTemplatePrintService.buildContext gives
 * (docs/completed/PHASE_99A_RESULT.md §6):
 *   labEquipment.*        kind 'record' and 'usageLog' (one piece of equipment)
 *   equipmentRegister.*   kind 'register'
 *   usageLogs.*           kind 'usageLog'
 *   equipmentForm.*       every kind
 * The table rows (equipmentRegister.list, labEquipment.calibrationEvents,
 * usageLogs.list) are read by the lab-equipment-table element itself and
 * documentIndexItems is internal: none of them is offered as a field.
 */

import type { ComponentDefinition } from './types';
import type { LabEquipmentTableElement, LabEquipmentTableSource } from '../../types';

const SECTION_ID = 'lab-equipment';
const CATEGORY = 'Lab Equipment';

type FieldType = 'text' | 'date';

/** One text field: data source key, its name in the builder, and its type. */
interface LabEquipmentField {
  key: string;
  label: string;
  type: FieldType;
}

const field = (key: string, label: string, type: FieldType = 'text'): LabEquipmentField => ({ key, label, type });

/** The 22 fields of one piece of equipment (kind 'record' and 'usageLog'), in display order. */
export const LAB_EQUIPMENT_FIELDS: ReadonlyArray<LabEquipmentField> = [
  field('labEquipment.id', 'Equipment ID'),
  field('labEquipment.name', 'Equipment Name'),
  field('labEquipment.category', 'Category'),
  field('labEquipment.manufacturer', 'Manufacturer'),
  field('labEquipment.model', 'Model'),
  field('labEquipment.serialNumber', 'Serial Number'),
  field('labEquipment.status', 'Status'),
  field('labEquipment.capacity', 'Capacity'),
  field('labEquipment.traceability', 'Traceability'),
  field('labEquipment.usageRange', 'Usage Range'),
  field('labEquipment.usageCriteria', 'Usage Criteria'),
  field('labEquipment.location', 'Location'),
  field('labEquipment.registrationDate', 'Registration Date', 'date'),
  field('labEquipment.custodian', 'Custodian'),
  field('labEquipment.externalProvider', 'External Provider'),
  field('labEquipment.authorizedUsers', 'Authorized Users'),
  field('labEquipment.requiresCalibration', 'Requires Calibration'),
  field('labEquipment.calibrationInterval', 'Calibration Interval'),
  field('labEquipment.calibrationProcedure', 'Calibration Procedure'),
  field('labEquipment.lastCalibrationDate', 'Last Calibrated', 'date'),
  field('labEquipment.nextCalibrationDate', 'Next Due', 'date'),
  field('labEquipment.notes', 'Notes'),
];

/** The 7 other fields: register count, usage-log summary, print date. */
export const LAB_EQUIPMENT_FORM_FIELDS: ReadonlyArray<LabEquipmentField> = [
  field('equipmentRegister.count', 'Register Equipment Count'),
  field('usageLogs.total', 'Usage Log Total'),
  field('usageLogs.pass', 'Usage Log Pass'),
  field('usageLogs.fail', 'Usage Log Fail'),
  field('usageLogs.passRate', 'Usage Log Pass Rate'),
  field('usageLogs.period', 'Usage Log Period'),
  field('equipmentForm.printDate', 'Equipment Form Print Date', 'date'),
];

/** The three tables: component name and source, in display order. */
export const LAB_EQUIPMENT_TABLES: ReadonlyArray<{ name: string; source: LabEquipmentTableSource; description: string }> = [
  { name: 'Equipment Register Table', source: 'register', description: 'Every piece of lab equipment (Equipment register). Columns are configurable.' },
  { name: 'Calibration History Table', source: 'calibrationHistory', description: "One piece of equipment's calibration events (Equipment control record). Columns are configurable." },
  { name: 'Usage Log Table', source: 'usageLogs', description: "One piece of equipment's usage logs (Equipment usage log). Columns are configurable." },
];

const tableComponent = (t: (typeof LAB_EQUIPMENT_TABLES)[number]): ComponentDefinition => ({
  type: 'lab-equipment-table',
  name: t.name,
  icon: '🔧',
  section: SECTION_ID,
  description: t.description,
  // Type and source only: createPdfElement gives the source's default columns, size and style.
  defaultProperties: { type: 'lab-equipment-table', source: t.source } as Partial<LabEquipmentTableElement>,
});

const fieldComponent = (f: LabEquipmentField): ComponentDefinition => ({
  type: 'text',
  name: f.label,
  icon: f.type === 'date' ? '📅' : '🔧',
  section: SECTION_ID,
  defaultProperties: {
    type: 'text',
    font: 'Helvetica',
    fontSize: 10,
    dataSource: { type: f.type, key: f.key },
  },
});

// ─── Component definitions (3 tables, then the 29 fields) ───────────────────────

export const labEquipmentSectionComponents: ComponentDefinition[] = [
  ...LAB_EQUIPMENT_TABLES.map(tableComponent),
  ...LAB_EQUIPMENT_FIELDS.map(fieldComponent),
  ...LAB_EQUIPMENT_FORM_FIELDS.map(fieldComponent),
];

// ─── Data sources (the 29 fields, same names) ───────────────────────────────────

export const labEquipmentSectionDataSources = [...LAB_EQUIPMENT_FIELDS, ...LAB_EQUIPMENT_FORM_FIELDS].map((f) => ({
  key: f.key,
  label: f.label,
  type: f.type,
  category: CATEGORY,
}));
