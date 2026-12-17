/**
 * RecordEntryPage.tsx
 *
 * Tasks 6 + 7: the calibration recording surface. Reached from a Job's
 * Items tab. On load, resolves what the technician should see next
 * (`calibrationRecordService.resolveRecordForItem`, domain model §4):
 *   - no record for this item  -> create a Draft and open it for editing
 *   - a Draft exists           -> reopen it for editing
 *   - committed-or-later       -> open READ-ONLY, with an explicit
 *     "Create Revision" action (never silently editable)
 *
 * Lifecycle actions (Commit / Review / Approve / Create Revision) are
 * gated on the records.commit / records.review / records.approve /
 * records.revise permissions (see roleService.ts) and always show which
 * state the record is currently in.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePermission } from '../hooks/usePermission';
import { jobService } from '../services/jobService';
import {
  calibrationRecordService,
  RecordNotCommittableError,
  ContextChoiceRequiredError,
  trimDraftRows,
  reviewBlockedReason,
  approveBlockedReason,
  unresolvedTextReason,
  buildContextSnapshot,
  resolveStaffName,
} from '../services/calibrationRecordService';
import { getCompanyInfo } from '../services/companyInfoService';
import { draftFingerprint } from '../services/excelRecorder/draftFingerprint';
import { findUnresolvedMarkers, unresolvedMarker } from '../services/reportBlockText';
import { recorderTemplateService } from '../services/recorderTemplateService';
import { isEnvironmentComplete, keepRequiredRounds, requiredRoundIndexes } from '../services/recordEnvironment';
import { findRecoverableDraft } from '../modules/recorder/hooks/useDraftAutosave';
import { useDraftAutosave, mergeSaveState } from '../modules/recorder/hooks/useDraftAutosave';
import { useLiveRecalculation } from '../modules/recorder/hooks/useLiveRecalculation';
import { RecordingGrid, type RecordingGridHandle, type SelectedTraceableCell } from '../modules/recorder/components/RecordingGrid';
import { CalculationTraceModal } from '../modules/recorder/components/CalculationTraceModal';
import {
  traceRecord,
  standardIdentityFromEquipment,
  standardIdentityFromSnapshot,
} from '../services/recordCalculationTrace';
import type { ComputedTraceNode, TraceStandardIdentity } from '../modules/recorder/formula';
import { EnvironmentBlock } from '../modules/recorder/components/EnvironmentBlock';
import { DraftRecoveryBanner } from '../modules/recorder/components/DraftRecoveryBanner';
import { RecordInputsBlock } from '../modules/recorder/components/RecordInputsBlock';
import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
import { CreateRevisionDialog } from '../modules/recorder/components/CreateRevisionDialog';
import { VoidRecordModal } from '../modules/recorder/components/VoidRecordModal';
import { ExcelImportModal } from '../modules/recorder/components/ExcelImportModal';
import { ExcelImportList } from '../modules/recorder/components/ExcelImportList';
import { clearLocalDraftBackup } from '../services/draftRecovery';
import { TemplateBasedRecordPdfGenerator } from '../components/TemplateBasedRecordPdfGenerator';
import {
  checkEquipmentWarnings,
  filterStandardOptionsByCategory,
  findMissingConstantErrors,
  findMissingRecordStandardConstants,
  loadStandardOptions,
  optionsToStandardsById,
  withoutRetiredOptions,
  type StandardOption,
} from '../services/referenceStandardOptions';
import { loadEquipmentConstants } from '../services/standardResolutionService';
import type { EquipmentConstantValues } from '../services/referenceStandardVariables';
import { equipmentControlService } from '../services/equipmentControlService';
import {
  templateReferencesReportUnit,
  templateUsesReportUnit,
  findColumnUnitReportUnitMismatches,
  findConversionFailures,
  findSelectableUnitColumns,
  isValidColumnUnitChoice,
  type StandardLabelMap,
} from '../services/recordingGridDocument';
import { FORCE_UNITS } from '../services/forceUnits';
import { unitConversionRuleService } from '../services/unitConversionRuleService';
import { formatColumnValueForDisplay } from '../services/recordingGridDocument';
import {
  declaredRecordStandards,
  environmentToEnvMap,
  recordStandardEnvFromKey,
  recordStandardEnvFromSnapshots,
  recordStandardEnvKey,
  tickedCheckboxKey,
  enabledDirections,
  recordNumberInputsKey,
  withRecordNumberInputs,
  type RecordStandardEnv,
} from '../services/recordEnvironment';
import { recordCheckboxIds, directionIds, recordNumberInputIds } from '../services/recorderTemplateValidation';
import {
  DirectionPanel,
  type DirectionPanelHandle,
  type DirectionPatch,
} from '../modules/recorder/components/DirectionPanel';
import type { StandardWarning } from '../services/referenceStandardVariables';
import type { ContextChoices, ContextDifference } from '../services/commitContextDiff';
import { CommitContextChoiceModal } from '../components/CommitContextChoiceModal';
import type { CalibrationRecord, ConversionRule, DigitalSignature, Equipment, EquipmentRecord, ExcelExportInfo, ExcelImportInfo, ForceUnit, RecordDirectionData, RecorderTemplate, RoundEnvironment } from '../types';

/** Does this template have a `standard` column at all? Most don't — skip the Firestore reads when it doesn't. */
function templateUsesStandards(template: RecorderTemplate): boolean {
  return template.sections.some((s) => s.columns.some((c) => c.type === 'standard'));
}

/**
 * Phase 23 Task 3: a `permission-denied` here is never a generic failure —
 * `firestore.rules`' review/approve clauses only refuse for one of three
 * specific reasons (missing role permission, separation of duties, or the
 * deployed ruleset not matching what this app expects). The UI is supposed
 * to have already screened out the first two (see reviewBlockedReason /
 * approveBlockedReason below) before offering the button at all, so seeing
 * this means either that screening missed something or the THIRD
 * possibility — undeployed/mismatched rules — is real. Name all three
 * rather than printing the raw FirebaseError, which says none of this.
 */
function explainRecordActionError(error: unknown, action: 'review' | 'approve'): string[] {
  const code = (error as { code?: string } | null)?.code;
  if (code === 'permission-denied') {
    return [
      `Firestore refused to ${action} this record. This UI should have already prevented that — since it didn't, the cause is one of:`,
      '- Your account role no longer has the matching permission.',
      `- Separation of duties: you may be the person who performed the previous step on this record.`,
      '- The deployed Firestore security rules do not match this app’s (unconfirmed for this project — check with whoever last ran `firebase deploy --only firestore:rules`).',
    ];
  }
  return [error instanceof Error ? error.message : `Failed to ${action} record.`];
}

const STATUS_LABEL: Record<CalibrationRecord['status'], string> = {
  draft: 'Draft',
  committed: 'Committed',
  reviewed: 'Reviewed',
  approved: 'Approved',
  superseded: 'Superseded',
  voided: 'Voided',
};

const STATUS_BADGE_CLASS: Record<CalibrationRecord['status'], string> = {
  draft: 'bg-gray-100 text-gray-700 border-gray-300',
  committed: 'bg-blue-100 text-blue-700 border-blue-300',
  reviewed: 'bg-purple-100 text-purple-700 border-purple-300',
  approved: 'bg-green-100 text-green-700 border-green-300',
  superseded: 'bg-amber-100 text-amber-700 border-amber-300',
  voided: 'bg-red-100 text-red-700 border-red-300',
};

/** Phase 49F2: a direction with nothing in the map yet — one shared object, so a panel's `rows` keeps its identity. */
const EMPTY_DIRECTION: RecordDirectionData = { rows: [] };

/**
 * Phase 50D2: one frozen certificate sentence, its block id in small grey
 * before it and every `[unresolved: …]` marker bold red — never grey (ADR-017
 * D7). Markers are found with reportBlockText's own helpers, so this screen
 * recognises exactly what the Approve gate does. TestDataRecordPreview has
 * the same lines (copied, as that file copies this page's grid).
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

/** Phase 50D2: a reportText map in the template's text-block order, then any other stored block. */
function orderedReportText(template: RecorderTemplate, reportText: Record<string, string>): Array<[string, string]> {
  const templateOrder = (template.reportBlocks ?? [])
    .filter((block) => block.kind === 'text' && block.id in reportText)
    .map((block) => block.id);
  const others = Object.keys(reportText).filter((id) => !templateOrder.includes(id));
  return [...templateOrder, ...others].map((id) => [id, reportText[id]]);
}

interface LoadedState {
  record: CalibrationRecord;
  template: RecorderTemplate;
  item: Equipment;
  jobTitle: string;
}

