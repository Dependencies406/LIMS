/** @vitest-environment jsdom */
/**
 * Phase 99B — PDF Template Builder: the three Equipment forms (Builder side).
 *  a) every Lab Equipment data source key is in equipmentTemplatePrintService.buildContext's
 *     result for the kind(s) it belongs to, and no other key is offered; each of the 32 Add
 *     panel items builds an element that renders without error or missing data;
 *  b) Header alignment: absent = the same text() calls as 'left'; center / right at the body
 *     cells' x; the body is unchanged;
 *  c) Properties: show / hide, reorder, width, column alignment, header alignment and date
 *     format each send the right update and keep the other headerStyle values;
 *  d) sample data per source: printed cells as Task 3 says, nothing red, notShown names the
 *     date and fixed-word columns; a template without the element gives the same context.
 *
 * jsPDF is the recording mock of phase99aEquipmentPdf.test.ts. Nothing here reaches Firestore.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render as renderUi, screen, fireEvent, cleanup } from '@testing-library/react';
import type { CalibrationEvent, EquipmentRecord, UsageLog } from '../../../types';

const hoisted = vi.hoisted(() => ({
  texts: [] as Array<{ s: string; x: number; y: number; color: string }>,
  companyInfo: { companyName: 'Test Lab' } as Record<string, unknown>,
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => {
    let color = '#000000';
    const pdf: Record<string, unknown> = {
      setFontSize: vi.fn(),
      setFont: vi.fn(),
      setTextColor: vi.fn((...args: unknown[]) => {
        color = args.length >= 3 && typeof args[0] === 'number'
          ? `rgb(${args[0]},${args[1]},${args[2]})`
          : String(args[0]).toLowerCase();
      }),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown, x: number, y: number) => {
        if (typeof s === 'string') hoisted.texts.push({ s, x, y, color });
      }),
      addPage: vi.fn(),
      setPage: vi.fn(),
      rect: vi.fn(),
      line: vi.fn(),
      addImage: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      splitTextToSize: vi.fn((s: string) => [s]),
      output: vi.fn(() => new ArrayBuffer(0)),
      getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
      internal: { pageSize: { width: 842, height: 595 }, getNumberOfPages: () => 1 },
    };
    return pdf;
  }),
}));
vi.mock('../../../services/thaiPdfFontService', () => ({
  registerThaiFont: vi.fn(async () => 'Sarabun'),
}));
vi.mock('../../../services/companyInfoService', () => ({
  getCompanyInfo: vi.fn(async () => hoisted.companyInfo),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
}));
vi.mock('../../../services/recorderTemplateService', () => ({
  recorderTemplateService: { getAllTemplates: vi.fn().mockResolvedValue([]), getTemplateById: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../../../services/spreadsheetTemplateService', () => ({
  getAvailableTemplates: vi.fn().mockResolvedValue([]),
}));

import { buildContext, type EquipmentPrintData } from '../../../services/equipmentTemplatePrintService';
import { pdfTemplateRenderer } from '../../../services/pdfTemplateRenderer';
import {
  LAB_EQUIPMENT_GREEN,
  LAB_EQUIPMENT_RED,
  computeLabEquipmentTableLayout,
  labEquipmentCellColor,
  labEquipmentCellText,
  labEquipmentRows,
  renderLabEquipmentTable,
} from '../../../services/pdf-renderers/renderLabEquipmentTable';
import type { RendererHelpers } from '../../../services/pdf-renderers/rendererHelpers';
import { ADD_PANEL_CATEGORIES, buildAddPanelPayload } from '../addPanelCatalog';
import { getSectionById } from '../components/sections';
import { labEquipmentSectionDataSources } from '../components/sections/LabEquipmentSection';
import { createPdfElement } from '../models/PdfElement';
import { buildPlaceholderContext } from '../previewPlaceholders';
import { ElementPropertiesPanel } from '../components/ElementPropertiesPanel';
import {
  LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS,
  type LabEquipmentTableElement,
  type LabEquipmentTableSource,
  type PdfElement,
  type PdfTemplate,
} from '../types';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const EQ: EquipmentRecord = {
  id: 'CAL-FRC-003',
  name: 'Load cell 50 kN',
  category: 'FRC',
  manufacturer: 'HBM',
  model: 'U10M',
  serialNumber: 'SN-12345',
  location: 'Lab 1',
  status: 'due_soon',
  custodian: 'somchai@lab.test',
  custodianName: 'Somchai',
  authorizedUsers: ['a@lab.test'],
  requiresCalibration: true,
  calibrationInterval: 24,
  calibrationProcedure: 'WI-CAL-01',
  externalProvider: true,
  capacity: '50 kN',
  traceability: 'NIMT',
  usageRange: '1-50 kN',
  usageCriteria: 'Class 1',
  registrationDate: '2024-03-05',
  lastCalibrationDate: '2025-01-10',
  nextCalibrationDate: '2027-01-10',
  notes: 'Keep dry',
  createdAt: new Date(0),
  updatedAt: new Date(0),
  createdBy: 'tester',
};

const EVENT: CalibrationEvent = {
  id: 'ev1', equipmentId: EQ.id, sentDate: '2024-12-20', receivedDate: '2025-01-08', calibrationLab: 'NIMT',
  certificateNumber: 'C-1', result: 'pass', notes: 'Adjusted', createdAt: new Date(0), createdBy: 'tester',
};

const LOG: UsageLog = {
  id: 'l1', equipmentId: EQ.id, date: '2026-11-02', operator: 'op@lab.test', operatorName: 'Operator One',
  visualInspection: 'pass', functionalCheck: 'pass', documentCheck: 'valid', refValuesVerified: true,
  equipmentCondition: 'normal', overallResult: 'pass', notes: 'ok', createdAt: new Date(0),
};

const DATA: Record<EquipmentPrintData['kind'], EquipmentPrintData> = {
  register: { kind: 'register', equipment: [EQ] },
  record: { kind: 'record', equipment: EQ, calibrationEvents: [EVENT] },
  usageLog: { kind: 'usageLog', equipment: EQ, logs: [LOG] },
};

/** The kinds whose context carries a key, by its first part (PHASE_99A_RESULT §6). */
const KINDS_BY_PREFIX: Record<string, Array<EquipmentPrintData['kind']>> = {
  labEquipment: ['record', 'usageLog'],
  equipmentRegister: ['register'],
  usageLogs: ['usageLog'],
  equipmentForm: ['register', 'record', 'usageLog'],
};

