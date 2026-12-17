/**
 * Phase 48D — the Add panel's catalogue: every element the builder can add, by content.
 *
 * Items REFERENCE what already exists; nothing here re-types defaultProperties:
 * - 'basic'      → a PdfElementType string, added exactly as the old toolbar button did;
 * - 'component'  → a registered ComponentDefinition (section id + component name), built
 *                  exactly as SectionPanel.handleAddComponent built it;
 * - 'customerField' → a customer data source with no component of its own, built from the
 *                  Customer Address component with only the data source key swapped;
 * - 'pageCounter' → the "1/N" element exactly as the old toolbar built it;
 * - 'certificateText' → Phase 50D2B: a Text element with a `certificateText` source.
 * - 'recordSignature' → Phase 50E: an Image or Text element on a fixed
 *                  `record.reviewerSignature…` / `record.approverSignature…` key.
 * - 'standardsTable' → Phase 50E: the Reference Standards table element. Its own
 *                  kind rather than a 'basic' type string so the Add panel hands
 *                  the builder a ready element with the factory's defaults.
 * - 'recordChart' → Phase 66A: a Chart element with `series: []` (a Record Chart); lines chosen in Properties.
 *
 * The "spreadsheet" section (old TREB recorder) is not listed. The Documents Index Table is
 * appended to every section by the registry; it is listed once.
 */

import { getSectionById } from './components/sections';
import { LAB_EQUIPMENT_FIELDS, LAB_EQUIPMENT_FORM_FIELDS, LAB_EQUIPMENT_TABLES } from './components/sections/LabEquipmentSection';
import type { ComponentDefinition } from './components/sections/types';
import { createPdfElement } from './models/PdfElement';
import type { PdfElement, PdfElementType } from './types';

export type AddPanelItem =
  | { kind: 'basic'; id: string; name: string; type: PdfElementType }
  | { kind: 'component'; id: string; name: string; sectionId: string; componentName: string }
  | { kind: 'customerField'; id: string; name: string; dataSourceKey: string }
  | { kind: 'pageCounter'; id: string; name: string }
  | { kind: 'certificateText'; id: 'certificateText'; name: 'Certificate Text' }
  | { kind: 'recordSignature'; id: string; name: string; element: 'image' | 'text'; dataSourceKey: string }
  | { kind: 'standardsTable'; id: 'standardsTable'; name: 'Reference Standards' }
  | { kind: 'recordChart'; id: 'recordChart'; name: 'Record Chart' };

export interface AddPanelCategory {
  id: string;
  name: string;
  items: AddPanelItem[];
}

const basic = (type: PdfElementType, name: string): AddPanelItem => ({
  kind: 'basic', id: `basic:${type}`, name, type,
});

const component = (sectionId: string, componentName: string, name = componentName): AddPanelItem => ({
  kind: 'component', id: `component:${sectionId}:${componentName}`, name, sectionId, componentName,
});

const oneInstrument = (componentName: string): AddPanelItem =>
  component('equipment', componentName, `${componentName} (one instrument)`);

/** Phase 99B: a field of one piece of lab equipment, named so it is not taken for a customer's instrument. */
const labEquipmentField = (componentName: string): AddPanelItem =>
  component('lab-equipment', componentName, `${componentName} (lab equipment)`);

const customerField = (dataSourceKey: string, name: string): AddPanelItem => ({
  kind: 'customerField', id: `customerField:${dataSourceKey}`, name, dataSourceKey,
});

/**
 * Phase 50E. A signature block's four parts, on one record signature's fixed
 * keys. The image is 120 x 40 pt keeping its aspect ratio (a signature drawn on
 * SignatureCanvas is wider than tall); the three text parts take the
 * Certificate Text item's own size and font, so a signature block matches the
 * certificate's other record text without the author restyling anything.
 */
const SIGNATURE_IMAGE_SIZE = { width: 120, height: 40 } as const;
const SIGNATURE_TEXT_DEFAULTS = { width: 300, height: 20, fontSize: 10 } as const;

const signatureItem = (name: string, element: 'image' | 'text', dataSourceKey: string): AddPanelItem => ({
  kind: 'recordSignature', id: `recordSignature:${dataSourceKey}`, name, element, dataSourceKey,
});

