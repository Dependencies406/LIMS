/**
 * Element Properties Panel
 * Panel for editing selected element properties
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { PdfElement, TextElement, LineElement, RectangleElement, ImageElement, CheckboxElement, ChartElement, RecordChartSeries, EquipmentTableElement, EquipmentTableColumnDef, DocumentsTableElement, DocumentsTableColumnDef, TrebTableElement, TrainingTableElement, TrainingTableColumnDef, LabEquipmentTableElement, LabEquipmentTableColumnDef, LabEquipmentTableSource, RecordTableElement, RecordTableOverflowMode, RecordTableColumnWidthMode, RecordTableColumnNumberFormat, StandardsTableElement, PdfPage } from '../types';
import { EQUIPMENT_TABLE_DEFAULT_COLUMNS, DOCUMENTS_TABLE_DEFAULT_COLUMNS, TRAINING_TABLE_DEFAULT_COLUMNS, LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS } from '../types';
import { scopeLabel, type TemplateModuleScope } from '../templateModules';
import { DataSourceBrowser } from './DataSourceBrowser';
import { getDataSourceDiscovery } from '../../../services/dataSourceDiscoveryService';
import { getAvailableTemplates } from '../../../services/spreadsheetTemplateService';
import { recorderTemplateService } from '../../../services/recorderTemplateService';
import { isRecordDateKey } from '../../../services/pdfDataResolver';
import type { SpreadsheetTemplate } from '../../spreadsheet-templates/types';
import type { RecorderTemplate } from '../../../types';
import {
  RECORD_TABLE_MIN_COLUMN_WIDTH,
  RECORD_TABLE_DEFAULT_MAX_WRAP_LINES,
  RECORD_TABLE_MIN_WRAP_LINES,
  RECORD_TABLE_MAX_WRAP_LINES,
  evaluateRecordTableOverflowFit,
  clampRecordTableMaxWrapLines,
  declaredRecordTableColumnWidths,
} from '../../../services/pdf-renderers/renderRecordTable';
import { useAuth } from '../../../contexts/AuthContext';

/**
 * Returns the effective pagination mode for an element, matching the renderer's
 * getPaginationMode() logic. equipment-table, documents-table, treb-table, and
 * record-table default to 'dynamic'; everything else defaults to 'static'. Used
 * by renderPaginationControls so the dropdown shows the true effective value
 * rather than always showing 'static' when paginationMode is not explicitly set.
 */
function getEffectivePaginationMode(el: PdfElement): 'static' | 'dynamic' {
  if (el.paginationMode) return el.paginationMode;
  if ((el as any).overflowRole) return (el as any).overflowRole as 'static' | 'dynamic';
  return (el.type === 'equipment-table' || el.type === 'documents-table' || el.type === 'treb-table' || el.type === 'record-table')
    ? 'dynamic'
    : 'static';
}

// Phase 65A2: the Date Format select's options, in its order — the text element's
// Date Format box (which adds '' "Default (ISO format)" last) and the Reference
// Standards "Due Date format" box share it.
const DATE_FORMAT_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (e.g., 25/12/2024)' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (e.g., 12/25/2024)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (e.g., 2024-12-25)' },
  { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY (e.g., 25-12-2024)' },
  { value: 'MMMM D, YYYY', label: 'Long date (e.g., February 24, 2026)' },
  { value: 'Month DD, YYYY', label: 'Month DD, YYYY (e.g., December 25, 2024)' },
  { value: 'DD Month YYYY', label: 'DD Month YYYY (e.g., 25 December 2024)' },
  { value: 'DD/MM/YY', label: 'DD/MM/YY (e.g., 25/12/24)' },
  { value: 'MM/DD/YY', label: 'MM/DD/YY (e.g., 12/25/24)' },
  { value: 'DD MMM YYYY', label: 'DD MMM YYYY (e.g., 25 Dec 2024)' },
  { value: 'MMM DD, YYYY', label: 'MMM DD, YYYY (e.g., Dec 25, 2024)' },
  { value: 'DD MMMM YYYY', label: 'DD MMMM YYYY (e.g., 25 December 2024)' },
  { value: 'MMMM DD, YYYY', label: 'MMMM DD, YYYY (e.g., December 25, 2024)' },
];

// Phase 99B: a lab-equipment-table's name, the "Used for" module its source prints in,
// and where its rows come from.
const LAB_EQUIPMENT_TABLE_NAMES: Record<LabEquipmentTableSource, string> = {
  register: 'Equipment Register Table',
  calibrationHistory: 'Calibration History Table',
  usageLogs: 'Usage Log Table',
};
const LAB_EQUIPMENT_SOURCE_SCOPE: Record<LabEquipmentTableSource, TemplateModuleScope> = {
  register: 'equipmentRegister',
  calibrationHistory: 'equipmentControlRecord',
  usageLogs: 'equipmentUsageLog',
};
const LAB_EQUIPMENT_SOURCE_ROWS: Record<LabEquipmentTableSource, string> = {
  register: 'Rows: every piece of lab equipment.',
  calibrationHistory: "Rows: the chosen equipment's calibration events.",
  usageLogs: "Rows: the chosen equipment's usage logs.",
};

// Stable wrapper to keep input focus during rapid re-renders.
// Defining this at module scope avoids React remounting children due to changing component identity.
const PropertySection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <h4 className="text-sm font-semibold text-gray-900 mb-2">{title}</h4>
    {children}
  </div>
);

// ── Checkbox data-source combobox ─────────────────────────────────────────────
/**
 * Searchable dropdown that scans the data-source registry for boolean fields
 * and lets the user pick one (or type a custom key) for a checkbox element.
 */