const TABLE_KIND: Record<LabEquipmentTableSource, EquipmentPrintData['kind']> = {
  register: 'register',
  calibrationHistory: 'record',
  usageLogs: 'usageLog',
};

const readPath = (target: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((cur, part) => (cur && typeof cur === 'object' ? (cur as any)[part] : undefined), target);

function template(elements: unknown[]): PdfTemplate {
  return {
    name: 'Phase 99B',
    description: '',
    pageSize: 'A4',
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'landscape', elements }],
    elements: [],
  } as unknown as PdfTemplate;
}

const labCategory = () => ADD_PANEL_CATEGORIES.find((c) => c.id === 'lab-equipment')!;

// Only the console spies are restored: restoreAllMocks would also empty the module mocks above.
let consoleSpies: Array<{ mockRestore: () => void }> = [];
beforeEach(() => {
  hoisted.texts.length = 0;
  consoleSpies = [
    vi.spyOn(console, 'log').mockImplementation(() => {}),
    vi.spyOn(console, 'warn').mockImplementation(() => {}),
  ];
});

afterEach(() => {
  cleanup();
  consoleSpies.forEach((s) => s.mockRestore());
});

// ─── a) Fields, keys and the 32 items ────────────────────────────────────────

describe('Phase 99B a) Lab Equipment fields are the keys the engine gives', () => {
  it('the section declares 32 components (3 tables + 29 fields) and 29 data sources; the registry adds the Documents table', () => {
    const section = getSectionById('lab-equipment')!;
    expect(section.name).toBe('Lab Equipment');
    const own = section.components.filter((c) => c.type !== 'documents-table');
    expect(own).toHaveLength(32);
    expect(own.filter((c) => c.type === 'lab-equipment-table').map((c) => [c.name, (c.defaultProperties as any).source]))
      .toEqual([
        ['Equipment Register Table', 'register'],
        ['Calibration History Table', 'calibrationHistory'],
        ['Usage Log Table', 'usageLogs'],
      ]);
    own.filter((c) => c.type === 'lab-equipment-table').forEach((c) => {
      expect(Object.keys(c.defaultProperties).sort()).toEqual(['source', 'type']);
    });
    expect(section.dataSources).toHaveLength(29);
    expect(section.dataSources.every((d) => d.category === 'Lab Equipment')).toBe(true);
    const dateKeys = section.dataSources.filter((d) => d.type === 'date').map((d) => d.key);
    expect(dateKeys).toEqual([
      'labEquipment.registrationDate',
      'labEquipment.lastCalibrationDate',
      'labEquipment.nextCalibrationDate',
      'equipmentForm.printDate',
    ]);
    expect(section.dataSources.filter((d) => d.type !== 'date').every((d) => d.type === 'text')).toBe(true);
    // No table list and no internal key is offered as a field.
    const keys = section.dataSources.map((d) => d.key);
    ['equipmentRegister.list', 'labEquipment.calibrationEvents', 'usageLogs.list', 'documentIndexItems']
      .forEach((k) => expect(keys).not.toContain(k));
  });

  it('every data source key is in buildContext for each kind it belongs to', async () => {
    const contexts = {
      register: await buildContext(DATA.register),
      record: await buildContext(DATA.record),
      usageLog: await buildContext(DATA.usageLog),
    };
    for (const ds of labEquipmentSectionDataSources) {
      const kinds = KINDS_BY_PREFIX[ds.key.split('.')[0]];
      expect(kinds, `${ds.key}: a key the engine does not give`).toBeDefined();
      for (const kind of kinds) {
        expect(readPath(contexts[kind], ds.key), `${ds.key} in kind ${kind}`).not.toBeUndefined();
      }
    }
  });

  it('the offered keys are exactly the engine\'s field keys (lists and internal keys left out)', async () => {
    const engineKeys = new Set<string>();
    for (const kind of ['register', 'record', 'usageLog'] as const) {
      const ctx = (await buildContext(DATA[kind])) as unknown as Record<string, Record<string, unknown>>;
      for (const prefix of Object.keys(KINDS_BY_PREFIX)) {
        Object.keys(ctx[prefix] ?? {}).forEach((field) => engineKeys.add(`${prefix}.${field}`));
      }
    }
    ['equipmentRegister.list', 'labEquipment.calibrationEvents', 'usageLogs.list'].forEach((k) => engineKeys.delete(k));
    expect(new Set(labEquipmentSectionDataSources.map((d) => d.key))).toEqual(engineKeys);
  });

  it('the Add panel lists the 3 tables, then the 29 fields, the 22 labEquipment ones marked "(lab equipment)"', () => {
    const names = labCategory().items.map((i) => i.name);
    expect(names).toHaveLength(32);
    expect(names.slice(0, 3)).toEqual(['Equipment Register Table', 'Calibration History Table', 'Usage Log Table']);
    expect(names.slice(3, 25).every((n) => n.endsWith(' (lab equipment)'))).toBe(true);
    expect(names.slice(3, 6)).toEqual(['Equipment ID (lab equipment)', 'Equipment Name (lab equipment)', 'Category (lab equipment)']);
    expect(names.slice(25)).toEqual([
      'Register Equipment Count', 'Usage Log Total', 'Usage Log Pass', 'Usage Log Fail',
      'Usage Log Pass Rate', 'Usage Log Period', 'Equipment Form Print Date',
    ]);
    const order = ADD_PANEL_CATEGORIES.map((c) => c.id);
    expect(order.indexOf('lab-equipment')).toBe(order.indexOf('staff') + 1);
    expect(order.indexOf('documents')).toBe(order.indexOf('lab-equipment') + 1);
  });

  it.each(Array.from({ length: 32 }, (_v, i) => i))('item %i builds an element that renders without error', async (index) => {
    const item = labCategory().items[index];
    const el = buildAddPanelPayload(item) as PdfElement;
    expect(typeof el).toBe('object');
    const kind = el.type === 'lab-equipment-table'
      ? TABLE_KIND[(el as LabEquipmentTableElement).source]
      : KINDS_BY_PREFIX[(el as any).dataSource.key.split('.')[0]][0];
    const context = await buildContext(DATA[kind]);
    hoisted.texts.length = 0;
    const result = await pdfTemplateRenderer.renderTemplateWithContext(template([el]), context as any);
    expect(result.missingData, item.name).toEqual([]);
    expect(hoisted.texts.length, item.name).toBeGreaterThan(0);
    if (el.type === 'lab-equipment-table') {
      // The mock's text width wraps narrow heads over lines: compare the drawn text joined up.
      const drawn = hoisted.texts.map((t) => t.s).join('');
      (el as LabEquipmentTableElement).columns.filter((c) => c.visible !== false)
        .forEach((c) => expect(drawn, c.label).toContain(c.label));
    } else {
      expect(hoisted.texts.map((t) => t.s)).not.toContain('N/A');
    }
  });
});