/** The four items of one record signature, named for the role that signs it. */
const signatureBlock = (role: 'Reviewer' | 'Approver', signatureKey: string): AddPanelItem[] => [
  signatureItem(`${role} Signature`, 'image', signatureKey),
  signatureItem(`${role} Name`, 'text', `${signatureKey}.signerName`),
  signatureItem(`${role} Position`, 'text', `${signatureKey}.signerPosition`),
  signatureItem(`${role} Signed Date`, 'text', `${signatureKey}.signedDate`),
];

/** The component the customer fields are built like (same font, size and shape). */
export const CUSTOMER_FIELD_TEMPLATE = { sectionId: 'job-information', componentName: 'Customer Address' } as const;

export const ADD_PANEL_CATEGORIES: AddPanelCategory[] = [
  {
    id: 'basic',
    name: 'Basic',
    items: [
      basic('text', 'Text'),
      basic('line', 'Line'),
      basic('rectangle', 'Rectangle'),
      basic('image', 'Image'),
    ],
  },
  {
    id: 'company',
    name: 'Company / Lab',
    items: [
      component('header', 'Company Logo'),
      component('header', 'Company Name'),
      component('header', 'Company Address'),
      component('header', 'Company Phone'),
      component('header', 'Company Email'),
    ],
  },
  {
    id: 'customer',
    name: 'Customer',
    items: [
      component('job-information', 'Customer Name'),
      component('job-information', 'Customer Address'),
      customerField('customer.contact_person', 'Contact Person'),
      customerField('customer.phone', 'Customer Phone'),
      customerField('customer.email', 'Customer Email'),
    ],
  },
  {
    id: 'job',
    name: 'Job',
    items: [
      component('job-information', 'Request No.'),
      component('job-information', 'Job Title'),
      component('job-information', 'Job Status'),
      component('job-information', 'Assigned Staff'),
      component('job-information', 'Job Date'),
      component('job-information', 'Appointment Date'),
      // Phase 50H3: shown as "Received Date"; the component keeps its name.
      component('job-information', 'Start Date', 'Received Date'),
      component('job-information', 'Completion Date'),
      component('job-information', 'Expected Finish Date'),
      component('job-information', 'PO Number'),
      component('comments', 'Job Comments'),
      component('comments', 'Comments Box'),
    ],
  },
  {
    id: 'service',
    name: 'Service',
    items: [
      component('service-information', 'Service Requested'),
      component('service-information', 'Statement of Conformity'),
      component('service-information', 'Decision Rule'),
      component('service-information', 'SoC reference PDF (URL)'),
      component('service-information', 'SoC reference PDF (file name)'),
    ],
  },
  {
    id: 'instruments',
    name: 'Instruments',
    items: [
      basic('equipment-table', 'Equipment Table'),
      component('equipment', 'Equipment Count'),
      oneInstrument('Equipment Name'),
      oneInstrument('Manufacturer'),
      oneInstrument('Model'),
      oneInstrument('Serial Number'),
      oneInstrument('Asset Tag / ID'),
      oneInstrument('Location'),
      oneInstrument('Calibration Point'),
      oneInstrument('Calibration Methods'),
      oneInstrument('Accessories'),
      oneInstrument('Remark'),
      oneInstrument('Calibration Date'),
      oneInstrument('Certificate Number'),
    ],
  },
  {
    id: 'signatures',
    name: 'Signatures & Approval',
    items: [
      component('work-authorization', 'Work Authorization Statement'),
      component('work-authorization', 'Customer Signature'),
      component('work-authorization', 'Items Condition'),
      component('work-authorization', 'Laboratory Capability'),
      component('work-authorization', 'Staff Signature'),
      component('work-authorization', 'Technical Reviewer Signature'),
      component('work-authorization', 'Customer Signature Date'),
      component('work-authorization', 'Staff Signature Date'),
      component('work-authorization', 'Technical Reviewer Signature Date'),
      component('work-authorization', 'Customer Signer Name'),
      component('work-authorization', 'Staff Signer Name'),
    ],
  },
  {
    id: 'staff',
    name: 'Staff & Training',
    items: [
      component('staff', 'Full Name'),
      component('staff', 'First Name'),
      component('staff', 'Last Name'),
      component('staff', 'Email'),
      component('staff', 'Position / Title'),
      component('staff', 'Role'),
      component('staff', 'Status (Active / Inactive)'),
      component('staff', 'Staff ID (UID)'),
      component('staff', 'Print Date'),
      component('staff', 'Training Record Count'),
      component('staff', 'Training Records Table'),
    ],
  },
  {
    // Phase 99B: the lab's own equipment (Equipment Control), never a job's instruments.
    id: 'lab-equipment',
    name: 'Lab Equipment',
    items: [
      ...LAB_EQUIPMENT_TABLES.map((t) => component('lab-equipment', t.name)),
      ...LAB_EQUIPMENT_FIELDS.map((f) => labEquipmentField(f.label)),
      ...LAB_EQUIPMENT_FORM_FIELDS.map((f) => component('lab-equipment', f.label)),
    ],
  },
  {
    id: 'documents',
    name: 'Documents',
    items: [component('job-information', 'Documents Index Table')],
  },
  {
    id: 'record',
    name: 'Calibration Record',
    items: [
      basic('record-table', 'Record Table'),
      { kind: 'certificateText', id: 'certificateText', name: 'Certificate Text' },
      { kind: 'standardsTable', id: 'standardsTable', name: 'Reference Standards' },
      ...signatureBlock('Reviewer', 'record.reviewerSignature'),
      ...signatureBlock('Approver', 'record.approverSignature'),
      { kind: 'recordChart', id: 'recordChart', name: 'Record Chart' },
    ],
  },
  {
    id: 'page',
    name: 'Page & Footer',
    items: [
      component('footer', 'Footer Text'),
      component('footer', 'Page Number'),
      component('footer', 'Page X of Y'),
      component('footer', 'Footer Separator'),
      component('header', 'Page Number (Header)'),
      { kind: 'pageCounter', id: 'pageCounter', name: 'Page Counter (1/N)' },
    ],
  },
];

