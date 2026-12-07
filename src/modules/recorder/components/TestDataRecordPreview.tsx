/**
 * TestDataRecordPreview.tsx
 *
 * Phase 49J: the builder's Test Data tab, laid out like the record page
 * (RecordEntryPage) so a template can be tried as a technician will see it,
 * without publishing it or creating a job. Top to bottom, as on the record:
 *   1. "Job item (for testing)": Resolution and Unit, standing in for the Job
 *      item (UUC_RES / UUC_TO_N, and each DirectionPanel's jobResolution/jobUnit).
 *   2. Record inputs: the record page's own RecordInputsBlock.
 *   3. Temperature rounds: the record page's own EnvironmentBlock, with the
 *      rounds not needed (requiredWhen not met) grey, exactly as on a record.
 *   4. With directions, one DirectionPanel per ticked direction (owner
 *      decision D1) and the same "Tick a direction above…" message when none
 *      is ticked. Without directions, the record page's single grid with its
 *      reporting-unit picker. The single-grid block lives inline in
 *      RecordEntryPage, so it is copied here, not shared.
 *   5. Phase 50D2: "Show certificate text" (only when the template has a text
 *      block), below the panels or the grid — the sentences filled as commit
 *      would fill them, shown and never saved.
 * Owner decision D2: each formula name (ENV_TEMP_Rn, REC_<ID>, DIR_IN_<ID>,
 * <SECTION>_<COLUMN>, SUMMARY_<ID>) shows in small grey text. The column and
 * summary names sit on a key line above each grid, because the grid's headings
 * are drawn inside the spreadsheet and cannot hold a second, grey line
 * (owner ruling 2026-10-11, option 2A).
 *
 * NOTHING HERE IS SAVED (owner decision D3). Every value is local React state
 * and is lost on leaving the tab. There is no Save, Commit, sign-off,
 * Temperature instrument picker or autosave, and this file imports nothing
 * that writes to Firestore. The DirectionPanels get a fixed stand-in record
 * id and status, and their `onPatch` only updates local state. The only
 * Firestore calls are reads: the reference standards (only for a template
 * with a `standard` column, as before) and the unit-conversion rules.
 * Phase 67B: and, only for a template declaring `recordStandards`, the
 * Equipment Control list and the picked device's constants — one picker per
 * entry (owner ruling 1ก), its RSTD_<ID>_K<n> names in small grey text (2ก).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RecordInputsBlock } from './RecordInputsBlock';
import { EnvironmentBlock } from './EnvironmentBlock';
import { DirectionPanel, type DirectionPanelHandle, type DirectionPatch } from './DirectionPanel';
import { RecordingGrid, type RecordingGridHandle, type SelectedTraceableCell } from './RecordingGrid';
import { CalculationTraceModal } from './CalculationTraceModal';
import { useLiveRecalculation } from '../hooks/useLiveRecalculation';
import { traceRecord, standardIdentityFromEquipment } from '../../../services/recordCalculationTrace';
import {
  effectiveDirectionUuc,
  enabledDirections,
  declaredRecordStandards,
  environmentToEnvMap,
  keepRequiredRounds,
  recordStandardEnvFromKey,
  recordStandardEnvKey,
  recordNumberInputsKey,
  requiredRoundIndexes,
  tickedCheckboxKey,
  withRecordNumberInputs,
  type RecordStandardEnv,
} from '../../../services/recordEnvironment';
import { directionIds, recordCheckboxIds, recordNumberInputIds } from '../../../services/recorderTemplateValidation';
import {
  filterStandardOptionsByCategory,
  findMissingConstantErrors,
  findMissingRecordStandardConstants,
  loadStandardOptions,
  optionsToStandardsById,
  type StandardOption,
} from '../../../services/referenceStandardOptions';
import {
  findColumnUnitReportUnitMismatches,
  findConversionFailures,
  findSelectableUnitColumns,
  formatColumnValueForDisplay,
  isValidColumnUnitChoice,
  templateReferencesReportUnit,
  templateUsesReportUnit,
} from '../../../services/recordingGridDocument';
import { unitConversionRuleService } from '../../../services/unitConversionRuleService';
import { equipmentControlService } from '../../../services/equipmentControlService';
import { loadEquipmentConstants } from '../../../services/standardResolutionService';
import type { EquipmentConstantValues } from '../../../services/referenceStandardVariables';
import { FORCE_UNITS } from '../../../services/forceUnits';
import { draftStartingRows } from '../../../services/draftStartingRows';
import { evaluateMockup } from '../../../services/recorderTemplateMockup';
import { findUnresolvedMarkers, normaliseRemark, unresolvedMarker, type InterpolationResult } from '../../../services/reportBlockText';
import type { ComputedTraceNode, TraceStandardIdentity } from '../formula';
import type {
  ConversionRule,
  EquipmentRecord,
  ForceUnit,
  RecordDirectionData,
  RecordInputValue,
  RecordRow,
  RecorderTemplate,
  RoundEnvironment,
} from '../../../types';

/** Stand-ins for the record the reused parts expect. Never a real record id. */
const TEST_RECORD_ID = 'test-data';
const TEST_RECORD_STATUS = 'draft';