// ─── b) Header alignment ─────────────────────────────────────────────────────

type TextCall = unknown[];

function fakePdf() {
  const calls: TextCall[] = [];
  const pdf = {
    setFillColor: vi.fn(),
    rect: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setTextColor: vi.fn(),
    line: vi.fn(),
    text: vi.fn((...args: unknown[]) => { calls.push(args); }),
  };
  return { pdf, calls };
}

const helpers: RendererHelpers = {
  applyContentFont: vi.fn(),
  wrapTextForCell: (text: string) => [text],
  normalizePdfText: (text: string) => text,
  formatDate: () => '01/01/2026',
};

function drawHeader(align?: 'left' | 'center' | 'right') {
  const base = createPdfElement('lab-equipment-table', 40, 60, { source: 'register' } as any) as LabEquipmentTableElement;
  const element: LabEquipmentTableElement = {
    ...base,
    headerStyle: align === undefined ? { bold: true, backgroundColor: '#f0f0f0' } : { bold: true, backgroundColor: '#f0f0f0', align },
  };
  const context = { equipmentRegister: { list: [EQ] } };
  const { pdf, calls } = fakePdf();
  renderLabEquipmentTable(pdf as any, element, context, undefined, helpers);
  const layout = computeLabEquipmentTableLayout(element, labEquipmentRows(element, context), helpers);
  const n = layout.columns.length;
  return { head: calls.slice(0, n), body: calls.slice(n), layout, element };
}