const CheckboxDataSourcePicker: React.FC<{
  value: string;
  onChange: (key: string) => void;
}> = ({ value, onChange }) => {
  const [query, setQuery]         = useState(value);
  const [open, setOpen]           = useState(false);
  const containerRef              = useRef<HTMLDivElement>(null);
  const inputRef                  = useRef<HTMLInputElement>(null);

  // Keep the text field in sync when the parent value changes
  useEffect(() => { setQuery(value); }, [value]);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, [open]);

  // Gather boolean data sources from the registry (run once per render of the panel)
  const allBooleanSources = useMemo(() => {
    const discovery = getDataSourceDiscovery();
    return discovery
      .getAllDataSources()
      .filter((ds) => ds.type === 'boolean')
      .sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allBooleanSources;
    return allBooleanSources.filter(
      (ds) =>
        ds.key.toLowerCase().includes(q) ||
        ds.label.toLowerCase().includes(q) ||
        ds.description?.toLowerCase().includes(q),
    );
  }, [query, allBooleanSources]);

  // Group filtered results by category
  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const ds of filtered) {
      if (!map.has(ds.category)) map.set(ds.category, []);
      map.get(ds.category)!.push(ds);
    }
    return map;
  }, [filtered]);

  const handleSelect = useCallback((key: string) => {
    onChange(key);
    setQuery(key);
    setOpen(false);
  }, [onChange]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setOpen(true);
    // Propagate free-text immediately so partially-typed keys are not lost
    onChange(e.target.value);
  };

  const handleClear = () => {
    setQuery('');
    onChange('');
    inputRef.current?.focus();
  };

  const countLabel =
    allBooleanSources.length === 0
      ? 'No boolean fields registered'
      : `${allBooleanSources.length} field${allBooleanSources.length !== 1 ? 's' : ''} available`;

  return (
    <div ref={containerRef} className="relative">
      {/* Header row */}
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-medium text-gray-700">
          Data Source&nbsp;
          <span className="text-gray-400 font-normal">(truthy = checked)</span>
        </label>
        <span className="text-xs text-gray-400">{countLabel}</span>
      </div>

      {/* Input + scan button */}
      <div className="flex gap-1">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onFocus={() => setOpen(true)}
            placeholder="Select or type a field key…"
            className="w-full pl-2 pr-7 py-1.5 border border-gray-300 rounded-md text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 leading-none"
              title="Clear"
            >×</button>
          )}
        </div>

        {/* Scan / open dropdown button */}
        <button
          type="button"
          onClick={() => { setOpen((o) => !o); inputRef.current?.focus(); }}
          className="flex items-center gap-1 px-2 py-1.5 text-xs border border-gray-300 rounded-md hover:bg-gray-50 text-gray-600 whitespace-nowrap flex-shrink-0"
          title="Scan available boolean fields"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Scan
        </button>
      </div>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 overflow-y-auto"
          style={{ maxHeight: '260px' }}
        >
          {grouped.size === 0 ? (
            <div className="px-3 py-4 text-xs text-gray-400 text-center">No matching fields</div>
          ) : (
            Array.from(grouped.entries()).map(([category, sources]) => (
              <div key={category}>
                {/* Category header */}
                <div className="px-3 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-gray-100 sticky top-0">
                  {category}
                </div>
                {sources.map((ds) => (
                  <button
                    key={ds.key}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()} // prevent blur before click
                    onClick={() => handleSelect(ds.key)}
                    className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 border-b border-gray-50 last:border-0 ${
                      value === ds.key ? 'bg-blue-50 text-blue-800' : 'text-gray-800'
                    }`}
                  >
                    <div className="font-medium truncate">{ds.label}</div>
                    <div className="font-mono text-gray-400 truncate mt-0.5">{ds.key}</div>
                    {ds.description && (
                      <div className="text-gray-400 mt-0.5 line-clamp-1">{ds.description}</div>
                    )}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      <p className="mt-1 text-xs text-gray-400">
        Leave blank to use the static checked state above.
      </p>
    </div>
  );
};

// ── Lock icons ────────────────────────────────────────────────────────────────
const LockClosedIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
    <path d="M11 6V5a3 3 0 0 0-6 0v1H3.5A1.5 1.5 0 0 0 2 7.5v5A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5v-5A1.5 1.5 0 0 0 12.5 6H11zm-5 0V5a2 2 0 1 1 4 0v1H6zm2 4.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
  </svg>
);
const LockOpenIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
    <path d="M11 1a3 3 0 0 0-3 3v2H3.5A1.5 1.5 0 0 0 2 7.5v5A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5v-5A1.5 1.5 0 0 0 12.5 6H10V4a1 1 0 0 1 2 0v1h1V4a2 2 0 0 0-2-3zm-3 9.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
  </svg>
);

// ── Linked Width + Height inputs with aspect-ratio lock ───────────────────────
interface LockedDimensionsProps {
  width: number;
  height: number;
  locked: boolean;
  onUpdate: (updates: { width?: number; height?: number; lockAspectRatio?: boolean }) => void;
  widthLabel?: string;
  heightLabel?: string;
  widthNote?: string;
  heightNote?: string;
  minWidth?: number;
  minHeight?: number;
}

const LockedDimensions: React.FC<LockedDimensionsProps> = ({
  width,
  height,
  locked,
  onUpdate,
  widthLabel = 'Width (pt)',
  heightLabel = 'Height (pt)',
  widthNote,
  heightNote,
  minWidth = 10,
  minHeight = 10,
}) => {
  const handleWidthChange = (raw: string) => {
    const newW = Math.max(minWidth, parseFloat(raw) || minWidth);
    if (locked && width > 0 && height > 0) {
      onUpdate({ width: newW, height: Math.round((newW / width) * height) });
    } else {
      onUpdate({ width: newW });
    }
  };

  const handleHeightChange = (raw: string) => {
    const newH = Math.max(minHeight, parseFloat(raw) || minHeight);
    if (locked && width > 0 && height > 0) {
      onUpdate({ height: newH, width: Math.round((newH / height) * width) });
    } else {
      onUpdate({ height: newH });
    }
  };

  const LINE_COLOR = locked ? '#c73636' : '#E5E7EB';

  return (
    <div className="flex items-stretch gap-3">
      {/* Inputs */}
      <div className="flex-1 space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{widthLabel}</label>
          {widthNote && <p className="text-xs text-gray-500 mb-1">{widthNote}</p>}
          <input
            type="number"
            min={minWidth}
            value={width}
            onChange={(e) => handleWidthChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{heightLabel}</label>
          {heightNote && <p className="text-xs text-gray-500 mb-1">{heightNote}</p>}
          <input
            type="number"
            min={minHeight}
            value={height}
            onChange={(e) => handleHeightChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
      </div>

      {/* Lock column */}
      <div className="flex flex-col items-center" style={{ paddingTop: '1.6rem' }}>
        {/* Top connector */}
        <div style={{ width: 1, flex: 1, backgroundColor: LINE_COLOR, minHeight: 6 }} />
        {/* Lock button */}
        <button
          type="button"
          onClick={() => onUpdate({ lockAspectRatio: !locked })}
          title={locked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
          className="flex items-center justify-center w-7 h-7 rounded border transition-colors flex-shrink-0"
          style={{
            backgroundColor: locked ? '#c73636' : '#FFFFFF',
            borderColor: locked ? '#c73636' : '#D1D5DB',
            color: locked ? '#FFFFFF' : '#6B7280',
          }}
        >
          {locked ? <LockClosedIcon /> : <LockOpenIcon />}
        </button>
        {/* Bottom connector */}
        <div style={{ width: 1, flex: 1, backgroundColor: LINE_COLOR, minHeight: 6 }} />
      </div>
    </div>
  );
};

export interface ElementPropertiesPanelProps {
  element: PdfElement | null;
  template?: any;
  page?: PdfPage | null;
  onUpdate: (updates: Partial<PdfElement>) => void;
  onTemplateUpdate?: (updates: any) => void;
  onPageUpdate?: (updates: Partial<PdfPage>) => void;
  onDelete?: () => void;
}

export const ElementPropertiesPanel: React.FC<ElementPropertiesPanelProps> = ({
  element,
  template,
  page,
  onUpdate,
  onTemplateUpdate,
  onPageUpdate,
  onDelete,
}) => {
  const { currentUser } = useAuth();
  const [showDataSourceBrowser, setShowDataSourceBrowser] = useState(false);
  const [dataSourceField, setDataSourceField] = useState<'text' | 'image' | null>(null);

  // Spreadsheet templates for treb-table elements (same source as Spreadsheet Template Builder / Equipment spreadsheet picker)
  const [spreadsheetTemplates, setSpreadsheetTemplates] = useState<SpreadsheetTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  useEffect(() => {
    setTemplatesLoading(true);
    getAvailableTemplates(currentUser?.uid ?? '')
      .then(setSpreadsheetTemplates)
      .catch(() => setSpreadsheetTemplates([]))
      .finally(() => setTemplatesLoading(false));
  }, [currentUser?.uid]);

  // Recorder templates for record-table elements — used only to build the
  // column checklist while authoring; the renderer never reads this list
  // (it always uses the record's pinned snapshot at print time, ADR-005).
  //
  // Phase 29 Task 4: fetched once on mount (below) AND on-demand via
  // `refreshRecorderTemplates`, wired to an explicit button in the panel —
  // never polled, and never refetched on every render (this is a Firestore
  // read, and the panel re-renders on every property change).
  const [recorderTemplates, setRecorderTemplates] = useState<RecorderTemplate[]>([]);
  const [recorderTemplatesLoading, setRecorderTemplatesLoading] = useState(true);
  const [recorderTemplatesRefreshedAt, setRecorderTemplatesRefreshedAt] = useState<Date | null>(null);
  const refreshRecorderTemplates = useCallback(() => {
    setRecorderTemplatesLoading(true);
    return recorderTemplateService.getAllTemplates()
      .then((templates) => {
        setRecorderTemplates(templates);
        setRecorderTemplatesRefreshedAt(new Date());
      })
      .catch(() => setRecorderTemplates([]))
      .finally(() => setRecorderTemplatesLoading(false));
  }, []);
  useEffect(() => {
    refreshRecorderTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Get data source type for format controls
  const dataSourceType = useMemo(() => {
    if (element?.type === 'text') {
      const textEl = element as TextElement;
      if (textEl.dataSource?.key) {
        const discovery = getDataSourceDiscovery();
        const ds = discovery.getDataSource(textEl.dataSource.key);
        // Phase 65A2: record date keys are not catalogued; offer their Date Format box too.
        if (!ds && isRecordDateKey(textEl.dataSource.key)) return 'date';
        return ds?.type || 'text';
      }
    }
    return null;
  }, [element]);

  // Phase 50D1: the directions a page or element rule can name — the union, by
  // id, of the directions of every recorder template a record table anywhere
  // in this PDF template points at (from the list loaded above). Empty = no
  // rule controls are shown.
  const ruleDirections = useMemo(() => {
    const allElements: PdfElement[] = [
      ...((template?.pages ?? []) as PdfPage[]).flatMap((p) => p.elements ?? []),
      ...((template?.elements ?? []) as PdfElement[]),
    ];
    const recorderTemplateIds: string[] = [];
    for (const el of allElements) {
      const id = el.type === 'record-table' ? (el as RecordTableElement).recorderTemplateId : undefined;
      if (id && !recorderTemplateIds.includes(id)) recorderTemplateIds.push(id);
    }
    const byId = new Map<string, { id: string; label: string }>();
    for (const id of recorderTemplateIds) {
      for (const d of recorderTemplates.find((t) => t.id === id)?.directions ?? []) {
        if (!byId.has(d.id)) byId.set(d.id, { id: d.id, label: d.label });
      }
    }
    return Array.from(byId.values());
  }, [template, recorderTemplates]);
  const ruleDirectionLabel = (id: string) => ruleDirections.find((d) => d.id === id)?.label;

  // Show Page Settings when no element is selected
  if (!element) {
    const pageSizeValue = page?.pageSize || template?.pageSize || 'A4';
    const orientationValue = page?.orientation ?? template?.orientation ?? 'portrait';
    return (
      <div className="p-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Page Settings</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">Page Size</label>
            <select
              value={pageSizeValue}
              onChange={(e) => {
                if (onPageUpdate) {
                  onPageUpdate({ pageSize: e.target.value as PdfPage['pageSize'] });
                } else {
                  onTemplateUpdate?.({ pageSize: e.target.value });
                }
              }}
              className="w-full px-3 py-2 text-sm border rounded-md"
              style={{ borderColor: '#D1D5DB' }}
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
              <option value="A3">A3</option>
              <option value="A5">A5</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">Orientation</label>
            <select
              value={orientationValue}
              onChange={(e) => {
                const orientation = e.target.value as 'portrait' | 'landscape';
                if (onPageUpdate) {
                  onPageUpdate({ orientation });
                } else {
                  onTemplateUpdate?.({ orientation });
                }
              }}
              className="w-full px-3 py-2 text-sm border rounded-md"
              style={{ borderColor: '#D1D5DB' }}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>

          {ruleDirections.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Print this page</label>
              <select
                value={page?.directionRule?.directionId ?? ''}
                onChange={(e) => {
                  const directionId = e.target.value;
                  onPageUpdate?.({ directionRule: directionId ? { directionId, when: 'performed' } : undefined });
                }}
                className="w-full px-3 py-2 text-sm border rounded-md"
                style={{ borderColor: '#D1D5DB' }}
              >
                <option value="">Always</option>
                {page?.directionRule && !ruleDirectionLabel(page.directionRule.directionId) && (
                  <option value={page.directionRule.directionId}>{page.directionRule.directionId} (not in this template)</option>
                )}
                {ruleDirections.map((d) => (
                  <option key={d.id} value={d.id}>Only when {d.label} was performed</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">Page Number Pattern</label>
            <select
              value={template?.pagePattern || 'number'}
              onChange={(e) => onTemplateUpdate?.({ pagePattern: e.target.value as 'number' | 'page-number' | 'page-of-total' })}
              className="w-full px-3 py-2 text-sm border rounded-md"
              style={{ borderColor: '#D1D5DB' }}
            >
              <option value="number">X (Just a Number)</option>
              <option value="page-number">Page X (Page with number)</option>
              <option value="page-of-total">Page X of Y (Y is the total page)</option>
            </select>
            <p className="mt-1 text-xs text-gray-500">
              {template?.pagePattern === 'number' && 'Example: 1, 2, 3'}
              {template?.pagePattern === 'page-number' && 'Example: Page 1, Page 2, Page 3'}
              {template?.pagePattern === 'page-of-total' && 'Example: Page 1 of 3, Page 2 of 3'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">Margins</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-gray-500 mb-1">Top</label>
                <input
                  type="number"
                  defaultValue="20"
                  className="w-full px-2 py-1 border rounded"
                  disabled
                  style={{ borderColor: '#D1D5DB' }}
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Bottom</label>
                <input
                  type="number"
                  defaultValue="20"
                  className="w-full px-2 py-1 border rounded"
                  disabled
                  style={{ borderColor: '#D1D5DB' }}
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Left</label>
                <input
                  type="number"
                  defaultValue="20"
                  className="w-full px-2 py-1 border rounded"
                  disabled
                  style={{ borderColor: '#D1D5DB' }}
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Right</label>
                <input
                  type="number"
                  defaultValue="20"
                  className="w-full px-2 py-1 border rounded"
                  disabled
                  style={{ borderColor: '#D1D5DB' }}
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">Margins are not applied in PDF output yet.</p>
          </div>

          {template?.elements && (
            <div className="pt-4 border-t" style={{ borderTopColor: '#E5E7EB' }}>
              <div className="text-xs text-gray-500">
                <div className="mb-1">Total Elements: <span className="font-semibold text-gray-700">{template.elements.length}</span></div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const handleUpdate = (updates: Partial<PdfElement>) => {
    onUpdate(updates);
  };

  const openDataSourceBrowser = (field: 'text' | 'image') => {
    setDataSourceField(field);
    setShowDataSourceBrowser(true);
  };

  const handleDataSourceSelect = (key: string) => {
    if (element.type === 'text' || element.type === 'image') {
      // Get the actual data source type from discovery service
      const discovery = getDataSourceDiscovery();
      const ds = discovery.getDataSource(key);
      const dataSourceType = ds?.type || (element.type === 'text' ? 'text' : 'image');
      
      handleUpdate({
        dataSource: {
          type: dataSourceType,
          key,
        },
      });
    }
    setShowDataSourceBrowser(false);
    setDataSourceField(null);
  };

  const renderDeleteButton = () => (
    onDelete ? (
      <button
        type="button"
        onClick={onDelete}
        className="px-2 py-1 text-xs border border-red-200 rounded text-red-700 bg-red-50 hover:bg-red-100"
        title="Delete selected element"
      >
        Delete Element
      </button>
    ) : null
  );

  const renderPaginationControls = (el: PdfElement) => (
    <div className="pt-3 border-t border-gray-200 space-y-3">
      <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Overflow Pagination</h4>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Pagination Mode</label>
        <select
          value={getEffectivePaginationMode(el)}
          onChange={(e) => handleUpdate({ paginationMode: e.target.value as 'static' | 'dynamic' })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          <option value="static">Static (repeat unchanged)</option>
          <option value="dynamic">Dynamic (split on overflow)</option>
        </select>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={el.repeatOnOverflowPages ?? true}
          onChange={(e) => handleUpdate({ repeatOnOverflowPages: e.target.checked })}
          className="w-4 h-4"
        />
        <label className="text-sm text-gray-700">Repeat full element on overflow pages</label>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Overflow Priority</label>
        <input
          type="number"
          value={el.overflowPriority ?? 0}
          onChange={(e) => handleUpdate({ overflowPriority: parseInt(e.target.value, 10) || 0 })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        />
      </div>
    </div>
  );

  // Phase 50D1: each element type returns its own panel; "Print this element"
  // is added once, below whichever one it returns.
  const renderTypePanel = (): React.ReactElement | null => {
  if (!element) return null;

  // Render based on element type
  if (element.type === 'text') {
    const textEl = element as TextElement;
    // Phase 50D2B: the sentences a certificate-text element can print — the
    // kind 'text' blocks of the recorder templates named by this PDF
    // template's record tables (the same templates as ruleDirections), by id.
    const certificateText = textEl.certificateText;
    const sentenceBlocks: Array<{ id: string; text: string }> = [];
    if (certificateText) {
      const recorderTemplateIds: string[] = [];
      for (const el of [
        ...((template?.pages ?? []) as PdfPage[]).flatMap((p) => p.elements ?? []),
        ...((template?.elements ?? []) as PdfElement[]),
      ]) {
        const id = el.type === 'record-table' ? (el as RecordTableElement).recorderTemplateId : undefined;
        if (id && !recorderTemplateIds.includes(id)) recorderTemplateIds.push(id);
      }
      for (const id of recorderTemplateIds) {
        const blocks = [...(recorderTemplates.find((t) => t.id === id)?.reportBlocks ?? [])].sort((a, b) => a.order - b.order);
        for (const block of blocks) {
          if (block.kind === 'text' && !sentenceBlocks.some((b) => b.id === block.id)) {
            sentenceBlocks.push({ id: block.id, text: block.text ?? '' });
          }
        }
      }
    }
    return (
      <>
        <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-gray-900">Text Element Properties</h3>
            {renderDeleteButton()}
          </div>

          <PropertySection title="Position & Size">
            {/* Position */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
                <input
                  type="number"
                  value={textEl.x ?? 0}
                  onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
                <input
                  type="number"
                  value={textEl.y ?? 0}
                  onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            {/* Size (for text box dimensions) */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Width (px)</label>
                <input
                  type="number"
                  min="20"
                  value={textEl.width || 150}
                  onChange={(e) => handleUpdate({ width: parseFloat(e.target.value) || 150 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Auto"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Height (px)</label>
                <input
                  type="number"
                  min="20"
                  value={textEl.height || 30}
                  onChange={(e) => handleUpdate({ height: parseFloat(e.target.value) || 30 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Auto"
                />
              </div>
            </div>
          </PropertySection>

          {certificateText && (
            <PropertySection title="Certificate sentence">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sentence</label>
                <select
                  value={certificateText.blockId}
                  onChange={(e) => handleUpdate({ certificateText: { ...certificateText, blockId: e.target.value } })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">— choose a sentence —</option>
                  {certificateText.blockId && !sentenceBlocks.some((b) => b.id === certificateText.blockId) && (
                    <option value={certificateText.blockId}>{certificateText.blockId} (not in this template)</option>
                  )}
                  {sentenceBlocks.map((b) => (
                    <option key={b.id} value={b.id}>{b.id} — {b.text.slice(0, 50)}</option>
                  ))}
                </select>
              </div>
              {ruleDirections.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Direction</label>
                  <select
                    value={certificateText.directionId ?? ''}
                    onChange={(e) => handleUpdate({
                      certificateText: e.target.value
                        ? { ...certificateText, directionId: e.target.value }
                        : { blockId: certificateText.blockId },
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">All performed directions (joined with ; )</option>
                    {certificateText.directionId && !ruleDirectionLabel(certificateText.directionId) && (
                      <option value={certificateText.directionId}>{certificateText.directionId} (not in this template)</option>
                    )}
                    {ruleDirections.map((d) => (
                      <option key={d.id} value={d.id}>{d.label}</option>
                    ))}
                  </select>
                </div>
              )}
              {sentenceBlocks.length === 0 && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-300 rounded-md p-2">
                  No sentence to choose: add a Record Table, choose its recorder template, and give that template a text block (Report Blocks tab).
                </p>
              )}
              <p className="text-xs text-gray-500">
                Prints the sentence frozen on the record at commit. A missing sentence is listed before printing.
              </p>
            </PropertySection>
          )}

          {!certificateText && (
          <PropertySection title="Content">
            {/* Text Content - Static or Data Source */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Content Type</label>
              <div className="mb-2">
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="radio"
                    name={`text-source-${textEl.id}`}
                    checked={!textEl.dataSource && textEl.staticText !== undefined}
                    onChange={() => handleUpdate({ dataSource: undefined, staticText: textEl.staticText || '' })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Static Text</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`text-source-${textEl.id}`}
                    checked={!!textEl.dataSource}
                    onChange={() => handleUpdate({
                      dataSource: textEl.dataSource || { type: 'text', key: '' },
                      staticText: undefined
                    })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Data Source</span>
                </label>
              </div>

              {!textEl.dataSource ? (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Static Text</label>
                  <textarea
                    value={textEl.staticText || ''}
                    onChange={(e) => handleUpdate({ staticText: e.target.value })}
                    placeholder="Enter static text here..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Data Source</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={textEl.dataSource?.key || ''}
                      onChange={(e) => handleUpdate({
                        dataSource: {
                          type: 'text',
                          key: e.target.value,
                        },
                      })}
                      placeholder="e.g., job.customer, equipment.name"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                    <button
                      onClick={() => openDataSourceBrowser('text')}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      📖 Browse
                    </button>
                  </div>

                  {/* Date Format - Show when data source is date type */}
                  {dataSourceType === 'date' && (
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-700 mb-1">Date Format</label>
                      <select
                        value={textEl.dateFormat || 'DD/MM/YYYY'}
                        onChange={(e) => handleUpdate({ dateFormat: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      >
                        {DATE_FORMAT_OPTIONS.map(({ value, label }) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                        <option value="">Default (ISO format)</option>
                      </select>
                    </div>
                  )}

                  {/* Number Format - Show when data source is number type */}
                  {dataSourceType === 'number' && (
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-700 mb-1">Number Format</label>
                      <select
                        value={textEl.numberFormat || ''}
                        onChange={(e) => handleUpdate({ numberFormat: e.target.value || undefined })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      >
                        <option value="">Default (no formatting)</option>
                        <option value="0">Integer (e.g., 1234)</option>
                        <option value="0.0">One decimal (e.g., 1234.5)</option>
                        <option value="0.00">Two decimals (e.g., 1234.50)</option>
                        <option value="0.000">Three decimals (e.g., 1234.500)</option>
                        <option value="0,0">Integer with thousands separator (e.g., 1,234)</option>
                        <option value="0,0.0">One decimal with thousands separator (e.g., 1,234.5)</option>
                        <option value="0,0.00">Two decimals with thousands separator (e.g., 1,234.50)</option>
                        <option value="0,0.000">Three decimals with thousands separator (e.g., 1,234.500)</option>
                        <option value="0.0%">Percentage one decimal (e.g., 12.5%)</option>
                        <option value="0.00%">Percentage two decimals (e.g., 12.50%)</option>
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>
          </PropertySection>
          )}

          <PropertySection title="Formatting">
            {/* Font */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Font</label>
              <select
                value={textEl.font || 'Helvetica'}
                onChange={(e) => handleUpdate({ font: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="Helvetica">Helvetica</option>
                <option value="Times">Times</option>
                <option value="Courier">Courier</option>
              </select>
            </div>

            {/* Font Size */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
              <input
                type="number"
                min="6"
                max="72"
                value={textEl.fontSize || 12}
                onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value) || 12 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            {/* Alignment */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Alignment</label>

              {/* Horizontal alignment */}
              <div className="mb-2">
                <p className="text-xs text-gray-500 mb-1">Horizontal</p>
                <div className="flex gap-1">
                  {([
                    { value: 'left',   title: 'Align Left',   icon: (
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                        <rect x="1" y="2" width="14" height="1.5" rx="0.5"/>
                        <rect x="1" y="5.5" width="9" height="1.5" rx="0.5"/>
                        <rect x="1" y="9" width="14" height="1.5" rx="0.5"/>
                        <rect x="1" y="12.5" width="9" height="1.5" rx="0.5"/>
                      </svg>
                    )},
                    { value: 'center', title: 'Align Center', icon: (
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                        <rect x="1" y="2" width="14" height="1.5" rx="0.5"/>
                        <rect x="3.5" y="5.5" width="9" height="1.5" rx="0.5"/>
                        <rect x="1" y="9" width="14" height="1.5" rx="0.5"/>
                        <rect x="3.5" y="12.5" width="9" height="1.5" rx="0.5"/>
                      </svg>
                    )},
                    { value: 'right',  title: 'Align Right',  icon: (
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                        <rect x="1" y="2" width="14" height="1.5" rx="0.5"/>
                        <rect x="6" y="5.5" width="9" height="1.5" rx="0.5"/>
                        <rect x="1" y="9" width="14" height="1.5" rx="0.5"/>
                        <rect x="6" y="12.5" width="9" height="1.5" rx="0.5"/>
                      </svg>
                    )},
                  ] as const).map(({ value, title, icon }) => {
                    const active = (textEl.align || 'left') === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        title={title}
                        onClick={() => handleUpdate({ align: value })}
                        className="flex items-center justify-center w-9 h-9 rounded border transition-colors"
                        style={{
                          backgroundColor: active ? '#c73636' : '#FFFFFF',
                          borderColor: active ? '#c73636' : '#D1D5DB',
                          color: active ? '#FFFFFF' : '#374151',
                        }}
                      >
                        {icon}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vertical alignment */}
              <div>
                <p className="text-xs text-gray-500 mb-1">Vertical</p>
                <div className="flex gap-1">
                  {([
                    { value: 'top',    title: 'Align Top',    icon: (
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                        <rect x="1" y="1" width="14" height="1.5" rx="0.5"/>
                        <rect x="4.5" y="3.5" width="7" height="9" rx="1" fillOpacity="0.25"/>
                        <rect x="4.5" y="3.5" width="7" height="1.5" rx="0.5"/>
                      </svg>
                    )},
                    { value: 'middle', title: 'Align Middle',  icon: (
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                        <rect x="1" y="7.25" width="14" height="1.5" rx="0.5"/>
                        <rect x="4.5" y="3" width="7" height="10" rx="1" fillOpacity="0.25"/>
                        <rect x="4.5" y="7.25" width="7" height="1.5" rx="0.5"/>
                      </svg>
                    )},
                    { value: 'bottom', title: 'Align Bottom',  icon: (
                      <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                        <rect x="1" y="13.5" width="14" height="1.5" rx="0.5"/>
                        <rect x="4.5" y="3.5" width="7" height="9" rx="1" fillOpacity="0.25"/>
                        <rect x="4.5" y="11" width="7" height="1.5" rx="0.5"/>
                      </svg>
                    )},
                  ] as const).map(({ value, title, icon }) => {
                    const active = (textEl.verticalAlign || 'top') === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        title={title}
                        onClick={() => handleUpdate({ verticalAlign: value })}
                        className="flex items-center justify-center w-9 h-9 rounded border transition-colors"
                        style={{
                          backgroundColor: active ? '#c73636' : '#FFFFFF',
                          borderColor: active ? '#c73636' : '#D1D5DB',
                          color: active ? '#FFFFFF' : '#374151',
                        }}
                      >
                        {icon}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Style */}
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={textEl.bold || false}
                  onChange={(e) => handleUpdate({ bold: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Bold</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={textEl.italic || false}
                  onChange={(e) => handleUpdate({ italic: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Italic</span>
              </label>
            </div>

            {/* Color */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <input
                type="color"
                value={textEl.color || '#000000'}
                onChange={(e) => {
                  const colorValue = e.target.value;
                  if (colorValue) {
                    handleUpdate({ color: colorValue });
                  }
                }}
                className="w-full h-10 border border-gray-300 rounded-md"
              />
            </div>
          </PropertySection>

          {/* Overflow & Pagination (final block) */}
          {renderPaginationControls(textEl)}
        </div>

        {showDataSourceBrowser && dataSourceField === 'text' && (
          <DataSourceBrowser
            isOpen={showDataSourceBrowser}
            onClose={() => setShowDataSourceBrowser(false)}
            onSelect={handleDataSourceSelect}
            filterType="text"
          />
        )}
      </>
    );
  }

  if (element.type === 'line') {
    const lineEl = element as LineElement;
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">Line Element Properties</h3>
          {renderDeleteButton()}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">X1</label>
            <input
              type="number"
              value={lineEl.x1 ?? 0}
              onChange={(e) => handleUpdate({ x1: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Y1</label>
            <input
              type="number"
              value={lineEl.y1 ?? 0}
              onChange={(e) => handleUpdate({ y1: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">X2</label>
            <input
              type="number"
              value={lineEl.x2 ?? 0}
              onChange={(e) => handleUpdate({ x2: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Y2</label>
            <input
              type="number"
              value={lineEl.y2 ?? 0}
              onChange={(e) => handleUpdate({ y2: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
          <input
            type="color"
            value={lineEl.color || '#000000'}
            onChange={(e) => {
              const colorValue = e.target.value;
              if (colorValue) {
                handleUpdate({ color: colorValue });
              }
            }}
            className="w-full h-10 border border-gray-300 rounded-md"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Width</label>
          <input
            type="number"
            min="1"
            max="10"
            value={lineEl.width || 1}
            onChange={(e) => handleUpdate({ width: parseInt(e.target.value) || 1 })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          />
        </div>
        {renderPaginationControls(lineEl)}
      </div>
    );
  }

  if (element.type === 'rectangle') {
    const rectEl = element as RectangleElement;
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">Rectangle Element Properties</h3>
          {renderDeleteButton()}
        </div>

        <PropertySection title="Position & Size">
          {/* X/Y */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X</label>
              <input
                type="number"
                value={rectEl.x ?? 0}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y</label>
              <input
                type="number"
                value={rectEl.y ?? 0}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>

          {/* Width/Height with lock */}
          <LockedDimensions
            width={rectEl.width || 200}
            height={rectEl.height || 100}
            locked={!!rectEl.lockAspectRatio}
            onUpdate={handleUpdate}
            widthLabel="Width"
            heightLabel="Height"
            minWidth={10}
            minHeight={10}
          />
        </PropertySection>

        <PropertySection title="Appearance">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fill Color</label>
            <input
              type="color"
              value={rectEl.fillColor || '#ffffff'}
              onChange={(e) => {
                const colorValue = e.target.value;
                if (colorValue) {
                  handleUpdate({ fillColor: colorValue });
                }
              }}
              className="w-full h-10 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stroke Color</label>
            <input
              type="color"
              value={rectEl.strokeColor || '#000000'}
              onChange={(e) => {
                const colorValue = e.target.value;
                if (colorValue) {
                  handleUpdate({ strokeColor: colorValue });
                }
              }}
              className="w-full h-10 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stroke Width</label>
            <input
              type="number"
              min="0"
              max="10"
              value={rectEl.strokeWidth || 1}
              onChange={(e) => handleUpdate({ strokeWidth: parseInt(e.target.value) || 1 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </PropertySection>
        {renderPaginationControls(rectEl)}
      </div>
    );
  }

  if (element.type === 'image') {
    const imgEl = element as ImageElement;
    return (
      <>
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Image Element Properties</h3>
            {renderDeleteButton()}
          </div>

          <PropertySection title="Position & Size">
            {/* X/Y */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">X</label>
                <input
                  type="number"
                  value={imgEl.x ?? 0}
                  onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Y</label>
                <input
                  type="number"
                  value={imgEl.y ?? 0}
                  onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            {/* Width/Height with lock */}
            <LockedDimensions
              width={imgEl.width || 200}
              height={imgEl.height || 150}
              locked={!!imgEl.lockAspectRatio}
              onUpdate={handleUpdate}
              widthLabel="Width"
              heightLabel="Height"
              minWidth={10}
              minHeight={10}
            />
          </PropertySection>

          <PropertySection title="Content / Source">
            {/* Image Source - URL/Path or Data Source */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Image Source Type</label>
              <div className="mb-2">
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="radio"
                    name={`image-source-${imgEl.id}`}
                    checked={!imgEl.dataSource && (imgEl.imageUrl !== undefined || imgEl.imagePath !== undefined)}
                    onChange={() => handleUpdate({
                      dataSource: undefined,
                      imageUrl: imgEl.imageUrl || '',
                      imagePath: imgEl.imagePath || ''
                    })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Direct URL/Path</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`image-source-${imgEl.id}`}
                    checked={!!imgEl.dataSource}
                    onChange={() => handleUpdate({
                      dataSource: imgEl.dataSource || { type: 'image', key: '' },
                      imageUrl: undefined,
                      imagePath: undefined
                    })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Data Source</span>
                </label>
              </div>

              {!imgEl.dataSource ? (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Image URL or Path</label>
                  <input
                    type="text"
                    value={imgEl.imageUrl || imgEl.imagePath || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value.startsWith('http://') || value.startsWith('https://')) {
                        handleUpdate({ imageUrl: value, imagePath: undefined });
                      } else {
                        handleUpdate({ imagePath: value, imageUrl: undefined });
                      }
                    }}
                    placeholder="Enter image URL or file path..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Data Source</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={imgEl.dataSource?.key || ''}
                      onChange={(e) => handleUpdate({
                        dataSource: {
                          type: 'image',
                          key: e.target.value,
                        },
                      })}
                      placeholder="e.g., logo, signature"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                    <button
                      onClick={() => openDataSourceBrowser('image')}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      📖 Browse
                    </button>
                  </div>
                </div>
              )}
            </div>
          </PropertySection>
          {renderPaginationControls(imgEl)}
        </div>

        {showDataSourceBrowser && dataSourceField === 'image' && (
          <DataSourceBrowser
            isOpen={showDataSourceBrowser}
            onClose={() => setShowDataSourceBrowser(false)}
            onSelect={handleDataSourceSelect}
            filterType="image"
          />
        )}
      </>
    );
  }

  if (element.type === 'equipment-table') {
    const tableEl = element as EquipmentTableElement;
    const columns = (tableEl.columns && tableEl.columns.length > 0)
      ? [...tableEl.columns].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : EQUIPMENT_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
          id: def.id,
          label: def.label,
          visible: true,
          width: def.defaultWidth,
          align: 'left' as const,
          order: idx,
        }));
    const updateColumns = (next: EquipmentTableColumnDef[]) => {
      const withOrder = next.map((c, i) => ({ ...c, order: i }));
      onUpdate({ columns: withOrder });
    };
    const moveColumn = (index: number, dir: 'up' | 'down') => {
      const newCols = [...columns];
      const swap = dir === 'up' ? index - 1 : index + 1;
      if (swap < 0 || swap >= newCols.length) return;
      [newCols[index], newCols[swap]] = [newCols[swap], newCols[index]];
      updateColumns(newCols);
    };
    const setColumn = (index: number, patch: Partial<EquipmentTableColumnDef>) => {
      const newCols = columns.map((c, i) => (i === index ? { ...c, ...patch } : c));
      updateColumns(newCols);
    };
    const effectivePagMode = getEffectivePaginationMode(tableEl);
    const heightMissing = !tableEl.height || tableEl.height <= 0;
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Equipment Table Properties</h3>
          {renderDeleteButton()}
        </div>

        {/* Warning: height must be set for dynamic pagination to work */}
        {effectivePagMode === 'dynamic' && heightMissing && (
          <div className="bg-amber-50 border border-amber-300 rounded-md p-3 text-xs text-amber-800 flex gap-2">
            <span className="mt-0.5 flex-shrink-0">⚠️</span>
            <span>
              <strong>Table Height is not set.</strong> Without a height, all rows render on one page and will overlap elements below.
              Set <strong>Table Height</strong> (below) to the vertical space allocated for this table in your template.
            </span>
          </div>
        )}

        {(() => {
          return (
            <>
              {/* Block 1: Position & Size */}
              <PropertySection title="Position & Size">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
                    <input
                      type="number"
                      value={tableEl.x ?? 0}
                      onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
                    <input
                      type="number"
                      value={tableEl.y ?? 0}
                      onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
                <LockedDimensions
                  width={tableEl.width ?? 500}
                  height={tableEl.height ?? 200}
                  locked={!!tableEl.lockAspectRatio}
                  onUpdate={handleUpdate}
                  widthLabel="Table Width (pt)"
                  heightLabel="Table Height (pt) ⚠️ Required for pagination"
                  heightNote="Must be set: rows that don't fit within this height continue on the next page. Match this to the vertical space allocated for the table on your template."
                  minWidth={100}
                  minHeight={40}
                />
              </PropertySection>

              {/* Block 2: Columns */}
              <PropertySection title="Columns">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Columns (check to show, use ↑↓ to reorder)</label>
                  <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-md p-2">
                    {columns.map((col, index) => (
                      <div key={col.id} className="flex items-center gap-2 flex-wrap border-b border-gray-100 pb-2 last:border-0">
                        <input
                          type="checkbox"
                          checked={col.visible !== false}
                          onChange={(e) => setColumn(index, { visible: e.target.checked })}
                          className="w-4 h-4"
                        />
                        <span className="text-sm font-medium text-gray-700 min-w-[100px]">{col.label}</span>
                        <div className="flex flex-col gap-0.5">
                          <button type="button" onClick={() => moveColumn(index, 'up')} disabled={index === 0} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↑</button>
                          <button type="button" onClick={() => moveColumn(index, 'down')} disabled={index === columns.length - 1} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↓</button>
                        </div>
                        <select
                          value={col.align || 'left'}
                          onChange={(e) => setColumn(index, { align: e.target.value as 'left' | 'center' | 'right' })}
                          className="px-2 py-1 text-xs border border-gray-300 rounded"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                        <label className="flex items-center gap-1 text-xs">
                          <span>Width:</span>
                          <input
                            type="number"
                            min={20}
                            value={col.width ?? 60}
                            onChange={(e) => setColumn(index, { width: parseFloat(e.target.value) || 60 })}
                            className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </PropertySection>

              {/* Block 3: Style */}
              <PropertySection title="Style">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
                    <input type="color" value={tableEl.borderColor ?? '#000000'} onChange={(e) => handleUpdate({ borderColor: e.target.value })} className="w-full h-9 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
                    <input type="number" min={0} max={5} value={tableEl.borderWidth ?? 1} onChange={(e) => handleUpdate({ borderWidth: parseInt(e.target.value, 10) || 1 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cell Font Size</label>
                    <input type="number" min={6} max={14} value={tableEl.fontSize ?? 9} onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Header Font Size</label>
                    <input type="number" min={6} max={14} value={tableEl.headerFontSize ?? 10} onChange={(e) => handleUpdate({ headerFontSize: parseInt(e.target.value, 10) || 10 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tableEl.headerStyle?.bold !== false}
                    onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, bold: e.target.checked } })}
                    className="w-4 h-4"
                  />
                  <label className="text-sm text-gray-700">Header bold</label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Header Background</label>
                  <input type="color" value={tableEl.headerStyle?.backgroundColor ?? '#f0f0f0'} onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, backgroundColor: e.target.value } })} className="w-full h-9 border border-gray-300 rounded-md" />
                </div>
              </PropertySection>

              {/* Block 4: Overflow & Pagination */}
              {renderPaginationControls(tableEl)}
            </>
          );
        })()}
      </div>
    );
  }

  if (element.type === 'record-table') {
    const tableEl = element as RecordTableElement;
    const selectedRecorderTemplate = recorderTemplates.find((t) => t.id === tableEl.recorderTemplateId) ?? null;
    // Phase 50B: a template with directions (Tension / Compression…) keeps each
    // direction's points apart, so the table has to say which one it prints.
    const templateDirections = selectedRecorderTemplate?.directions ?? [];
    const directionIsListed = templateDirections.some((d) => d.id === tableEl.directionId);

    // Phase 27 Task 1, Phase 29 Task 1: `sections` filters WHICH sections
    // appear before `columns` narrows within them. `undefined` (the field
    // absent) means "all"; any explicit array — INCLUDING `[]` — means
    // exactly that set, never a fallback to "all". Conflating `[]` with
    // `undefined` was the reported bug (deselecting the last section
    // silently re-selected every section). Mirrors `getRecordTableColumns`
    // (renderRecordTable.ts) exactly.
    const allSectionDefs = selectedRecorderTemplate
      ? selectedRecorderTemplate.sections.map((s) => ({ id: s.id, label: s.label || s.id }))
      : [];
    const allSectionIds = allSectionDefs.map((s) => s.id);
    const selectedSectionIds = tableEl.sections ?? allSectionIds;
    const selectedValidSectionCount = selectedSectionIds.filter((id) => allSectionIds.includes(id)).length;

    // Phase 29 Task 2: ids the element references that this LIVE template
    // no longer has — surfaced as a warning below, never silently dropped.
    const orphanSectionIds = (tableEl.sections ?? []).filter((id) => !allSectionIds.includes(id));

    const toggleSection = (id: string) => {
      const current = tableEl.sections ?? allSectionIds;
      // Orphans are preserved across an ordinary toggle — only the
      // explicit "drop" action (below) removes them. An untouched checkbox
      // must never have a side effect on ids it has nothing to do with.
      const orphans = current.filter((s) => !allSectionIds.includes(s));
      const valid = current.filter((s) => allSectionIds.includes(s));
      const nextValid = valid.includes(id) ? valid.filter((s) => s !== id) : [...valid, id];
      const ordered = allSectionIds.filter((s) => nextValid.includes(s));
      onUpdate({ sections: [...ordered, ...orphans] });
    };
    // Task 3: explicit actions, so writing the full list (not `undefined`)
    // and `[]` respectively is exactly "the author asked for this" — and,
    // unlike a single checkbox, a deliberate reset of the whole list is the
    // right moment to also drop stale orphan ids the checklist can't even
    // display a box for.
    const selectAllSections = () => onUpdate({ sections: [...allSectionIds] });
    const deselectAllSections = () => onUpdate({ sections: [], columns: [] }); // also empties Columns (Task 3)
    const dropSectionOrphans = () =>
      onUpdate({ sections: (tableEl.sections ?? []).filter((id) => allSectionIds.includes(id)) });

    const allColumnDefs = selectedRecorderTemplate
      ? selectedRecorderTemplate.sections
          .filter((s) => selectedSectionIds.includes(s.id))
          .flatMap((s) =>
            s.columns.map((c) => ({ key: `${s.id}_${c.id}`, label: c.label || c.id, sectionLabel: s.label || s.id }))
          )
      : [];
    const allColumnKeys = allColumnDefs.map((c) => c.key);
    // Every column key in the WHOLE live template, unfiltered by section
    // selection — used only to tell a true orphan (no match anywhere in
    // the live template) apart from a key merely hidden because its
    // section is currently unchecked (not an orphan, ordinary filtering).
    const allLiveColumnKeys = selectedRecorderTemplate
      ? selectedRecorderTemplate.sections.flatMap((s) => s.columns.map((c) => `${s.id}_${c.id}`))
      : [];
    // `undefined` = every column of the selected sections; `[]` = none (Phase 29 Task 1).
    const selectedKeys = tableEl.columns ?? allColumnKeys;
    const selectedValidColumnCount = selectedKeys.filter((k) => allColumnKeys.includes(k)).length;

    const orphanColumnKeys = (tableEl.columns ?? []).filter((k) => !allLiveColumnKeys.includes(k));

    const toggleColumn = (key: string) => {
      const current = tableEl.columns ?? allColumnKeys;
      const orphans = current.filter((k) => !allLiveColumnKeys.includes(k));
      const valid = current.filter((k) => allLiveColumnKeys.includes(k));
      const nextValid = valid.includes(key) ? valid.filter((k) => k !== key) : [...valid, key];
      const ordered = allColumnKeys.filter((k) => nextValid.includes(k));
      onUpdate({ columns: [...ordered, ...orphans] });
    };
    const selectAllColumns = () => onUpdate({ columns: [...allColumnKeys] });
    const deselectAllColumns = () => onUpdate({ columns: [] });
    const dropColumnOrphans = () =>
      onUpdate({ columns: (tableEl.columns ?? []).filter((k) => allLiveColumnKeys.includes(k)) });

    const effectivePagMode = getEffectivePaginationMode(tableEl);
    const heightMissing = !tableEl.height || tableEl.height <= 0;

    const overflowMode: RecordTableOverflowMode = tableEl.overflowMode ?? 'ellipsis';
    const maxWrapLines = clampRecordTableMaxWrapLines(tableEl.maxWrapLines);

    // Phase 27/28 Task 3: warn BEFORE the author generates a PDF. See
    // `evaluateRecordTableOverflowFit`'s own doc comment for why an
    // equal-share estimate is the right check here, and why the wrap-mode
    // caveat is folded into this SAME evaluation rather than a second one.
    const tableWidthForWarning = tableEl.width ?? 500;
    const columnFit = evaluateRecordTableOverflowFit(selectedKeys.length, tableWidthForWarning, overflowMode);

    // Phase 51: width mode, custom % and alignment per column. Entries are
    // keyed like `columns`; unchecking a column leaves its entries in place,
    // so checking it again brings them back.
    const columnWidthMode: RecordTableColumnWidthMode = tableEl.columnWidthMode ?? 'auto';
    const columnWidthPercents = tableEl.columnWidthPercents ?? {};
    const columnAlign = tableEl.columnAlign ?? {};
    const printedColumnDefs = selectedKeys
      .map((key) => allColumnDefs.find((c) => c.key === key))
      .filter((c): c is (typeof allColumnDefs)[number] => Boolean(c));
    const setColumnAlign = (key: string, value: string) => {
      const next = { ...columnAlign };
      if (value === 'left' || value === 'center' || value === 'right') next[key] = value;
      else delete next[key];
      onUpdate({ columnAlign: Object.keys(next).length > 0 ? next : undefined });
    };
    // Phase 54C1: printed decimals per column. Blank = Auto (the recorder
    // template's format); "E" (scientific) needs decimals.
    const columnNumberFormat = tableEl.columnNumberFormat ?? {};
    const setColumnNumberFormat = (key: string, next: RecordTableColumnNumberFormat | undefined) => {
      const map = { ...columnNumberFormat };
      if (next) map[key] = next;
      else delete map[key];
      onUpdate({ columnNumberFormat: Object.keys(map).length > 0 ? map : undefined });
    };
    const setColumnDecimals = (key: string, raw: string) => {
      const value = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(value)) {
        setColumnNumberFormat(key, undefined);
        return;
      }
      const decimals = Math.min(10, Math.max(0, Math.trunc(value)));
      const scientific = columnNumberFormat[key]?.scientific === true;
      setColumnNumberFormat(key, scientific ? { decimals, scientific: true } : { decimals });
    };
    const setColumnScientific = (key: string, scientific: boolean) => {
      const entry = columnNumberFormat[key];
      if (!entry) return;
      setColumnNumberFormat(key, scientific ? { decimals: entry.decimals, scientific: true } : { decimals: entry.decimals });
    };
    const setColumnWidthPercent = (key: string, raw: string) => {
      const next = { ...columnWidthPercents };
      const value = parseFloat(raw);
      if (raw.trim() === '' || !Number.isFinite(value)) delete next[key];
      else next[key] = Math.min(100, Math.max(0, value));
      onUpdate({ columnWidthPercents: Object.keys(next).length > 0 ? next : undefined });
    };
    const customPercentTotal = printedColumnDefs.reduce((sum, col) => {
      const value = columnWidthPercents[col.key];
      return typeof value === 'number' && Number.isFinite(value) ? sum + value : sum;
    }, 0);
    // The renderer's own calculation, at the current table width.
    const customWidths = columnWidthMode === 'custom'
      ? declaredRecordTableColumnWidths(printedColumnDefs.map((c) => c.key), tableWidthForWarning, 'custom', columnWidthPercents) ?? []
      : [];
    const narrowCustomColumns = printedColumnDefs.filter((_, i) => customWidths[i] < RECORD_TABLE_MIN_COLUMN_WIDTH);

    // A printed header cell's text only; rows and spans are never changed here.
    const setHeaderCellText = (rowIndex: number, cellIndex: number, text: string) => {
      onUpdate({
        headerRows: (tableEl.headerRows ?? []).map((row, ri) => (ri !== rowIndex ? row : {
          ...row,
          cells: row.cells.map((cell, ci) => (ci === cellIndex ? { ...cell, text } : cell)),
        })),
      });
    };

    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Record Table Properties</h3>
          {renderDeleteButton()}
        </div>

        {effectivePagMode === 'dynamic' && heightMissing && (
          <div className="bg-amber-50 border border-amber-300 rounded-md p-3 text-xs text-amber-800 flex gap-2">
            <span className="mt-0.5 flex-shrink-0">⚠️</span>
            <span>
              <strong>Table Height is not set.</strong> Without a height, all rows render on one page and will overlap elements below.
              Set <strong>Table Height</strong> (below) to the vertical space allocated for this table in your template.
            </span>
          </div>
        )}

        <PropertySection title="Position & Size">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
              <input
                type="number"
                value={tableEl.x ?? 0}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
              <input
                type="number"
                value={tableEl.y ?? 0}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <LockedDimensions
            width={tableEl.width ?? 500}
            height={tableEl.height ?? 200}
            locked={!!tableEl.lockAspectRatio}
            onUpdate={handleUpdate}
            widthLabel="Table Width (pt)"
            heightLabel="Table Height (pt) ⚠️ Required for pagination"
            heightNote="Must be set: rows that don't fit within this height continue on the next page. Match this to the vertical space allocated for the table on your template. Column widths are shares of the table width: by default proportional to each column's content, with a minimum width per column, or Equal / Custom % (Column Width, below)."
            minWidth={100}
            minHeight={40}
          />
        </PropertySection>

        <PropertySection title="Record Template (for column selection)">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700">Preview columns from</label>
            <button
              type="button"
              onClick={() => refreshRecorderTemplates()}
              disabled={recorderTemplatesLoading}
              className="text-xs text-blue-600 hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {recorderTemplatesLoading ? 'Refreshing…' : 'Refresh list'}
            </button>
          </div>
          <select
            value={tableEl.recorderTemplateId ?? ''}
            onChange={(e) => onUpdate({ recorderTemplateId: e.target.value || undefined, sections: undefined, columns: undefined, directionId: undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="">— Select a recorder template —</option>
            {recorderTemplates.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          {templateDirections.length > 0 && (
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Direction</label>
              <select
                value={tableEl.directionId ?? ''}
                onChange={(e) => onUpdate({ directionId: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">— choose a direction —</option>
                {tableEl.directionId && !directionIsListed && (
                  <option value={tableEl.directionId}>{tableEl.directionId} (not in this template)</option>
                )}
                {templateDirections.map((d) => (
                  <option key={d.id} value={d.id}>{d.label}</option>
                ))}
              </select>
              {!tableEl.directionId && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-300 rounded-md p-2 mt-2">
                  Pick a direction — this table prints nothing until one is chosen.
                </p>
              )}
            </div>
          )}
          <p className="text-xs text-gray-500 mt-1">
            {recorderTemplatesLoading
              ? 'Loading templates…'
              : recorderTemplatesRefreshedAt
                ? `Refreshed ${recorderTemplatesRefreshedAt.toLocaleTimeString()}. Edited the recorder template in another tab? Click Refresh list.`
                : null}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            This is only used to build the section/column lists below. At print time the actual record's own
            pinned template snapshot is used, never the live template (ADR-005) — labels here may differ
            slightly from what an older record prints if the template has since changed.
          </p>
        </PropertySection>

        {columnFit.belowMinimum && (
          <div className="bg-amber-50 border border-amber-300 rounded-md p-3 text-xs text-amber-800 flex gap-2">
            <span className="mt-0.5 flex-shrink-0">⚠️</span>
            <span>
              <strong>{columnFit.columnCount} columns in {Math.round(tableWidthForWarning)}pt would get roughly {Math.round(columnFit.approxColumnWidth)}pt each</strong> —
              below the {RECORD_TABLE_MIN_COLUMN_WIDTH}pt minimum column width. Text will be shrunk and{' '}
              {overflowMode === 'wrap'
                ? `wrapped, but at this width even ${maxWrapLines} line${maxWrapLines === 1 ? '' : 's'} likely won't be enough — long values will still be truncated with an ellipsis. Wrap mode can't rescue this.`
                : overflowMode === 'shrink-only'
                  ? 'may still overflow the cell visibly, since Shrink Only never truncates.'
                  : "truncated with an ellipsis if that still isn't enough."}
              {' '}The fix is the same regardless of overflow mode: select fewer sections/columns, or widen the table.
            </span>
          </div>
        )}

        {selectedRecorderTemplate && orphanSectionIds.length > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-md p-3 text-xs text-amber-800 flex flex-col gap-2">
            <div className="flex gap-2">
              <span className="mt-0.5 flex-shrink-0">⚠️</span>
              <span>
                <strong>
                  {orphanSectionIds.length} selected section id{orphanSectionIds.length === 1 ? '' : 's'} not found in this template:
                </strong>{' '}
                {orphanSectionIds.join(', ')}. Probably renamed or removed since this element was configured.
                This does NOT mean an already-printed certificate is broken — the renderer always prints from each
                record's own pinned template snapshot (ADR-005), so a record created before the change still has
                that section.
              </span>
            </div>
            <button
              type="button"
              onClick={dropSectionOrphans}
              className="self-start px-2 py-1 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 rounded border border-amber-300"
            >
              Drop {orphanSectionIds.length} unknown id{orphanSectionIds.length === 1 ? '' : 's'} from selection
            </button>
          </div>
        )}

        {selectedRecorderTemplate && (
          <PropertySection title="Sections">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Sections to include (check to show), stacked in the order below. The Columns list below only shows
                columns from checked sections.
              </label>
            </div>
            <div className="flex items-center justify-between mb-2 text-xs">
              <span className="text-gray-500">{selectedValidSectionCount} of {allSectionIds.length} selected</span>
              <div className="flex gap-3">
                <button type="button" onClick={selectAllSections} className="text-blue-600 hover:underline">Select all</button>
                <button type="button" onClick={deselectAllSections} className="text-blue-600 hover:underline">Deselect all</button>
              </div>
            </div>
            {selectedValidSectionCount === 0 && (
              <p className="text-xs text-amber-700 mb-2">No sections selected — this table will render nothing.</p>
            )}
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-md p-2">
              {allSectionDefs.map((section) => (
                <div key={section.id} className="flex items-center gap-2 border-b border-gray-100 pb-2 last:border-0">
                  <input
                    type="checkbox"
                    checked={selectedSectionIds.includes(section.id)}
                    onChange={() => toggleSection(section.id)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm font-medium text-gray-700">{section.label}</span>
                </div>
              ))}
            </div>
          </PropertySection>
        )}

        {selectedRecorderTemplate && orphanColumnKeys.length > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-md p-3 text-xs text-amber-800 flex flex-col gap-2">
            <div className="flex gap-2">
              <span className="mt-0.5 flex-shrink-0">⚠️</span>
              <span>
                <strong>
                  {orphanColumnKeys.length} selected column id{orphanColumnKeys.length === 1 ? '' : 's'} not found in this template:
                </strong>{' '}
                {orphanColumnKeys.join(', ')}. Probably renamed or removed since this element was configured.
                This does NOT mean an already-printed certificate is broken — the renderer always prints from each
                record's own pinned template snapshot (ADR-005), so a record created before the change still has
                that column.
              </span>
            </div>
            <button
              type="button"
              onClick={dropColumnOrphans}
              className="self-start px-2 py-1 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 rounded border border-amber-300"
            >
              Drop {orphanColumnKeys.length} unknown id{orphanColumnKeys.length === 1 ? '' : 's'} from selection
            </button>
          </div>
        )}

        {selectedRecorderTemplate && (
          <PropertySection title="Columns">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Columns to include (check to show), within the sections selected above.
            </label>
            <div className="flex items-center justify-between mb-2 text-xs">
              <span className="text-gray-500">{selectedValidColumnCount} of {allColumnKeys.length} selected</span>
              <div className="flex gap-3">
                <button type="button" onClick={selectAllColumns} className="text-blue-600 hover:underline">Select all</button>
                <button type="button" onClick={deselectAllColumns} className="text-blue-600 hover:underline">Deselect all</button>
              </div>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-md p-2">
              {allColumnDefs.length === 0 && (
                <p className="text-xs text-gray-500 p-1">No sections selected above — this table will render nothing.</p>
              )}
              {allColumnDefs.map((col) => (
                <div key={col.key} className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-2 last:border-0">
                  <input
                    type="checkbox"
                    checked={selectedKeys.includes(col.key)}
                    onChange={() => toggleColumn(col.key)}
                    className="w-4 h-4"
                  />
                  <span className="text-xs text-gray-500 min-w-[80px]">{col.sectionLabel}</span>
                  <span className="text-sm font-medium text-gray-700">{col.label}</span>
                  {/* Phase 51: only a printed (checked) column gets these. */}
                  {selectedKeys.includes(col.key) && (
                    <span className="ml-auto flex items-center gap-2">
                      <label className="flex items-center gap-1 text-xs text-gray-500">
                        Align
                        <select
                          aria-label={`Align ${col.label}`}
                          value={columnAlign[col.key] ?? ''}
                          onChange={(e) => setColumnAlign(col.key, e.target.value)}
                          className="px-1 py-0.5 border border-gray-300 rounded text-xs"
                        >
                          <option value="">Auto</option>
                          <option value="left">Left</option>
                          <option value="center">Centre</option>
                          <option value="right">Right</option>
                        </select>
                      </label>
                      {/* Phase 64B: a display the certificate script set shows as text; nothing here edits or removes it. */}
                      {columnNumberFormat[col.key]?.mode === 'uucResolution' || columnNumberFormat[col.key]?.mode === 'significant2' ? (
                        <span className="text-xs text-gray-400" title="Set by the certificate script">
                          {columnNumberFormat[col.key]?.mode === 'uucResolution' ? 'Resolution (r)' : '2 sig. fig.'}
                        </span>
                      ) : (
                        <>
                          {/* Phase 54C1: blank = Auto (the recorder template's format). */}
                          <label className="flex items-center gap-1 text-xs text-gray-500">
                            Decimals
                            <input
                              type="number"
                              aria-label={`Decimals ${col.label}`}
                              min={0}
                              max={10}
                              step={1}
                              placeholder="Auto"
                              value={columnNumberFormat[col.key]?.decimals ?? ''}
                              onChange={(e) => setColumnDecimals(col.key, e.target.value)}
                              className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs"
                            />
                          </label>
                          <label className="flex items-center gap-1 text-xs text-gray-500" title="Scientific notation, e.g. 1.16E+04">
                            <input
                              type="checkbox"
                              aria-label={`Scientific ${col.label}`}
                              checked={columnNumberFormat[col.key]?.scientific === true}
                              disabled={columnNumberFormat[col.key] === undefined}
                              onChange={(e) => setColumnScientific(col.key, e.target.checked)}
                              className="w-3.5 h-3.5"
                            />
                            E
                          </label>
                        </>
                      )}
                      {columnWidthMode === 'custom' && (
                        <label className="flex items-center gap-1 text-xs text-gray-500">
                          <input
                            type="number"
                            aria-label={`% width ${col.label}`}
                            min={0}
                            max={100}
                            value={columnWidthPercents[col.key] ?? ''}
                            onChange={(e) => setColumnWidthPercent(col.key, e.target.value)}
                            className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs"
                          />
                          % width
                        </label>
                      )}
                    </span>
                  )}
                </div>
              ))}
            </div>
            {columnWidthMode === 'custom' && (
              <div className="mt-2 space-y-1">
                <p className="text-xs text-gray-600">
                  Total: {Number(customPercentTotal.toFixed(2))}% — widths are scaled to fill the table.
                </p>
                {narrowCustomColumns.map((col) => (
                  <p key={col.key} className="text-xs text-amber-800 bg-amber-50 border border-amber-300 rounded-md p-2">
                    Column {col.label} is very narrow; text may be cut off.
                  </p>
                ))}
              </div>
            )}
          </PropertySection>
        )}

        <PropertySection title="Column Width">
          <div className="space-y-2">
            {([
              { value: 'auto' as const, label: 'Auto', hint: 'From each column\'s content, with a minimum width. (Default.)' },
              { value: 'equal' as const, label: 'Equal', hint: 'Every printed column the same width.' },
              { value: 'custom' as const, label: 'Custom', hint: 'Type each column\'s % of the table width in the Columns list.' },
            ]).map((opt) => (
              <label key={opt.value} className="flex items-start gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`record-table-column-width-mode-${tableEl.id}`}
                  checked={columnWidthMode === opt.value}
                  onChange={() => handleUpdate({ columnWidthMode: opt.value })}
                  className="w-4 h-4 mt-0.5"
                />
                <span>
                  <span className="block text-sm font-medium text-gray-700">{opt.label}</span>
                  <span className="block text-xs text-gray-500">{opt.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </PropertySection>

        <PropertySection title="Overflow Handling">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            What happens to text that's still too big for its column after shrinking the font.
          </label>
          <div className="space-y-2">
            {([
              { value: 'ellipsis' as const, label: 'Ellipsis', hint: 'One line; cuts off with … if it still doesn\'t fit. (Default.)' },
              { value: 'wrap' as const, label: 'Wrap', hint: 'Wraps onto extra lines, up to a limit you set below, then cuts off with … if there\'s more.' },
              { value: 'shrink-only' as const, label: 'Shrink only', hint: 'Never cuts off — text may spill visibly past the column edge instead.' },
            ]).map((opt) => (
              <label key={opt.value} className="flex items-start gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`record-table-overflow-mode-${tableEl.id}`}
                  checked={overflowMode === opt.value}
                  onChange={() => handleUpdate({ overflowMode: opt.value })}
                  className="w-4 h-4 mt-0.5"
                />
                <span>
                  <span className="block text-sm font-medium text-gray-700">{opt.label}</span>
                  <span className="block text-xs text-gray-500">{opt.hint}</span>
                </span>
              </label>
            ))}
          </div>
          {overflowMode === 'wrap' && (
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Max wrapped lines</label>
              <input
                type="number"
                min={RECORD_TABLE_MIN_WRAP_LINES}
                max={RECORD_TABLE_MAX_WRAP_LINES}
                value={maxWrapLines}
                onChange={(e) => handleUpdate({ maxWrapLines: clampRecordTableMaxWrapLines(parseInt(e.target.value, 10)) })}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md"
              />
              <p className="text-xs text-gray-500 mt-1">
                {RECORD_TABLE_MIN_WRAP_LINES}–{RECORD_TABLE_MAX_WRAP_LINES} lines (default {RECORD_TABLE_DEFAULT_MAX_WRAP_LINES}). A row is only as tall as its
                tallest cell, so a high limit here can make one long value push a whole row — and everything sharing
                that page — much taller.
              </p>
            </div>
          )}
        </PropertySection>

        <PropertySection title="Section Headers">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={tableEl.showSectionHeaders ?? true}
              onChange={(e) => handleUpdate({ showSectionHeaders: e.target.checked })}
              className="w-4 h-4"
            />
            <label className="text-sm text-gray-700">Show section-grouping header row</label>
          </div>
          {/* Phase 50H2A: a printed header's rows and spans are written by the 50H2 script.
              Its cell TEXT can be edited here; the spans cannot, so the header always still fills its columns. */}
          {(tableEl.headerRows?.length ?? 0) > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-gray-500">
                Printed header ({tableEl.headerRows!.length} rows): the layout is set by script; the text of each cell
                can be changed here. {'{DIR_UNIT}'} prints the reporting unit; a new line in a cell prints as a line break.
              </p>
              {tableEl.headerRows!.map((row, ri) => (
                <div key={ri} className="border border-gray-200 rounded-md p-2 space-y-1">
                  <span className="block text-xs font-medium text-gray-700">Row {ri + 1}</span>
                  {(Array.isArray(row?.cells) ? row.cells : []).map((cell, ci) => {
                    const text = String(cell?.text ?? '');
                    const span = [
                      (cell?.colSpan ?? 1) > 1 ? `${cell.colSpan} columns` : '',
                      (cell?.rowSpan ?? 1) > 1 ? `${cell.rowSpan} rows` : '',
                    ].filter(Boolean).join(' · ');
                    return (
                      <div key={ci} className="flex items-start gap-2">
                        <textarea
                          aria-label={`Header row ${ri + 1} cell ${ci + 1}`}
                          rows={text.includes('\n') ? 2 : 1}
                          value={text}
                          onChange={(e) => setHeaderCellText(ri, ci, e.target.value)}
                          className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs resize-y"
                        />
                        {span && <span className="text-[10px] text-gray-400 whitespace-nowrap mt-1">{span}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </PropertySection>

        <PropertySection title="Style">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
              <input type="color" value={tableEl.borderColor ?? '#000000'} onChange={(e) => handleUpdate({ borderColor: e.target.value })} className="w-full h-9 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
              <input type="number" min={0} max={5} value={tableEl.borderWidth ?? 1} onChange={(e) => handleUpdate({ borderWidth: parseInt(e.target.value, 10) || 1 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cell Font Size</label>
              <input type="number" min={6} max={14} value={tableEl.fontSize ?? 9} onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Font Size</label>
              <input type="number" min={6} max={14} value={tableEl.headerFontSize ?? 10} onChange={(e) => handleUpdate({ headerFontSize: parseInt(e.target.value, 10) || 10 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Background</label>
              <input type="color" value={tableEl.headerStyle?.backgroundColor ?? '#e5e7eb'} onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, backgroundColor: e.target.value } })} className="w-full h-9 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Section Header Background</label>
              <input type="color" value={tableEl.sectionHeaderStyle?.backgroundColor ?? '#d1d5db'} onChange={(e) => handleUpdate({ sectionHeaderStyle: { ...tableEl.sectionHeaderStyle, backgroundColor: e.target.value } })} className="w-full h-9 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={tableEl.headerStyle?.bold !== false}
              onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, bold: e.target.checked } })}
              className="w-4 h-4"
            />
            <label className="text-sm text-gray-700">Header bold</label>
          </div>
        </PropertySection>

        {renderPaginationControls(tableEl)}
      </div>
    );
  }

  if (element.type === 'documents-table') {
    const tableEl = element as DocumentsTableElement;
    const columns = (tableEl.columns && tableEl.columns.length > 0)
      ? [...tableEl.columns].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : DOCUMENTS_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
          id: def.id,
          label: def.label,
          visible: true,
          width: def.defaultWidth,
          align: 'left' as const,
          order: idx,
        }));
    const updateColumns = (next: DocumentsTableColumnDef[]) => {
      const withOrder = next.map((c, i) => ({ ...c, order: i }));
      onUpdate({ columns: withOrder });
    };
    const moveColumn = (index: number, dir: 'up' | 'down') => {
      const newCols = [...columns];
      const swap = dir === 'up' ? index - 1 : index + 1;
      if (swap < 0 || swap >= newCols.length) return;
      [newCols[index], newCols[swap]] = [newCols[swap], newCols[index]];
      updateColumns(newCols);
    };
    const setColumn = (index: number, patch: Partial<DocumentsTableColumnDef>) => {
      const newCols = columns.map((c, i) => (i === index ? { ...c, ...patch } : c));
      updateColumns(newCols);
    };
    const effectivePagModeDoc = getEffectivePaginationMode(tableEl);
    const heightMissingDoc = !tableEl.height || tableEl.height <= 0;
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Documents Index Table</h3>
          {renderDeleteButton()}
        </div>
        {effectivePagModeDoc === 'dynamic' && heightMissingDoc && (
          <div className="bg-amber-50 border border-amber-300 rounded-md p-3 text-xs text-amber-800 flex gap-2">
            <span className="mt-0.5 flex-shrink-0">⚠️</span>
            <span><strong>Table Height is not set.</strong> All rows will render on one page and may overlap elements below. Set Table Height in Position &amp; Size.</span>
          </div>
        )}
        <p className="text-xs text-gray-600">
          Renders the full document index (same order as the Documents Index page). Data source: <code className="bg-gray-100 px-1 rounded">documentIndex.list</code>.
        </p>

        {(() => {
          return (
            <>
              {/* Block 1: Position & Size */}
              <PropertySection title="Position & Size">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
                    <input
                      type="number"
                      value={tableEl.x ?? 0}
                      onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
                    <input
                      type="number"
                      value={tableEl.y ?? 0}
                      onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
                <LockedDimensions
                  width={tableEl.width ?? 500}
                  height={tableEl.height ?? 200}
                  locked={!!tableEl.lockAspectRatio}
                  onUpdate={handleUpdate}
                  widthLabel="Table Width (pt)"
                  heightLabel="Table Height (pt)"
                  heightNote="Viewport for the table; overflow splits across PDF pages with repeated headers."
                  minWidth={100}
                  minHeight={40}
                />
              </PropertySection>

              {/* Block 2: Columns */}
              <PropertySection title="Columns">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Columns (check to show, use ↑↓ to reorder)</label>
                  <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-md p-2">
                    {columns.map((col, index) => (
                      <div key={col.id} className="flex items-center gap-2 flex-wrap border-b border-gray-100 pb-2 last:border-0">
                        <input
                          type="checkbox"
                          checked={col.visible !== false}
                          onChange={(e) => setColumn(index, { visible: e.target.checked })}
                          className="w-4 h-4"
                        />
                        <span className="text-sm font-medium text-gray-700 min-w-[100px]">{col.label}</span>
                        <div className="flex flex-col gap-0.5">
                          <button type="button" onClick={() => moveColumn(index, 'up')} disabled={index === 0} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↑</button>
                          <button type="button" onClick={() => moveColumn(index, 'down')} disabled={index === columns.length - 1} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↓</button>
                        </div>
                        <select
                          value={col.align || 'left'}
                          onChange={(e) => setColumn(index, { align: e.target.value as 'left' | 'center' | 'right' })}
                          className="px-2 py-1 text-xs border border-gray-300 rounded"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                        <label className="flex items-center gap-1 text-xs">
                          <span>Width:</span>
                          <input
                            type="number"
                            min={20}
                            value={col.width ?? 60}
                            onChange={(e) => setColumn(index, { width: parseFloat(e.target.value) || 60 })}
                            className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </PropertySection>

              {/* Block 3: Style */}
              <PropertySection title="Style">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
                    <input type="color" value={tableEl.borderColor ?? '#000000'} onChange={(e) => handleUpdate({ borderColor: e.target.value })} className="w-full h-9 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
                    <input type="number" min={0} max={5} value={tableEl.borderWidth ?? 1} onChange={(e) => handleUpdate({ borderWidth: parseInt(e.target.value, 10) || 1 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cell Font Size</label>
                    <input type="number" min={6} max={14} value={tableEl.fontSize ?? 9} onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Header Font Size</label>
                    <input type="number" min={6} max={14} value={tableEl.headerFontSize ?? 10} onChange={(e) => handleUpdate({ headerFontSize: parseInt(e.target.value, 10) || 10 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tableEl.headerStyle?.bold !== false}
                    onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, bold: e.target.checked } })}
                    className="w-4 h-4"
                  />
                  <label className="text-sm text-gray-700">Header bold</label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Header Background</label>
                  <input type="color" value={tableEl.headerStyle?.backgroundColor ?? '#f0f0f0'} onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, backgroundColor: e.target.value } })} className="w-full h-9 border border-gray-300 rounded-md" />
                </div>
              </PropertySection>

              {/* Block 4: Overflow & Pagination */}
              {renderPaginationControls(tableEl)}
            </>
          );
        })()}
      </div>
    );
  }

  if (element.type === 'chart') {
    const chartEl = element as ChartElement;
    // Phase 66A: `series` present (even []) = a Record Chart; without it, the old chart panel below.
    if (Array.isArray(chartEl.series)) {
      const series = chartEl.series;
      const chartTemplate = recorderTemplates.find((t) => t.id === chartEl.recorderTemplateId) ?? null;
      const chartDirections = chartTemplate?.directions ?? [];
      const columnOptions = (chartTemplate?.sections ?? []).flatMap((section) =>
        section.columns.map((column) => {
          const key = `${section.id}_${column.id}`;
          return { key, text: `${section.label || section.id} › ${column.label} (${key})` };
        }),
      );
      const chartFont = chartEl.font || 'Helvetica';
      // A line object never holds an undefined key: a blank direction or legend is left out.
      const lineOf = (s: { directionId?: string; xColumn: string; yColumn: string; label?: string }): RecordChartSeries => ({
        ...(s.directionId ? { directionId: s.directionId } : {}),
        xColumn: s.xColumn,
        yColumn: s.yColumn,
        ...(s.label ? { label: s.label } : {}),
      });
      const updateLine = (index: number, patch: { directionId?: string; xColumn?: string; yColumn?: string; label?: string }) =>
        onUpdate({ series: series.map((s, i) => (i === index ? lineOf({ ...s, ...patch }) : s)) });
      const addLine = () =>
        onUpdate({ series: [...series, lineOf({ xColumn: '', yColumn: '', directionId: chartDirections[0]?.id })] });
      const removeLine = (index: number) => onUpdate({ series: series.filter((_, i) => i !== index) });
      const columnSelect = (index: number, axis: 'X' | 'Y', value: string) => (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{axis} column</label>
          <select
            aria-label={`Line ${index + 1} ${axis} column`}
            value={value}
            onChange={(e) => updateLine(index, axis === 'X' ? { xColumn: e.target.value } : { yColumn: e.target.value })}
            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
          >
            <option value="">— choose a column —</option>
            {value && !columnOptions.some((o) => o.key === value) && (
              <option value={value}>{value} (not in this template)</option>
            )}
            {columnOptions.map((o) => (
              <option key={o.key} value={o.key}>{o.text}</option>
            ))}
          </select>
        </div>
      );

      return (
        <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-gray-900">Record Chart Properties</h3>
            {renderDeleteButton()}
          </div>

          <PropertySection title="Record Template">
            <label className="block text-sm font-medium text-gray-700 mb-1">Lines from</label>
            <select
              aria-label="Chart recorder template"
              value={chartEl.recorderTemplateId ?? ''}
              onChange={(e) => onUpdate({ recorderTemplateId: e.target.value || undefined })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">— Select a recorder template —</option>
              {recorderTemplates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Only used to list the directions and columns below. At print time the record's own pinned template is used.
            </p>
          </PropertySection>

          <PropertySection title="Lines">
            {series.length === 0 && (
              <p className="text-xs text-gray-500">No line yet: the chart prints nothing until a line has an X and a Y column.</p>
            )}
            {series.map((line, index) => {
              const directionIsListed = chartDirections.some((d) => d.id === line.directionId);
              return (
                <div key={index} className="border border-gray-200 rounded-md p-3 space-y-2" data-testid={`chart-line-${index}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Line {index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove line ${index + 1}`}
                      onClick={() => removeLine(index)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  {chartDirections.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Direction</label>
                      <select
                        aria-label={`Line ${index + 1} direction`}
                        value={line.directionId ?? ''}
                        onChange={(e) => updateLine(index, { directionId: e.target.value })}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                      >
                        <option value="">— choose a direction —</option>
                        {line.directionId && !directionIsListed && (
                          <option value={line.directionId}>{line.directionId} (not in this template)</option>
                        )}
                        {chartDirections.map((d) => (
                          <option key={d.id} value={d.id}>{d.label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {columnSelect(index, 'X', line.xColumn)}
                  {columnSelect(index, 'Y', line.yColumn)}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Legend text</label>
                    <input
                      type="text"
                      aria-label={`Line ${index + 1} legend text`}
                      value={line.label ?? ''}
                      onChange={(e) => updateLine(index, { label: e.target.value })}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                      placeholder="direction name"
                    />
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={addLine}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Add line
            </button>
            <p className="text-xs text-gray-500">
              A direction not performed draws no line. A legend is printed when the chart has 2 or more lines.
            </p>
          </PropertySection>

          <PropertySection title="Text">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                aria-label="Chart title"
                value={chartEl.title || ''}
                onChange={(e) => handleUpdate({ title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="No title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X axis title</label>
              <input
                type="text"
                aria-label="X axis title"
                value={chartEl.xAxisLabel || ''}
                onChange={(e) => handleUpdate({ xAxisLabel: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y axis title</label>
              <input
                type="text"
                aria-label="Y axis title"
                value={chartEl.yAxisLabel || ''}
                onChange={(e) => handleUpdate({ yAxisLabel: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Font</label>
              <select
                aria-label="Chart font"
                value={chartFont}
                onChange={(e) => handleUpdate({ font: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="Helvetica">Helvetica</option>
                <option value="Times">Times</option>
                <option value="Courier">Courier</option>
                {!['Helvetica', 'Times', 'Courier'].includes(chartFont) && (
                  <option value={chartFont}>{chartFont}</option>
                )}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
              <input
                type="number"
                min="6"
                max="72"
                aria-label="Chart font size"
                value={chartEl.fontSize ?? 9}
                onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value) || 9 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </PropertySection>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
              <input
                type="number"
                value={chartEl.x ?? 0}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
              <input
                type="number"
                value={chartEl.y ?? 0}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>

          <LockedDimensions
            width={chartEl.width ?? 400}
            height={chartEl.height ?? 260}
            locked={!!chartEl.lockAspectRatio}
            onUpdate={handleUpdate}
            widthLabel="Width"
            heightLabel="Height"
            minWidth={50}
            minHeight={50}
          />
          {renderPaginationControls(chartEl)}
        </div>
      );
    }
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Chart Element Properties</h3>
          {renderDeleteButton()}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Chart Type</label>
          <select
            value={chartEl.chartType || 'line'}
            onChange={(e) => handleUpdate({ chartType: e.target.value as ChartElement['chartType'] })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="scatter">Scatter</option>
            <option value="line">Line</option>
            <option value="bar">Bar</option>
            <option value="column">Column</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input
            type="text"
            value={chartEl.title || ''}
            onChange={(e) => handleUpdate({ title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Chart title"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">X Axis Label</label>
          <input
            type="text"
            value={chartEl.xAxisLabel || ''}
            onChange={(e) => handleUpdate({ xAxisLabel: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="X axis"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Y Axis Label</label>
          <input
            type="text"
            value={chartEl.yAxisLabel || ''}
            onChange={(e) => handleUpdate({ yAxisLabel: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Y axis"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
            <input
              type="number"
              value={chartEl.x ?? 0}
              onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
            <input
              type="number"
              value={chartEl.y ?? 0}
              onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        <LockedDimensions
          width={chartEl.width ?? 300}
          height={chartEl.height ?? 200}
          locked={!!chartEl.lockAspectRatio}
          onUpdate={handleUpdate}
          widthLabel="Width"
          heightLabel="Height"
          minWidth={50}
          minHeight={50}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Data Source Key (optional)</label>
          <input
            type="text"
            value={chartEl.dataSource?.key || ''}
            onChange={(e) => handleUpdate({
              dataSource: e.target.value
                ? { type: 'chart', key: e.target.value, range: chartEl.dataSource?.range }
                : undefined,
            })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="e.g. measurements.data, spreadsheet.range"
          />
        </div>
        {renderPaginationControls(chartEl)}
      </div>
    );
  }

  if (element.type === 'treb-table') {
    const trebEl = element as TrebTableElement;
    const templateId = trebEl.spreadsheetTemplateId || '';
    const selectedTemplate = spreadsheetTemplates.find((t) => t.id === templateId) ?? null;
    const availableTabs = selectedTemplate?.tabs ?? [];
    const sourceTabId = trebEl.sourceTabId || '';
    const tabValid = availableTabs.some((tab) => tab.id === sourceTabId);

    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">TREB Table Properties</h3>
          {renderDeleteButton()}
        </div>

        {(() => {
          return (
            <>
              {/* Block 1: Position & Size */}
              <PropertySection title="Position & Size">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
                    <input
                      type="number"
                      value={trebEl.x ?? 0}
                      onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
                    <input
                      type="number"
                      value={trebEl.y ?? 0}
                      onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Width (pt)</label>
                  <input
                    type="number"
                    min={50}
                    value={trebEl.width ?? 300}
                    onChange={(e) => handleUpdate({ width: parseFloat(e.target.value) || 300 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
              </PropertySection>

              {/* Block 2: Content / Source */}
              <PropertySection title="Content / Source">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Spreadsheet Template</label>
                  <select
                    value={templateId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const nextTpl = spreadsheetTemplates.find((t) => t.id === nextId) ?? null;
                      const nextTabId = nextTpl?.tabs?.[0]?.id ?? '';
                      handleUpdate({
                        spreadsheetTemplateId: nextId,
                        sourceTabId: nextTabId,
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    disabled={templatesLoading}
                  >
                    <option value="">{templatesLoading ? 'Loading…' : '— Select template —'}</option>
                    {spreadsheetTemplates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tab Selection</label>
                  <select
                    value={tabValid ? sourceTabId : ''}
                    onChange={(e) => handleUpdate({ sourceTabId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    disabled={templatesLoading || !templateId || availableTabs.length === 0}
                  >
                    <option value="">{templatesLoading ? 'Loading…' : '— Select tab —'}</option>
                    {availableTabs.map((tab) => (
                      <option key={tab.id} value={tab.id}>{tab.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Render Range (e.g. A1:F15)</label>
                  <input
                    type="text"
                    value={trebEl.renderRange ?? ''}
                    onChange={(e) => handleUpdate({ renderRange: e.target.value || undefined })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="Optional"
                  />
                </div>
              </PropertySection>

              {/* Block 3: Style */}
              <PropertySection title="Style">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
                  <input
                    type="number"
                    min={6}
                    max={24}
                    value={trebEl.fontSize ?? 9}
                    onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={trebEl.borderWidth ?? 1}
                    onChange={(e) => handleUpdate({ borderWidth: parseInt(e.target.value, 10) ?? 1 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
              </PropertySection>

              {/* Block 4: Overflow & Pagination */}
              {renderPaginationControls(trebEl)}
            </>
          );
        })()}
      </div>
    );
  }

  // ── Reference Standards table (Phase 50E) ───────────────────────────────────
  // Nothing to author but where it sits, how big it is and the row text size:
  // the lines come from the record itself (certificateStandardsList), the
  // columns and headers are the Excel's, and the six line rows are fixed — so
  // this element has no column picker, no data source and no pagination mode.
  if (element.type === 'standards-table') {
    const standardsEl = element as StandardsTableElement;
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Reference Standards Properties</h3>
          {renderDeleteButton()}
        </div>

        <PropertySection title="Position & Size">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
              <input
                type="number"
                value={standardsEl.x ?? 0}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
              <input
                type="number"
                value={standardsEl.y ?? 0}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Width (pt)</label>
              <input
                type="number"
                min={50}
                value={standardsEl.width ?? 500}
                onChange={(e) => handleUpdate({ width: parseFloat(e.target.value) || 500 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (pt)</label>
              <input
                type="number"
                min={28}
                value={standardsEl.height ?? 112}
                onChange={(e) => handleUpdate({ height: parseFloat(e.target.value) || 112 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <p className="text-xs text-gray-500">
            The height is shared equally by the header row and the six standard lines.
          </p>
        </PropertySection>

        <PropertySection title="Style">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
            <input
              type="number"
              min={6}
              max={24}
              value={standardsEl.fontSize ?? 9}
              onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          {/* Phase 54C1. Labelled "Column layout", not "Columns" (owner ruling 2026-10-21):
              this element has no column picker. */}
          <div>
            <label htmlFor={`standards-columns-layout-${standardsEl.id}`} className="block text-sm font-medium text-gray-700 mb-1">
              Column layout
            </label>
            <select
              id={`standards-columns-layout-${standardsEl.id}`}
              value={standardsEl.columnsLayout ?? 'certificate'}
              onChange={(e) => handleUpdate({ columnsLayout: e.target.value === 'dataRecord' ? 'dataRecord' : undefined })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="certificate">Certificate</option>
              <option value="dataRecord">Data record (RawData)</option>
            </select>
          </div>
          {/* Phase 61B (ASTM E2309 15.1.5): certificate layout only; unticked writes undefined (absent = five columns). */}
          {standardsEl.columnsLayout !== 'dataRecord' && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`standards-show-manufacturer-${standardsEl.id}`}
                checked={standardsEl.showManufacturer === true}
                onChange={(e) => handleUpdate({ showManufacturer: e.target.checked ? true : undefined })}
                className="w-4 h-4"
              />
              <label htmlFor={`standards-show-manufacturer-${standardsEl.id}`} className="text-sm text-gray-700">
                Manufacturer column (ASTM E2309)
              </label>
            </div>
          )}
          {/* Phase 65A2: both layouts; DD/MM/YYYY writes undefined (absent = DD/MM/YYYY, as before). */}
          <div>
            <label htmlFor={`standards-due-date-format-${standardsEl.id}`} className="block text-sm font-medium text-gray-700 mb-1">
              Due Date format
            </label>
            <select
              id={`standards-due-date-format-${standardsEl.id}`}
              value={standardsEl.dueDateFormat ?? 'DD/MM/YYYY'}
              onChange={(e) => handleUpdate({ dueDateFormat: e.target.value === 'DD/MM/YYYY' ? undefined : e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              {DATE_FORMAT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </PropertySection>
      </div>
    );
  }

  // ── Checkbox element ─────────────────────────────────────────────────────────
  if (element.type === 'checkbox') {
    const cbEl = element as CheckboxElement;
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Checkbox Properties</h3>
          {renderDeleteButton()}
        </div>

        {/* Position & Size */}
        <PropertySection title="Position & Size">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">X (pt)</label>
              <input
                type="number"
                value={Math.round(cbEl.x ?? 0)}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Y (pt)</label>
              <input
                type="number"
                value={Math.round(cbEl.y ?? 0)}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Width (pt)</label>
              <input
                type="number"
                min={10}
                value={Math.round(cbEl.width ?? (cbEl.size ?? 10) + (cbEl.label ? 100 : 0))}
                onChange={(e) => handleUpdate({ width: parseFloat(e.target.value) || 10 })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Height (pt)</label>
              <input
                type="number"
                min={10}
                value={Math.round(cbEl.height ?? (cbEl.size ?? 10))}
                onChange={(e) => handleUpdate({ height: parseFloat(e.target.value) || 10 })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
              />
            </div>
          </div>
        </PropertySection>

        {/* Checkbox appearance */}
        <PropertySection title="Checkbox">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Box Size (pt)</label>
                <input
                  type="number"
                  min={4}
                  max={40}
                  value={cbEl.size ?? 10}
                  onChange={(e) => handleUpdate({ size: parseFloat(e.target.value) || 10 })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Check Style</label>
                <select
                  value={cbEl.checkStyle ?? 'checkmark'}
                  onChange={(e) => handleUpdate({ checkStyle: e.target.value as CheckboxElement['checkStyle'] })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                >
                  <option value="checkmark">Checkmark ✓</option>
                  <option value="x">Cross ✗</option>
                  <option value="filled">Filled ■</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="cb-checked"
                checked={cbEl.checked ?? false}
                onChange={(e) => handleUpdate({ checked: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="cb-checked" className="text-sm text-gray-700">Checked (static default)</label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Border Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={cbEl.strokeColor ?? '#000000'}
                    onChange={(e) => handleUpdate({ strokeColor: e.target.value })}
                    className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={cbEl.strokeColor ?? '#000000'}
                    onChange={(e) => handleUpdate({ strokeColor: e.target.value })}
                    className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md text-sm font-mono"
                    placeholder="#000000"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Check Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={cbEl.checkColor ?? '#000000'}
                    onChange={(e) => handleUpdate({ checkColor: e.target.value })}
                    className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={cbEl.checkColor ?? '#000000'}
                    onChange={(e) => handleUpdate({ checkColor: e.target.value })}
                    className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md text-sm font-mono"
                    placeholder="#000000"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Border Width (pt)</label>
              <input
                type="number"
                min={0.25}
                max={5}
                step={0.25}
                value={cbEl.strokeWidth ?? 0.75}
                onChange={(e) => handleUpdate({ strokeWidth: parseFloat(e.target.value) || 0.75 })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
              />
            </div>
          </div>
        </PropertySection>

        {/* Label */}
        <PropertySection title="Label">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Label Text</label>
              <input
                type="text"
                value={cbEl.label ?? ''}
                onChange={(e) => handleUpdate({ label: e.target.value || undefined })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                placeholder="Optional label beside checkbox"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Label Position</label>
                <select
                  value={cbEl.labelPosition ?? 'right'}
                  onChange={(e) => handleUpdate({ labelPosition: e.target.value as 'left' | 'right' })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                >
                  <option value="right">Right</option>
                  <option value="left">Left</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Font Size (pt)</label>
                <input
                  type="number"
                  min={6}
                  max={32}
                  value={cbEl.labelFontSize ?? 9}
                  onChange={(e) => handleUpdate({ labelFontSize: parseInt(e.target.value, 10) || 9 })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="cb-label-bold"
                checked={cbEl.labelBold ?? false}
                onChange={(e) => handleUpdate({ labelBold: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="cb-label-bold" className="text-sm text-gray-700">Bold label</label>
            </div>
          </div>
        </PropertySection>

        {/* Data source (dynamic checked state) */}
        <PropertySection title="Data Source">
          <CheckboxDataSourcePicker
            value={cbEl.dataSource?.key ?? ''}
            onChange={(key) =>
              handleUpdate({ dataSource: key.trim() ? { type: 'boolean', key: key.trim() } : undefined })
            }
          />
        </PropertySection>

        {renderPaginationControls(cbEl)}
      </div>
    );
  }

  if (element.type === 'training-table') {
    const tableEl = element as TrainingTableElement;
    const columns = (tableEl.columns && tableEl.columns.length > 0)
      ? [...tableEl.columns].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : TRAINING_TABLE_DEFAULT_COLUMNS.map((def, idx) => ({
          id: def.id,
          label: def.label,
          visible: true,
          width: def.defaultWidth,
          align: 'left' as const,
          order: idx,
        }));
    const updateColumns = (next: TrainingTableColumnDef[]) => {
      const withOrder = next.map((c, i) => ({ ...c, order: i }));
      onUpdate({ columns: withOrder });
    };
    const moveColumn = (index: number, dir: 'up' | 'down') => {
      const newCols = [...columns];
      const swap = dir === 'up' ? index - 1 : index + 1;
      if (swap < 0 || swap >= newCols.length) return;
      [newCols[index], newCols[swap]] = [newCols[swap], newCols[index]];
      updateColumns(newCols);
    };
    const setColumn = (index: number, patch: Partial<TrainingTableColumnDef>) => {
      const newCols = columns.map((c, i) => (i === index ? { ...c, ...patch } : c));
      updateColumns(newCols);
    };
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">Training Records Table</h3>
          {renderDeleteButton()}
        </div>
        <p className="text-xs text-gray-600">
          Renders staff training records. Data source: <code className="bg-gray-100 px-1 rounded">training.records</code>.
          Enable <strong>Dynamic</strong> pagination below so rows continue onto additional pages when the table overflows.
        </p>

        {/* Block 1: Position & Size */}
        <PropertySection title="Position & Size">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
              <input
                type="number"
                value={tableEl.x ?? 0}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
              <input
                type="number"
                value={tableEl.y ?? 0}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Width (pt)</label>
              <input
                type="number"
                min={100}
                value={tableEl.width ?? 500}
                onChange={(e) => handleUpdate({ width: parseFloat(e.target.value) || 500 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (pt)</label>
              <input
                type="number"
                min={40}
                value={tableEl.height ?? 200}
                onChange={(e) => handleUpdate({ height: parseFloat(e.target.value) || 200 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
              <p className="text-xs text-gray-500 mt-1">Viewport — overflow splits onto next pages.</p>
            </div>
          </div>
        </PropertySection>

        {/* Block 2: Columns */}
        <PropertySection title="Columns">
          <label className="block text-sm font-medium text-gray-700 mb-2">Columns (check to show, use ↑↓ to reorder)</label>
          <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-md p-2">
            {columns.map((col, index) => (
              <div key={col.id} className="flex items-center gap-2 flex-wrap border-b border-gray-100 pb-2 last:border-0">
                <input
                  type="checkbox"
                  checked={col.visible !== false}
                  onChange={(e) => setColumn(index, { visible: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium text-gray-700 min-w-[120px]">{col.label}</span>
                <div className="flex flex-col gap-0.5">
                  <button type="button" onClick={() => moveColumn(index, 'up')} disabled={index === 0} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↑</button>
                  <button type="button" onClick={() => moveColumn(index, 'down')} disabled={index === columns.length - 1} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↓</button>
                </div>
                <select
                  value={(col as any).align || 'left'}
                  onChange={(e) => setColumn(index, { align: e.target.value as 'left' | 'center' | 'right' })}
                  className="px-2 py-1 text-xs border border-gray-300 rounded"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
                <label className="flex items-center gap-1 text-xs">
                  <span>Width:</span>
                  <input
                    type="number"
                    min={20}
                    value={col.width ?? 60}
                    onChange={(e) => setColumn(index, { width: parseFloat(e.target.value) || 60 })}
                    className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs"
                  />
                </label>
              </div>
            ))}
          </div>
        </PropertySection>

        {/* Block 3: Style */}
        <PropertySection title="Style">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
              <input type="color" value={tableEl.borderColor ?? '#000000'} onChange={(e) => handleUpdate({ borderColor: e.target.value })} className="w-full h-9 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
              <input type="number" min={0} max={5} step={0.5} value={tableEl.borderWidth ?? 0.5} onChange={(e) => handleUpdate({ borderWidth: parseFloat(e.target.value) || 0.5 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cell Font Size</label>
              <input type="number" min={6} max={14} value={tableEl.fontSize ?? 9} onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Font Size</label>
              <input type="number" min={6} max={14} value={tableEl.headerFontSize ?? 9} onChange={(e) => handleUpdate({ headerFontSize: parseInt(e.target.value, 10) || 9 })} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <input
              type="checkbox"
              checked={tableEl.headerStyle?.bold !== false}
              onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, bold: e.target.checked } })}
              className="w-4 h-4"
            />
            <label className="text-sm text-gray-700">Header bold</label>
          </div>
          <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Header Background</label>
            <input type="color" value={tableEl.headerStyle?.backgroundColor ?? '#e5e7eb'} onChange={(e) => handleUpdate({ headerStyle: { ...tableEl.headerStyle, backgroundColor: e.target.value } })} className="w-full h-9 border border-gray-300 rounded-md" />
          </div>
        </PropertySection>

        {/* Block 4: Overflow & Pagination */}
        {renderPaginationControls(tableEl)}
      </div>
    );
  }

  if (element.type === 'lab-equipment-table') {
    // Phase 99B: modelled on the training-table panel above. The source is fixed (a table
    // of another source is added from the Add panel); the defaults shown are the ones
    // renderLabEquipmentTable really uses when a value is not set.
    const labEl = element as LabEquipmentTableElement;
    const source: LabEquipmentTableSource = labEl.source ?? 'register';
    const sourceDefaults = LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS[source] ?? LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS.register;
    const columns: LabEquipmentTableColumnDef[] = (labEl.columns && labEl.columns.length > 0)
      ? [...labEl.columns].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : sourceDefaults.map((def, idx) => ({
          id: def.id,
          label: def.label,
          visible: def.visible,
          width: def.defaultWidth,
          align: def.align,
          order: idx,
        }));
    const updateColumns = (next: LabEquipmentTableColumnDef[]) => {
      const withOrder = next.map((c, i) => ({ ...c, order: i }));
      onUpdate({ columns: withOrder } as Partial<PdfElement>);
    };
    const moveColumn = (index: number, dir: 'up' | 'down') => {
      const newCols = [...columns];
      const swap = dir === 'up' ? index - 1 : index + 1;
      if (swap < 0 || swap >= newCols.length) return;
      [newCols[index], newCols[swap]] = [newCols[swap], newCols[index]];
      updateColumns(newCols);
    };
    const setColumn = (index: number, patch: Partial<LabEquipmentTableColumnDef>) => {
      const newCols = columns.map((c, i) => (i === index ? { ...c, ...patch } : c));
      updateColumns(newCols);
    };
    const setHeaderStyle = (patch: Partial<NonNullable<LabEquipmentTableElement['headerStyle']>>) =>
      handleUpdate({ headerStyle: { ...labEl.headerStyle, ...patch } } as Partial<PdfElement>);
    return (
      <div className="p-6 space-y-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm text-gray-900">{LAB_EQUIPMENT_TABLE_NAMES[source]}</h3>
          {renderDeleteButton()}
        </div>
        <p className="text-xs text-gray-600">
          Used for: <strong>{scopeLabel(LAB_EQUIPMENT_SOURCE_SCOPE[source])}</strong>. {LAB_EQUIPMENT_SOURCE_ROWS[source]}{' '}
          The source cannot be changed here: add another table from the Add panel (Lab Equipment).
          Enable <strong>Dynamic</strong> pagination below so rows continue onto additional pages when the table overflows.
        </p>

        {/* Block 1: Position & Size */}
        <PropertySection title="Position & Size">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
              <input
                type="number"
                value={labEl.x ?? 0}
                onChange={(e) => handleUpdate({ x: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
              <input
                type="number"
                value={labEl.y ?? 0}
                onChange={(e) => handleUpdate({ y: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Width (pt)</label>
              <input
                type="number"
                min={100}
                value={labEl.width ?? 500}
                onChange={(e) => handleUpdate({ width: parseFloat(e.target.value) || 500 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
              <p className="text-xs text-gray-500 mt-1">Columns are scaled to this width.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (pt)</label>
              <input
                type="number"
                min={40}
                value={labEl.height ?? 200}
                onChange={(e) => handleUpdate({ height: parseFloat(e.target.value) || 200 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
              <p className="text-xs text-gray-500 mt-1">Viewport — overflow splits onto next pages.</p>
            </div>
          </div>
        </PropertySection>

        {/* Block 2: Columns */}
        <PropertySection title="Columns">
          <label className="block text-sm font-medium text-gray-700 mb-2">Columns (check to show, use ↑↓ to reorder)</label>
          <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-md p-2">
            {columns.map((col, index) => (
              <div key={col.id} className="flex items-center gap-2 flex-wrap border-b border-gray-100 pb-2 last:border-0">
                <input
                  type="checkbox"
                  aria-label={`Show ${col.label}`}
                  checked={col.visible !== false}
                  onChange={(e) => setColumn(index, { visible: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium text-gray-700 min-w-[120px]">{col.label}</span>
                <div className="flex flex-col gap-0.5">
                  <button type="button" aria-label={`Move ${col.label} up`} onClick={() => moveColumn(index, 'up')} disabled={index === 0} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↑</button>
                  <button type="button" aria-label={`Move ${col.label} down`} onClick={() => moveColumn(index, 'down')} disabled={index === columns.length - 1} className="w-6 h-5 flex items-center justify-center rounded border text-xs disabled:opacity-40">↓</button>
                </div>
                <select
                  aria-label={`${col.label} alignment`}
                  value={col.align || 'left'}
                  onChange={(e) => setColumn(index, { align: e.target.value as 'left' | 'center' | 'right' })}
                  className="px-2 py-1 text-xs border border-gray-300 rounded"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
                <label className="flex items-center gap-1 text-xs">
                  <span>Width:</span>
                  <input
                    type="number"
                    aria-label={`${col.label} width`}
                    min={20}
                    value={col.width ?? 60}
                    onChange={(e) => setColumn(index, { width: parseFloat(e.target.value) || 60 })}
                    className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs"
                  />
                </label>
              </div>
            ))}
          </div>
        </PropertySection>

        {/* Block 3: Style (the renderer's defaults when a value is not set) */}
        <PropertySection title="Style">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
              <input type="color" aria-label="Border Color" value={labEl.borderColor || '#000000'} onChange={(e) => handleUpdate({ borderColor: e.target.value } as Partial<PdfElement>)} className="w-full h-9 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
              <input type="number" aria-label="Border Width" min={0} max={5} step={0.5} value={labEl.borderWidth ?? 0.5} onChange={(e) => handleUpdate({ borderWidth: parseFloat(e.target.value) || 0.5 } as Partial<PdfElement>)} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cell Font Size</label>
              <input type="number" aria-label="Cell Font Size" min={6} max={14} value={labEl.fontSize ?? labEl.cellStyle?.fontSize ?? 9} onChange={(e) => handleUpdate({ fontSize: parseInt(e.target.value, 10) || 9 } as Partial<PdfElement>)} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Font Size</label>
              <input type="number" aria-label="Header Font Size" min={6} max={14} value={labEl.headerFontSize ?? labEl.headerStyle?.fontSize ?? 9} onChange={(e) => handleUpdate({ headerFontSize: parseInt(e.target.value, 10) || 9 } as Partial<PdfElement>)} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <input
              type="checkbox"
              aria-label="Header bold"
              checked={labEl.headerStyle?.bold !== false}
              onChange={(e) => setHeaderStyle({ bold: e.target.checked })}
              className="w-4 h-4"
            />
            <label className="text-sm text-gray-700">Header bold</label>
          </div>
          <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Header Background</label>
            <input type="color" aria-label="Header Background" value={labEl.headerStyle?.backgroundColor || '#e5e7eb'} onChange={(e) => setHeaderStyle({ backgroundColor: e.target.value })} className="w-full h-9 border border-gray-300 rounded-md" />
          </div>
          <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor={`lab-header-align-${labEl.id}`}>Header alignment</label>
            <select
              id={`lab-header-align-${labEl.id}`}
              value={labEl.headerStyle?.align ?? 'left'}
              onChange={(e) => setHeaderStyle({ align: e.target.value as 'left' | 'center' | 'right' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
          <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor={`lab-date-format-${labEl.id}`}>Date format</label>
            <select
              id={`lab-date-format-${labEl.id}`}
              value={labEl.dateFormat || 'DD/MM/YYYY'}
              onChange={(e) => handleUpdate({ dateFormat: e.target.value } as Partial<PdfElement>)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              {DATE_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            When not set the table prints: header #e5e7eb with text #111827, body text #111827 on white with
            #f9fafb stripes, border #000000 0.5 pt, 9 pt cells and heads. Pass / Valid / Normal print green and
            Fail / Expired / Abnormal red.
          </p>
        </PropertySection>

        {/* Block 4: Overflow & Pagination */}
        {renderPaginationControls(labEl)}
      </div>
    );
  }

  return null;
  };

  const typePanel = renderTypePanel();
  if (!typePanel || ruleDirections.length === 0) return typePanel;

  const elementRule = element.directionRule;
  const elementRuleValue = elementRule ? `${elementRule.when}:${elementRule.directionId}` : '';
  return (
    <>
      {typePanel}
      <div className="px-6 pb-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="pt-3 border-t border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-1">Print this element</label>
          <select
            value={elementRuleValue}
            onChange={(e) => {
              const [when, ...rest] = e.target.value.split(':');
              const directionId = rest.join(':');
              onUpdate({
                directionRule: directionId
                  ? { directionId, when: when === 'notPerformed' ? 'notPerformed' : 'performed' }
                  : undefined,
              });
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="">Always</option>
            {elementRule && !ruleDirectionLabel(elementRule.directionId) && (
              <option value={elementRuleValue}>{elementRule.directionId} (not in this template)</option>
            )}
            {ruleDirections.map((d) => (
              <React.Fragment key={d.id}>
                <option value={`performed:${d.id}`}>Only when {d.label} was performed</option>
                <option value={`notPerformed:${d.id}`}>Only when {d.label} was NOT performed</option>
              </React.Fragment>
            ))}
          </select>
        </div>
      </div>
    </>
  );
};