/** The registered ComponentDefinition a catalogue item points at. Throws if it is missing. */
export function getCatalogComponent(sectionId: string, componentName: string): ComponentDefinition {
  const def = getSectionById(sectionId)?.components.find((c) => c.name === componentName);
  if (!def) {
    throw new Error(`Add panel: no component "${componentName}" in section "${sectionId}"`);
  }
  return def;
}

/**
 * What a click on the item passes to the builder's handleElementAdd:
 * a basic type string, or a ready element.
 */
export function buildAddPanelPayload(item: AddPanelItem): PdfElementType | PdfElement {
  switch (item.kind) {
    case 'basic':
      return item.type;
    case 'component': {
      // Exactly SectionPanel.handleAddComponent
      const def = getCatalogComponent(item.sectionId, item.componentName);
      return createPdfElement(def.type as PdfElementType, 100, 100, def.defaultProperties);
    }
    case 'customerField': {
      const def = getCatalogComponent(CUSTOMER_FIELD_TEMPLATE.sectionId, CUSTOMER_FIELD_TEMPLATE.componentName);
      return createPdfElement(def.type as PdfElementType, 100, 100, {
        ...def.defaultProperties,
        dataSource: { type: 'text', key: item.dataSourceKey },
      });
    }
    case 'pageCounter':
      // Exactly the old toolbar "1/N" button
      return {
        id: `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'text', x: 100, y: 100, width: 120, height: 20,
        fontSize: 9, align: 'center',
        dataSource: { type: 'text', key: 'page.counter' },
      } as any;
    case 'certificateText':
      // Phase 50D2B: a Text element printing a sentence frozen on the record; chosen in Properties.
      return {
        id: `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'text', x: 100, y: 100, width: 300, height: 20,
        fontSize: 10,
        certificateText: { blockId: '' },
      } as any;
    case 'recordSignature':
      // Phase 50E: an ordinary Image or Text element, on a fixed record signature key.
      return item.element === 'image'
        ? createPdfElement('image', 100, 100, {
            ...SIGNATURE_IMAGE_SIZE,
            maintainAspect: true,
            dataSource: { type: 'image', key: item.dataSourceKey },
          } as Partial<PdfElement>)
        : createPdfElement('text', 100, 100, {
            ...SIGNATURE_TEXT_DEFAULTS,
            dataSource: { type: 'text', key: item.dataSourceKey },
          } as Partial<PdfElement>);
    case 'standardsTable':
      // Phase 50E: the element's own factory defaults (500 x 112, 9 pt).
      return createPdfElement('standards-table', 100, 100);
    case 'recordChart':
      // Phase 66A: a Record Chart (`series` present); recorder template and lines chosen in Properties.
      return {
        id: `chart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'chart', x: 100, y: 100, width: 400, height: 260,
        series: [], font: 'Helvetica', fontSize: 9, xAxisLabel: '', yAxisLabel: '',
      } as any;
  }
}
