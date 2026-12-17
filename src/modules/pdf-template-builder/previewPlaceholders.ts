/**
 * PDF Template Builder — Preview PDF with sample data (Phase 89B).
 *
 * `buildPlaceholderContext(template)` builds a render context from the TEMPLATE ITSELF
 * (every page's elements), so `pdfTemplateRenderer.renderTemplateWithContext` prints each
 * field as `[<its name in the builder's field list>]` (owner ruling B3) and each table as
 * 3 rows of `[<column name>]` (B4). Nothing here knows a template or a module: a template
 * made later, with keys or columns no code names, works with no new code (owner P5).
 *
 * Owner decisions: company data stays REAL (built as recordTemplatePrintService builds it);
 * charts and spreadsheet (treb) tables get no sample data. Anything that cannot show its
 * bracket without a renderer change is left to the renderer's own empty behaviour and
 * named in `notShown` — nothing is papered over.
 *
 * Phase 99B: a lab-equipment table gets 3 rows at the path its renderer reads; date columns
 * stay empty ("—") and fixed-word columns get a good value, never a bracket (it would print red).
 *
 * Read only: the only reads are the company document, its logo and one recorder
 * template (getTemplateById). Nothing is written anywhere.
 */

import type {
  ChartElement,
  CheckboxElement,
  DocumentsTableElement,
  EquipmentTableElement,
  ImageElement,
  PdfDirectionRule,
  PdfElement,
  PdfTemplate,
  RecordTableElement,
  StandardsTableElement,
  TextElement,
  TrainingTableElement,
  LabEquipmentTableElement,
  LabEquipmentTableSource,
} from './types';
import type { CalibrationRecord, RecorderTemplate, RecordRow } from '../../types';
import type { PdfRenderJobData } from '../../services/pdfTemplateRenderer';
import { getDataSourceDiscovery } from '../../services/dataSourceDiscoveryService';
import { pdfDataResolver, isRecordSignatureKey, isRecordDirectionRemarkKey } from '../../services/pdfDataResolver';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { getCompanyInfo, formatCompanyAddress } from '../../services/companyInfoService';
import { resolveCompanyLogo } from '../../services/companyLogo';
import { resolveEquipmentCellText } from '../../services/pdf-renderers/renderEquipmentTable';
import {
  formatRecordValueForPdf,
  getRecordTableColumns,
  recordTableResolutionDecimals,
  recordTableSource,
} from '../../services/pdf-renderers/renderRecordTable';
import { recordStandardLabels } from '../../services/pdf-renderers/recordStandardLabel';
import {
  STANDARDS_TABLE_DATA_RECORD_HEADERS,
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_MANUFACTURER_HEADERS,
  dataRecordStandardsTableCells,
  standardsTableCells,
  standardsTableManufacturerCells,
} from '../../services/pdf-renderers/renderStandardsTable';
import { certificateTextFor } from '../../services/pdf-renderers/certificateTextSource';
import { labEquipmentCellText, labEquipmentRows } from '../../services/pdf-renderers/renderLabEquipmentTable';

/** Every table gets this many sample rows (owner ruling B4). */
export const SAMPLE_ROW_COUNT = 3;

/** What a certificate-text element prints in a sample render. */
export const CERTIFICATE_TEXT_PLACEHOLDER = '[Certificate text]';

/** What the panel shows as "Preview of:" for a sample render. */
export const SAMPLE_DATA_LABEL = 'Sample data [placeholders]';

export interface PlaceholderContextResult {
  context: PdfRenderJobData;
  /** Each element / key / column that will NOT show its bracket, and what prints instead. */
  notShown: string[];
}

/** B3: the field's name as the builder's field list shows it, else the key itself. */
export function placeholderText(key: string): string {
  return `[${getDataSourceDiscovery().getDataSource(key)?.label ?? key}]`;
}

/**
 * Where pdfDataResolver.getNestedValue reads a key that is not its own dot path
 * (pdfDataResolver.ts :277-350). Resolver rules, not a template or module list.
 */
const RESOLVER_PATHS: Record<string, string> = {
  'company.logoBase64': 'company.logo',
  'certificate.number': 'equipment.certificateNumber',
  'certificate.date': 'equipment.calibrationDate',
  'workAuthorization.technicalReviewerName': 'workAuthorization.technicalReviewerSignature.signerName',
  'signature.date': 'workAuthorization.staffSignature.signedDate',
};