export default function RecordEntryPage() {
  const { jobId, itemId } = useParams<{ jobId: string; itemId: string }>();
  const { currentUser, isAdmin } = useAuth();
  // App fixes 2 and 7 (2026-12-16): ?record=<id> opens that one record of the item
  // (a Superseded or Voided one too) to view and print. It never creates a Draft.
  const [searchParams, setSearchParams] = useSearchParams();
  const pinnedRecordId = searchParams.get('record');

  const canCommit = usePermission('records.commit').hasPermission;
  const canReview = usePermission('records.review').hasPermission;
  const canApprove = usePermission('records.approve').hasPermission;
  const canRevise = usePermission('records.revise').hasPermission;

  const [state, setState] = useState<LoadedState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // App fix 8: the Draft / Job differences awaiting a choice at Commit.
  const [contextDifferences, setContextDifferences] = useState<ContextDifference[] | null>(null);
  // Phase 95B: true while Export Excel saves, builds and hands out the file.
  const [isExporting, setIsExporting] = useState(false);
  // Phase 95D2: the Import Excel overlay. `importHold` keeps autosave off from
  // opening it until the reload after a save has put the imported Draft on
  // screen (Cancel releases it at once); `importReloadKey` remounts the grid,
  // the direction panels and the environment box with the reloaded content;
  // `importReload` hands the reloaded record to the effect that runs after
  // that remount.
  const [showImport, setShowImport] = useState(false);
  const [importHold, setImportHold] = useState(false);
  const [importReloadKey, setImportReloadKey] = useState(0);
  const [importReload, setImportReload] = useState<{ record: CalibrationRecord; fileName: string } | null>(null);
  const [importNotice, setImportNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [showApprove, setShowApprove] = useState(false);
  const [showRevise, setShowRevise] = useState(false);
  // ADR-016 Task 3: admin-only void, gated the same way `isAdmin` already
  // gates other admin actions in this codebase (route-level AdminRoute for
  // whole pages, `isAdmin` directly for an in-page action like this one).
  const [showVoid, setShowVoid] = useState(false);
  const [voidNotice, setVoidNotice] = useState<string | null>(null);
  const [recoverable, setRecoverable] = useState<ReturnType<typeof findRecoverableDraft>>(null);
  // Phase 22 Task 3: set when opening this draft trimmed trailing blank
  // rows — never for a committed-or-later record (ADR-005). `undone`
  // tracks whether the technician already put the rows back, so the
  // notice can say so instead of just disappearing.
  const [trimNotice, setTrimNotice] = useState<{ removedCount: number; originalRowCount: number } | null>(null);
  const [trimUndone, setTrimUndone] = useState(false);

  const gridRef = useRef<RecordingGridHandle>(null);
  const [rows, setRows] = useState<CalibrationRecord['rows']>([]);
  const [environment, setEnvironment] = useState<RoundEnvironment[]>([]);
  // Phase 49F2: a template WITH directions keeps its rows per direction. The
  // page owns the whole map (updateDraftRecord replaces it whole), each
  // DirectionPanel reports changes through handleDirectionPatch, and the ref
  // mirrors the latest map so two changes in one tick never overwrite each
  // other. Empty, and unused, for a template without directions.
  const [directions, setDirections] = useState<Record<string, RecordDirectionData>>({});
  const directionsRef = useRef<Record<string, RecordDirectionData>>({});
  directionsRef.current = directions;
  const directionPanelRefs = useRef(new Map<string, DirectionPanelHandle>());
  // Bumped when Restore replaces the direction rows, so each panel's grid remounts with them.
  const [directionsResetKey, setDirectionsResetKey] = useState(0);

  // ADR-014 Phase 13 Task 3: the SAME `StandardOption[]` feeds the grid's
  // native picker, the evaluator's STD_* map, and the selection-time
  // warnings — loaded once per record session, never per keystroke.
  // DRAFT ONLY. A committed record's `standard` cells are labelled from its
  // own frozen `standardSnapshots` instead (built below), never from this.
  const [standardOptions, setStandardOptions] = useState<StandardOption[]>([]);
  // RecordingGrid seeds its picker/labels only at mount (file header
  // contract). Options load asynchronously, so the grid must not mount
  // before they've resolved — otherwise it would mount with an empty
  // picker and never pick up options that arrive afterward.
  const [standardOptionsLoaded, setStandardOptionsLoaded] = useState(false);

  // ADR-015 D2: the shared conversion-rule library, loaded once per record
  // session — same "load once, never per keystroke" contract as
  // standardOptions above. Needed for BOTH draft (live editing) and
  // read-only (viewing) grids, unlike standardOptions: a committed record's
  // display-time conversion still reads the LIVE rule library here (Task 5's
  // commit-time snapshot, which would freeze this for a committed record, is
  // separate work not yet wired in).
  const [conversionRules, setConversionRules] = useState<ConversionRule[]>([]);
  const [conversionRulesLoaded, setConversionRulesLoaded] = useState(false);

  // Phase 49H: the Equipment Control items a DRAFT may pick as its temperature
  // instrument (category TMP only), loaded once per record session.
  const [temperatureInstruments, setTemperatureInstruments] = useState<EquipmentRecord[]>([]);
  const [temperatureInstrumentsError, setTemperatureInstrumentsError] = useState<string | null>(null);
  // Phase 67A: every Equipment Control item, for the template's per-record
  // standard pickers (each filters by its own categories). Draft only.
  const [recordStandardEquipment, setRecordStandardEquipment] = useState<EquipmentRecord[]>([]);
  const [recordStandardEquipmentError, setRecordStandardEquipmentError] = useState<string | null>(null);
  // Phase 67B: the picked devices' live constants, per declared id, read with
  // loadEquipmentConstants when the record opens and on each pick change.
  // Draft only — a committed record reads its frozen snapshots instead.
  const [recordStandardConstants, setRecordStandardConstants] = useState<
    Record<string, { equipmentId: string; constants: EquipmentConstantValues }>
  >({});

  // Phase 95D2: returns the record it put on screen, or null when it did not
  // load (a failure is caught here and shown as `loadError`; it never throws).
  const loadRecord = useCallback(async (): Promise<CalibrationRecord | null> => {
    if (!jobId || !itemId || !currentUser) return null;
    try {
      const job = await jobService.getJobById(jobId);
      const item = job.equipment.find((e) => e.id === itemId);
      if (!item) throw new Error('This item could not be found on the job.');

      let record: CalibrationRecord;
      const resolution = pinnedRecordId
        ? null
        : await calibrationRecordService.resolveRecordForItem(jobId, itemId);
      if (pinnedRecordId) {
        const pinned = await calibrationRecordService.getRecordById(pinnedRecordId);
        if (!pinned || pinned.jobId !== jobId || pinned.itemId !== itemId) {
          throw new Error('This record was not found for this item.');
        }
        record = pinned;
      } else if (!resolution || resolution.action === 'create') {
        const newId = await calibrationRecordService.createDraftRecord(jobId, itemId, currentUser.uid);
        const created = await calibrationRecordService.getRecordById(newId);
        if (!created) throw new Error('Draft was created but could not be reloaded.');
        record = created;
      } else {
        record = resolution.record;
      }

      const version = await recorderTemplateService.getVersion(record.templateId, record.templateVersion);
      if (!version) throw new Error('The recorder template version pinned to this record no longer exists.');

      // Phase 22 Task 3: trim trailing wholly-empty rows on opening a DRAFT.
      // `trimDraftRows` itself enforces ADR-005 (a no-op for anything other
      // than 'draft') — this call site does not re-check status, so the
      // rule lives in exactly one place. Reassigns the local `record`
      // BEFORE anything downstream reads `record.rows` (state, `rows`,
      // `findRecoverableDraft`), so the rest of this load sees one
      // consistent version of the truth rather than comparing a trimmed
      // and an untrimmed copy against each other.
      setTrimNotice(null);
      setTrimUndone(false);
      const originalRowCount = record.rows.length;
      const { rows: trimmedRows, removedCount } = trimDraftRows(record.status, version.snapshot, record.rows);
      if (removedCount > 0) {
        await calibrationRecordService.updateDraftRecord(record.id, { rows: trimmedRows });
        record = { ...record, rows: trimmedRows };
        setTrimNotice({ removedCount, originalRowCount });
      }

      // Phase 49E: a draft must never hold a temperature for a round whose
      // box is not ticked (commitRecord refuses it and says "Reopen the
      // record"). Unticking already drops such rounds, so this only cleans up
      // after an interrupted save — same one-shot, on-load shape as the trim
      // above, never an effect over derived state.
      if (record.status === 'draft') {
        const keptEnvironment = keepRequiredRounds(
          record.environment,
          requiredRoundIndexes(version.snapshot, record.recordInputs),
        );
        if (keptEnvironment.length !== record.environment.length) {
          await calibrationRecordService.updateDraftRecord(record.id, { environment: keptEnvironment });
          record = { ...record, environment: keptEnvironment };
        }
      }

      const templateHasDirections = (version.snapshot.directions ?? []).length > 0;
      setState({ record, template: version.snapshot, item, jobTitle: job.title });
      setRows(record.rows);
      setEnvironment(record.environment);
      setDirections(record.directions ?? {});
      setRecoverable(
        record.status === 'draft'
          ? findRecoverableDraft(
              record.id,
              record.rows,
              record.environment,
              undefined,
              templateHasDirections ? (record.directions ?? {}) : undefined,
            )
          : null,
      );

      // Only a DRAFT needs live options — a committed record shows its
      // snapshot labels instead (never re-fetched), and only when the
      // template actually has a `standard` column (most don't).
      if (record.status === 'draft' && templateUsesStandards(version.snapshot)) {
        // Phase 61A: only the pinned version's standard categories (none = all).
        // App fix 26: a Retired standard is not offered (one a row already holds stays, marked; commit refuses it).
        const held = JSON.stringify([record.rows ?? [], record.directions ?? {}]);
        const options = filterStandardOptionsByCategory(await loadStandardOptions(), version.snapshot.standardCategories);
        setStandardOptions(withoutRetiredOptions(options, new Set(options.filter((o) => held.includes(`"${o.key}"`)).map((o) => o.key))));
      } else {
        setStandardOptions([]);
      }
      setStandardOptionsLoaded(true);

      // Phase 49H: a failed read leaves the list empty and says so; it never
      // stops the record from opening (commit still refuses a missing pick).
      setTemperatureInstrumentsError(null);
      if (record.status === 'draft' && version.snapshot.roundCount > 0) {
        try {
          const all = await equipmentControlService.getAllEquipment();
          setTemperatureInstruments(
            all.filter((eq) => eq.category === 'TMP').sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
          );
        } catch (error) {
          setTemperatureInstruments([]);
          setTemperatureInstrumentsError(
            error instanceof Error ? error.message : 'Failed to load the temperature instruments.',
          );
        }
      } else {
        setTemperatureInstruments([]);
      }

      // Phase 67A: the per-record standards' devices, read once for all of
      // them — only when the pinned version declares any, so a Force or
      // Displacement record makes no extra read. A failed read leaves the
      // lists empty and says so; commit still refuses a missing pick.
      setRecordStandardEquipmentError(null);
      if (record.status === 'draft' && (version.snapshot.recordStandards ?? []).length > 0) {
        try {
          const all = await equipmentControlService.getAllEquipment();
          setRecordStandardEquipment([...all].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
        } catch (error) {
          setRecordStandardEquipment([]);
          setRecordStandardEquipmentError(error instanceof Error ? error.message : 'Failed to load the equipment list.');
        }
      } else {
        setRecordStandardEquipment([]);
      }

      setConversionRules(await unitConversionRuleService.getAll());
      setConversionRulesLoaded(true);
      return record;
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to load this record.');
      return null;
    }
  }, [jobId, itemId, currentUser, pinnedRecordId]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  const isReadOnly = state ? state.record.status !== 'draft' : true;

  // Rebuilt only when the loaded options actually change (record load /
  // reload), not on every render — recalculation and its grid write-backs
  // run on every keystroke, so a fresh object here every render would defeat
  // useLiveRecalculation's own memoization for no reason.
  const standardsById = React.useMemo(() => optionsToStandardsById(standardOptions), [standardOptions]);

  // Phase 15 Task 2: warn only, never convert — see findColumnUnitReportUnitMismatches.
  const columnUnitMismatches = React.useMemo(
    () => (state ? findColumnUnitReportUnitMismatches(state.template, state.record.reportUnit, state.record.columnUnits ?? {}) : []),
    [state?.template, state?.record.reportUnit, state?.record.columnUnits],
  );

  // Phase 15 Task 1 (superseded): which columns need a unit picker at all.
  const selectableUnitColumns = React.useMemo(
    () => (state ? findSelectableUnitColumns(state.template) : []),
    [state?.template],
  );

  // Phase 63A: the Reporting unit box only for a template that reads it.
  const usesReportUnit = React.useMemo(
    () => (state ? templateUsesReportUnit(state.template) : false),
    [state?.template],
  );

  // Phase 49B (owner decision D1): UUC_RES / UUC_TO_N come from the item's
  // resolution and unit on the Job. A DRAFT reads the Job item loaded with
  // this page, so a correction made on the Job is used the next time the
  // record is opened. Anything past draft reads the values commitRecord froze
  // into its contextSnapshot, never the live Job — the same live-vs-frozen
  // split the reference standards use. Plain strings, so useLiveRecalculation's
  // `recalc` is not rebuilt every render.
  const uucSource = state
    ? (state.record.status === 'draft' ? state.item : state.record.contextSnapshot.item)
    : null;
  const uucResolution = uucSource?.resolution;
  const uucUnit = uucSource?.unit;

  // Phase 49D: REC_* from the record's own inputs. Passed to the hook as a
  // string ('INSP1,REV'), which changes only when a box is ticked or
  // unticked — never a fresh object per render (the freeze class).
  const recordCheckboxIdList = React.useMemo(
    () => (state ? recordCheckboxIds(state.template) : []),
    [state?.template],
  );
  const tickedRecordInputs = tickedCheckboxKey(recordCheckboxIdList, state?.record.recordInputs);
  // Phase 88A: the number record inputs (REC_<id>), as one string for the
  // hook ('' when the template has none, so it behaves exactly as before).
  const recordNumberIdList = React.useMemo(
    () => (state ? recordNumberInputIds(state.template) : []),
    [state?.template],
  );
  const recordNumberKey = recordNumberInputsKey(recordNumberIdList, state?.record.recordInputs);

  // Phase 49E: the rounds this record must fill. Computed once per render as
  // a string ('1,2,5') and memoised on it, so the array keeps its identity
  // until a tick actually changes it. The same string is EnvironmentBlock's
  // remount key, so its drafts re-seed when rounds open or close.
  const requiredRoundsKey = state ? requiredRoundIndexes(state.template, state.record.recordInputs).join(',') : '';
  const requiredRounds = React.useMemo(
    () => (requiredRoundsKey ? requiredRoundsKey.split(',').map(Number) : []),
    [requiredRoundsKey],
  );

  // Phase 49F2: does the pinned template have directions? All the new UI is
  // behind this; without directions the page is exactly as before. The ids
  // go to each DirectionPanel's hook as one string ('T,C'), never an array.
  const hasDirections = (state?.template.directions ?? []).length > 0;
  const directionIdsKey = state ? directionIds(state.template).join(',') : '';

  // Phase 67B: which device each declared per-record standard has picked, as
  // one string ('SW=CAL-ELC-001'), '' when the template declares none.
  const recordStandardPickKey = state
    ? (state.template.recordStandards ?? [])
        .map((entry) => `${entry.id}=${state.record.recordStandardIds?.[entry.id] ?? ''}`)
        .join(',')
    : '';
  const recordIsDraft = state?.record.status === 'draft';
  useEffect(() => {
    if (!recordIsDraft || !recordStandardPickKey) {
      setRecordStandardConstants((current) => (Object.keys(current).length === 0 ? current : {}));
      return;
    }
    let cancelled = false;
    const picks = recordStandardPickKey
      .split(',')
      .map((pair) => pair.split('='))
      .filter(([, equipmentId]) => !!equipmentId);
    // A failed read gives {} (never throws), so a missing constant shows red, never 0.
    void Promise.all(
      picks.map(async ([id, equipmentId]) => [id, { equipmentId, constants: await loadEquipmentConstants(equipmentId) }] as const),
    ).then((loaded) => {
      if (!cancelled) setRecordStandardConstants(Object.fromEntries(loaded));
    });
    return () => { cancelled = true; };
  }, [recordIsDraft, recordStandardPickKey]);

  // Phase 67B: RSTD_<ID>_K<n> for the grid, the panels and View calculation —
  // the frozen snapshots once committed, the live constants while drafting.
  // A pick is passed only once its constants are loaded (awaiting-input until
  // then). '' for a template declaring none, so its map is exactly as before.
  const recordStandardsKey = React.useMemo(() => {
    if (!state) return '';
    if (state.record.status !== 'draft') {
      return recordStandardEnvKey(recordStandardEnvFromSnapshots(state.template, state.record.recordStandardSnapshots));
    }
    const declared = declaredRecordStandards(state.template);
    if (!declared) return '';
    const picks: NonNullable<RecordStandardEnv['picks']> = {};
    for (const { id } of declared) {
      const pickedId = state.record.recordStandardIds?.[id];
      const loaded = recordStandardConstants[id];
      if (pickedId && loaded?.equipmentId === pickedId) picks[id] = loaded;
    }
    return recordStandardEnvKey({ declared, picks });
  }, [state, recordStandardConstants]);

  const liveRecalc = useLiveRecalculation(
    state?.template ?? ({} as RecorderTemplate),
    rows,
    environment,
    gridRef,
    standardsById,
    state?.record.reportUnit,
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

  // ADR-015 D6: cells where conversion was needed but could not be applied,
  // recomputed from this SAME recalculation's `rowResults` on every render —
  // display-side, like RecordingGrid's own conversion rendering, never fed
  // back into recalculation (useLiveRecalculation itself stays free of
  // conversion — see that file's header comment and
  // `columnConversionIsolation.test.ts`).
  const conversionFailures = React.useMemo(
    () => (state ? findConversionFailures(state.template, liveRecalc.rowResults, state.record.columnUnits ?? {}, conversionRules) : []),
    [state?.template, liveRecalc.rowResults, state?.record.columnUnits, conversionRules],
  );

  // ADR-021: rows whose formulas ask their selected equipment for a constant
  // it does not have. Recomputed from `rows` (not from recalculation results)
  // because it depends only on which equipment each row names — the formulas
  // themselves are fixed by the pinned template version. Empty for a
  // committed record, whose `standardOptions` is deliberately not loaded.
  const missingConstantErrors = React.useMemo(
    () => (state ? findMissingConstantErrors(state.template, rows, standardOptions) : []),
    [state?.template, rows, standardOptions],
  );

  // Read-only display source (ADR-014 D6): a committed record's `standard`
  // cells are labelled from its OWN frozen snapshot, never from live options.
  const standardSnapshotLabels: StandardLabelMap = React.useMemo(() => {
    const snapshots = state?.record.standardSnapshots;
    if (!snapshots) return {};
    const labels: StandardLabelMap = {};
    for (const [key, snapshot] of Object.entries(snapshots)) labels[key] = snapshot.displayName;
    return labels;
  }, [state?.record.standardSnapshots]);

  // ── Phase 33: Calculation Trace ("view the working" for a computed cell) ──
  //
  // Reachable from any computed cell in ANY status (Phase 33 Task 3
  // requirement 1): RecordingGrid's `onCellSelect` fires on TREB's own
  // `selection` event, which is navigation, not editing — it now fires
  // whether isReadOnly or not (RecordingGrid.tsx's own change). Nothing here
  // writes anything; `traceRecord` (services/recordCalculationTrace.ts) is a
  // pure function over data already loaded on this page.
  const [selectedCell, setSelectedCell] = useState<SelectedTraceableCell | null>(null);
  const [traceView, setTraceView] = useState<{ title: string; node: ComputedTraceNode } | null>(null);
  const [traceError, setTraceError] = useState<string | null>(null);

  // Identity for `reference-standard` trace nodes (Task 2's TraceStandardIdentity):
  // a DRAFT reads it from the live `standardOptions` (equipment + equation in
  // hand); a committed-or-later record reads it from its OWN frozen
  // `standardSnapshots` (ADR-013 D6 / ADR-014 D6) — never from live options,
  // the same split `standardSnapshotLabels` above already makes.
  const standardIdentityById: Record<string, TraceStandardIdentity> = React.useMemo(() => {
    const identities: Record<string, TraceStandardIdentity> = {};
    if (isReadOnly) {
      const snapshots = state?.record.standardSnapshots ?? {};
      for (const [key, snapshot] of Object.entries(snapshots)) identities[key] = standardIdentityFromSnapshot(snapshot);
    } else {
      for (const option of standardOptions) identities[option.key] = standardIdentityFromEquipment(option.equipment, option.equation);
    }
    return identities;
  }, [isReadOnly, state?.record.standardSnapshots, standardOptions]);

  // Human column/summary-field names, and which formula columns have
  // display-time conversion enabled (Task 4's warning below) — both read
  // straight off the template, recomputed only when the template changes.
  const { traceNames, conversionEnabledColumns } = React.useMemo(() => {
    const names: Record<string, string> = {};
    const enabled = new Set<string>();
    if (state) {
      for (const section of state.template.sections) {
        for (const column of section.columns) {
          const key = `${section.id}_${column.id}`;
          names[key] = column.label || column.id;
          if (column.type === 'formula' && column.conversionEnabled) enabled.add(key);
        }
      }
      for (const field of state.template.summaryFields) {
        names[`SUMMARY_${field.id}`] = field.label || field.id;
      }
    }
    return { traceNames: names, conversionEnabledColumns: enabled };
  }, [state?.template]);

  /**
   * Builds the trace for whichever cell is currently selected and opens the
   * modal. Lazy — computed on click, not on every render/keystroke, since
   * nothing needs a live-updating trace while the technician is still
   * typing (Task 2's own perf measurement: ~1.7ms for a realistic record,
   * cheap enough to run on demand but no reason to run on every render).
   */
  const handleViewCalculation = () => {
    if (!state || !selectedCell) return;
    try {
      const trace = traceRecord({
        template: state.template,
        rows: liveRecalc.getLatestRows(),
        env: environmentToEnvMap(
          environment,
          state.record.reportUnit,
          { uucResolution, uucUnit },
          withRecordNumberInputs({ checkboxIds: recordCheckboxIdList, values: state.record.recordInputs }, recordNumberIdList),
          undefined,
          recordStandardEnvFromKey(recordStandardsKey),
        ),
        standardsById,
        standardIdentityById,
        names: traceNames,
        formatDisplay: (label, value) => {
          if (typeof value !== 'number') return null;
          const column = state.template.sections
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

  // Phase 23 Task 4: captured (previously discarded) so an explicit Save
  // Draft control can show real saved state — the owner otherwise has no
  // way to tell whether autosave's debounce has actually landed.
  const autosave = useDraftAutosave({
    recordId: state?.record.id ?? '',
    rows,
    environment,
    // Phase 49F2: only for a template with directions — left out otherwise,
    // so autosave saves and backs up exactly what it did before.
    directions: hasDirections ? directions : undefined,
    // Phase 95D2: off while an import holds it. Turning it off drops a pending
    // save (the hook's cleanup clears its timer) and runs none, local or server.
    enabled: Boolean(state) && !isReadOnly && !importHold,
  });

  /**
   * Phase 95D2: the last step after a saved import, run after the render that
   * remounted the grid, the direction panels and the environment box with the
   * reloaded record (`importReloadKey`). Puts the reloaded rows, environment
   * and directions into every copy the page keeps (state, live-recalc rows,
   * directions ref) — as Restore does — then releases the autosave hold, so
   * the first autosave after an import can only send the imported content.
   */
  useEffect(() => {
    if (!importReload) return;
    const { record: reloaded, fileName } = importReload;
    const reloadedDirections = reloaded.directions ?? {};
    setRows(reloaded.rows);
    setEnvironment(reloaded.environment);
    liveRecalc.handleRowsChange(reloaded.rows);
    liveRecalc.handleEnvironmentChange(reloaded.environment);
    directionsRef.current = reloadedDirections;
    setDirections(reloadedDirections);
    setImportReload(null);
    setShowImport(false);
    setImportHold(false);
    setImportNotice({
      kind: 'ok',
      text: `Imported ${fileName}: the Draft now holds the Excel values. Check the results, then commit as usual.`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [importReload]);
  // A separate, immediate save the technician can trigger by hand — same
  // updateDraftRecord call autosave itself uses (no second write path), just
  // not waiting for the debounce. Tracked separately from `autosave`'s own
  // isSaving/lastSavedAt (that hook owns its own state internally and
  // exposes no way to feed an external save into it), then merged for
  // display below so "Saved" reflects whichever save — automatic or
  // explicit — happened most recently.
  const [manualSave, setManualSave] = useState<{ saving: boolean; savedAt: Date | null; error: string | null }>({
    saving: false,
    savedAt: null,
    error: null,
  });

  // ADR-014 Phase 14 Task 2: changing the reporting unit rebuilds
  // `liveRecalc` with the new REPORT_TO_N (it is a plain input to the hook,
  // re-read on every render) — but a re-render alone does not RE-RUN the
  // recalculation. Force one immediately so a formula that was reading
  // awaiting-input updates the instant a unit is chosen, not on the next
  // unrelated edit.
  useEffect(() => {
    if (!state) return;
    liveRecalc.handleRowsChange(liveRecalc.getLatestRows());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.record.reportUnit]);

  // Phase 49B: same reason as the reporting-unit effect above — new UUC
  // values rebuild `liveRecalc` but do not re-run it. Keyed on the two
  // strings only, so it fires when they change (record load, reload after
  // commit) and never per render.
  useEffect(() => {
    if (!state) return;
    liveRecalc.handleRowsChange(liveRecalc.getLatestRows());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uucResolution, uucUnit]);

  // Phase 49D: same again for REC_* — keyed on the ticked-boxes string.
  // Phase 88A: and on the number inputs' string ('' without any).
  useEffect(() => {
    if (!state) return;
    liveRecalc.handleRowsChange(liveRecalc.getLatestRows());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickedRecordInputs, recordNumberKey]);

  // Phase 67B: same again for RSTD_* — a pick or its constants arriving.
  useEffect(() => {
    if (!state) return;
    liveRecalc.handleRowsChange(liveRecalc.getLatestRows());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordStandardsKey]);

  /**
   * Phase 23 Task 4: an explicit Save Draft the technician can click —
   * autosave already exists (`useDraftAutosave`), but there was previously
   * no way for the owner to tell whether it had actually run. Persists
   * through the SAME `updateDraftRecord` autosave uses (no second write
   * path) — `liveRecalc.getLatestRows()` is the same "what to persist"
   * source `handleCommit` already uses, not the raw `rows` state (which can
   * lag the grid's own latest edit by one render). Draft only — the button
   * itself is additionally gated on `record.status === 'draft'` in the JSX,
   * this is a second guard belonging to the write itself.
   */
  const handleSaveDraft = async () => {
    if (!state || state.record.status !== 'draft') return;
    setManualSave((s) => ({ ...s, saving: true, error: null }));
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, {
        rows: liveRecalc.getLatestRows(),
        environment,
        recordInputs: state.record.recordInputs ?? {},
        ...(hasDirections ? { directions: latestDirections() } : {}),
        ...(state.record.environmentInstrumentId !== undefined
          ? { environmentInstrumentId: state.record.environmentInstrumentId }
          : {}),
        ...(state.record.recordStandardIds !== undefined ? { recordStandardIds: state.record.recordStandardIds } : {}),
      });
      setManualSave({ saving: false, savedAt: new Date(), error: null });
    } catch (error) {
      setManualSave((s) => ({
        ...s,
        saving: false,
        error: error instanceof Error ? error.message : 'Failed to save draft.',
      }));
    }
  };

  /**
   * Persists the reporting unit via the SAME `updateDraftRecord` path
   * environment/rows already use (no second write path) — FORCE_UNITS only,
   * never defaulted. Optimistic local update first so the picker and any
   * dependent display feel immediate; `updateDraftRecord` is already
   * status-gated (draft only) server-side, so this can't reach a committed
   * record even if called incorrectly.
   *
   * KNOWN GAP, not fixed here: `updateDraftRecord` only writes a field when
   * the caller's value is `!== undefined` — passing `undefined` to clear a
   * PREVIOUSLY SET unit back to "unset" is silently a no-op server-side, so
   * a reload would show the old value again. Picking a real unit always
   * persists correctly; only "un-picking" one already saved does not.
   */
  const handleReportUnitChange = async (raw: string) => {
    if (!state) return;
    const unit = (raw || undefined) as ForceUnit | undefined;
    setState({ ...state, record: { ...state.record, reportUnit: unit } });
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, { reportUnit: unit });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to update the reporting unit.']);
    }
  };

  /**
   * Phase 49D: a record input. Updated locally first, then persisted through
   * the SAME `updateDraftRecord` path as the reporting unit. A checkbox saves
   * on each tick; a text field updates locally per keystroke (`persist`
   * false) and saves on blur, so typing a note is not one transaction per key.
   */
  const handleEnvironmentChange = (nextEnvironment: RoundEnvironment[]) => {
    setEnvironment(nextEnvironment);
    liveRecalc.handleEnvironmentChange(nextEnvironment);
    // Phase 49F2: every shown direction recalculates with the new environment too.
    for (const panel of directionPanelRefs.current.values()) panel.handleEnvironmentChange(nextEnvironment);
  };

  /**
   * Phase 49F2: the page's `directions` map with each shown panel's latest
   * grid rows merged in — what Save Draft, Commit and a tick change send, the
   * same way they send `liveRecalc.getLatestRows()` for the page's own grid.
   * A panel that is not shown (its box unticked) keeps the rows already in
   * the map.
   */
  const latestDirections = (base: Record<string, RecordDirectionData> = directionsRef.current) => {
    let next = base;
    for (const [id, panel] of directionPanelRefs.current) {
      next = { ...next, [id]: { ...(next[id] ?? { rows: [] }), rows: panel.getLatestRows() } };
    }
    return next;
  };

  /**
   * Phase 49F2: one direction changed (rows, reporting unit or an override).
   * Merged locally into the map; a field patched to `undefined` is removed, so
   * a cleared override falls back to the Job value. `persist`: save the whole
   * map now, through the same updateDraftRecord as the reporting unit (rows
   * are left to autosave, as for the page's own grid).
   */
  const handleDirectionPatch = async (directionId: string, patch: DirectionPatch, persist: boolean) => {
    if (!state || state.record.status !== 'draft') return;
    const merged: RecordDirectionData = { ...(directionsRef.current[directionId] ?? { rows: [] }), ...patch };
    for (const key of Object.keys(merged) as Array<keyof RecordDirectionData>) {
      if (merged[key] === undefined) delete merged[key];
    }
    const next = { ...directionsRef.current, [directionId]: merged };
    directionsRef.current = next;
    setDirections(next);
    if (!persist) return;
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, { directions: latestDirections(next) });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to save the direction settings.']);
    }
  };

  /**
   * Phase 49E: when a tick change makes a round not required, its temperature
   * is dropped through `handleEnvironmentChange` (the same path typing uses)
   * and saved in the SAME `updateDraftRecord` call as the ticks, so the draft
   * never holds the box unticked with the round's value still in it.
   */
  const handleRecordInputChange = async (fieldId: string, value: boolean | string, persist: boolean) => {
    if (!state || state.record.status !== 'draft') return;
    const nextInputs = { ...(state.record.recordInputs ?? {}), [fieldId]: value };
    setState({ ...state, record: { ...state.record, recordInputs: nextInputs } });
    const keptEnvironment = keepRequiredRounds(environment, requiredRoundIndexes(state.template, nextInputs));
    const droppedRounds = keptEnvironment.length !== environment.length;
    if (droppedRounds) handleEnvironmentChange(keptEnvironment);
    // Phase 49F2: ticking or unticking a direction's box shows or hides its
    // panel. Its rows stay in the map (F4): a panel about to be hidden hands
    // over its latest rows first, and the map is saved with the ticks.
    const isDirectionBox = (state.template.directions ?? []).some((direction) => direction.enabledBy === fieldId);
    const nextDirections = isDirectionBox ? latestDirections() : undefined;
    if (nextDirections) {
      directionsRef.current = nextDirections;
      setDirections(nextDirections);
    }
    if (!persist) return;
    try {
      await calibrationRecordService.updateDraftRecord(
        state.record.id,
        {
          ...(droppedRounds ? { recordInputs: nextInputs, environment: keptEnvironment } : { recordInputs: nextInputs }),
          ...(nextDirections ? { directions: nextDirections } : {}),
        },
      );
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to save the record inputs.']);
    }
  };

  /**
   * Phase 49H: the record's temperature instrument. Updated locally, then
   * saved at once through the same updateDraftRecord path as the reporting
   * unit. The empty option clears the pick (stored as "", read back as absent).
   */
  const handleEnvironmentInstrumentChange = async (raw: string) => {
    if (!state || state.record.status !== 'draft') return;
    // Kept as "" (not undefined) when cleared, so Save Draft and Commit send the clear too.
    setState({ ...state, record: { ...state.record, environmentInstrumentId: raw } });
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, { environmentInstrumentId: raw });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to save the temperature instrument.']);
    }
  };

  /**
   * Phase 67A: one per-record standard's pick (e.g. the stopwatch), saved at
   * once like the temperature instrument. The whole map is sent; the empty
   * option clears this one pick ("").
   */
  const handleRecordStandardChange = async (standardId: string, raw: string) => {
    if (!state || state.record.status !== 'draft') return;
    const recordStandardIds = { ...(state.record.recordStandardIds ?? {}), [standardId]: raw };
    setState({ ...state, record: { ...state.record, recordStandardIds } });
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, { recordStandardIds });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to save the standard.']);
    }
  };

  const handleRecordInputsBlur = async () => {
    if (!state || state.record.status !== 'draft') return;
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, {
        recordInputs: state.record.recordInputs ?? {},
      });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to save the record inputs.']);
    }
  };

  /**
   * Phase 15 Task 1 (superseded): a 'selectable' column's per-record chosen
   * unit. Same write path as `handleReportUnitChange` above — no second
   * write path — and the same optimistic-update-then-persist shape. Only
   * ever writes a value that is actually in the column's `unitChoices`
   * (`isValidColumnUnitChoice`), the same "no free text" rule the `standard`
   * column enforces — the <select> this feeds can't emit anything else
   * either, so this check is belt-and-suspenders, not the only guard.
   */
  const handleColumnUnitChange = async (columnKey: string, unitChoices: string[] | undefined, raw: string) => {
    if (!state) return;
    if (raw && !isValidColumnUnitChoice({ unitMode: 'selectable', unitChoices }, raw)) return;
    const nextColumnUnits = { ...(state.record.columnUnits ?? {}) };
    if (raw) nextColumnUnits[columnKey] = raw;
    else delete nextColumnUnits[columnKey];
    setState({ ...state, record: { ...state.record, columnUnits: nextColumnUnits } });
    // Phase 23 Task 1: update the mounted grid in place — no remount, no
    // touched input cell (ADR-015 D1). `columnUnits` is deliberately no
    // longer in RecordingGrid's `key` below; this imperative call is now
    // the only way the grid learns about a unit change. `liveRecalc.rowResults`
    // is the SAME raw-value source `updateComputedValues` already uses, so
    // conversion is recomputed from real raw values, never re-read from the
    // (already-converted) grid.
    gridRef.current?.updateHeaders(nextColumnUnits, liveRecalc.rowResults);
    // Phase 49F2: the column units are page-level; every shown direction's grid follows.
    for (const panel of directionPanelRefs.current.values()) panel.updateHeaders(nextColumnUnits);
    try {
      await calibrationRecordService.updateDraftRecord(state.record.id, { columnUnits: nextColumnUnits });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to update the column unit.']);
    }
  };

  if (loadError) {
    return (
      <div className="p-6">
        {/* Phase 95D2: an import was saved but the reload after it failed. */}
        {importNotice?.kind === 'error' && (
          <div className="mb-3 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 font-medium" data-testid="excel-import-notice">
            {importNotice.text}
          </div>
        )}
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">{loadError}</div>
        <Link to={jobId ? `/jobs/${jobId}` : '/jobs'} className="inline-block mt-4 text-primary-600 hover:underline">
          Back to job
        </Link>
      </div>
    );
  }

  if (!state || !standardOptionsLoaded || !conversionRulesLoaded) {
    return <div className="p-6 text-sm text-gray-500">Loading record…</div>;
  }

  const { record, template, item, jobTitle } = state;
  const environmentReady = isEnvironmentComplete(environment, requiredRounds);

  // Phase 49F2: which DirectionPanels show, in template order. A draft shows
  // the ticked directions (F4: an unticked one keeps its rows in the map but
  // is hidden); anything past draft shows the directions it was committed with.
  const tickedDirections = hasDirections ? enabledDirections(template, record.recordInputs) : [];
  const shownDirections = !hasDirections
    ? []
    : isReadOnly
      ? (template.directions ?? []).filter((direction) => record.directions?.[direction.id] !== undefined)
      : tickedDirections;
  const directionBoxLabels = [
    ...new Set(
      (template.directions ?? []).map(
        (direction) =>
          (template.recordInputs ?? []).find((field) => field.id === direction.enabledBy)?.label?.trim() ||
          direction.enabledBy,
      ),
    ),
  ];
  const noDirectionTicked = hasDirections && tickedDirections.length === 0;
  // Phase 23 Task 2: the ONLY signer name RecordSignOffModal will ever show
  // — the signed-in user's own resolved display name, never a free-text
  // value or a pick from a directory of other users. `userService` already
  // guarantees `displayName` is populated (falls back to email at user-doc
  // creation), so this fallback chain is defensive, not load-bearing.
  const signerDisplayName = currentUser?.displayName || currentUser?.email || '';
  /**
   * Phase 50E. The signer's Position in User Management, frozen onto the
   * signature at sign-off (the certificate prints it under the name). Blank
   * means this person cannot sign at all: a certificate with a nameless title
   * under a signature is not issuable, so Review and Approve are refused here
   * with the reason rather than writing a signature that prints incomplete.
   */
  const signerPosition = currentUser?.position?.trim() ?? '';
  const positionGateReason = signerPosition
    ? null
    : 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.';

  // Phase 23 Task 3: stop offering an action `firestore.rules` will refuse
  // — see reviewBlockedReason/approveBlockedReason's own doc comments,
  // which mirror the rule's conditions exactly.
  const reviewGateReason = reviewBlockedReason(canReview, currentUser?.uid, record.createdBy);
  const approveGateReason = approveBlockedReason(canApprove);
  // Phase 50D2 (D3): certificate text frozen with a marker also stops
  // Approve — the same text approveRecord refuses with, from the same helper.
  const directionLabels = Object.fromEntries((template.directions ?? []).map((direction) => [direction.id, direction.label]));
  const certificateTextReason = unresolvedTextReason(record, directionLabels);

  // Phase 50D2: the frozen certificate sentences, shown once committed. One
  // box per committed direction, in template order (heading = its label);
  // without directions one box, no heading.
  const certificateTextBoxes: Array<{ key: string; heading: string | null; lines: Array<[string, string]> }> =
    record.status === 'committed' || record.status === 'reviewed' || record.status === 'approved' || record.status === 'superseded'
      ? [
          ...(record.reportText && Object.keys(record.reportText).length > 0
            ? [{ key: 'record', heading: null, lines: orderedReportText(template, record.reportText) }]
            : []),
          ...(template.directions ?? []).flatMap((direction) => {
            const reportText = record.directions?.[direction.id]?.reportText;
            return reportText && Object.keys(reportText).length > 0
              ? [{ key: direction.id, heading: direction.label, lines: orderedReportText(template, reportText) }]
              : [];
          }),
        ]
      : [];

  const handleRowsChange = (nextRows: CalibrationRecord['rows']) => {
    setRows(nextRows);
    liveRecalc.handleRowsChange(nextRows);
  };

  /**
   * Phase 22 Task 3 undo: re-adds the trimmed count via the grid's own
   * existing `addRow` (Phase 21 Task 2/3 machinery — same guard, same
   * document-change flow), rather than a second write path. Each `addRow`
   * updates `rowCountRef` synchronously inside RecordingGrid; the resulting
   * row values reach this page asynchronously via the existing
   * `onRowsChange` -> `handleRowsChange` -> `useDraftAutosave` chain, the
   * SAME path every other edit already persists through.
   */
  const handleUndoTrim = () => {
    if (!trimNotice) return;
    for (let i = 0; i < trimNotice.removedCount; i++) {
      gridRef.current?.addRow();
    }
    setTrimUndone(true);
  };

  const handleRestoreBackup = () => {
    if (!recoverable) return;
    // Phase 49E: a backup may hold a round whose box has since been unticked.
    const restoredEnvironment = keepRequiredRounds(recoverable.environment, requiredRounds);
    setRows(recoverable.rows);
    setEnvironment(restoredEnvironment);
    liveRecalc.handleRowsChange(recoverable.rows);
    liveRecalc.handleEnvironmentChange(restoredEnvironment);
    // Phase 49F2: the backup's direction rows, with each grid remounted to show them.
    if (hasDirections && recoverable.directions) {
      directionsRef.current = recoverable.directions;
      setDirections(recoverable.directions);
      setDirectionsResetKey((n) => n + 1);
    }
    setRecoverable(null);
  };

  // Phase 50C2: the draft's fields as they are on screen — what Commit saves
  // before it commits. The draft certificate preview is built from the same
  // ones, so the two cannot drift.
  const onScreenDraftFields = (): Parameters<typeof calibrationRecordService.updateDraftRecord>[1] => ({
    rows: liveRecalc.getLatestRows(),
    environment,
    recordInputs: record.recordInputs ?? {},
    ...(hasDirections ? { directions: latestDirections() } : {}),
    ...(record.environmentInstrumentId !== undefined ? { environmentInstrumentId: record.environmentInstrumentId } : {}),
    ...(record.recordStandardIds !== undefined ? { recordStandardIds: record.recordStandardIds } : {}),
  });

  const handleCommit = async (contextChoices?: ContextChoices) => {
    if (!currentUser) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      await calibrationRecordService.updateDraftRecord(record.id, onScreenDraftFields());
      await calibrationRecordService.commitRecord(record.id, currentUser.uid, contextChoices);
      setContextDifferences(null);
      const refreshed = await calibrationRecordService.getRecordById(record.id);
      if (refreshed) {
        setState({ ...state, record: refreshed });
        setRows(refreshed.rows);
        if (hasDirections) setDirections(refreshed.directions ?? {});
      }
      setActionError(null);
    } catch (error) {
      if (error instanceof ContextChoiceRequiredError) {
        // App fix 8: the user chooses Draft or Job for each changed field, then Commit runs again.
        setContextDifferences(error.differences);
      } else if (error instanceof RecordNotCommittableError) {
        setContextDifferences(null);
        setActionError(error.issues);
      } else {
        setContextDifferences(null);
        setActionError([error instanceof Error ? error.message : 'Failed to commit record.']);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Phase 95B (B2, X1-X3): Export Excel. Saves the Draft first (the same save
   * Commit does), builds the file from what was SAVED, writes the export
   * record on the Draft, and only then hands the file out — so a file is
   * never given out without its export record. Any failure stops the rest.
   */
  const handleExportExcel = async () => {
    if (!currentUser) return;
    setActionError(null);
    setIsExporting(true);
    try {
      await calibrationRecordService.updateDraftRecord(record.id, onScreenDraftFields());
      const saved = await calibrationRecordService.getRecordById(record.id);
      if (!saved) throw new Error('The saved Draft could not be read back. Nothing was exported.');
      if (saved.status !== 'draft') {
        throw new Error(`This record is now "${saved.status}", not a Draft. Only a Draft can be exported.`);
      }
      const job = await jobService.getJobById(record.jobId);
      const jobItem = job.equipment.find((e) => e.id === record.itemId);
      if (!jobItem) throw new Error('This item could not be found on the job. Nothing was exported.');
      const snapshot = buildContextSnapshot(job, jobItem);
      const context = { job: snapshot.job, item: snapshot.item };
      const assignedStaffName = await resolveStaffName(job.assignedStaff || '');
      const company = await getCompanyInfo();
      const now = new Date();
      const info: ExcelExportInfo = {
        exportId: crypto.randomUUID(),
        exportedAt: now.toISOString(),
        exportedBy: currentUser.uid,
        exportedByName: currentUser.displayName || currentUser.email || '',
        templateVersion: saved.templateVersion,
        draftFingerprint: await draftFingerprint(template, saved),
        formatVersion: 1,
      };
      // Loaded on click, so exceljs is not part of the record page's own load.
      const { buildExcelRecorderWorkbook, excelRecorderFileName } = await import(
        '../services/excelRecorder/excelRecorderWorkbook'
      );
      const workbook = buildExcelRecorderWorkbook({
        template,
        record: saved,
        context,
        assignedStaffName,
        company,
        standardOptions,
        temperatureInstruments,
        recordStandardEquipment,
        info,
      });
      const buffer = await workbook.xlsx.writeBuffer();
      await calibrationRecordService.recordExcelExport(record.id, info);
      setState((prev) => (prev ? { ...prev, record: { ...prev.record, excelExport: info } } : prev));

      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = excelRecorderFileName(
        context.job.jobId || record.jobId,
        context.item.serialNumber || context.item.name,
        now,
      );
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to export the Excel file.']);
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Phase 95D2: Import Excel. Opening it holds autosave (a pending save is
   * dropped) — the Draft is NOT saved first, which would make the check refuse
   * DRAFT_CHANGED. Cancel releases the hold, so what is on screen is saved as
   * before.
   */
  const handleOpenImport = () => {
    setImportNotice(null);
    setImportHold(true);
    setShowImport(true);
  };

  const handleCancelImport = () => {
    setShowImport(false);
    setImportHold(false);
  };

  /**
   * Phase 95D2: the import is saved. In this order: drop the local backup
   * (the pre-import rows), reload the record and Job, then remount the grid,
   * the direction panels and the environment box with what was reloaded; the
   * effect after that remount fills the live-recalc rows and releases the
   * hold. If the reload fails the hold stays: autosave never runs on the old
   * screen.
   */
  const handleExcelImported = async (info: ExcelImportInfo) => {
    if (typeof window !== 'undefined' && window.localStorage) clearLocalDraftBackup(window.localStorage, record.id);
    const reloaded = await loadRecord();
    if (!reloaded) {
      setShowImport(false);
      setImportNotice({
        kind: 'error',
        text: 'The import was saved, but this page could not reload it. Reload the page (F5) before doing anything else.',
      });
      return;
    }
    setImportReloadKey((n) => n + 1);
    setImportReload({ record: reloaded, fileName: info.fileName });
  };

  const handleReview = async (signature: DigitalSignature) => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await calibrationRecordService.reviewRecord(record.id, signature, currentUser.uid);
      const refreshed = await calibrationRecordService.getRecordById(record.id);
      if (refreshed) setState({ ...state, record: refreshed });
      setShowReview(false);
    } catch (error) {
      setActionError(explainRecordActionError(error, 'review'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async (signature: DigitalSignature) => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await calibrationRecordService.approveRecord(record.id, signature, currentUser.uid);
      const refreshed = await calibrationRecordService.getRecordById(record.id);
      if (refreshed) setState({ ...state, record: refreshed });
      setShowApprove(false);
    } catch (error) {
      setActionError(explainRecordActionError(error, 'approve'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateRevision = async (reason: string) => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await calibrationRecordService.createRevision(record.id, reason, currentUser.uid);
      setShowRevise(false);
      // Re-resolve for this item: resolveRecordForItem now finds the new
      // Draft revision that just superseded the record we had open.
      if (pinnedRecordId) {
        setSearchParams({}, { replace: true }); // the effect reloads the item's current record
      } else {
        await loadRecord();
      }
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to create revision.']);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * ADR-016 Task 3/5 — voids the record, then (Task 5's second half) checks
   * whether that just made this the LAST live record blocking a version
   * reset for its template, and says so if it did — the same message must
   * not be a surprise the admin only discovers later on the template page.
   */
  const handleVoid = async (reason: string) => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      const { remainingLiveCount } = await calibrationRecordService.voidRecord(record.id, currentUser.uid, reason);
      setShowVoid(false);
      if (remainingLiveCount === 0) {
        setVoidNotice(
          `This was the last live record referencing "${template.name}" — its version reset is now available (see the template's admin page).`,
        );
      } else {
        setVoidNotice(null);
      }
      const refreshed = await calibrationRecordService.getRecordById(record.id);
      if (refreshed) setState({ ...state, record: refreshed });
    } catch (error) {
      setActionError([error instanceof Error ? error.message : 'Failed to void record.']);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/jobs/${jobId}`} className="text-sm text-primary-600 hover:underline">
            &larr; {jobTitle}
          </Link>
          <h1 className="text-xl font-semibold text-gray-900 mt-1">
            {item.name} <span className="text-gray-400 font-normal">— {template.name}</span>
          </h1>
          <p className="text-sm text-gray-500">
            {item.serialNumber ? `S/N ${item.serialNumber}` : null}
            {record.recordNumber ? ` · Record #${record.recordNumber}` : ''}
          </p>
          {/* App fix 2 (2026-12-16): move between a record and the one it replaced. */}
          {(record.supersedes || record.supersededBy || pinnedRecordId) && (
            <p className="text-sm text-gray-500 flex flex-wrap gap-x-3" data-testid="record-lineage-links">
              {record.supersedes && (
                <Link to={`?record=${encodeURIComponent(record.supersedes)}`} className="text-primary-600 hover:underline">
                  Open the record this one replaced
                </Link>
              )}
              {record.supersededBy && (
                <Link to={`?record=${encodeURIComponent(record.supersededBy)}`} className="text-primary-600 hover:underline">
                  Open the record that replaced this one
                </Link>
              )}
              {pinnedRecordId && (
                <Link to={`/jobs/${jobId}/items/${itemId}/record`} className="text-primary-600 hover:underline">
                  Back to the item's current record
                </Link>
              )}
            </p>
          )}
        </div>
        <span className={`text-sm font-medium px-3 py-1 rounded-full border ${STATUS_BADGE_CLASS[record.status]}`}>
          {STATUS_LABEL[record.status]}
        </span>
      </div>

      {recoverable && (
        <DraftRecoveryBanner savedAt={recoverable.savedAt} onRestore={handleRestoreBackup} onDiscard={() => setRecoverable(null)} />
      )}

      {/* Phase 95D2: the result of an Excel import (saved and reloaded, or saved but not reloaded). */}
      {importNotice && (
        <div
          className={`p-3 rounded-lg flex items-center justify-between gap-3 text-sm border ${
            importNotice.kind === 'ok' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800 font-medium'
          }`}
          data-testid="excel-import-notice"
        >
          <p>{importNotice.text}</p>
          {importNotice.kind === 'ok' && (
            <button
              type="button"
              onClick={() => setImportNotice(null)}
              className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-800 shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/*
        Phase 22 Task 3: this record had trailing blank rows (left over
        from before DRAFT_STARTING_ROW_CAP existed) removed when it opened.
        Never silent — names the count and offers to put them straight
        back, until dismissed.
      */}
      {/* ADR-016 Task 5: the last-live-record half of the D3 warning pair — see TemplateVersionResetBlockedError for the other half. */}
      {voidNotice && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-3 text-sm">
          <p className="text-amber-800">{voidNotice}</p>
          <button
            type="button"
            onClick={() => setVoidNotice(null)}
            className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-800 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {trimNotice && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between gap-3 text-sm">
          <p className="text-blue-800">
            {trimUndone
              ? `Restored ${trimNotice.removedCount} row(s).`
              : `Removed ${trimNotice.removedCount} trailing blank row(s) (was ${trimNotice.originalRowCount}, now ${trimNotice.originalRowCount - trimNotice.removedCount}) — they held no data.`}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {!trimUndone && (
              <button
                type="button"
                onClick={handleUndoTrim}
                className="px-2 py-1 text-xs font-medium text-blue-700 border border-blue-300 rounded-md hover:bg-blue-100"
              >
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => setTrimNotice(null)}
              className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-800"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {actionError && actionError.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-semibold text-red-800 mb-1">This record is not ready:</p>
          <ul className="list-disc list-inside text-sm text-red-700 space-y-0.5">
            {actionError.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      <RecordInputsBlock
        fields={template.recordInputs ?? []}
        values={record.recordInputs ?? {}}
        isReadOnly={isReadOnly}
        onChange={handleRecordInputChange}
        onTextBlur={handleRecordInputsBlur}
      />

      {/*
        Phase 49H: the record's temperature instrument (H1: one per record,
        Equipment Control category TMP only). Commit refuses a record with a
        required round and no pick (H2). Its device warnings use the same
        rules as a reference standard's, and never block.
      */}
      {template.roundCount > 0 && (
        <div className="flex items-start gap-4" data-testid="temperature-instrument">
          <div className="flex-shrink-0 min-w-[150px] pt-1">
            {isReadOnly ? (
              <p className="text-sm font-bold text-gray-900">Temperature instrument</p>
            ) : (
              <label htmlFor="temperature-instrument-select" className="text-sm font-bold text-gray-900">
                Temperature instrument
              </label>
            )}
          </div>
          {isReadOnly ? (
            <p className="text-sm text-gray-800 pt-1" data-testid="temperature-instrument-frozen">
              {record.environmentInstrument
                ? `${record.environmentInstrument.equipmentId} — ${record.environmentInstrument.name}`
                : '—'}
            </p>
          ) : (
            <div className="space-y-1.5">
              <select
                id="temperature-instrument-select"
                value={record.environmentInstrumentId ?? ''}
                onChange={(e) => void handleEnvironmentInstrumentChange(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">— select —</option>
                {/* App fix 26: a Retired instrument is not offered. */}
                {temperatureInstruments.filter((eq) => eq.status !== 'retired').map((eq) => (
                  <option key={eq.id} value={eq.id}>{`${eq.id} — ${eq.name}`}</option>
                ))}
                {/* A saved pick that is no longer a TMP item still shows, so the screen never claims "none". */}
                {record.environmentInstrumentId &&
                  !temperatureInstruments.some((eq) => eq.id === record.environmentInstrumentId && eq.status !== 'retired') && (
                    <option value={record.environmentInstrumentId}>
                      {temperatureInstruments.some((eq) => eq.id === record.environmentInstrumentId)
                        ? `${record.environmentInstrumentId} — Retired, cannot be used`
                        : `${record.environmentInstrumentId} — not in the temperature instrument list`}
                    </option>
                  )}
              </select>
              {temperatureInstrumentsError && (
                <p className="text-xs text-red-600">{temperatureInstrumentsError}</p>
              )}
              {(() => {
                const chosen = temperatureInstruments.find((eq) => eq.id === record.environmentInstrumentId);
                const warnings = chosen ? checkEquipmentWarnings(chosen, `${chosen.id} — ${chosen.name}`) : [];
                return warnings.length > 0 ? (
                  <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg space-y-1" data-testid="temperature-instrument-warnings">
                    {warnings.map((warning, i) => (
                      <p key={i} className="text-xs text-amber-800">{warning.message}</p>
                    ))}
                  </div>
                ) : null;
              })()}
            </div>
          )}
        </div>
      )}

      {/*
        Phase 67A: the template's per-record standards (e.g. the stopwatch),
        beside the temperature instrument. Shown whenever declared — not tied
        to roundCount. Lists only the entry's Equipment Control categories;
        overdue devices stay listed and only warn (owner ruling 3). Commit
        refuses a record with no pick (owner ruling 2).
      */}
      {(template.recordStandards ?? []).map((entry) => {
        const selectId = `record-standard-select-${entry.id}`;
        const pickedId = record.recordStandardIds?.[entry.id] ?? '';
        const allowed = new Set(entry.categories);
        // App fix 26: a Retired standard is not offered.
        const choices = recordStandardEquipment.filter((eq) => allowed.has(eq.category) && eq.status !== 'retired');
        const pickedRetired = recordStandardEquipment.some((eq) => eq.id === pickedId && eq.status === 'retired');
        const frozen = record.recordStandardSnapshots?.[entry.id];
        return (
          <div key={entry.id} className="flex items-start gap-4" data-testid={`record-standard-${entry.id}`}>
            <div className="flex-shrink-0 min-w-[150px] pt-1">
              {isReadOnly ? (
                <p className="text-sm font-bold text-gray-900">{entry.label}</p>
              ) : (
                <label htmlFor={selectId} className="text-sm font-bold text-gray-900">
                  {entry.label}
                </label>
              )}
            </div>
            {isReadOnly ? (
              <p className="text-sm text-gray-800 pt-1" data-testid={`record-standard-frozen-${entry.id}`}>
                {frozen ? `${frozen.equipmentId} — ${frozen.name}` : '—'}
              </p>
            ) : (
              <div className="space-y-1.5">
                <select
                  id={selectId}
                  value={pickedId}
                  onChange={(e) => void handleRecordStandardChange(entry.id, e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">— select —</option>
                  {choices.map((eq) => (
                    <option key={eq.id} value={eq.id}>{`${eq.id} — ${eq.name}`}</option>
                  ))}
                  {/* A saved pick that is no longer in these categories still shows, so the screen never claims "none". */}
                  {pickedId && !choices.some((eq) => eq.id === pickedId) && (
                    <option value={pickedId}>
                      {pickedRetired ? `${pickedId} — Retired, cannot be used` : `${pickedId} — not in the ${entry.label} list`}
                    </option>
                  )}
                </select>
                {recordStandardEquipmentError && (
                  <p className="text-xs text-red-600">{recordStandardEquipmentError}</p>
                )}
                {(() => {
                  // Phase 67B: a constant the formulas read that the device lacks — also when it has none.
                  const loaded = recordStandardConstants[entry.id];
                  const missing =
                    pickedId && loaded?.equipmentId === pickedId
                      ? findMissingRecordStandardConstants(template, entry.id, pickedId, loaded.constants)
                      : null;
                  return missing ? (
                    <p className="text-xs text-red-600" data-testid={`record-standard-missing-constants-${entry.id}`}>
                      {missing}
                    </p>
                  ) : null;
                })()}
                {(() => {
                  const chosen = choices.find((eq) => eq.id === pickedId);
                  const warnings = chosen ? checkEquipmentWarnings(chosen, `${chosen.id} — ${chosen.name}`) : [];
                  return warnings.length > 0 ? (
                    <div
                      className="p-2 bg-amber-50 border border-amber-200 rounded-lg space-y-1"
                      data-testid={`record-standard-warnings-${entry.id}`}
                    >
                      {warnings.map((warning, i) => (
                        <p key={i} className="text-xs text-amber-800">{warning.message}</p>
                      ))}
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </div>
        );
      })}

      <EnvironmentBlock
        // Phase 95D2: importReloadKey re-seeds its drafts from the imported environment.
        key={`env-${requiredRoundsKey}-${importReloadKey}`}
        roundCount={template.roundCount}
        requiredRounds={requiredRounds}
        roundSettings={template.environmentRounds}
        value={environment}
        onChange={handleEnvironmentChange}
        isReadOnly={isReadOnly}
      />

      {/*
        Partition between the environment record above and the measurement
        table's own header-unit controls below — the two are unrelated
        settings (round-level env data vs. what the table's column headers
        display), so they read as separate groups instead of one long list.
      */}
      <div className="border-t border-gray-200 pt-4 space-y-3">
        {/*
          ADR-014 D5: the other half of polynomial(R) * STD_TO_N / REPORT_TO_N.
          Editable only while drafting — once committed it is pinned like the
          rest of the record (ADR-005), since changing it would move every
          computed force retroactively.
        */}
        {/* Phase 49F2: with directions, each DirectionPanel has its own. */}
        {!hasDirections && usesReportUnit && (
          <div className="flex items-center gap-2 text-sm">
            <label className="font-medium text-gray-700">Reporting unit</label>
            {isReadOnly ? (
              <span className="text-gray-600">{record.reportUnit ?? 'Not set'}</span>
            ) : (
              <select
                value={record.reportUnit ?? ''}
                onChange={(e) => void handleReportUnitChange(e.target.value)}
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

        {/*
          Phase 15 Task 1 (superseded): one compact <select> per 'selectable'
          column, above the grid (option (a) of the two the spec offered —
          see the phase report for why (b), a native TREB SetValidation on the
          header cell, was not used: the header row is styled/merged as a
          label band and this component's own contract mounts once per
          record, so a plain React control here is simpler and needs no new
          TREB-header-cell editability semantics).
        */}
        {selectableUnitColumns.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {selectableUnitColumns.map(({ key, column }) => (
              <div key={key} className="flex items-center gap-1.5">
                <label className="text-gray-600">{column.label || column.id}:</label>
                {isReadOnly ? (
                  <span className="text-gray-700">{record.columnUnits?.[key] ?? 'Not set'}</span>
                ) : (
                  <select
                    value={record.columnUnits?.[key] ?? ''}
                    onChange={(e) => void handleColumnUnitChange(key, column.unitChoices, e.target.value)}
                    className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
                  >
                    <option value="">— Select unit —</option>
                    {(column.unitChoices ?? []).map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        )}

        {!hasDirections && !isReadOnly && !record.reportUnit && templateReferencesReportUnit(template) && (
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

      {/*
        Phase 49F2: a template with directions has one DirectionPanel per
        direction instead of the single grid below (with its own Jump to,
        View calculation, warnings and Add/Delete row). Without directions,
        the single grid renders exactly as before.
      */}
      {hasDirections && (
        <div className="space-y-4">
          {shownDirections.length === 0 && !isReadOnly && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800" data-testid="no-direction-ticked">
              Tick a direction above ({directionBoxLabels.join(', ')}) to start entering points.
            </div>
          )}
          {shownDirections.map((direction) => (
            <DirectionPanel
              // Phase 95D2: importReloadKey remounts the whole panel (its grid and
              // its live-recalc rows) with the imported direction rows.
              key={`${direction.id}_${importReloadKey}`}
              ref={(panel) => {
                if (panel) directionPanelRefs.current.set(direction.id, panel);
                else directionPanelRefs.current.delete(direction.id);
              }}
              direction={direction}
              template={template}
              data={directions[direction.id] ?? EMPTY_DIRECTION}
              recordId={record.id}
              recordStatus={record.status}
              isReadOnly={isReadOnly}
              environment={environment}
              jobResolution={item.resolution}
              jobUnit={item.unit}
              directionIdsKey={directionIdsKey}
              tickedRecordInputs={tickedRecordInputs}
              recordCheckboxIdList={recordCheckboxIdList}
              recordInputs={record.recordInputs}
              standardsById={standardsById}
              standardOptions={standardOptions}
              standardSnapshotLabels={standardSnapshotLabels}
              standardIdentityById={standardIdentityById}
              traceNames={traceNames}
              conversionEnabledColumns={conversionEnabledColumns}
              columnUnits={record.columnUnits}
              conversionRules={conversionRules}
              resetKey={directionsResetKey}
              onPatch={(id, patch, persist) => void handleDirectionPatch(id, patch, persist)}
              showSummaryWarnings
              recordStandardsKey={recordStandardsKey}
            />
          ))}
        </div>
      )}

      {!hasDirections && (
        <>
        {/*
          Phase 22 Task 2: one button per section, scrolling the grid to that
          section's first column — the cheaper alternative to splitting
          sections into separate sheets (owner decision: sections share one
          row axis, so a per-sheet split risks misaligning a calibration
          point from its own results). Hidden for a single-section template,
          where there is nothing to jump between.
        */}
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
            // Status is part of the key, not just record/template identity: a
            // status change (e.g. draft -> committed) must force TREB to
            // remount with the new isReadOnly value — RecordingGrid only
            // applies in_cell_editor at mount time (see its file header).
            // standardOptions.length is included too: this component's own
            // "mount once, seed once" contract means a later options load
            // wouldn't otherwise reach an already-mounted grid — remounting on
            // the 0 -> N transition (which happens at most once per session,
            // right after the gate above resolves) picks it up correctly.
            // conversionRules.length is joined for the identical reason
            // (RecordingGrid's own conversionRules prop doc): the 0 -> N
            // transition after this component's async load resolves must
            // force a remount, or the grid would have mounted with no rule
            // library and never pick one up.
            //
            // Phase 23 Task 1: columnUnits is DELIBERATELY NOT in this key
            // anymore — handleColumnUnitChange calls the grid's imperative
            // updateHeaders() instead (ADR-015 D1: a unit change is a
            // display-only concern, so it no longer needs to destroy and
            // rebuild the whole TREB instance, which was wiping whatever the
            // technician had just typed). Re-adding columnUnits here would
            // silently revert to remounting on every unit change again.
            // Phase 95D2: importReloadKey remounts it with the rows an Excel import saved.
            key={`${record.id}_${template.version}_${record.status}_${standardOptions.length}_${conversionRules.length}_${importReloadKey}`}
            ref={gridRef}
            template={template}
            rows={record.rows}
            isReadOnly={isReadOnly}
            onRowsChange={handleRowsChange}
            standardOptions={isReadOnly ? [] : standardOptions}
            standardLabels={isReadOnly ? standardSnapshotLabels : undefined}
            columnUnits={record.columnUnits}
            conversionRules={conversionRules}
            // ADR-015 D7: a committed-or-later record's conversion snapshot is
            // fixed forever the moment it's captured — no re-key needed beyond
            // record.status already above (a draft has none; once committed it
            // never changes again for this record.id).
            conversionSnapshots={record.conversionSnapshots}
            onCellSelect={setSelectedCell}
            className="w-full"
          />
        </div>

        {/*
          Phase 33 Task 3: reachable from any computed cell, in any record
          status — enabled only once a formula/summary cell is actually
          selected (RecordingGrid's onCellSelect, above). Read-only: this
          button only ever opens CalculationTraceModal, which itself performs
          no write of any kind (see that component's own file header).
        */}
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

        {/*
          ADR-014 Phase 13: out-of-range / past-due warnings for whatever
          standard is currently selected on each row — shown here, at the
          moment of selection, rather than buried on a settings page. Warn,
          never block (ADR-013 D3/D6): the metrologist's choice always stands.
        */}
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
        {liveRecalc.summaryWarnings.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5" data-testid="summary-warnings">
            {liveRecalc.summaryWarnings.map((text, index) => (
              <p key={index} className="text-xs text-amber-800">{text}</p>
            ))}
          </div>
        )}

        {/*
          ADR-021: a formula on this row asks its selected equipment for a
          constant that equipment does not have.

          RED, not amber, and deliberately so. Every warning above is advisory —
          choosing a standard is the metrologist's judgement (ADR-013 D3/D6), so
          an out-of-range point or a past-due device warns and lets them
          proceed. This is not a judgement call: the number cannot be computed
          at all, and the cell already reads as an error. What this adds is the
          DIAGNOSIS — which equipment, and how many constants it actually has —
          which the per-cell message cannot give.
        */}
        {missingConstantErrors.length > 0 && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-1.5">
            {missingConstantErrors.map(({ rowIndex, warning }) => (
              <p key={`${rowIndex}-${warning.message}`} className="text-xs text-red-800">
                <span className="font-semibold">Row {rowIndex + 1}:</span> {warning.message}
              </p>
            ))}
          </div>
        )}

        {/*
          ADR-015 D6: cells where display-time unit conversion was needed but
          could not be applied — the grid already marks each such cell (amber
          fill), this names them explicitly so the reason (no rule, broken
          expression, divide-by-zero, non-finite) is legible without hunting
          for the marked cell. The RAW value is still shown in the grid; this
          is purely informational, same non-blocking treatment as the warnings
          above.
        */}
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
            {/*
              Phase 21 Task 3: select a data row in the grid first, then click
              this — RecordingGrid itself confirms (naming the row number and
              whether it holds data), refuses on a header row or the last
              remaining row, and re-emits rows so this page's record state
              stays in step. Not gated on allowRowAdd — a technician should be
              able to remove a row they added even on a template that doesn't
              allow adding more, and removing a stray blank row is always safe.
            */}
            <button
              type="button"
              onClick={() => gridRef.current?.deleteSelectedRow()}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              − Delete Selected Row
            </button>
          </div>
        )}
        </>
      )}

      {/*
        Phase 50D2: the certificate sentences as frozen at commit — read-only
        (D4), right above the lifecycle buttons so the approver reads them
        before Approve. A marker is bold red, never grey.
      */}
      {certificateTextBoxes.length > 0 && (
        <div className="space-y-2" data-testid="certificate-text">
          <p className="text-sm font-bold text-gray-900">Certificate text</p>
          {certificateTextBoxes.map((box) => (
            <div key={box.key} className="border border-gray-200 rounded-lg p-3 space-y-1" data-testid={`certificate-text-${box.key}`}>
              {box.heading && <p className="text-sm font-semibold text-gray-700">{box.heading}</p>}
              {box.lines.map(([blockId, text]) => (
                <CertificateTextLine key={blockId} blockId={blockId} text={text} />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Phase 95D2 Task 3 (D5, X4): every Excel import, oldest first, at every status; nothing when none. */}
      <ExcelImportList imports={record.excelImports} />

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
        {record.status === 'draft' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={autosave.isSaving || manualSave.saving || importHold}
              onClick={handleSaveDraft}
              title="Saves your current progress. This does not commit the record or change its status."
              className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {autosave.isSaving || manualSave.saving ? 'Saving…' : 'Save Draft'}
            </button>
            {/* Phase 95B (X1, X19): Draft only; no permission of its own — whoever sees Save Draft sees it. */}
            <div className="flex flex-col items-start gap-0.5">
              <button
                type="button"
                disabled={autosave.isSaving || manualSave.saving || isExporting || isSubmitting || importHold}
                onClick={() => void handleExportExcel()}
                title="Saves the Draft, then downloads it as a protected Excel file for recording when LIMS cannot be reached."
                className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? 'Exporting…' : 'Export Excel'}
              </button>
              {record.excelExport && (
                <span className="text-xs text-gray-400" data-testid="last-excel-export">
                  Last Excel export:{' '}
                  {new Date(record.excelExport.exportedAt).toLocaleString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  by {record.excelExport.exportedByName}
                </span>
              )}
            </div>
            {/*
              Phase 95D2: Draft only, beside Export Excel, same visibility as Save
              Draft (X19). Only a file exported from this record can be imported.
            */}
            <button
              type="button"
              disabled={autosave.isSaving || manualSave.saving || isExporting || isSubmitting || importHold || !record.excelExport}
              onClick={handleOpenImport}
              title={
                !record.excelExport
                  ? 'Export first: only a file exported from this record can be imported.'
                  : 'Reads a filled Excel file exported from this record and replaces the whole Draft with its values.'
              }
              className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed self-start"
            >
              Import Excel
            </button>
            {/*
              Phase 23 Task 4: whichever save — automatic or explicit —
              happened most recently wins the displayed timestamp, so the
              owner always sees the true "safe as of" state regardless of
              which path last wrote it.
            */}
            {(() => {
              const merged = mergeSaveState(manualSave, autosave);
              if (merged.error) return <span className="text-xs text-red-600">Save failed: {merged.error}</span>;
              if (merged.saving) return <span className="text-xs text-gray-400">Saving…</span>;
              if (merged.savedAt) return <span className="text-xs text-gray-400">Saved at {merged.savedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>;
              return null;
            })()}
          </div>
        )}
        {record.status === 'draft' && (
          <button
            type="button"
            disabled={!canCommit || noDirectionTicked || !environmentReady || isSubmitting || importHold}
            title={
              !canCommit
                ? "You don't have permission to commit records"
                : noDirectionTicked
                  ? 'Tick at least one direction'
                  : !environmentReady
                    ? 'Environmental conditions are not complete yet'
                    : undefined
            }
            onClick={() => void handleCommit()}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Commit
          </button>
        )}
        {contextDifferences && contextDifferences.length > 0 && (
          <CommitContextChoiceModal
            differences={contextDifferences}
            busy={isSubmitting}
            onCancel={() => setContextDifferences(null)}
            onConfirm={(choices) => void handleCommit(choices)}
          />
        )}
        {record.status === 'committed' && (
          <div className="flex flex-col items-start gap-1">
            <button
              type="button"
              disabled={!!reviewGateReason || !!positionGateReason}
              title={[reviewGateReason, positionGateReason].filter(Boolean).join('\n') || undefined}
              onClick={() => setShowReview(true)}
              className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Review
            </button>
            {reviewGateReason && <p className="text-xs text-gray-500">{reviewGateReason}</p>}
            {/* Phase 50E: a blank Position stops signing — the same sentence as the title. */}
            {positionGateReason && (
              <p className="text-xs text-gray-500" data-testid="review-position-reason">{positionGateReason}</p>
            )}
          </div>
        )}
        {record.status === 'reviewed' && (
          <div className="flex flex-col items-start gap-1">
            <button
              type="button"
              disabled={!!approveGateReason || !!positionGateReason || !!certificateTextReason}
              title={[approveGateReason, positionGateReason, certificateTextReason].filter(Boolean).join('\n') || undefined}
              onClick={() => setShowApprove(true)}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Approve
            </button>
            {approveGateReason && <p className="text-xs text-gray-500">{approveGateReason}</p>}
            {/* Phase 50E: a blank Position stops signing — the same sentence as the title. */}
            {positionGateReason && (
              <p className="text-xs text-gray-500" data-testid="approve-position-reason">{positionGateReason}</p>
            )}
            {/* Phase 50D2 (D3): after the permission reason, in red, one line per marker. */}
            {certificateTextReason && (
              <p className="text-xs text-red-700 whitespace-pre-line" data-testid="approve-text-reason">{certificateTextReason}</p>
            )}
          </div>
        )}
        {/* App fix 6 (2026-12-16): not on a Voided record (firestore.rules refuse voided -> superseded). */}
        {isReadOnly && record.status !== 'superseded' && record.status !== 'voided' && (
          <button
            type="button"
            disabled={!canRevise}
            onClick={() => setShowRevise(true)}
            className="px-4 py-2 text-sm font-medium text-amber-800 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Revision
          </button>
        )}
        {/*
          ADR-016 Task 3: admin-only, at any status. Not shown once already
          voided — restore for that lives in the recycle bin, not here.
        */}
        {isAdmin && record.status !== 'voided' && (
          <button
            type="button"
            onClick={() => setShowVoid(true)}
            className="px-4 py-2 text-sm font-medium text-red-700 border border-red-300 rounded-lg hover:bg-red-50"
          >
            Void Record
          </button>
        )}
        {/*
          Phase 50C2 (P1): at every status except voided. A draft opens a
          DRAFT-watermarked preview, evaluated from the screen as Commit would;
          nothing is saved. Phase 50F: a voided record never prints or previews
          (assertPrintable refuses it too); its data stays viewable here.
          Phase 54B: the data record prints beside the certificate, with its own
          template module, layout lock and watermark.
        */}
        {record.status !== 'voided' ? (
          <>
            <TemplateBasedRecordPdfGenerator
              record={record}
              getDraft={record.status === 'draft' ? () => ({ ...record, ...onScreenDraftFields() }) : undefined}
              trigger={
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {record.status === 'draft' ? 'Preview Certificate (Draft)' : 'Print Certificate'}
                </button>
              }
            />
            <TemplateBasedRecordPdfGenerator
              record={record}
              document="dataRecord"
              getDraft={record.status === 'draft' ? () => ({ ...record, ...onScreenDraftFields() }) : undefined}
              trigger={
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {record.status === 'draft' ? 'Preview Data Record (Draft)' : 'Print Data Record'}
                </button>
              }
            />
          </>
        ) : (
          <span className="text-xs text-gray-500" data-testid="voided-no-print">A voided record cannot be printed.</span>
        )}
      </div>

      {showReview && (
        <RecordSignOffModal
          title="Review Record"
          signerName={signerDisplayName}
          signerPosition={signerPosition}
          isSubmitting={isSubmitting}
          onCancel={() => setShowReview(false)}
          onConfirm={handleReview}
        />
      )}
      {showApprove && (
        <RecordSignOffModal
          title="Approve Record"
          signerName={signerDisplayName}
          signerPosition={signerPosition}
          isSubmitting={isSubmitting}
          onCancel={() => setShowApprove(false)}
          onConfirm={handleApprove}
        />
      )}
      {showRevise && (
        <CreateRevisionDialog isSubmitting={isSubmitting} onCancel={() => setShowRevise(false)} onConfirm={handleCreateRevision} />
      )}
      {showVoid && (
        <VoidRecordModal record={record} isSubmitting={isSubmitting} onCancel={() => setShowVoid(false)} onConfirm={handleVoid} />
      )}
      {showImport && currentUser && record.status === 'draft' && (
        <ExcelImportModal
          recordId={record.id}
          lists={{ template, standardOptions, temperatureInstruments, recordStandardEquipment }}
          user={{ uid: currentUser.uid, name: currentUser.displayName || currentUser.email || '' }}
          onCancel={handleCancelImport}
          onImported={(info) => void handleExcelImported(info)}
        />
      )}
    </div>
  );
}
