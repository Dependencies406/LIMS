/**
 * PDF Element Model
 * Factory and utilities for PDF elements
 */

import type {
  PdfElement,
  TextElement,
  LineElement,
  RectangleElement,
  ImageElement,
  CheckboxElement,
  ChartElement,
  EquipmentTableElement,
  EquipmentTableColumnDef,
  DocumentsTableElement,
  DocumentsTableColumnDef,
  TrebTableElement,
  RecordTableElement,
  StandardsTableElement,
  LabEquipmentTableElement,
  LabEquipmentTableSource,
  PdfElementType,
} from '../types';
import { DOCUMENTS_TABLE_DEFAULT_COLUMNS, EQUIPMENT_TABLE_DEFAULT_COLUMNS, TRAINING_TABLE_DEFAULT_COLUMNS, LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS, assertNever } from '../types';

/**
 * Create a new PDF element
 */
export function createPdfElement(
  type: PdfElementType,
  x: number,
  y: number,
  options?: Partial<PdfElement>
): PdfElement {
  const id = `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  const baseElement: PdfElement = {
    id,
    type,
    x,
    y,
    paginationMode: (options as any)?.paginationMode,
    repeatOnOverflowPages: (options as any)?.repeatOnOverflowPages,
    overflowPriority: (options as any)?.overflowPriority,
    ...options,
  };
  
  switch (type) {
    case 'text':
      return {
        ...baseElement,
        type: 'text',
        font: options?.font || 'Helvetica',
        fontSize: options?.fontSize || 12,
        bold: options?.bold || false,
        italic: options?.italic || false,
        align: (options?.align as 'left' | 'center' | 'right') || 'left',
        color: options?.color || '#000000',
        staticText: (options as TextElement)?.staticText,
        dataSource: (options as TextElement)?.dataSource ? {
          type: 'text',
          key: (options as TextElement)?.dataSource?.key || '',
        } : undefined,
      } as TextElement;
      
    case 'line':
      return {
        ...baseElement,
        type: 'line',
        x1: (options as LineElement)?.x1 ?? x,
        y1: (options as LineElement)?.y1 ?? y,
        x2: (options as LineElement)?.x2 ?? x + 200,
        y2: (options as LineElement)?.y2 ?? y,
        color: options?.color || '#000000',
        width: (options as LineElement)?.width || 1,
      } as LineElement;
      
    case 'rectangle':
      return {
        ...baseElement,
        type: 'rectangle',
        width: options?.width || 200,
        height: options?.height || 100,
        fillColor: (options as RectangleElement)?.fillColor,
        strokeColor: (options as RectangleElement)?.strokeColor || '#000000',
        strokeWidth: (options as RectangleElement)?.strokeWidth || 1,
        // Rectangle doesn't need datasource - it's always standalone
        dataSource: undefined,
      } as RectangleElement;
      
    case 'image':
      return {
        ...baseElement,
        type: 'image',
        width: options?.width || 200,
        height: options?.height || 150,
        imageUrl: (options as ImageElement)?.imageUrl,
        imagePath: (options as ImageElement)?.imagePath,
        dataSource: (options as ImageElement)?.dataSource ? {
          type: 'image',
          key: (options as ImageElement)?.dataSource?.key || '',
        } : undefined,
        maintainAspect: (options as ImageElement)?.maintainAspect ?? true,
        fitMode: (options as ImageElement)?.fitMode || 'contain',
      } as ImageElement;

    case 'equipment-table':
      const tableOpts = options as EquipmentTableElement;
      const defaultCols: EquipmentTableColumnDef[] = EQUIPMENT_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
        id: def.id,
        label: def.label,
        visible: true,
        width: def.defaultWidth,
        align: 'left' as const,
        order: idx,
      }));
      return {
        ...baseElement,
        type: 'equipment-table',
        paginationMode: tableOpts?.paginationMode ?? 'dynamic',
        repeatOnOverflowPages: tableOpts?.repeatOnOverflowPages ?? true,
        overflowRole: tableOpts?.overflowRole ?? 'dynamic',
        width: tableOpts?.width ?? 500,
        height: tableOpts?.height ?? 200,
        columns: (tableOpts?.columns && tableOpts.columns.length > 0) ? tableOpts.columns : defaultCols,
        borderColor: tableOpts?.borderColor ?? '#000000',
        borderWidth: tableOpts?.borderWidth ?? 1,
        fontSize: tableOpts?.fontSize ?? 9,
        headerFontSize: tableOpts?.headerFontSize ?? 10,
        headerStyle: tableOpts?.headerStyle ?? { bold: true, backgroundColor: '#f0f0f0' },
        cellStyle: tableOpts?.cellStyle ?? {},
      } as EquipmentTableElement;

    case 'documents-table': {
      const docOpts = options as DocumentsTableElement;
      const defaultDocCols: DocumentsTableColumnDef[] = DOCUMENTS_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
        id: def.id,
        label: def.label,
        visible: true,
        width: def.defaultWidth,
        align: 'left' as const,
        order: idx,
      }));
      return {
        ...baseElement,
        type: 'documents-table',
        paginationMode: docOpts?.paginationMode ?? 'dynamic',
        repeatOnOverflowPages: docOpts?.repeatOnOverflowPages ?? true,
        overflowRole: docOpts?.overflowRole ?? 'dynamic',
        width: docOpts?.width ?? 500,
        height: docOpts?.height ?? 200,
        columns: docOpts?.columns && docOpts.columns.length > 0 ? docOpts.columns : defaultDocCols,
        borderColor: docOpts?.borderColor ?? '#000000',
        borderWidth: docOpts?.borderWidth ?? 1,
        fontSize: docOpts?.fontSize ?? 9,
        headerFontSize: docOpts?.headerFontSize ?? 10,
        headerStyle: docOpts?.headerStyle ?? { bold: true, backgroundColor: '#f0f0f0' },
        cellStyle: docOpts?.cellStyle ?? {},
        dataSource: docOpts?.dataSource ?? { type: 'documentIndex', key: 'documentIndex.list' },
      } as DocumentsTableElement;
    }

    case 'training-table': {
      const trainingOpts = options as any;
      const defaultTrainingCols = TRAINING_TABLE_DEFAULT_COLUMNS?.map((def: any, idx: number) => ({
        id: def.id,
        label: def.label,
        visible: true,
        width: def.defaultWidth,
        align: 'left' as const,
        order: idx,
      })) ?? [];
      return {
        ...baseElement,
        type: 'training-table',
        paginationMode: trainingOpts?.paginationMode ?? 'dynamic',
        repeatOnOverflowPages: trainingOpts?.repeatOnOverflowPages ?? true,
        overflowRole: trainingOpts?.overflowRole ?? 'dynamic',
        width: trainingOpts?.width ?? 500,
        height: trainingOpts?.height ?? 200,
        columns: trainingOpts?.columns && trainingOpts.columns.length > 0 ? trainingOpts.columns : defaultTrainingCols,
        borderColor: trainingOpts?.borderColor ?? '#000000',
        borderWidth: trainingOpts?.borderWidth ?? 1,
        fontSize: trainingOpts?.fontSize ?? 9,
        headerFontSize: trainingOpts?.headerFontSize ?? 10,
        headerStyle: trainingOpts?.headerStyle ?? { bold: true, backgroundColor: '#f0f0f0' },
        cellStyle: trainingOpts?.cellStyle ?? {},
        dataSource: trainingOpts?.dataSource ?? { type: 'trainingRecords', key: 'trainingRecords.list' },
      } as any;
    }

    case 'lab-equipment-table': {
      // Phase 99A: columns come from the chosen source's defaults; every other
      // default as the training table. No dataSource: the rows come from the
      // equipment print context (see renderLabEquipmentTable.ts).
      const labOpts = options as Partial<LabEquipmentTableElement> | undefined;
      const source: LabEquipmentTableSource = labOpts?.source ?? 'register';
      const defaultLabCols = LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS[source].map((def, idx) => ({
        id: def.id,
        label: def.label,
        visible: def.visible,
        width: def.defaultWidth,
        align: def.align,
        order: idx,
      }));
      return {
        ...baseElement,
        type: 'lab-equipment-table',
        source,
        paginationMode: labOpts?.paginationMode ?? 'dynamic',
        repeatOnOverflowPages: labOpts?.repeatOnOverflowPages ?? true,
        overflowRole: labOpts?.overflowRole ?? 'dynamic',
        width: labOpts?.width ?? 500,
        height: labOpts?.height ?? 200,
        columns: labOpts?.columns && labOpts.columns.length > 0 ? labOpts.columns : defaultLabCols,
        borderColor: labOpts?.borderColor ?? '#000000',
        borderWidth: labOpts?.borderWidth ?? 1,
        fontSize: labOpts?.fontSize ?? 9,
        headerFontSize: labOpts?.headerFontSize ?? 10,
        headerStyle: labOpts?.headerStyle ?? { bold: true, backgroundColor: '#f0f0f0' },
        cellStyle: labOpts?.cellStyle ?? {},
        ...(labOpts?.dateFormat ? { dateFormat: labOpts.dateFormat } : {}),
      } as LabEquipmentTableElement;
    }

    case 'checkbox': {
      const cbOpts = options as CheckboxElement;
      return {
        ...baseElement,
        type: 'checkbox',
        size: cbOpts?.size ?? 10,
        checked: cbOpts?.checked ?? false,
        checkStyle: cbOpts?.checkStyle ?? 'checkmark',
        strokeColor: cbOpts?.strokeColor ?? '#000000',
        strokeWidth: cbOpts?.strokeWidth ?? 0.75,
        checkColor: cbOpts?.checkColor ?? '#000000',
        label: cbOpts?.label ?? '',
        labelPosition: cbOpts?.labelPosition ?? 'right',
        labelFontSize: cbOpts?.labelFontSize ?? 9,
        labelBold: cbOpts?.labelBold ?? false,
        dataSource: cbOpts?.dataSource,
      } as CheckboxElement;
    }

    case 'chart':
      const chartOptions = options as ChartElement;
      return {
        ...baseElement,
        type: 'chart',
        width: chartOptions?.width || 300,
        height: chartOptions?.height || 200,
        chartType: chartOptions?.chartType || 'line',
        title: chartOptions?.title,
        xAxisLabel: chartOptions?.xAxisLabel,
        yAxisLabel: chartOptions?.yAxisLabel,
        dataSource: chartOptions?.dataSource ? {
          type: 'chart',
          key: chartOptions.dataSource.key,
          range: chartOptions.dataSource.range,
        } : undefined,
      } as ChartElement;

    case 'treb-table': {
      const trebOpts = options as TrebTableElement;
      return {
        ...baseElement,
        type: 'treb-table',
        paginationMode: trebOpts?.paginationMode ?? 'dynamic',
        repeatOnOverflowPages: trebOpts?.repeatOnOverflowPages ?? true,
        spreadsheetTemplateId: trebOpts?.spreadsheetTemplateId ?? '',
        sourceTabId: trebOpts?.sourceTabId ?? '',
        width: trebOpts?.width ?? 300,
        renderRange: trebOpts?.renderRange,
        fontSize: trebOpts?.fontSize ?? 9,
        borderColor: trebOpts?.borderColor ?? '#000000',
        borderWidth: trebOpts?.borderWidth ?? 1,
      } as TrebTableElement;
    }

    case 'record-table': {
      const recordOpts = options as RecordTableElement;
      return {
        ...baseElement,
        type: 'record-table',
        paginationMode: recordOpts?.paginationMode ?? 'dynamic',
        repeatOnOverflowPages: recordOpts?.repeatOnOverflowPages ?? true,
        width: recordOpts?.width ?? 500,
        height: recordOpts?.height ?? 200,
        columns: recordOpts?.columns,
        showSectionHeaders: recordOpts?.showSectionHeaders ?? true,
        borderColor: recordOpts?.borderColor ?? '#000000',
        borderWidth: recordOpts?.borderWidth ?? 1,
        fontSize: recordOpts?.fontSize ?? 9,
        headerFontSize: recordOpts?.headerFontSize ?? 10,
        sectionHeaderFontSize: recordOpts?.sectionHeaderFontSize ?? 10,
        headerStyle: recordOpts?.headerStyle ?? { bold: true, backgroundColor: '#e5e7eb' },
        sectionHeaderStyle: recordOpts?.sectionHeaderStyle ?? { bold: true, backgroundColor: '#d1d5db' },
        cellStyle: recordOpts?.cellStyle ?? {},
      } as RecordTableElement;
    }

    case 'standards-table': {
      // Phase 50E: a fixed header + 6 lines, read from the record itself —
      // nothing to author but position, size and font size. Static: it never
      // splits across pages (see StandardsTableElement).
      const standardsOpts = options as StandardsTableElement;
      return {
        ...baseElement,
        type: 'standards-table',
        paginationMode: standardsOpts?.paginationMode ?? 'static',
        width: standardsOpts?.width ?? 500,
        height: standardsOpts?.height ?? 112,
        fontSize: standardsOpts?.fontSize ?? 9,
      } as StandardsTableElement;
    }

    default:
      // If TypeScript raises an error here, a new PdfElementType was added
      // but createPdfElement has no case for it. Add a case above to fix.
      return assertNever(type);
  }
}

/**
 * Create element from serialized data
 */
export function createElementFromData(data: Partial<PdfElement>): PdfElement {
  if (!data.type || !data.id) {
    throw new Error('Invalid element data: missing type or id');
  }
  
  return {
    id: data.id,
    type: data.type,
    x: data.x ?? 0,
    y: data.y ?? 0,
    ...data,
  } as PdfElement;
}

/**
 * Update element
 */
export function updateElement(
  element: PdfElement,
  updates: Partial<PdfElement>
): PdfElement {
  const updated = {
    ...element,
    ...updates,
  };
  
  // Handle dataSource updates - if explicitly set to undefined, remove it
  if ('dataSource' in updates) {
    updated.dataSource = updates.dataSource;
  } else if (updates.dataSource) {
    // If updates.dataSource exists, merge it with existing
    updated.dataSource = {
      ...element.dataSource,
      ...updates.dataSource,
    };
  }
  
  return updated;
}

/**
 * Get element label for display
 */
export function getElementLabel(element: PdfElement): string {
  switch (element.type) {
    case 'text':
      const textEl = element as TextElement;
      if (textEl.certificateText) {
        // Phase 50D2B
        return `🧾 Certificate text: ${textEl.certificateText.blockId || '(choose a sentence)'} · ${textEl.certificateText.directionId || 'all directions'}`;
      }
      if (!textEl.dataSource && textEl.staticText) {
        return `📄 Static Text`;
      }
      const key = textEl.dataSource?.key || 'unknown';
      if (key.startsWith('job.')) {
        return `📝 ${key.replace('job.', '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`;
      } else if (key.startsWith('equipment.')) {
        return `🔧 ${key.replace('equipment.', '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`;
      } else if (key.startsWith('customer.')) {
        return `👤 ${key.replace('customer.', '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`;
      } else if (key === 'static') {
        return `📄 Static Text`;
      } else if (key === 'page.counter') {
        return `📄 Page X of Y`;
      } else if (key === 'page.current') {
        return `📄 Current Page`;
      } else if (key === 'page.total') {
        return `📄 Total Pages`;
      } else if (key === 'footer.page_number') {
        return `📄 Page Number`;
      } else if (key === 'footer.total_pages') {
        return `📄 Total Pages`;
      }
      return `📝 ${key}`;
      
    case 'line':
      return '➖ Line';

    case 'checkbox': {
      const cbEl = element as CheckboxElement;
      const label = cbEl.label ? `: ${cbEl.label}` : '';
      const state = cbEl.dataSource?.key
        ? ` [${cbEl.dataSource.key}]`
        : cbEl.checked ? ' ✓' : ' ☐';
      return `☑ Checkbox${label}${state}`;
    }

    case 'rectangle':
      return '▭ Rectangle';
      
    case 'image':
      const imgEl = element as ImageElement;
      if (!imgEl.dataSource && (imgEl.imageUrl || imgEl.imagePath)) {
        return '🖼️ Standalone Image';
      }
      const imgKey = imgEl.dataSource?.key || 'image';
      if (imgKey === 'logo') {
        return '🖼️ Company Logo';
      } else if (imgKey === 'signature') {
        return '✍️ Signature';
      }
      return `🖼️ ${imgKey.charAt(0).toUpperCase() + imgKey.slice(1)}`;

    case 'equipment-table':
      const tableEl = element as EquipmentTableElement;
      const visibleCount = tableEl.columns?.filter(c => c.visible !== false).length ?? 0;
      return `📋 Equipment Table (${visibleCount} columns)`;

    case 'documents-table': {
      const docTable = element as DocumentsTableElement;
      const docVisible = docTable.columns?.filter((c) => c.visible !== false).length ?? 0;
      return `📑 Documents Table (${docVisible} columns)`;
    }

    case 'training-table': {
      const ttEl = element as any;
      const ttVisible = ttEl.columns?.filter((c: any) => c.visible !== false).length ?? 0;
      return `📋 Training Records Table (${ttVisible} columns)`;
    }

    case 'lab-equipment-table': {
      // Phase 99A
      const labEl = element as LabEquipmentTableElement;
      const labVisible = labEl.columns?.filter((c) => c.visible !== false).length ?? 0;
      const labName =
        labEl.source === 'calibrationHistory' ? 'Calibration History Table'
        : labEl.source === 'usageLogs' ? 'Usage Log Table'
        : 'Equipment Register Table';
      return `🔧 ${labName} (${labVisible} columns)`;
    }

    case 'chart':
      return `📈 Chart${(element as ChartElement).title ? `: ${(element as ChartElement).title}` : ''}`;

    case 'treb-table': {
      const trebEl = element as TrebTableElement;
      return trebEl.sourceTabId ? `📊 TREB Table: ${trebEl.sourceTabId}` : '📊 TREB Table';
    }

    case 'record-table': {
      const recordEl = element as RecordTableElement;
      const colCount = recordEl.columns?.length;
      return colCount ? `🧾 Record Table (${colCount} columns)` : '🧾 Record Table (all columns)';
    }

    case 'standards-table':
      // Phase 50E: the Layers row reads "Reference Standards" (layerDisplayName
      // drops the emoji), the same words as the Add panel item.
      return '📐 Reference Standards';

    default:
      // If TypeScript raises an error here, a new PdfElementType was added
      // but getElementLabel has no case for it. Add a case above to fix.
      return assertNever(element.type);
  }
}