/**
 * Page counters: the renderer writes footer.page_number / footer.total_pages on every page
 * (pdfTemplateRenderer.renderTemplateWithContext) and the resolver builds page.* from them,
 * so a bracket placed there would be overwritten. They are never placed; they print the page.
 */
const PAGE_COUNTER_KEYS = new Set(['footer.page_number', 'footer.total_pages', 'page.current', 'page.total', 'page.counter']);

/**
 * Documents-table cells as renderDocumentsTable.getCellText prints them (it is not
 * exported). Text: the item's own field; source: `{ kind: 'link', url }` prints the url.
 * effectiveDate goes through formatDate, which returns a string that is not a date as is.
 * Any other column id prints "-" there.
 */
const DOCUMENT_TEXT_COLUMNS = new Set(['documentCode', 'type', 'revisionNumber', 'documentName', 'darNumber', 'effectiveDate']);
const DOCUMENT_SOURCE_COLUMNS = new Set(['source', 'darSource']);

/**
 * Training-table cells as renderTrainingTable.getCellText prints them (not exported).
 * completionDate is turned into a date ("Invalid Date" for a bracket) and certificateUrl
 * prints "Yes": both are left empty (the renderer's "—") — owner ruling 2026-12-07,
 * per column. Any other column id prints "—" there.
 */
const TRAINING_TEXT_COLUMNS = new Set(['courseName', 'trainingFormat', 'duration', 'organizer', 'status', 'remarks', 'staffName']);

/**
 * Lab-equipment-table cells (Phase 99B), as labEquipmentCellText prints them. Per source:
 *  - text: column id → the row field it prints, which gets `[column label]`;
 *  - date: left empty, so the cell prints "—" (a bracket is not a date);
 *  - fixed: a column that prints one of a few fixed words gets a GOOD value — a bracket would
 *    print "Fail" / "Abnormal" in red.
 * Any other column id prints "—" there; 'no' prints the row number.
 */
const LAB_EQUIPMENT_SAMPLE: Record<LabEquipmentTableSource, {
  path: string;
  text: Record<string, string>;
  date: ReadonlySet<string>;
  fixed: Record<string, Record<string, unknown>>;
}> = {
  register: {
    path: 'equipmentRegister.list',
    text: {
      id: 'id', name: 'name', capacity: 'capacity', category: 'category', serialNumber: 'serialNumber',
      status: 'status', custodian: 'custodianName', manufacturer: 'manufacturer', model: 'model', location: 'location',
    },
    date: new Set(['lastCalibrationDate', 'nextCalibrationDate']),
    fixed: {},
  },
  calibrationHistory: {
    path: 'labEquipment.calibrationEvents',
    text: {
      calibrationLab: 'calibrationLab', certificateNumber: 'certificateNumber', notes: 'notes',
      conditionBeforeSend: 'conditionBeforeSend', conditionAfterReceive: 'conditionAfterReceive',
    },
    date: new Set(['sentDate', 'receivedDate', 'calibrationDate']),
    fixed: { result: { result: 'pass' } },
  },
  usageLogs: {
    path: 'usageLogs.list',
    text: { operator: 'operatorName', linkedJob: 'linkedJobRef', abnormal: 'abnormalDetails', notes: 'notes' },
    date: new Set(['date']),
    fixed: {
      visual: { visualInspection: 'pass' },
      functional: { functionalCheck: 'pass' },
      calDocs: { documentCheck: 'valid' },
      condition: { equipmentCondition: 'normal' },
      refValues: { refValuesVerified: true },
      overall: { overallResult: 'pass' },
    },
  },
};

type AnyRecord = Record<string, unknown>;

const isObject = (value: unknown): value is AnyRecord => typeof value === 'object' && value !== null;

const quote = (value: unknown): string => {
  const text = String(value);
  return `"${text.length > 60 ? `${text.slice(0, 57)}...` : text}"`;
};

/** The template's elements exactly as renderTemplateWithContext takes them: the pages, else `elements`. */
function templatePages(template: PdfTemplate): Array<{ elements: PdfElement[]; directionRule?: PdfDirectionRule }> {
  if (template.pages && template.pages.length > 0) {
    return template.pages.map((page) => ({ elements: page.elements || [], directionRule: page.directionRule }));
  }
  return [{ elements: template.elements || [] }];
}

