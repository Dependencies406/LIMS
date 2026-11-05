/**
 * DirectionPanel.tsx
 *
 * Phase 49F2: one direction's grid (Tension, Compression, …) on the record
 * page, for a template WITH directions. RecordEntryPage renders one per
 * ticked direction on a draft, and one per direction present in
 * `record.directions` once committed. A template without directions never
 * renders this — the page keeps its own single grid, exactly as before.
 *
 * Each panel has its own reporting unit, its own UUC resolution / unit
 * override (blank = the Job item's value, owner decision F3), its own grid,
 * its own live recalculation (`useLiveRecalculation` with `currentDirection`,
 * so DIR_IS_<this id> = 1 and the others 0), its own View calculation and its
 * own warnings. It owns no record data: rows and settings live in the page's
 * `directions` map and every change goes back through `onPatch`.
 *
 * Phase 49G2: when the template has direction inputs (e.g. the residual zero
 * after each run), one box per input above the grid. Its text is this
 * direction's `inputs` map, read by formulas as DIR_IN_<ID>; a blank box is
 * an absent key ("not read yet", never 0).
 *
 * Freeze class (docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md): every hook
 * input is a primitive or a value the page memoises, and the one effect here
 * only re-runs recalculation when one of those primitives changes — it never
 * writes state derived from its own output.
 */

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RecordingGrid, type RecordingGridHandle, type SelectedTraceableCell } from './RecordingGrid';
import { CalculationTraceModal } from './CalculationTraceModal';
import { useLiveRecalculation } from '../hooks/useLiveRecalculation';
import { traceRecord } from '../../../services/recordCalculationTrace';
import {
  directionInputsKey,
  effectiveDirectionUuc,
  environmentToEnvMap,
  parseDirectionInput,
  recordStandardEnvFromKey,
} from '../../../services/recordEnvironment';
import { findMissingConstantErrors, type StandardOption } from '../../../services/referenceStandardOptions';
import {
  findColumnUnitReportUnitMismatches,
  findConversionFailures,
  formatColumnValueForDisplay,
  templateReferencesReportUnit,
  templateUsesReportUnit,
  type StandardLabelMap,
} from '../../../services/recordingGridDocument';
import { FORCE_UNITS } from '../../../services/forceUnits';
import { textBlocksUseRemark } from '../../../services/reportBlockText';
import type { StandardsById } from '../../../services/recorderTemplateMockup';
import type { ComputedTraceNode, TraceStandardIdentity } from '../formula';
import type {
  ConversionRule,
  ForceUnit,
  RecordDirectionData,
  RecordRow,
  RecorderTemplate,
  RoundEnvironment,
  TemplateDirection,
} from '../../../types';

/** What the page needs from a mounted panel (Save Draft, Commit, environment and column-unit changes). */
export interface DirectionPanelHandle {
  /** This direction's latest raw input rows, as `liveRecalc.getLatestRows()` gives for the page's own grid. */
  getLatestRows: () => RecordRow[];
  /** Re-runs this direction's recalculation with a new environment (the page owns `environment`). */
  handleEnvironmentChange: (environment: RoundEnvironment[]) => void;
  /** A page-level column-unit change, applied to this grid in place (no remount). */
  updateHeaders: (columnUnits: Record<string, string>) => void;
}

/** A change to one direction's data. A field set to `undefined` is removed. */
export type DirectionPatch = Partial<RecordDirectionData>;