describe('Phase 99B b) Usage Log / register heads follow Header alignment', () => {
  it("absent makes exactly the text() calls of 'left' (three arguments, no options)", () => {
    const absent = drawHeader(undefined);
    const left = drawHeader('left');
    expect(absent.head).toEqual(left.head);
    expect(absent.head.every((c) => c.length === 3)).toBe(true);
    // x = column start + padding 3.
    let x = absent.element.x;
    absent.head.forEach((c, i) => {
      expect(c[1]).toBeCloseTo(x + 3, 6);
      x += absent.layout.colWidths[i];
    });
  });

  it('center and right draw each head at the body cells\' x rule, with the align option', () => {
    for (const align of ['center', 'right'] as const) {
      const { head, layout, element } = drawHeader(align);
      let x = element.x;
      head.forEach((c, i) => {
        const w = layout.colWidths[i];
        const expected = align === 'right' ? x + w - 3 : x + w / 2;
        expect(c[0]).toBe(layout.headerLabels[i]);
        expect(c[1] as number).toBeCloseTo(expected, 6);
        expect(c[3]).toEqual({ align });
        x += w;
      });
    }
  });

  it('the body is unchanged by the header alignment', () => {
    const absent = drawHeader(undefined).body;
    expect(drawHeader('center').body).toEqual(absent);
    expect(drawHeader('right').body).toEqual(absent);
    expect(drawHeader('left').body).toEqual(absent);
  });
});

// ─── c) Properties ───────────────────────────────────────────────────────────

function labElement(source: LabEquipmentTableSource, overrides: Partial<LabEquipmentTableElement> = {}): LabEquipmentTableElement {
  const el = createPdfElement('lab-equipment-table', 40, 60, { source } as any) as LabEquipmentTableElement;
  return { ...el, id: `lab-${source}`, ...overrides };
}