/** Sets `value` at a dot path, creating objects on the way; never overwrites a value already there. */
function setAtPath(target: AnyRecord, path: string, value: unknown): void {
  const parts = path.split('.');
  let current: AnyRecord = target;
  for (const part of parts.slice(0, -1)) {
    const next = current[part];
    if (next === undefined || next === null) current[part] = {};
    else if (!isObject(next)) return;
    current = current[part] as AnyRecord;
  }
  const last = parts[parts.length - 1];
  if (current[last] === undefined) current[last] = value;
}

/** The plain dot-path read the checkbox element uses (pdfTemplateRenderer.resolveNestedPath). */
function readPath(target: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, part) => (isObject(current) ? current[part] : undefined), target);
}

/** Company block exactly as recordTemplatePrintService.prepareRecordDataContext builds it (real values). */
async function realCompany(): Promise<AnyRecord> {
  const companyInfo = await getCompanyInfo();
  const companyAddress = companyInfo?.address ? formatCompanyAddress(companyInfo.address) : '';
  return {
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
  };
}

const sampleRows = (fill: (row: AnyRecord, index: number) => void): AnyRecord[] =>
  Array.from({ length: SAMPLE_ROW_COUNT }, (_v, index) => {
    const row: AnyRecord = {};
    fill(row, index);
    return row;
  });