export interface DirectionPanelProps {
  direction: TemplateDirection;
  template: RecorderTemplate;
  /** This direction's data from the page's `directions` map (`{ rows: [] }` when it has none yet). */
  data: RecordDirectionData;
  recordId: string;
  recordStatus: string;
  isReadOnly: boolean;
  environment: RoundEnvironment[];
  /**
   * The Job item's resolution and unit text — the live Job item while the
   * record is a draft. Shown as the override placeholders and used when an
   * override is blank. Ignored once committed: the frozen values in `data`
   * are what this direction was evaluated with.
   */
  jobResolution?: string;
  jobUnit?: string;
  /** The template's direction ids joined with ',' (DIR_IS_* for every direction). */
  directionIdsKey: string;
  /** `tickedCheckboxKey` for REC_*, and the same values unpacked for the trace. */
  tickedRecordInputs: string;
  recordCheckboxIdList: string[];
  recordInputs: Record<string, boolean | string> | undefined;
  standardsById: StandardsById;
  standardOptions: StandardOption[];
  standardSnapshotLabels: StandardLabelMap;
  standardIdentityById: Record<string, TraceStandardIdentity>;
  traceNames: Record<string, string>;
  conversionEnabledColumns: Set<string>;
  columnUnits: Record<string, string> | undefined;
  conversionRules: ConversionRule[];
  /**
   * Bumped by the page when it replaces this direction's rows from outside
   * the grid (draft recovery's Restore), so the grid remounts with them —
   * RecordingGrid reads `rows` only at mount.
   */
  resetKey: number;
  /**
   * `persist` true: save now (reporting unit, override on blur). false: local
   * only (rows go through autosave; an override while it is typed).
   */
  onPatch: (directionId: string, patch: DirectionPatch, persist: boolean) => void;
  /**
   * Phase 62: show the template's summary-field warnings. Only the record
   * page sets it — Test Data's panels never show them.
   */
  showSummaryWarnings?: boolean;
  /**
   * Phase 67B: the per-record standards' picks and constants for
   * RSTD_<ID>_K<n>, as `recordStandardEnvKey` builds them — live constants
   * while drafting, the frozen snapshots once committed. '' or unset: no
   * RSTD_* at all, exactly as before.
   */
  recordStandardsKey?: string;
}