function renderPanel(element: LabEquipmentTableElement) {
  const onUpdate = vi.fn();
  renderUi(<ElementPropertiesPanel element={element} template={template([element])} onUpdate={onUpdate} />);
  return onUpdate;
}

const lastUpdate = (onUpdate: ReturnType<typeof vi.fn>) => onUpdate.mock.calls[onUpdate.mock.calls.length - 1][0];

describe('Phase 99B c) Properties for a lab-equipment-table', () => {
  it('heading is the table\'s name and the "Used for" module is shown as text', () => {
    renderPanel(labElement('usageLogs'));
    expect(screen.getByRole('heading', { name: 'Usage Log Table' })).toBeTruthy();
    expect(screen.getByText('Equipment usage log')).toBeTruthy();
    cleanup();
    renderPanel(labElement('calibrationHistory'));
    expect(screen.getByRole('heading', { name: 'Calibration History Table' })).toBeTruthy();
    expect(screen.getByText('Equipment control record')).toBeTruthy();
    cleanup();
    renderPanel(labElement('register'));
    expect(screen.getByRole('heading', { name: 'Equipment Register Table' })).toBeTruthy();
    expect(screen.getByText('Equipment register')).toBeTruthy();
  });

  it('hidden columns are listed unticked; ticking one shows it, orders kept', () => {
    const el = labElement('register');
    const onUpdate = renderPanel(el);
    const box = screen.getByLabelText('Show Manufacturer') as HTMLInputElement;
    expect(box.checked).toBe(false);
    expect((screen.getByLabelText('Show Name') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(box);
    const cols = lastUpdate(onUpdate).columns;
    expect(cols.find((c: any) => c.id === 'manufacturer').visible).toBe(true);
    expect(cols.map((c: any) => c.id)).toEqual(el.columns.map((c) => c.id));
    expect(cols.map((c: any) => c.order)).toEqual(cols.map((_c: unknown, i: number) => i));
  });

  it('hiding a column sends visible false', () => {
    const onUpdate = renderPanel(labElement('register'));
    fireEvent.click(screen.getByLabelText('Show Name'));
    expect(lastUpdate(onUpdate).columns.find((c: any) => c.id === 'name').visible).toBe(false);
  });

  it('↑ moves a column up and renumbers the order', () => {
    const onUpdate = renderPanel(labElement('register'));
    fireEvent.click(screen.getByLabelText('Move Name up'));
    const cols = lastUpdate(onUpdate).columns;
    expect(cols.slice(0, 3).map((c: any) => c.id)).toEqual(['no', 'name', 'id']);
    expect(cols.map((c: any) => c.order)).toEqual(cols.map((_c: unknown, i: number) => i));
  });

  it('width and column alignment change only that column', () => {
    const el = labElement('register');
    const onUpdate = renderPanel(el);
    fireEvent.change(screen.getByLabelText('Name width'), { target: { value: '150' } });
    let cols = lastUpdate(onUpdate).columns;
    expect(cols.find((c: any) => c.id === 'name').width).toBe(150);
    expect(cols.find((c: any) => c.id === 'id').width).toBe(74);
    fireEvent.change(screen.getByLabelText('Name alignment'), { target: { value: 'right' } });
    cols = lastUpdate(onUpdate).columns;
    expect(cols.find((c: any) => c.id === 'name').align).toBe('right');
    expect(cols.find((c: any) => c.id === 'no').align).toBe('center');
  });

  it('Header alignment writes headerStyle.align and keeps the other headerStyle values', () => {
    const onUpdate = renderPanel(labElement('usageLogs', { headerStyle: { bold: false, backgroundColor: '#123456', color: '#222222' } }));
    const select = screen.getByLabelText('Header alignment') as HTMLSelectElement;
    expect(select.value).toBe('left');
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['Left', 'Center', 'Right']);
    fireEvent.change(select, { target: { value: 'center' } });
    expect(onUpdate).toHaveBeenLastCalledWith({
      headerStyle: { bold: false, backgroundColor: '#123456', color: '#222222', align: 'center' },
    });
  });

  it('Header bold and background keep the header alignment', () => {
    const onUpdate = renderPanel(labElement('usageLogs', { headerStyle: { bold: true, backgroundColor: '#f0f0f0', align: 'center' } }));
    fireEvent.click(screen.getByLabelText('Header bold'));
    expect(onUpdate).toHaveBeenLastCalledWith({ headerStyle: { bold: false, backgroundColor: '#f0f0f0', align: 'center' } });
  });

  it('Date format defaults to DD/MM/YYYY, offers the shared list and writes element.dateFormat', () => {
    const onUpdate = renderPanel(labElement('usageLogs'));
    const select = screen.getByLabelText('Date format') as HTMLSelectElement;
    expect(select.value).toBe('DD/MM/YYYY');
    expect(select.options.length).toBe(13);
    fireEvent.change(select, { target: { value: 'YYYY-MM-DD' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ dateFormat: 'YYYY-MM-DD' });
  });

  it("an element with no columns lists its source's defaults", () => {
    renderPanel(labElement('usageLogs', { columns: [] }));
    LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS.usageLogs.forEach((c) => {
      expect(screen.getByLabelText(`Show ${c.label}`)).toBeTruthy();
    });
  });

  it("an element without style values shows the renderer's defaults", () => {
    const base = labElement('register');
    const bare = { ...base, borderColor: undefined, borderWidth: undefined, fontSize: undefined, headerFontSize: undefined, headerStyle: undefined } as unknown as LabEquipmentTableElement;
    renderPanel(bare);
    expect((screen.getByLabelText('Border Color') as HTMLInputElement).value).toBe('#000000');
    expect((screen.getByLabelText('Border Width') as HTMLInputElement).value).toBe('0.5');
    expect((screen.getByLabelText('Cell Font Size') as HTMLInputElement).value).toBe('9');
    expect((screen.getByLabelText('Header Font Size') as HTMLInputElement).value).toBe('9');
    expect((screen.getByLabelText('Header Background') as HTMLInputElement).value).toBe('#e5e7eb');
    expect((screen.getByLabelText('Header bold') as HTMLInputElement).checked).toBe(true);
  });
});

// ─── d) Sample data ──────────────────────────────────────────────────────────

/** Every column of the source, all visible (hidden ones too). */
function allColumnsTable(source: LabEquipmentTableSource): LabEquipmentTableElement {
  const el = labElement(source);
  return { ...el, columns: el.columns.map((c) => ({ ...c, visible: true })) };
}

const DATE_COLUMNS: Record<LabEquipmentTableSource, string[]> = {
  register: ['lastCalibrationDate', 'nextCalibrationDate'],
  calibrationHistory: ['sentDate', 'receivedDate', 'calibrationDate'],
  usageLogs: ['date'],
};

/** Fixed-word columns and the good word each prints. */
const FIXED_COLUMNS: Record<LabEquipmentTableSource, Record<string, string>> = {
  register: {},
  calibrationHistory: { result: 'PASS' },
  usageLogs: { visual: 'Pass', functional: 'Pass', calDocs: 'Valid', condition: 'Normal', refValues: 'Yes', overall: 'PASS' },
};

const SAMPLE_PATH: Record<LabEquipmentTableSource, string> = {
  register: 'equipmentRegister.list',
  calibrationHistory: 'labEquipment.calibrationEvents',
  usageLogs: 'usageLogs.list',
};

describe('Phase 99B d) sample data for the lab-equipment tables', () => {
  it.each(['register', 'calibrationHistory', 'usageLogs'] as LabEquipmentTableSource[])(
    '%s: 3 rows; text columns [label], dates "—", fixed words good; nothing red; notShown names dates and fixed words',
    async (source) => {
      const el = allColumnsTable(source);
      const { context, notShown } = await buildPlaceholderContext(template([el]));
      const rows = readPath(context, SAMPLE_PATH[source]) as unknown[];
      expect(rows).toHaveLength(3);
      for (const col of el.columns) {
        const printed = rows.map((row, i) => labEquipmentCellText(source, row, col.id, i, () => 'DATE'));
        if (DATE_COLUMNS[source].includes(col.id)) expect(printed, col.id).toEqual(['—', '—', '—']);
        else if (FIXED_COLUMNS[source][col.id]) expect(printed, col.id).toEqual(Array(3).fill(FIXED_COLUMNS[source][col.id]));
        else if (col.id === 'no') expect(printed).toEqual(['1', '2', '3']);
        else expect(printed, col.id).toEqual(Array(3).fill(`[${col.label}]`));
        printed.forEach((text) => expect(labEquipmentCellColor(source, col.id, text), `${col.id} red`).not.toEqual(LAB_EQUIPMENT_RED));
      }
      const named = (id: string) => notShown.some((n) => n.startsWith(`lab-equipment-table ${source} column "${id}"`));
      DATE_COLUMNS[source].forEach((id) => expect(named(id), `notShown names ${id}`).toBe(true));
      Object.keys(FIXED_COLUMNS[source]).forEach((id) => expect(named(id), `notShown names ${id}`).toBe(true));
      el.columns
        .filter((c) => !DATE_COLUMNS[source].includes(c.id) && !FIXED_COLUMNS[source][c.id] && c.id !== 'no')
        .forEach((c) => expect(named(c.id), `notShown must not name ${c.id}`).toBe(false));
      if (source === 'register') expect(named('no')).toBe(true);
    },
  );

  it('the drawn sample tables print no red text, and the fixed words print green', async () => {
    const els = [allColumnsTable('register'), allColumnsTable('calibrationHistory'), allColumnsTable('usageLogs')]
      .map((el, i) => ({ ...el, y: 40 + i * 160, height: 150 }));
    const { context } = await buildPlaceholderContext(template(els));
    hoisted.texts.length = 0;
    await pdfTemplateRenderer.renderTemplateWithContext(template(els), context as any);
    const red = `rgb(${LAB_EQUIPMENT_RED.join(',')})`;
    const green = `rgb(${LAB_EQUIPMENT_GREEN.join(',')})`;
    expect(hoisted.texts.filter((t) => t.color === red)).toEqual([]);
    const greens = new Set(hoisted.texts.filter((t) => t.color === green).map((t) => t.s));
    expect([...greens].sort()).toEqual(['Normal', 'PASS', 'Pass', 'Valid']);
    // Narrow cells wrap a bracket over lines: compare the drawn text joined up.
    const drawn = hoisted.texts.map((t) => t.s).join('');
    ['[Equipment ID]', '[Lab / Provider]', '[Operator]', '[Abnormal Details / Action]']
      .forEach((label) => expect(drawn).toContain(label));
  });

  it('a lab equipment text field prints its name in brackets', async () => {
    const els = [
      { id: 't1', type: 'text', x: 40, y: 40, width: 300, fontSize: 9, dataSource: { type: 'text', key: 'labEquipment.id' } },
      { id: 't2', type: 'text', x: 40, y: 60, width: 300, fontSize: 9, dataSource: { type: 'text', key: 'usageLogs.passRate' } },
    ];
    const { context } = await buildPlaceholderContext(template([allColumnsTable('calibrationHistory'), ...els]));
    expect(readPath(context, 'labEquipment.id')).toBe('[Equipment ID]');
    expect(readPath(context, 'usageLogs.passRate')).toBe('[Usage Log Pass Rate]');
    // The table rows and the field sit side by side under labEquipment.
    expect(readPath(context, 'labEquipment.calibrationEvents')).toHaveLength(3);
  });

  it('a template without the element gives the same context as before (no equipment keys)', async () => {
    const training = createPdfElement('training-table', 40, 40);
    const text = { id: 't1', type: 'text', x: 40, y: 300, width: 300, fontSize: 9, dataSource: { type: 'text', key: 'staff.name' } };
    const { context, notShown } = await buildPlaceholderContext(template([training, text]));
    expect(Object.keys(context).sort()).toEqual(['company', 'conversionRules', 'documentIndexItems', 'record', 'staff', 'training']);
    expect((context as any).record).toEqual({ rows: [], reportText: {}, directions: {} });
    expect((context as any).documentIndexItems).toEqual([]);
    expect(notShown.some((n) => n.startsWith('lab-equipment-table'))).toBe(false);
  });
});