export async function buildPlaceholderContext(template: PdfTemplate): Promise<PlaceholderContextResult> {
  const notShown: string[] = [];
  const note = (entry: string) => {
    if (!notShown.includes(entry)) notShown.push(entry);
  };

  const pages = templatePages(template);
  const elements = pages.flatMap((page) => page.elements);
  const ofType = <T extends PdfElement>(type: PdfElement['type']) => elements.filter((el) => el.type === type) as T[];

  const textElements = ofType<TextElement>('text');
  const imageElements = ofType<ImageElement>('image');
  const checkboxElements = ofType<CheckboxElement>('checkbox');
  const equipmentTables = ofType<EquipmentTableElement>('equipment-table');
  const documentsTables = ofType<DocumentsTableElement>('documents-table');
  const trainingTables = ofType<TrainingTableElement>('training-table');
  const labEquipmentTables = ofType<LabEquipmentTableElement>('lab-equipment-table');
  const recordTables = ofType<RecordTableElement>('record-table');
  const standardsTables = ofType<StandardsTableElement>('standards-table');
  const charts = ofType<ChartElement>('chart');
  const trebTables = elements.filter((el) => el.type === 'treb-table');

  const context: AnyRecord = {
    company: await realCompany(),
    conversionRules: [],
    // Always an array, so the renderer never loads the live document index for a sample render.
    documentIndexItems: [],
  };

  // ── Recorder template: the one the FIRST record-table naming one names (read only) ──
  const namedTable = recordTables.find((el) => el.recorderTemplateId);
  const recorderTemplateId = namedTable?.recorderTemplateId;
  const recorderTemplate: RecorderTemplate | null = recorderTemplateId
    ? await recorderTemplateService.getTemplateById(recorderTemplateId)
    : null;
  if (recorderTemplate) context.recordTemplate = recorderTemplate;
  const templateHasDirections = (recorderTemplate?.directions ?? []).length > 0;

  // ── Directions: every one a record-table or a direction rule names is performed ──
  const performed: string[] = [];
  const perform = (id: string | undefined) => {
    if (id && !performed.includes(id)) performed.push(id);
  };
  if (templateHasDirections) recordTables.forEach((el) => perform(el.directionId));
  pages.forEach((page) => {
    perform(page.directionRule?.directionId);
    page.elements.forEach((el) => perform(el.directionRule?.directionId));
  });

  const record: AnyRecord = { rows: [], reportText: {}, directions: {} };
  const directions = record.directions as Record<string, AnyRecord>;
  performed.forEach((id) => {
    directions[id] = { rows: [] };
  });
  context.record = record;

  // ── Record table: 3 rows of `[column label]`, in the direction each element names ──
  if (recordTables.length > 0) {
    if (!recorderTemplate) {
      const why = recorderTemplateId
        ? `its recorder template "${recorderTemplateId}" was not found`
        : 'no recorder template is named';
      recordTables.forEach((el) => note(`record-table ${el.id}: no rows (${why}); prints nothing`));
    } else {
      for (const el of recordTables) {
        if (el.recorderTemplateId && el.recorderTemplateId !== recorderTemplateId) {
          note(`record-table ${el.id}: names recorder template "${el.recorderTemplateId}", not "${recorderTemplateId}" (the first one); not filled for its own template`);
          continue;
        }
        let rows: RecordRow[];
        if (templateHasDirections) {
          if (!el.directionId) continue; // no direction chosen: no rows (self-check names it)
          const direction = directions[el.directionId];
          rows = direction.rows as RecordRow[];
        } else {
          rows = record.rows as RecordRow[];
        }
        while (rows.length < SAMPLE_ROW_COUNT) rows.push({});
        for (const column of getRecordTableColumns(el, recorderTemplate, {})) {
          rows.forEach((row) => {
            if (row[column.key] === undefined) row[column.key] = `[${column.label}]`;
          });
        }
      }
    }
  }

  // ── Standards table: 3 sample standards, each cell `[<header the renderer prints>]` ──
  if (standardsTables.length > 0) {
    const dataRecordOnly = standardsTables.every((el) => el.columnsLayout === 'dataRecord');
    const snapshots: AnyRecord = {};
    for (let i = 1; i <= SAMPLE_ROW_COUNT; i += 1) {
      snapshots[`SAMPLE${i}`] = {
        equipmentId: `[${STANDARDS_TABLE_DATA_RECORD_HEADERS[0]}]`,
        name: `[${STANDARDS_TABLE_HEADERS[0]}]`,
        capacity: `[${STANDARDS_TABLE_HEADERS[1]}]`,
        serialNumber: `[${STANDARDS_TABLE_HEADERS[2]}]`,
        // A string: the renderer's formatDate prints a value that is not a date as it is.
        dueDate: dataRecordOnly ? `[${STANDARDS_TABLE_DATA_RECORD_HEADERS[4]}]` : `[${STANDARDS_TABLE_HEADERS[3]}]`,
        traceability: `[${STANDARDS_TABLE_HEADERS[4]}]`,
        manufacturer: `[${STANDARDS_TABLE_MANUFACTURER_HEADERS[1]}]`,
        constants: {},
      };
    }
    record.recordStandardSnapshots = snapshots;
  }

  // ── Certificate text: `[Certificate text]`, once, in the direction(s) it is read from ──
  const certificateTexts = textElements.filter((el) => el.certificateText);
  for (const el of certificateTexts) {
    const { blockId, directionId } = el.certificateText!;
    if (!blockId) continue; // no sentence chosen: the renderer prints "-" (self-check names it)
    if (!templateHasDirections) {
      (record.reportText as AnyRecord)[blockId] = CERTIFICATE_TEXT_PLACEHOLDER;
    } else if (directionId && directions[directionId]) {
      setAtPath(directions[directionId], `reportText.${blockId}`, CERTIFICATE_TEXT_PLACEHOLDER);
    }
  }
  for (const el of certificateTexts) {
    const { blockId, directionId } = el.certificateText!;
    if (!blockId || !templateHasDirections || directionId) continue;
    // No direction named: the sentences of every performed direction are joined, so the
    // placeholder goes in one of them and the others hold an empty sentence.
    const order = (recorderTemplate!.directions ?? []).map((d) => d.id).filter((id) => directions[id]);
    const already = order.some((id) => readPath(directions[id], `reportText.${blockId}`) === CERTIFICATE_TEXT_PLACEHOLDER);
    order.forEach((id, index) => {
      setAtPath(directions[id], `reportText.${blockId}`, !already && index === 0 ? CERTIFICATE_TEXT_PLACEHOLDER : '');
    });
  }

  // ── Equipment table: 3 rows, each cell `equipment[col.id]` = `[col.label]` ──
  if (equipmentTables.length > 0) {
    const columns = equipmentTables.flatMap((el) => el.columns ?? []);
    context.equipment = sampleRows((row) => {
      columns.forEach((col) => {
        if (col.id !== 'no' && row[col.id] === undefined) row[col.id] = `[${col.label ?? col.id ?? ''}]`;
      });
    });
  }

  // ── Documents table: 3 rows from the element's own columns ──
  if (documentsTables.length > 0) {
    const columns = documentsTables.flatMap((el) => el.columns ?? []);
    context.documentIndexItems = sampleRows((row, index) => {
      row.id = `sample-${index + 1}`;
      columns.forEach((col) => {
        const text = `[${col.label ?? col.id ?? ''}]`;
        if (row[col.id] !== undefined) return;
        if (DOCUMENT_TEXT_COLUMNS.has(col.id)) row[col.id] = text;
        else if (DOCUMENT_SOURCE_COLUMNS.has(col.id)) row[col.id] = { kind: 'link', url: text };
      });
    });
  }

  // ── Training table: 3 rows from the element's own columns ──
  if (trainingTables.length > 0) {
    const columns = trainingTables.flatMap((el) => el.columns ?? []);
    const records = sampleRows((row, index) => {
      row.id = `sample-${index + 1}`;
      columns.forEach((col) => {
        if (TRAINING_TEXT_COLUMNS.has(col.id) && row[col.id] === undefined) row[col.id] = `[${col.label || col.id}]`;
      });
    });
    setAtPath(context, 'training.records', records);
  }

  // ── Lab equipment tables (Phase 99B): 3 rows per source used, at the path the renderer reads ──
  for (const source of Object.keys(LAB_EQUIPMENT_SAMPLE) as LabEquipmentTableSource[]) {
    const tables = labEquipmentTables.filter((el) => (el.source ?? 'register') === source);
    if (tables.length === 0) continue;
    const sample = LAB_EQUIPMENT_SAMPLE[source];
    const columns = tables.flatMap((el) => el.columns ?? []);
    const rows = sampleRows((row) => {
      columns.forEach((col) => {
        const textField = sample.text[col.id];
        if (textField) {
          if (row[textField] === undefined) row[textField] = `[${col.label || col.id}]`;
        } else if (sample.fixed[col.id]) {
          Object.entries(sample.fixed[col.id]).forEach(([k, v]) => {
            if (row[k] === undefined) row[k] = v;
          });
        }
      });
    });
    setAtPath(context, sample.path, rows);
  }

  // Spreadsheet tables: no sample data (owner decision) — an empty registry gives their usual
  // "N/A - Data Not Found" box instead of "Not available in this template scope".
  if (trebTables.length > 0) context.trebDataRegistry = {};

  // ── Text keys: the bracket at the path the resolver reads ──
  const placeText = (key: string) => {
    if (PAGE_COUNTER_KEYS.has(key)) return;
    const bracket = placeholderText(key);
    const path = RESOLVER_PATHS[key] ?? key;
    if (path.startsWith('company.')) {
      const resolved = pdfDataResolver.resolveDataSource(key, context as never);
      if (resolved.isValid && String(resolved.value).trim() !== '') return; // real company value
      const field = path.slice('company.'.length);
      const company = context.company as AnyRecord;
      if (!field.includes('.') && (company[field] === '' || company[field] === undefined)) company[field] = bracket;
      else setAtPath(context, path, bracket);
      return;
    }
    if (path.startsWith('equipment.') && path !== 'equipment.list' && path !== 'equipment.count') {
      // The resolver reads equipment[0][<rest of the key>] (whole rest, dots included).
      if (!Array.isArray(context.equipment)) context.equipment = [{}];
      const list = context.equipment as AnyRecord[];
      if (list.length === 0) list.push({});
      const field = path.slice('equipment.'.length);
      if (list[0][field] === undefined) list[0][field] = bracket;
      return;
    }
    // A key under a direction is placed only for a direction that is performed:
    // creating the entry would mark that direction performed.
    const underDirection = /^record\.directions\.([^.]+)\./.exec(path);
    if (underDirection && !directions[underDirection[1]]) return;
    setAtPath(context, path, bracket);
  };
  textElements.forEach((el) => {
    const key = el.dataSource?.key?.trim();
    if (key && !el.certificateText) placeText(key);
  });

  // ════ Self-check: what will not print its bracket ════

  const isRealCompany = (key: string) => {
    if (!(RESOLVER_PATHS[key] ?? key).startsWith('company.')) return false;
    const resolved = pdfDataResolver.resolveDataSource(key, context as never);
    return resolved.isValid && String(resolved.value).trim() !== '' && resolved.value !== placeholderText(key);
  };
  const exempt = (key: string) => isRecordSignatureKey(key) || isRecordDirectionRemarkKey(key);
  const discovery = getDataSourceDiscovery();

  for (const el of textElements) {
    if (el.certificateText) {
      const sentence = certificateTextFor(el.certificateText, context);
      if (sentence.missing) note(`certificate text ${el.id}: no sentence ${el.certificateText.blockId ? 'for it' : 'chosen'}; prints "-"`);
      else if (sentence.text !== CERTIFICATE_TEXT_PLACEHOLDER) {
        note(`certificate text ${el.id}: prints ${sentence.text ? quote(sentence.text) : 'nothing'} (its direction is not performed or the sentence repeats)`);
      }
      continue;
    }
    const key = el.dataSource?.key?.trim();
    if (!key || exempt(key) || isRealCompany(key)) continue;
    const bracket = placeholderText(key);
    if (PAGE_COUNTER_KEYS.has(key)) {
      note(`text "${key}" ${bracket}: prints the real page number / count (the renderer fills it in on every page)`);
      continue;
    }
    const resolved = pdfDataResolver.resolveDataSource(key, context as never);
    if (!resolved.isValid) {
      note(`text "${key}" ${bracket}: no sample value; prints "-"`);
      continue;
    }
    if (resolved.value !== bracket) {
      note(`text "${key}" ${bracket}: prints ${typeof resolved.value === 'boolean' ? (resolved.value ? '"Yes" / a ticked box' : '"No" / an empty box') : quote(resolved.value)} instead`);
      continue;
    }
    // The text path's formatting (pdfTemplateRenderer.resolveTextElementContent).
    let type = el.dataSource?.type;
    if (!type || type === 'text') {
      const dsType = discovery.getDataSource(el.dataSource!.key)?.type;
      if (dsType === 'date' || dsType === 'number') type = dsType;
    }
    if (type === 'date' && el.dateFormat && !Number.isNaN(new Date(bracket).getTime())) {
      note(`text "${key}" ${bracket}: its date format reads the bracket as a date`);
    } else if (type === 'number' && el.numberFormat && !Number.isNaN(parseFloat(bracket))) {
      note(`text "${key}" ${bracket}: its number format reads the bracket as a number`);
    }
  }

  for (const el of imageElements) {
    const key = el.dataSource?.key?.trim();
    if (!key || exempt(key) || isRealCompany(key)) continue;
    note(`image "${key}" ${placeholderText(key)}: no sample picture; prints "-"`);
  }

  for (const el of checkboxElements) {
    const key = el.dataSource?.key?.trim();
    if (!key) continue;
    const raw = readPath(context, key);
    const ticked = raw !== null && raw !== undefined
      ? Boolean(raw) && raw !== 'false' && raw !== '0' && raw !== ''
      : el.checked ?? false;
    note(`checkbox "${key}" ${placeholderText(key)}: no sample value; the box prints ${ticked ? 'ticked' : 'empty'}`);
  }

  for (const el of equipmentTables) {
    const rows = (context.equipment as AnyRecord[]) ?? [];
    (el.columns ?? []).filter((col) => col.visible !== false).forEach((col) => {
      const expected = `[${col.label ?? col.id ?? ''}]`;
      const printed = rows.map((row, i) => resolveEquipmentCellText(row, col, i, 0));
      if (printed.some((text) => text !== expected)) {
        note(`equipment-table column "${col.id}" ${expected}: prints ${printed.map(quote).join(', ')}`);
      }
    });
  }

  for (const el of documentsTables) {
    (el.columns ?? []).filter((col) => col.visible !== false).forEach((col) => {
      if (!DOCUMENT_TEXT_COLUMNS.has(col.id) && !DOCUMENT_SOURCE_COLUMNS.has(col.id)) {
        note(`documents-table column "${col.id}" [${col.label ?? col.id ?? ''}]: the table prints "-" for a column it does not know`);
      }
    });
  }

  for (const el of trainingTables) {
    (el.columns ?? []).filter((col) => col.visible !== false).forEach((col) => {
      if (col.id === 'completionDate') note(`training-table column "completionDate" [${col.label || col.id}]: a bracket would print "Invalid Date"; prints "—"`);
      else if (col.id === 'certificateUrl') note(`training-table column "certificateUrl" [${col.label || col.id}]: prints "Yes" for any value; prints "—"`);
      else if (!TRAINING_TEXT_COLUMNS.has(col.id)) note(`training-table column "${col.id}" [${col.label || col.id}]: the table prints "—" for a column it does not know`);
    });
  }

  for (const el of labEquipmentTables) {
    const source: LabEquipmentTableSource = el.source ?? 'register';
    const sample = LAB_EQUIPMENT_SAMPLE[source];
    if (!sample) continue;
    const rows = labEquipmentRows(el, context);
    const format = (date: Date) => date.toISOString();
    (el.columns ?? []).filter((col) => col.visible !== false).forEach((col) => {
      const expected = `[${col.label || col.id}]`;
      const printed = rows.map((row, i) => labEquipmentCellText(source, row, col.id, i, format));
      if (printed.some((text) => text !== expected)) {
        const why = sample.date.has(col.id) ? 'a date column (a bracket is not a date)'
          : sample.fixed[col.id] ? 'prints fixed words (a bracket would print red)'
          : col.id === 'no' ? 'the row number'
          : sample.text[col.id] ? 'prints its own text'
          : 'the table prints "—" for a column it does not know';
        note(`lab-equipment-table ${source} column "${col.id}" ${expected}: ${why}; prints ${[...new Set(printed)].map(quote).join(', ')}`);
      }
    });
  }

  if (recorderTemplate) {
    const sampleRecord = record as unknown as CalibrationRecord;
    const standardLabels = recordStandardLabels(sampleRecord);
    for (const el of recordTables) {
      if (el.recorderTemplateId && el.recorderTemplateId !== recorderTemplateId) continue; // noted above
      const source = recordTableSource(el, sampleRecord, recorderTemplate);
      const columns = getRecordTableColumns(el, recorderTemplate, {});
      if (columns.length === 0) {
        note(`record-table ${el.id}: no column of recorder template "${recorderTemplateId}" is chosen; prints nothing`);
        continue;
      }
      if ((source.rows ?? []).length !== SAMPLE_ROW_COUNT) {
        note(`record-table ${el.id}: no rows (${templateHasDirections && !el.directionId ? 'no direction chosen' : 'its direction has none'}); prints nothing`);
        continue;
      }
      const decimals = recordTableResolutionDecimals(el, sampleRecord, recorderTemplate);
      for (const col of columns) {
        const printed = source.rows.map((row) =>
          formatRecordValueForPdf(row[col.key], col.column, undefined, col.numberFormat, standardLabels, decimals));
        if (printed.some((text) => text !== `[${col.label}]`)) {
          note(`record-table ${el.id} column "${col.key}" [${col.label}]: prints ${printed.map(quote).join(', ')}`);
        }
      }
    }
  }

  for (const el of standardsTables) {
    const sampleRecord = record as unknown as CalibrationRecord;
    // The renderer's formatDate returns a string that is not a date as it is (checked below).
    const asIs = (value: unknown) => String(value);
    const layout = el.columnsLayout === 'dataRecord' ? 'dataRecord' : el.showManufacturer === true ? 'manufacturer' : 'certificate';
    const headers: readonly string[] = layout === 'dataRecord'
      ? STANDARDS_TABLE_DATA_RECORD_HEADERS
      : layout === 'manufacturer' ? STANDARDS_TABLE_MANUFACTURER_HEADERS : STANDARDS_TABLE_HEADERS;
    const cells = layout === 'dataRecord'
      ? dataRecordStandardsTableCells(sampleRecord, asIs, recorderTemplate, el.dueDateFormat)
      : layout === 'manufacturer'
        ? standardsTableManufacturerCells(sampleRecord, asIs, el.dueDateFormat)
        : standardsTableCells(sampleRecord, asIs, el.dueDateFormat);
    headers.forEach((header, i) => {
      const printed = cells.slice(0, SAMPLE_ROW_COUNT).map((row) => row[i]);
      const shown = printed.map((text) => (Number.isNaN(new Date(text).getTime()) ? text : '(a date)'));
      if (shown.some((text) => text !== `[${header}]`)) {
        note(`standards-table ${el.id} (${layout} layout) column "${header}": prints ${quote(shown[0])}`);
      }
    });
  }

  for (const el of charts) {
    note(Array.isArray(el.series)
      ? `chart ${el.id}: no sample data (owner decision); the record chart draws nothing`
      : `chart ${el.id}: no sample data (owner decision); draws its usual empty chart box`);
  }
  for (const el of trebTables) {
    note(`treb-table ${el.id}: no sample data (owner decision); prints its usual "N/A - Data Not Found" box`);
  }

  return { context: context as PdfRenderJobData, notShown };
}