export const DirectionPanel = forwardRef<DirectionPanelHandle, DirectionPanelProps>(function DirectionPanel(
  {
    direction,
    template,
    data,
    recordId,
    recordStatus,
    isReadOnly,
    environment,
    jobResolution,
    jobUnit,
    directionIdsKey,
    tickedRecordInputs,
    recordCheckboxIdList,
    recordInputs,
    standardsById,
    standardOptions,
    standardSnapshotLabels,
    standardIdentityById,
    traceNames,
    conversionEnabledColumns,
    columnUnits,
    conversionRules,
    resetKey,
    onPatch,
    showSummaryWarnings = false,
    recordStandardsKey = '',
  },
  ref,
) {
  const gridRef = useRef<RecordingGridHandle>(null);

  // F3 while drafting: the override when non-blank, else the Job item's
  // value — the same rule commit applies (effectiveDirectionUuc). Once
  // committed, the values this direction was frozen with. Plain strings for
  // the hook (freeze class).
  const uuc = isReadOnly
    ? { uucResolution: data.uucResolution ?? '', uucUnit: data.uucUnit ?? '' }
    : effectiveDirectionUuc({ uucResolution: jobResolution, uucUnit: jobUnit }, data);

  // Phase 49G2: this direction's input boxes, as one primitive string for the
  // hook and the effect below (freeze class), '' when the template has none.
  const declaredInputs = template.directionInputs ?? [];
  const inputsKey = directionInputsKey(
    declaredInputs.map((input) => input.id),
    data.inputs,
  );

  const liveRecalc = useLiveRecalculation(
    template,
    data.rows,
    environment,
    gridRef,
    standardsById,
    data.reportUnit,
    standardOptions,
    uuc.uucResolution,
    uuc.uucUnit,
    tickedRecordInputs,
    directionIdsKey,
    direction.id,
    inputsKey,
    recordStandardsKey,
  );

  // The page's three "re-run when an input changes" effects, in one: a
  // reporting unit, UUC value, tick, direction input or (Phase 67B)
  // per-record standard change rebuilds
  // `recalc` but does not re-run it. Primitive deps only, so it fires on
  // mount (first values) and on a real change — never per render.
  useEffect(() => {
    liveRecalc.handleRowsChange(liveRecalc.getLatestRows());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.reportUnit, uuc.uucResolution, uuc.uucUnit, tickedRecordInputs, inputsKey, recordStandardsKey]);

  useImperativeHandle(ref, () => ({
    getLatestRows: liveRecalc.getLatestRows,
    handleEnvironmentChange: liveRecalc.handleEnvironmentChange,
    updateHeaders: (nextColumnUnits) => gridRef.current?.updateHeaders(nextColumnUnits, liveRecalc.rowResults),
  }));

  const handleRowsChange = (nextRows: RecordRow[]) => {
    liveRecalc.handleRowsChange(nextRows);
    onPatch(direction.id, { rows: nextRows }, false);
  };

  const columnUnitMismatches = React.useMemo(
    () => findColumnUnitReportUnitMismatches(template, data.reportUnit, columnUnits ?? {}),
    [template, data.reportUnit, columnUnits],
  );
  const conversionFailures = React.useMemo(
    () => findConversionFailures(template, liveRecalc.rowResults, columnUnits ?? {}, conversionRules),
    [template, liveRecalc.rowResults, columnUnits, conversionRules],
  );
  const missingConstantErrors = React.useMemo(
    () => findMissingConstantErrors(template, data.rows, standardOptions),
    [template, data.rows, standardOptions],
  );

  // ── View calculation: the page's own trace, with this direction's rows,
  // reporting unit, UUC values and DIR_IS_*.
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
          data.reportUnit,
          uuc,
          { checkboxIds: recordCheckboxIdList, values: recordInputs },
          {
            directionIds: directionIdsKey ? directionIdsKey.split(',') : [],
            current: direction.id,
            ...(declaredInputs.length > 0
              ? { inputs: { ids: declaredInputs.map((input) => input.id), values: data.inputs } }
              : {}),
          },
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
        setTraceView({ title: `${direction.label}: ${selectedCell.columnKey} — Row ${selectedCell.rowIndex + 1}`, node });
      } else {
        const node = trace.summary[selectedCell.fieldId];
        if (!node) {
          setTraceError('No trace is available for this summary field yet.');
          return;
        }
        setTraceView({ title: `${direction.label}: SUMMARY_${selectedCell.fieldId}`, node });
      }
      setTraceError(null);
    } catch (error) {
      setTraceError(error instanceof Error ? error.message : 'Could not build a calculation trace for this cell.');
    }
  };

  const label = direction.label || direction.id;
  const usesReportUnit = React.useMemo(() => templateUsesReportUnit(template), [template]);
  const jobValueText = (value: string | undefined) => (value && value.trim() !== '' ? value : '—');

  // Phase 49G2: typing is local; blur saves (as the override boxes). A blank
  // box removes its key, and an empty map removes `inputs` altogether.
  const handleInputChange = (inputId: string, text: string) => {
    const next = { ...(data.inputs ?? {}) };
    if (text === '') delete next[inputId];
    else next[inputId] = text;
    onPatch(direction.id, { inputs: Object.keys(next).length > 0 ? next : undefined }, false);
  };

  return (
    <div className="border border-gray-300 rounded-lg p-4 space-y-3" data-testid={`direction-panel-${direction.id}`}>
      <h2 className="text-base font-semibold text-gray-900">{label}</h2>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        {/* Phase 63A: only for a template that reads the reporting unit (e.g. not Crosshead, mm only). */}
        {usesReportUnit && (
          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-700" htmlFor={`report-unit-${direction.id}`}>Reporting unit</label>
            {isReadOnly ? (
              <span className="text-gray-600">{data.reportUnit ?? 'Not set'}</span>
            ) : (
              <select
                id={`report-unit-${direction.id}`}
                aria-label={`${label} reporting unit`}
                value={data.reportUnit ?? ''}
                onChange={(e) => onPatch(direction.id, { reportUnit: (e.target.value || undefined) as ForceUnit | undefined }, true)}
                className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
              >
                <option value="">— Select —</option>
                {FORCE_UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* F3: blank means the Job item's value, shown as the placeholder. */}
        <div className="flex items-center gap-2">
          <label className="font-medium text-gray-700">Resolution</label>
          {isReadOnly ? (
            <span className="text-gray-600" data-testid={`frozen-resolution-${direction.id}`}>{jobValueText(data.uucResolution)}</span>
          ) : (
            <input
              type="text"
              aria-label={`${label} resolution`}
              placeholder={`Job: ${jobValueText(jobResolution)}`}
              value={data.uucResolution ?? ''}
              onChange={(e) => onPatch(direction.id, { uucResolution: e.target.value || undefined }, false)}
              onBlur={() => onPatch(direction.id, {}, true)}
              className="w-28 border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="font-medium text-gray-700">Unit</label>
          {isReadOnly ? (
            <span className="text-gray-600" data-testid={`frozen-unit-${direction.id}`}>{jobValueText(data.uucUnit)}</span>
          ) : (
            <input
              type="text"
              aria-label={`${label} unit`}
              placeholder={`Job: ${jobValueText(jobUnit)}`}
              value={data.uucUnit ?? ''}
              onChange={(e) => onPatch(direction.id, { uucUnit: e.target.value || undefined }, false)}
              onBlur={() => onPatch(direction.id, {}, true)}
              className="w-28 border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
            />
          )}
        </div>
      </div>

      {/* Phase 49G2: one box per direction input, e.g. the residual zero after each run. */}
      {declaredInputs.length > 0 && (
        <div className="flex flex-wrap items-start gap-4 text-sm" data-testid={`direction-inputs-${direction.id}`}>
          {declaredInputs.map((input) => {
            const inputLabel = input.label?.trim() || input.id;
            const text = data.inputs?.[input.id] ?? '';
            const notANumber = text.trim() !== '' && parseDirectionInput(text) === null;
            return (
              <div key={input.id} className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <label className="font-medium text-gray-700">{inputLabel}</label>
                  {isReadOnly ? (
                    <span className="text-gray-600" data-testid={`frozen-input-${direction.id}-${input.id}`}>
                      {text !== '' ? text : '—'}
                    </span>
                  ) : (
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`${label} ${inputLabel}`}
                      aria-invalid={notANumber}
                      value={text}
                      onChange={(e) => handleInputChange(input.id, e.target.value)}
                      onBlur={() => onPatch(direction.id, {}, true)}
                      className={`w-24 border rounded px-2 py-1 text-sm bg-yellow-50 ${notANumber ? 'border-red-500' : 'border-gray-300'}`}
                    />
                  )}
                  <span className="font-mono text-[10px] text-gray-400">DIR_IN_{input.id}</span>
                </div>
                {!isReadOnly && notANumber && <span className="text-xs text-red-600">not a number</span>}
              </div>
            );
          })}
        </div>
      )}

      {/* Phase 50D3: the free remark, only when a text block prints REMARK.
          Typing is local; blur saves, as the direction input boxes. */}
      {textBlocksUseRemark(template.reportBlocks) && (
        <div className="flex flex-col gap-1 text-sm" data-testid={`direction-remark-${direction.id}`}>
          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-700" htmlFor={`remark-${direction.id}`}>
              Remark (prints on the certificate)
            </label>
            <span className="font-mono text-[10px] text-gray-400">REMARK</span>
          </div>
          {isReadOnly ? (
            <span className="text-gray-600" data-testid={`frozen-remark-${direction.id}`}>
              {data.remark ? data.remark : '—'}
            </span>
          ) : (
            <textarea
              id={`remark-${direction.id}`}
              aria-label={`${label} remark`}
              rows={2}
              value={data.remark ?? ''}
              onChange={(e) => onPatch(direction.id, { remark: e.target.value === '' ? undefined : e.target.value }, false)}
              onBlur={() => onPatch(direction.id, {}, true)}
              className="w-full max-w-xl border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
            />
          )}
        </div>
      )}

      {!isReadOnly && !data.reportUnit && templateReferencesReportUnit(template) && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
          This template's formulas use REPORT_TO_N, but no reporting unit is set for {label} yet — those columns will
          show "awaiting input" until one is chosen above.
        </div>
      )}

      {columnUnitMismatches.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1">
          {columnUnitMismatches.map((m, i) => (
            <p key={i} className="text-sm text-amber-800">{m.message}</p>
          ))}
        </div>
      )}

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

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <RecordingGrid
          // The page's own grid key (see RecordEntryPage), plus the direction
          // id — two panels must never share a TREB instance — and resetKey.
          key={`${recordId}_${template.version}_${recordStatus}_${standardOptions.length}_${conversionRules.length}_${direction.id}_${resetKey}`}
          ref={gridRef}
          template={template}
          rows={data.rows}
          isReadOnly={isReadOnly}
          onRowsChange={handleRowsChange}
          standardOptions={isReadOnly ? [] : standardOptions}
          standardLabels={isReadOnly ? standardSnapshotLabels : undefined}
          columnUnits={columnUnits}
          conversionRules={conversionRules}
          conversionSnapshots={data.conversionSnapshots}
          onCellSelect={setSelectedCell}
          className="min-h-[400px] h-[500px] w-full"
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
          isConversionEnabled={(columnLabel) => conversionEnabledColumns.has(columnLabel)}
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

      {/* Phase 62: the template's summary-field warnings — draft and committed alike; never block. */}
      {showSummaryWarnings && liveRecalc.summaryWarnings.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5" data-testid="summary-warnings">
          {liveRecalc.summaryWarnings.map((text, index) => (
            <p key={index} className="text-xs text-amber-800">
              <span className="font-semibold">{label}:</span> {text}
            </p>
          ))}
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

      {!isReadOnly && (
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
      )}
    </div>
  );
});