/**
 * Phase 88C4 (owner ruling G4): Test Data starts like a new record — the same
 * blank rows a new draft gets, `min(defaultRowCount, 5)` (draftStartingRows,
 * shared with calibrationRecordService). Without directions these are the
 * record's rows; with directions every direction gets this many and the
 * record-level rows stay [], as on a new draft. Accepted consequence: a summary
 * such as col_max over a formula column waits while any row is blank (the
 * record page does the same), so it shows only once the extra rows are filled
 * or removed with "− Delete Selected Row" (one row at a time).
 */
function startingRows(template: RecorderTemplate): RecordRow[] {
  return draftStartingRows(template.defaultRowCount);
}

/** Every column's and summary field's formula name, for the grey key above a grid (D2, option 2A). */
function VariableNameKey({ template }: { template: RecorderTemplate }) {
  const columns = template.sections.flatMap((section) =>
    section.columns.map((column) => ({ name: `${section.id}_${column.id}`, label: column.label || column.id })),
  );
  return (
    <div className="space-y-0.5" data-testid="variable-name-key">
      <p className="text-[10px] text-gray-400 leading-relaxed">
        <span className="font-medium">Columns: </span>
        {columns.map((column, index) => (
          <span key={`${column.name}-${index}`} className="mr-2 whitespace-nowrap">
            {column.label} <span className="font-mono">{column.name}</span>
          </span>
        ))}
      </p>
      {template.summaryFields.length > 0 && (
        <p className="text-[10px] text-gray-400 leading-relaxed">
          <span className="font-medium">Summary: </span>
          {template.summaryFields.map((field) => (
            <span key={field.id} className="mr-2 whitespace-nowrap">
              {field.label || field.id} <span className="font-mono">SUMMARY_{field.id}</span>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

/**
 * Phase 50D2: one filled certificate sentence, block id in small grey before
 * it, every `[unresolved: …]` marker bold red — the record page's
 * CertificateTextLine, copied (as this file copies that page's grid).
 */
function CertificateTextLine({ blockId, text }: { blockId: string; text: string }) {
  const parts: Array<{ text: string; marker: boolean }> = [];
  let rest = text;
  for (const expression of findUnresolvedMarkers(text)) {
    const marker = unresolvedMarker(expression);
    const at = rest.indexOf(marker);
    if (at < 0) continue;
    if (at > 0) parts.push({ text: rest.slice(0, at), marker: false });
    parts.push({ text: marker, marker: true });
    rest = rest.slice(at + marker.length);
  }
  if (rest) parts.push({ text: rest, marker: false });
  return (
    <p className="text-sm text-gray-900" data-testid="certificate-text-line">
      <span className="font-mono text-[10px] text-gray-400 mr-2">{blockId}</span>
      {parts.map((part, i) =>
        part.marker ? (
          <span key={i} className="text-red-700 font-semibold" data-testid="certificate-text-marker">{part.text}</span>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </p>
  );
}

export const TestDataRecordPreview: React.FC<{ template: RecorderTemplate }> = ({ template }) => {
  const usesStandards = template.sections.some((s) => s.columns.some((c) => c.type === 'standard'));
  const hasDirections = (template.directions ?? []).length > 0;

  // ── The local "record". Lost on leaving the tab (D3). ──
  const [uucResolution, setUucResolution] = useState('');
  const [uucUnit, setUucUnit] = useState('');
  // Phase 88A: a number input starts blank like a text field (awaiting-input, never a default).
  const [recordInputs, setRecordInputs] = useState<Record<string, RecordInputValue>>({});
  const [environment, setEnvironment] = useState<RoundEnvironment[]>([]);
  const [reportUnit, setReportUnit] = useState<ForceUnit | undefined>(undefined);
  const [columnUnits, setColumnUnits] = useState<Record<string, string>>({});
  const [initialRows] = useState<RecordRow[]>(() => (hasDirections ? [] : startingRows(template)));
  const [rows, setRows] = useState<RecordRow[]>(initialRows);
  // As on the record page: the whole directions map lives here, every panel
  // reports through onPatch, and the ref mirrors the latest map so two
  // changes in one tick never overwrite each other.
  const [directions, setDirections] = useState<Record<string, RecordDirectionData>>(() =>
    Object.fromEntries((template.directions ?? []).map((direction) => [direction.id, { rows: startingRows(template) }])),
  );
  const directionsRef = useRef(directions);
  directionsRef.current = directions;
  const directionPanelRefs = useRef(new Map<string, DirectionPanelHandle>());
  const gridRef = useRef<RecordingGridHandle>(null);

  // ── Reads only, once per mount, like the record page's load. ──
  const [allStandardOptions, setStandardOptions] = useState<StandardOption[]>([]);
  // Phase 61A: the draft's standard categories (none = all), applied after the
  // one load so ticking a category in the Builder takes effect at once.
  const standardCategoriesKey = (template.standardCategories ?? []).join(',');
  const standardOptions = useMemo(
    () => filterStandardOptionsByCategory(allStandardOptions, standardCategoriesKey ? standardCategoriesKey.split(',') : []),
    [allStandardOptions, standardCategoriesKey],
  );
  const [conversionRules, setConversionRules] = useState<ConversionRule[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const options = usesStandards ? await loadStandardOptions() : [];
        const rules = await unitConversionRuleService.getAll();
        if (cancelled) return;
        setStandardOptions(options);
        setConversionRules(rules);
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Failed to load the reference standards.');
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Phase 67B: per-record standards (e.g. the stopwatch). Read only when the
  // template declares any, so a Force or Displacement template makes no extra
  // read. A pick and its constants are local state, never saved (D3).
  const declaredStandardsKey = (template.recordStandards ?? []).map((entry) => entry.id).join(',');
  const [recordStandardEquipment, setRecordStandardEquipment] = useState<EquipmentRecord[]>([]);
  const [recordStandardEquipmentError, setRecordStandardEquipmentError] = useState<string | null>(null);
  const [recordStandardIds, setRecordStandardIds] = useState<Record<string, string>>({});
  const [recordStandardConstants, setRecordStandardConstants] = useState<
    Record<string, { equipmentId: string; constants: EquipmentConstantValues }>
  >({});
  const hasRecordStandards = declaredStandardsKey !== '';
  useEffect(() => {
    if (!hasRecordStandards) return;
    let cancelled = false;
    equipmentControlService
      .getAllEquipment()
      .then((all) => {
        if (!cancelled) setRecordStandardEquipment([...all].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
      })
      .catch((error) => {
        if (!cancelled) setRecordStandardEquipmentError(error instanceof Error ? error.message : 'Failed to load the equipment list.');
      });
    return () => { cancelled = true; };
  }, [hasRecordStandards]);
  const handleRecordStandardChange = (standardId: string, equipmentId: string) => {
    setRecordStandardIds((current) => ({ ...current, [standardId]: equipmentId }));
    if (!equipmentId) return;
    // A failed read gives {} (never throws): a missing constant then shows red, never 0.
    void loadEquipmentConstants(equipmentId).then((constants) => {
      setRecordStandardConstants((current) => ({ ...current, [standardId]: { equipmentId, constants } }));
    });
  };
  // A pick counts once its constants are loaded (awaiting-input until then), as on the record page.
  const recordStandardsKey = useMemo(() => {
    const declared = declaredRecordStandards(template);
    if (!declared) return '';
    const picks: NonNullable<RecordStandardEnv['picks']> = {};
    for (const { id } of declared) {
      const loaded = recordStandardConstants[id];
      if (recordStandardIds[id] && loaded?.equipmentId === recordStandardIds[id]) picks[id] = loaded;
    }
    return recordStandardEnvKey({ declared, picks });
  }, [template, recordStandardIds, recordStandardConstants]);

  const standardsById = useMemo(() => optionsToStandardsById(standardOptions), [standardOptions]);
  const standardIdentityById = useMemo(() => {
    const identities: Record<string, TraceStandardIdentity> = {};
    for (const option of standardOptions) identities[option.key] = standardIdentityFromEquipment(option.equipment, option.equation);
    return identities;
  }, [standardOptions]);
  const { traceNames, conversionEnabledColumns } = useMemo(() => {
    const names: Record<string, string> = {};
    const enabled = new Set<string>();
    for (const section of template.sections) {
      for (const column of section.columns) {
        const key = `${section.id}_${column.id}`;
        names[key] = column.label || column.id;
        if (column.type === 'formula' && column.conversionEnabled) enabled.add(key);
      }
    }
    for (const field of template.summaryFields) names[`SUMMARY_${field.id}`] = field.label || field.id;
    return { traceNames: names, conversionEnabledColumns: enabled };
  }, [template]);

  // Primitive keys for the hooks, exactly as the record page builds them (freeze class).
  const recordCheckboxIdList = useMemo(() => recordCheckboxIds(template), [template]);
  const tickedRecordInputs = tickedCheckboxKey(recordCheckboxIdList, recordInputs);
  // Phase 88A: the number inputs (REC_<id>), '' when the template has none.
  const recordNumberIdList = useMemo(() => recordNumberInputIds(template), [template]);
  const recordNumberKey = recordNumberInputsKey(recordNumberIdList, recordInputs);
  const recordInputEnv = withRecordNumberInputs({ checkboxIds: recordCheckboxIdList, values: recordInputs }, recordNumberIdList);
  const requiredRoundsKey = requiredRoundIndexes(template, recordInputs).join(',');
  const requiredRounds = useMemo(
    () => (requiredRoundsKey ? requiredRoundsKey.split(',').map(Number) : []),
    [requiredRoundsKey],
  );
  const directionIdsKey = directionIds(template).join(',');
  const selectableUnitColumns = useMemo(() => findSelectableUnitColumns(template), [template]);
  // Phase 63A: the Reporting unit box only for a template that reads it.
  const usesReportUnit = useMemo(() => templateUsesReportUnit(template), [template]);

  // The single grid's recalculation (unused, with no grid, for a template with directions — as on the record page).
  const liveRecalc = useLiveRecalculation(
    template,
    rows,
    environment,
    gridRef,
    standardsById,
    reportUnit,
    standardOptions,
    uucResolution,
    uucUnit,
    tickedRecordInputs,
    '',
    undefined,
    '',
    recordStandardsKey,
    recordNumberKey,
  );
  // The record page's "re-run when an input changes" effects, in one.
  useEffect(() => {
    liveRecalc.handleRowsChange(liveRecalc.getLatestRows());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportUnit, uucResolution, uucUnit, tickedRecordInputs, recordStandardsKey, recordNumberKey]);

  const columnUnitMismatches = useMemo(
    () => findColumnUnitReportUnitMismatches(template, reportUnit, columnUnits),
    [template, reportUnit, columnUnits],
  );
  const conversionFailures = useMemo(
    () => findConversionFailures(template, liveRecalc.rowResults, columnUnits, conversionRules),
    [template, liveRecalc.rowResults, columnUnits, conversionRules],
  );
  const missingConstantErrors = useMemo(
    () => findMissingConstantErrors(template, rows, standardOptions),
    [template, rows, standardOptions],
  );

  // ── Handlers: local state only. ──
  const handleEnvironmentChange = (next: RoundEnvironment[]) => {
    setEnvironment(next);
    liveRecalc.handleEnvironmentChange(next);
    for (const panel of directionPanelRefs.current.values()) panel.handleEnvironmentChange(next);
  };

  const latestDirections = (base: Record<string, RecordDirectionData> = directionsRef.current) => {
    let next = base;
    for (const [id, panel] of directionPanelRefs.current) {
      next = { ...next, [id]: { ...(next[id] ?? { rows: [] }), rows: panel.getLatestRows() } };
    }
    return next;
  };

  // The record page's handleDirectionPatch without the save: `persist` is ignored.
  const handleDirectionPatch = (directionId: string, patch: DirectionPatch) => {
    const merged: RecordDirectionData = { ...(directionsRef.current[directionId] ?? { rows: [] }), ...patch };
    for (const key of Object.keys(merged) as Array<keyof RecordDirectionData>) {
      if (merged[key] === undefined) delete merged[key];
    }
    const next = { ...directionsRef.current, [directionId]: merged };
    directionsRef.current = next;
    setDirections(next);
  };

  // As the record page: a round no longer needed drops its temperature, and a
  // panel about to be hidden hands over its latest rows first.
  const handleRecordInputChange = (fieldId: string, value: boolean | string) => {
    const nextInputs = { ...recordInputs, [fieldId]: value };
    setRecordInputs(nextInputs);
    const keptEnvironment = keepRequiredRounds(environment, requiredRoundIndexes(template, nextInputs));
    if (keptEnvironment.length !== environment.length) handleEnvironmentChange(keptEnvironment);
    if ((template.directions ?? []).some((direction) => direction.enabledBy === fieldId)) {
      const nextDirections = latestDirections();
      directionsRef.current = nextDirections;
      setDirections(nextDirections);
    }
  };

  const handleColumnUnitChange = (columnKey: string, unitChoices: string[] | undefined, raw: string) => {
    if (raw && !isValidColumnUnitChoice({ unitMode: 'selectable', unitChoices }, raw)) return;
    const next = { ...columnUnits };
    if (raw) next[columnKey] = raw;
    else delete next[columnKey];
    setColumnUnits(next);
    gridRef.current?.updateHeaders(next, liveRecalc.rowResults);
    for (const panel of directionPanelRefs.current.values()) panel.updateHeaders(next);
  };

  const handleRowsChange = (nextRows: RecordRow[]) => {
    setRows(nextRows);
    liveRecalc.handleRowsChange(nextRows);
  };

  // ── View calculation for the single grid (the record page's own). ──
  const [selectedCell, setSelectedCell] = useState<SelectedTraceableCell | null>(null);
  const [traceView, setTraceView] = useState<{ title: string; node: ComputedTraceNode } | null>(null);
  const [traceError, setTraceError] = useState<string | null>(null);
  const handleViewCalculation = () => {
    if (!selectedCell) return;
    try {
      const trace = traceRecord({
        template,
        rows: liveRecalc.getLatestRows(),
        env: environmentToEnvMap(
          environment,
          reportUnit,
          { uucResolution, uucUnit },
          recordInputEnv,
          undefined,
          recordStandardEnvFromKey(recordStandardsKey),
        ),
        standardsById,
        standardIdentityById,
        names: traceNames,
        formatDisplay: (label, value) => {
          if (typeof value !== 'number') return null;
          const column = template.sections
            .flatMap((s) => s.columns.map((c) => ({ key: `${s.id}_${c.id}`, column: c })))
            .find((c) => c.key === label)?.column;
          if (!column) return null;
          return formatColumnValueForDisplay(value, column) || null;
        },
      });
      if (selectedCell.kind === 'row') {
        const node = trace.rows[selectedCell.rowIndex]?.[selectedCell.columnKey];
        if (!node) {
          setTraceError('No trace is available for this cell — it may not have a value yet.');
          return;
        }
        setTraceView({ title: `${selectedCell.columnKey} — Row ${selectedCell.rowIndex + 1}`, node });
      } else {
        const node = trace.summary[selectedCell.fieldId];
        if (!node) {
          setTraceError('No trace is available for this summary field yet.');
          return;
        }
        setTraceView({ title: `SUMMARY_${selectedCell.fieldId}`, node });
      }
      setTraceError(null);
    } catch (error) {
      setTraceError(error instanceof Error ? error.message : 'Could not build a calculation trace for this cell.');
    }
  };

  // ── Phase 50D2: "Show certificate text". On click, every text block is
  // filled for each ticked direction (or once, without directions) from the
  // same rows, env and standards View calculation uses, with DIR_NAME,
  // DIR_UNIT and UUC_UNIT as commit passes them. Shown, never saved.
  const hasTextBlock = (template.reportBlocks ?? []).some((block) => block.kind === 'text');
  const [certificateText, setCertificateText] = useState<
    Array<{ key: string; heading: string | null; texts: Record<string, InterpolationResult> }> | null
  >(null);
  const handleShowCertificateText = () => {
    if (hasDirections) {
      const latest = latestDirections();
      const declaredInputs = template.directionInputs ?? [];
      setCertificateText(
        enabledDirections(template, recordInputs).map((direction) => {
          const data = latest[direction.id] ?? { rows: [] };
          const uuc = effectiveDirectionUuc({ uucResolution, uucUnit }, data);
          const env = environmentToEnvMap(
            environment,
            data.reportUnit,
            uuc,
            recordInputEnv,
            {
              directionIds: directionIds(template),
              current: direction.id,
              ...(declaredInputs.length > 0
                ? { inputs: { ids: declaredInputs.map((input) => input.id), values: data.inputs } }
                : {}),
            },
            recordStandardEnvFromKey(recordStandardsKey),
          );
          const result = evaluateMockup(template, data.rows, env, standardsById, {}, {
            DIR_NAME: direction.label,
            DIR_UNIT: data.reportUnit ?? null,
            UUC_UNIT: uuc.uucUnit,
            REMARK: normaliseRemark(data.remark ?? ''),
          });
          return { key: direction.id, heading: direction.label, texts: result.texts ?? {} };
        }),
      );
    } else {
      const env = environmentToEnvMap(
        environment,
        reportUnit,
        { uucResolution, uucUnit },
        recordInputEnv,
        undefined,
        recordStandardEnvFromKey(recordStandardsKey),
      );
      const result = evaluateMockup(template, liveRecalc.getLatestRows(), env, standardsById, {}, {
        DIR_UNIT: reportUnit ?? null,
        UUC_UNIT: uucUnit,
      });
      setCertificateText([{ key: 'record', heading: null, texts: result.texts ?? {} }]);
    }
  };
  const certificateTextSection = hasTextBlock && (
    <div className="space-y-2" data-testid="test-certificate-text">
      <button
        type="button"
        onClick={handleShowCertificateText}
        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
      >
        Show certificate text
      </button>
      {certificateText?.map((box) => (
        <div key={box.key} className="border border-gray-200 rounded-lg p-3 space-y-1" data-testid={`certificate-text-${box.key}`}>
          {box.heading && <p className="text-sm font-semibold text-gray-700">{box.heading}</p>}
          {Object.entries(box.texts).map(([blockId, filled]) => (
            <CertificateTextLine key={blockId} blockId={blockId} text={filled.text} />
          ))}
        </div>
      ))}
    </div>
  );

  if (!loaded) return <div className="text-sm text-gray-500">Loading…</div>;

  const shownDirections = hasDirections ? enabledDirections(template, recordInputs) : [];
  const directionBoxLabels = [
    ...new Set(
      (template.directions ?? []).map(
        (direction) =>
          (template.recordInputs ?? []).find((field) => field.id === direction.enabledBy)?.label?.trim() ||
          direction.enabledBy,
      ),
    ),
  ];

  return (
    <div className="space-y-6" data-testid="test-data-record-preview">
      <p className="text-xs text-gray-400">
        This is the record screen, filled in by hand to try the template. Values calculate as you type. Nothing here is
        saved, and leaving this tab clears it.
      </p>

      {loadError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">{loadError}</div>
      )}

      {/* 1. Stands in for the Job item: UUC_RES / UUC_TO_N, and each direction's Job values. */}
      <div className="border border-dashed border-gray-300 rounded-lg p-4 space-y-2" data-testid="test-job-item">
        <p className="text-sm font-bold text-gray-900">Job item (for testing)</p>
        <div className="flex flex-wrap items-start gap-4 text-sm">
          <label className="flex items-center gap-2">
            <span className="font-medium text-gray-700">Resolution</span>
            <span className="flex flex-col">
              <input
                type="text"
                inputMode="decimal"
                aria-label="Job item resolution"
                value={uucResolution}
                onChange={(e) => setUucResolution(e.target.value)}
                className="w-28 border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
              />
              <span className="font-mono text-[10px] text-gray-400">UUC_RES</span>
            </span>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-medium text-gray-700">Unit</span>
            <span className="flex flex-col">
              <input
                type="text"
                aria-label="Job item unit"
                placeholder="e.g. kN"
                value={uucUnit}
                onChange={(e) => setUucUnit(e.target.value)}
                className="w-28 border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
              />
              <span className="font-mono text-[10px] text-gray-400">UUC_TO_N</span>
            </span>
          </label>
        </div>
      </div>

      {/* 2. Record inputs — the record page's own block. */}
      <RecordInputsBlock
        fields={template.recordInputs ?? []}
        values={recordInputs}
        isReadOnly={false}
        onChange={(fieldId, value) => handleRecordInputChange(fieldId, value)}
        onTextBlur={() => {}}
        showVariableNames
      />

      {/* Phase 67B: the per-record standards, as on the record page — nothing saved. */}
      {(template.recordStandards ?? []).map((entry) => {
        const selectId = `test-record-standard-select-${entry.id}`;
        const pickedId = recordStandardIds[entry.id] ?? '';
        const allowed = new Set(entry.categories);
        const choices = recordStandardEquipment.filter((eq) => allowed.has(eq.category));
        const loaded = recordStandardConstants[entry.id];
        const loadedConstants = pickedId && loaded?.equipmentId === pickedId ? loaded.constants : null;
        const missing = loadedConstants
          ? findMissingRecordStandardConstants(template, entry.id, pickedId, loadedConstants)
          : null;
        const deviceNumbers = Object.keys(loadedConstants ?? {})
          .map((key) => /^k([1-9][0-9]*)$/.exec(key)?.[1])
          .filter((n): n is string => n !== undefined)
          .map(Number)
          .sort((a, b) => a - b);
        const names =
          deviceNumbers.length > 0
            ? `RSTD_${entry.id}_K${deviceNumbers.join(', K')}`
            : `RSTD_${entry.id}_K1, K2 …`;
        return (
          <div key={entry.id} className="flex items-start gap-4" data-testid={`test-record-standard-${entry.id}`}>
            <label htmlFor={selectId} className="flex-shrink-0 min-w-[150px] pt-1 text-sm font-bold text-gray-900">
              {entry.label}
            </label>
            <div className="space-y-1.5">
              <span className="flex flex-col">
                <select
                  id={selectId}
                  value={pickedId}
                  onChange={(e) => handleRecordStandardChange(entry.id, e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">— select —</option>
                  {choices.map((eq) => (
                    <option key={eq.id} value={eq.id}>{`${eq.id} — ${eq.name}`}</option>
                  ))}
                </select>
                <span className="font-mono text-[10px] text-gray-400" data-testid={`test-record-standard-names-${entry.id}`}>
                  {names}
                </span>
              </span>
              {recordStandardEquipmentError && <p className="text-xs text-red-600">{recordStandardEquipmentError}</p>}
              {missing && (
                <p className="text-xs text-red-600" data-testid={`test-record-standard-missing-constants-${entry.id}`}>
                  {missing}
                </p>
              )}
            </div>
          </div>
        );
      })}

      {/* 3. Temperature rounds — the record page's own block, remounted when the needed rounds change. */}
      <EnvironmentBlock
        key={`env-${requiredRoundsKey}`}
        roundCount={template.roundCount}
        requiredRounds={requiredRounds}
        roundSettings={template.environmentRounds}
        value={environment}
        onChange={handleEnvironmentChange}
        showVariableNames
      />

      {/* 4a. With directions: one panel per ticked direction (D1). */}
      {hasDirections && (
        <div className="space-y-4">
          {shownDirections.length === 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800" data-testid="no-direction-ticked">
              Tick a direction above ({directionBoxLabels.join(', ')}) to start entering points.
            </div>
          )}
          {shownDirections.map((direction) => (
            <div key={direction.id} className="space-y-1">
              <VariableNameKey template={template} />
              <DirectionPanel
                ref={(panel) => {
                  if (panel) directionPanelRefs.current.set(direction.id, panel);
                  else directionPanelRefs.current.delete(direction.id);
                }}
                direction={direction}
                template={template}
                data={directions[direction.id] ?? { rows: [] }}
                recordId={TEST_RECORD_ID}
                recordStatus={TEST_RECORD_STATUS}
                isReadOnly={false}
                environment={environment}
                jobResolution={uucResolution}
                jobUnit={uucUnit}
                directionIdsKey={directionIdsKey}
                tickedRecordInputs={tickedRecordInputs}
                recordCheckboxIdList={recordCheckboxIdList}
                recordInputs={recordInputs}
                standardsById={standardsById}
                standardOptions={standardOptions}
                standardSnapshotLabels={{}}
                standardIdentityById={standardIdentityById}
                traceNames={traceNames}
                conversionEnabledColumns={conversionEnabledColumns}
                columnUnits={columnUnits}
                conversionRules={conversionRules}
                resetKey={0}
                onPatch={(id, patch) => handleDirectionPatch(id, patch)}
                recordStandardsKey={recordStandardsKey}
              />
            </div>
          ))}
          {/* Phase 50D2: below the direction panels. */}
          {certificateTextSection}
        </div>
      )}

      {/* Page-level controls, as on the record page: reporting unit (no directions) and selectable column units. */}
      <div className="border-t border-gray-200 pt-4 space-y-3">
        {!hasDirections && usesReportUnit && (
          <div className="flex items-center gap-2 text-sm">
            <label className="font-medium text-gray-700" htmlFor="test-data-report-unit">Reporting unit</label>
            <select
              id="test-data-report-unit"
              value={reportUnit ?? ''}
              onChange={(e) => setReportUnit((e.target.value || undefined) as ForceUnit | undefined)}
              className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
            >
              <option value="">— Select —</option>
              {FORCE_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            <span className="font-mono text-[10px] text-gray-400">REPORT_TO_N</span>
          </div>
        )}

        {selectableUnitColumns.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {selectableUnitColumns.map(({ key, column }) => (
              <div key={key} className="flex items-center gap-1.5">
                <label className="text-gray-600">{column.label || column.id}:</label>
                <select
                  aria-label={`${key} unit`}
                  value={columnUnits[key] ?? ''}
                  onChange={(e) => handleColumnUnitChange(key, column.unitChoices, e.target.value)}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
                >
                  <option value="">— Select unit —</option>
                  {(column.unitChoices ?? []).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {!hasDirections && !reportUnit && templateReferencesReportUnit(template) && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            This template's formulas use REPORT_TO_N, but no reporting unit is set yet — those columns will show
            "awaiting input" until one is chosen above.
          </div>
        )}

        {!hasDirections && columnUnitMismatches.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1">
            {columnUnitMismatches.map((m, i) => (
              <p key={i} className="text-sm text-amber-800">{m.message}</p>
            ))}
          </div>
        )}
      </div>

      {/* 4b. Without directions: the record page's single grid, copied from RecordEntryPage. */}
      {!hasDirections && (
        <>
          {template.sections.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-gray-500">Jump to:</span>
              {template.sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => gridRef.current?.scrollToSection(section.id)}
                  className="px-2 py-1 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  {section.label || section.id}
                </button>
              ))}
            </div>
          )}

          <VariableNameKey template={template} />
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <RecordingGrid
              key={`${TEST_RECORD_ID}_${template.version}_${standardOptions.length}_${conversionRules.length}`}
              ref={gridRef}
              template={template}
              rows={initialRows}
              isReadOnly={false}
              onRowsChange={handleRowsChange}
              standardOptions={standardOptions}
              columnUnits={columnUnits}
              conversionRules={conversionRules}
              onCellSelect={setSelectedCell}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleViewCalculation}
              disabled={!selectedCell}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              View calculation
            </button>
            {!selectedCell && (
              <span className="text-xs text-gray-400">Select a computed (formula or summary) cell first.</span>
            )}
          </div>
          {traceError && <p className="text-xs text-red-700">{traceError}</p>}
          {traceView && (
            <CalculationTraceModal
              title={traceView.title}
              node={traceView.node}
              onClose={() => setTraceView(null)}
              isConversionEnabled={(label) => conversionEnabledColumns.has(label)}
            />
          )}

          {liveRecalc.standardWarnings.some((w) => w.length > 0) && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5">
              {liveRecalc.standardWarnings.flatMap((warnings, rowIndex) =>
                warnings.map((w, wIndex) => (
                  <p key={`${rowIndex}-${wIndex}`} className="text-xs text-amber-800">
                    <span className="font-semibold">Row {rowIndex + 1}:</span> {w.message}
                  </p>
                )),
              )}
            </div>
          )}

          {missingConstantErrors.length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-1.5">
              {missingConstantErrors.map(({ rowIndex, warning }) => (
                <p key={`${rowIndex}-${warning.message}`} className="text-xs text-red-800">
                  <span className="font-semibold">Row {rowIndex + 1}:</span> {warning.message}
                </p>
              ))}
            </div>
          )}

          {conversionFailures.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5">
              {conversionFailures.map((f, i) => (
                <p key={`${f.rowIndex}-${f.columnKey}-${i}`} className="text-xs text-amber-800">
                  <span className="font-semibold">Row {f.rowIndex + 1}, {f.columnLabel}:</span> {f.failure.message}
                </p>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {template.allowRowAdd && (
              <button
                type="button"
                onClick={() => gridRef.current?.addRow()}
                className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                + Add Row
              </button>
            )}
            <button
              type="button"
              onClick={() => gridRef.current?.deleteSelectedRow()}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              − Delete Selected Row
            </button>
          </div>

          {/* Phase 50D2: below the grid. */}
          {certificateTextSection}
        </>
      )}
    </div>
  );
};

export default TestDataRecordPreview;
