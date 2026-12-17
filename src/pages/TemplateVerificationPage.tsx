/**
 * TemplateVerificationPage.tsx
 *
 * Phase 80I1 (owner rulings V63-V69; V52 blind entry, V55 delete a draft): the
 * Template Verification of a Recorder Template's LATEST published version, by
 * the new process (templateVerificationService, Phase 80H / 80H2). This part:
 * pick and save the ranges (one of the three approved default sets, V67),
 * create the draft (the generator makes the test sets), see and edit the test
 * sets before the lock (V64, V68), lock them, look at the hand-calculation
 * sample and confirm it, and delete the draft. Hand values and photos (80I2)
 * are in TemplateVerificationHandEntry.tsx. Phase 80I2B (V70, V78-V81): the
 * calculator used, the Platform Validation Report and the preparer's signature
 * are in TemplateVerificationPreparer.tsx; a refused action keeps the unsaved
 * set edits (once the sets are locked they are listed apart as not saved);
 * "Delete unused photos" deletes the calculator photos of an open draft that
 * no hand value names; after a draft delete that left photos behind, "Delete
 * leftover photos" removes them. Formula confirmation and approval are 80I3.
 * Phase 80I3 (V88-V90): the approver's formula confirmation against the CP is in TemplateVerificationCpConfirmation.tsx.
 * Phase 80I3C (V99-V104): the Correction section and the read-only view of an older approved record.
 * Phase 80J2 (V116, V118, V119): "Download report" on the record and on a viewed older approved record (the report
 * file, read fresh by verificationReportDownload.ts; a missing logo is a yellow note); the CP code is saved in the CP section.
 *
 * Every signed-in user may open the page (V69, not under AdminRoute); each
 * button works only for a user holding its permission, and says why when not.
 *
 * BLIND (V52): the plan of a locked draft is read in ONE place, `planView`,
 * which returns only planStepRows (what each step is) and the totals. No value
 * the app calculated is rendered: no appValue, reads, aggregates, conclusion,
 * and generatedReportJson is never read here. The hand-entry section
 * (TemplateVerificationHandEntry.tsx) reads the plan itself, only through
 * handEntryModel, and reveals a step's app value only after its hand value.
 * The preparer section reads it only through signBlockers (step numbers and
 * which steps are numbers). The review section and the approval
 * (TemplateVerificationReview.tsx, 80I3B) are rendered only for a prepared or approved record.
 *
 * Firestore only through recorderTemplateService and templateVerificationService.
 * Loaded lazily by App.tsx.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { recorderTemplateService } from '../services/recorderTemplateService';
import { templateVerificationService, type StoredTemplateRanges } from '../services/templateVerificationService';
import { DEFAULT_TEMPLATE_RANGES } from '../services/templateVerification/defaultRanges';
import { diffSets, type SetDifference } from '../services/templateVerification/verificationRecord';
import {
  applyLeafEdit,
  editableLeaves,
  planStepRows,
  type PlanStepRow,
  type SetLeaf,
} from '../services/templateVerification/verificationScreenModel';
import type { MockInputSet } from '../services/templateVerification/mockupInputSet';
import type { SamplePlan } from '../services/templateVerification/samplePlan';
import { useAuth } from '../contexts/AuthContext';

/** App fix 40: which default range set fits a template name (-1 = none fits, the user chooses). */
function guessDefaultRangeSet(templateName: string): number {
  const n = templateName.toUpperCase();
  const pick = (needle: string) => DEFAULT_TEMPLATE_RANGES.findIndex((d) => d.label.toUpperCase().includes(needle));
  if (n.includes('E2309') || (n.includes('CROSSHEAD') && n.includes('DISPLACEMENT'))) return pick('E2309');
  if (n.includes('E2658') || (n.includes('CROSSHEAD') && n.includes('SPEED'))) return pick('E2658');
  if (n.includes('7500') || n.includes('FORCE')) return pick('7500');
  return -1;
}
import { useToast } from '../hooks/useToast';
import { useUsers } from '../hooks/useUsers';
import { usePermission } from '../hooks/usePermission';
import { HandEntrySection } from './TemplateVerificationHandEntry';
import { PreparerSection } from './TemplateVerificationPreparer';
import { CpConfirmationSection } from './TemplateVerificationCpConfirmation';
import { ApproveSection, ReturnsToDraftHistory, ReturnToDraftSection, ReviewSection } from './TemplateVerificationReview';
import type { RecorderTemplate, RecorderTemplateVersion } from '../types';
import type { CpConfirmation, HandEntry, SetEdit, TemplateVerification, VerificationSignature } from '../types/templateVerification';

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';
const PRIMARY = `${BUTTON} bg-primary-600 text-white hover:bg-primary-700`;
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;
const DANGER = `${BUTTON} border border-red-200 text-red-600 hover:bg-red-50`;

const PREPARE = 'templateVerification.prepare';
const APPROVE = 'templateVerification.approve';
const RANGES = 'recorderTemplates.edit';

const noPermission = (permission: string) => `You do not hold the permission '${permission}'.`;

/** The sentences the page itself writes (docs/PHASE_80I1_RESULT.md section 5). */
const TEXT = {
  noVersion: 'This template has no published version yet.',
  noRanges: 'No ranges are stored for this template.',
  rangesFirst: 'Save the ranges first: the draft is generated from them.',
  rangesUnreadable: 'The stored ranges cannot be used, so no draft can be created. Save one of the default range sets again.',
  generating: 'Generating test data...',
  working: 'Working...',
  editsFirst: 'Save or discard the edits first.',
  fixIssues: 'Correct the values marked in red first.',
  noEdits: 'There are no unsaved edits.',
  lockConfirm: 'After locking, the test data cannot be changed.',
  deleteConfirm:
    'Delete this verification draft? Its test data, edits, plan, hand values and calculator photos are deleted. This cannot be undone.',
  noRecord: 'No verification of the latest version exists yet.',
  unusedPhotosConfirm:
    'Delete the calculator photos that no hand value names? Nobody should be entering a hand value on this draft right now.',
  keptEditsTitle: 'These edits were not saved',
  keptEditsLocked: 'The test data is locked, so they cannot be saved. The tables show the locked values.',
  // 80I3C (V99-V104): the correction of an approved record.
  reasonFirst: 'Write the reason for the correction first.',
  correctionConfirm: (id: string) =>
    `Start a correction of ${id}? A new verification draft is made from the same version, with new test data; ` +
    `nothing is copied. ${id} stays in force until the correction is approved.`,
  reasonUnchanged: 'The reason is unchanged.',
  reasonFrozen: 'The reason is frozen: the preparer has signed.',
  reasonApproverOnly: "Only a holder of the permission 'templateVerification.approve' can change the reason.",
} as const;

/** 4c: what Delete unused photos reports. */
function unusedPhotosDone(result: { deleted: number; named: number; recent: number; unrecognised: string[] }): string {
  const counts =
    `${result.deleted} unused photo(s) deleted; ${result.named} kept (named by a hand value); ` +
    `${result.recent} kept (stored less than 10 minutes ago).`;
  if (result.unrecognised.length === 0) return counts;
  return `${counts} Kept, not recognised as calculator photos of this draft: ${result.unrecognised.map((p) => `'${p}'`).join(', ')}.`;
}

/** Full precision: String() of a number, never rounded; a text in quotes. */
function shown(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '(no value)';
  return typeof value === 'string' ? `"${value}"` : String(value);
}

function when(date: Date): string {
  return date.toLocaleString();
}

/** A leaf's value as the page shows it read-only. */
function shownLeaf(leaf: SetLeaf): string {
  if (leaf.kind === 'boolean') return leaf.value === true ? 'Ticked' : 'Not ticked';
  return shown(leaf.value as number | string | null);
}

/** A leaf's value in its text box: a number at full precision (String), a text as typed, a blank as empty. */
function boxText(value: SetLeaf['value']): string {
  return value === null ? '' : String(value);
}

const fieldKey = (setId: string, path: string) => `${setId}|${path}`;

/** The groups a set's leaves are shown in, by their first key (a direction by its id). */
function groupOf(leaf: SetLeaf): string {
  const [top, second] = leaf.keys;
  if (top === 'directions') return `directions.${second}`;
  if (top === 'environment' || top === 'standards' || top === 'recordStandards') return top;
  return 'record';
}

function groupTitle(group: string, template: RecorderTemplate): string {
  if (group === 'record') return 'Record';
  if (group === 'environment') return 'Environment';
  if (group === 'standards') return 'Standards';
  if (group === 'recordStandards') return 'Record standards';
  const id = group.slice('directions.'.length);
  return `Direction: ${template.directions?.find((d) => d.id === id)?.label ?? id}`;
}

interface SetView {
  set: MockInputSet;
  leaves: SetLeaf[] | null;
  error: string | null;
}

function viewOfSets(template: RecorderTemplate, sets: MockInputSet[]): SetView[] {
  return sets.map((set) => {
    try {
      return { set, leaves: editableLeaves(template, set), error: null };
    } catch (e: any) {
      return { set, leaves: null, error: e?.message ?? String(e) };
    }
  });
}

/**
 * BLIND (V52): the ONLY reader of planJson on this page. It returns what each
 * step is (planStepRows) and the totals; nothing else of the plan leaves here.
 */
function planView(template: RecorderTemplate, planJson: string): { rows: PlanStepRow[]; totals: { items: number; outcomes: number; steps: number } } {
  const plan = JSON.parse(planJson) as SamplePlan;
  return {
    rows: planStepRows(template, plan),
    totals: { items: plan.totals.items, outcomes: plan.totals.outcomes, steps: plan.totals.steps },
  };
}

interface Loaded {
  template: RecorderTemplate;
  latest: RecorderTemplateVersion | null;
  records: TemplateVerification[];
  ranges: StoredTemplateRanges | null;
  rangesError: string | null;
}

/** A button that is disabled with its reason written next to it. */
const Action: React.FC<{
  label: string;
  onClick: () => void;
  reason: string | null;
  busy: boolean;
  className?: string;
}> = ({ label, onClick, reason, busy, className = PRIMARY }) => (
  <span className="inline-flex items-center gap-2 flex-wrap">
    <button type="button" className={className} onClick={onClick} disabled={busy || reason !== null}>
      {label}
    </button>
    {reason !== null && <span className="text-xs text-gray-500">{reason}</span>}
  </span>
);

export const TemplateVerificationPage: React.FC = () => {
  const { templateId = '' } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const { users } = useUsers();
  const { hasPermission: canPrepare } = usePermission(PREPARE);
  const { hasPermission: canSaveRanges } = usePermission(RANGES);
  const { hasPermission: canApprove } = usePermission(APPROVE);
  const uid = currentUser?.uid ?? '';

  // Display name, else first + last name, else the e-mail, else the uid.
  const userName = (id: string | null): string => {
    if (!id) return '—';
    const u = users.find((x) => x.uid === id);
    if (!u) return id;
    return u.displayName?.trim() || `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.email || id;
  };

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rangeChoice, setRangeChoice] = useState(0);
  // The edited sets (null = none), the text typed in each box and the issue of each box, by fieldKey.
  const [editedSets, setEditedSets] = useState<MockInputSet[] | null>(null);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  // 80I2B 2d: the hand values the hand-entry section loaded (for the preparer section).
  const [handEntries, setHandEntries] = useState<HandEntry[] | null>(null);
  // 80I2B 4d: a draft deleted whose calculator photos could not all be removed.
  const [leftover, setLeftover] = useState<{ id: string; message: string } | null>(null);
  // 80I3B 2c: the confirmations the CP section loaded and the hand values the review section loaded (for the approval).
  const [cpConfirmations, setCpConfirmations] = useState<CpConfirmation[] | null>(null);
  const [reviewEntries, setReviewEntries] = useState<HandEntry[] | null>(null);
  // 80I3C: the reason typed for a new correction; the reason being edited on a correction draft (null = the stored
  // one, untouched); the id of the older approved record viewed read only (null = none).
  const [correctionText, setCorrectionText] = useState('');
  const [reasonText, setReasonText] = useState<string | null>(null);
  const [viewedId, setViewedId] = useState<string | null>(null);
  // 80J2 (V119): the note shown after a report made without the company logo.
  const [reportNote, setReportNote] = useState<string | null>(null);

  const discardEdits = () => {
    setEditedSets(null);
    setTyped({});
    setIssues({});
  };

  /** Loads the page; returns what it loaded, or null when the load failed. */
  const load = useCallback(async (): Promise<Loaded | null> => {
    setLoadError(null);
    try {
      const [template, versions] = await Promise.all([
        recorderTemplateService.getTemplateById(templateId),
        recorderTemplateService.getAllVersions(templateId),
      ]);
      if (!template) throw new Error(`Recorder template '${templateId}' was not found.`);
      // R20: the latest published version = the highest version number.
      const latest = versions.reduce<RecorderTemplateVersion | null>((top, v) => (!top || v.version > top.version ? v : top), null);
      let records: TemplateVerification[] = [];
      let ranges: StoredTemplateRanges | null = null;
      let rangesError: string | null = null;
      if (latest) {
        const [listed, stored] = await Promise.all([
          templateVerificationService.listForTemplate(templateId),
          templateVerificationService.getRanges(templateId).then(
            (r) => ({ ok: true as const, r }),
            (e: any) => ({ ok: false as const, message: e?.message ?? String(e) }),
          ),
        ]);
        records = listed;
        if (stored.ok) ranges = stored.r;
        else rangesError = stored.message;
      }
      setLoaded({ template, latest, records, ranges, rangesError });
      if (ranges) {
        const match = DEFAULT_TEMPLATE_RANGES.findIndex(
          (d) => JSON.stringify({ ...d.ranges, templateId }) === JSON.stringify(ranges!.ranges),
        );
        if (match >= 0) setRangeChoice(match);
      } else {
        // App fix 40 (2026-12-16): no stored ranges — preselect the default set that matches
        // the template's name, or none (the user must choose). It always started on Force.
        setRangeChoice(guessDefaultRangeSet(template?.name ?? ''));
      }
      return { template, latest, records, ranges, rangesError };
    } catch (e: any) {
      const message = e?.message || 'Failed to load the template verification';
      setLoadError(message);
      showError(message);
      return null;
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId]);

  useEffect(() => {
    load();
  }, [load]);

  const latest = loaded?.latest ?? null;
  // The record shown: the latest version's record with the highest correctionNo (listForTemplate sorts by version, then correctionNo).
  const record = useMemo(() => {
    if (!loaded || !latest) return null;
    const ofLatest = loaded.records.filter((r) => r.version === latest.version);
    return ofLatest.length > 0 ? ofLatest[ofLatest.length - 1] : null;
  }, [loaded, latest]);
  const others = useMemo(() => (loaded ? loaded.records.filter((r) => r.id !== record?.id) : []), [loaded, record]);
  const recordId = record?.id ?? null;
  useEffect(() => {
    setCpConfirmations(null);
    setReviewEntries(null);
  }, [recordId]);
  useEffect(() => {
    setReasonText(null);
  }, [recordId]);
  // 80I3C (V102): an older APPROVED record viewed read only, found again in each load by its id; gone when it is
  // no longer an approved record among the others.
  const viewed = useMemo(
    () => (viewedId === null ? null : others.find((r) => r.id === viewedId && r.status === 'approved') ?? null),
    [others, viewedId],
  );
  const viewedSnapshot = useMemo(() => (viewed ? (JSON.parse(viewed.snapshotJson) as RecorderTemplate) : null), [viewed]);
  /** V102: the APPROVED record of the template that corrects the given one, if any. */
  const supersededBy = (id: string): TemplateVerification | null =>
    loaded?.records.find((r) => r.status === 'approved' && r.supersedes === id) ?? null;

  const snapshot = useMemo(() => (record ? (JSON.parse(record.snapshotJson) as RecorderTemplate) : null), [record]);
  const storedSets = useMemo(() => (record ? (JSON.parse(record.setsJson) as MockInputSet[]) : []), [record]);
  const locked = record !== null && record.setsLockedAt !== null;
  // 80I2B (owner ruling on 4a): once the sets are locked the tables show the locked values; edits kept after a
  // refusal are listed apart (keptEdits) and never shown as the test data.
  const currentSets = locked ? storedSets : editedSets ?? storedSets;
  const setViews = useMemo(() => (snapshot ? viewOfSets(snapshot, currentSets) : []), [snapshot, currentSets]);
  const unsavedDiffs = useMemo((): SetDifference[] => {
    if (editedSets === null) return [];
    try {
      return diffSets(storedSets, editedSets);
    } catch {
      return [];
    }
  }, [storedSets, editedSets]);
  const unsavedCount = unsavedDiffs.length;
  const hasIssues = Object.keys(issues).length > 0;
  const hasUnsaved = unsavedCount > 0 || hasIssues;
  const keptEdits = locked && hasUnsaved;
  const plan = useMemo(
    () => (record && snapshot && record.planJson !== null ? planView(snapshot, record.planJson) : null),
    [record, snapshot],
  );

  /**
   * Runs one service call; a refusal is shown as it is, on the page and in a toast, and the record is reloaded.
   * The unsaved edits are dropped only on success: after a refusal they, the typed texts and the issues stay
   * (80I2B, V70). `after` runs once the page is reloaded.
   */
  const run = async <T,>(
    workingText: string,
    action: () => Promise<T>,
    done: string | ((result: T) => string),
    after?: { onSuccess?: (result: T) => void; onRefused?: (message: string, reloaded: Loaded | null) => void },
  ) => {
    setWorking(workingText);
    setActionError(null);
    let outcome: { ok: true; result: T } | { ok: false; message: string };
    try {
      const result = await action();
      discardEdits();
      success(typeof done === 'function' ? done(result) : done);
      outcome = { ok: true, result };
    } catch (e: any) {
      const message = e?.message ?? String(e);
      setActionError(message);
      showError(message, 10000);
      outcome = { ok: false, message };
    }
    const reloaded = await load();
    if (outcome.ok) after?.onSuccess?.(outcome.result);
    else after?.onRefused?.(outcome.message, reloaded);
    setWorking(null);
  };

  const saveRanges = () => {
    if (!loaded) return;
    const chosen = DEFAULT_TEMPLATE_RANGES[rangeChoice];
    if (!chosen) {
      showError('Choose the default range set for this template first.');
      return;
    }
    if (loaded.ranges && !window.confirm(`Ranges are stored for this template. Replace them with "${chosen.label}"?`)) return;
    run(TEXT.working, () => templateVerificationService.saveRanges(templateId, { ...chosen.ranges, templateId }, uid), 'Ranges saved.');
  };

  const createDraft = () => {
    if (!latest) return;
    run(TEXT.generating, () => templateVerificationService.createDraft(templateId, latest.version, uid), 'Verification draft created.');
  };

  const editLeaf = (leaf: SetLeaf, input: string | boolean) => {
    if (!snapshot) return;
    const key = fieldKey(leaf.setId, leaf.path);
    if (typeof input === 'string') setTyped((t) => ({ ...t, [key]: input }));
    const result = applyLeafEdit(snapshot, currentSets, leaf.setId, leaf.keys, input);
    if ('issue' in result) {
      setIssues((all) => ({ ...all, [key]: result.issue }));
      return;
    }
    setIssues((all) => {
      const rest = { ...all };
      delete rest[key];
      return rest;
    });
    setEditedSets(result.sets);
  };

  const saveEdits = () => {
    if (!record || editedSets === null) return;
    const sets = editedSets;
    run(TEXT.working, () => templateVerificationService.saveSets(record.id, sets, uid), 'Edits saved.');
  };

  const lockSets = () => {
    if (!record || !window.confirm(`Lock the test data? ${TEXT.lockConfirm}`)) return;
    run(TEXT.working, () => templateVerificationService.lockSets(record.id, uid), 'Test data locked.');
  };

  const confirmSample = () => {
    if (!record) return;
    run(TEXT.working, () => templateVerificationService.confirmSample(record.id, uid), 'Sample confirmed.');
  };

  const deleteDraft = () => {
    if (!record || !window.confirm(TEXT.deleteConfirm)) return;
    const id = record.id;
    run(TEXT.working, () => templateVerificationService.deleteDraft(id, uid), 'Draft deleted.', {
      // 4d: the draft is gone but its photos could not all be removed - offer deleteLeftoverEvidence.
      onRefused: (message, reloaded) => {
        if (reloaded !== null && !reloaded.records.some((r) => r.id === id)) setLeftover({ id, message });
      },
    });
  };

  /** 4d: removes the photos a deleted draft left behind; on a refusal the state stays and the refusal is shown. */
  const deleteLeftoverPhotos = () => {
    if (!leftover) return;
    const { id } = leftover;
    run(TEXT.working, () => templateVerificationService.deleteLeftoverEvidence(id, uid), (n) => `${n} leftover photo(s) deleted.`, {
      onSuccess: () => setLeftover(null),
    });
  };

  /** 4c: deletes the calculator photos of the open draft that no stored hand value names. */
  const deleteUnusedPhotos = () => {
    if (!record || !window.confirm(TEXT.unusedPhotosConfirm)) return;
    const id = record.id;
    run(TEXT.working, () => templateVerificationService.deleteUnnamedEvidence(id, uid), unusedPhotosDone);
  };

  /** 80I3C (V99, V100, V101): a correction of the shown approved record, with its reason; asked first. */
  const startCorrection = () => {
    if (!record || !window.confirm(TEXT.correctionConfirm(record.id))) return;
    const { version } = record;
    const text = correctionText;
    run(TEXT.generating, () => templateVerificationService.createCorrection(templateId, version, text, uid), 'Correction draft created.', {
      onSuccess: () => setCorrectionText(''),
    });
  };

  /** 80I3C (V100, V104): the reason of a correction draft, changed by a holder of approve. */
  const saveReason = () => {
    if (!record || reasonText === null) return;
    const id = record.id;
    const text = reasonText;
    run(TEXT.working, () => templateVerificationService.setCorrectionReason(id, text, uid), 'Reason saved.', {
      onSuccess: () => setReasonText(null),
    });
  };

  const busy = working !== null;

  /**
   * 80J2 (V106, V108, V118, V119): builds and saves the report of `target`, read fresh at the click. Not run():
   * the unsaved set edits stay and the page is not reloaded.
   */
  const downloadReport = async (target: TemplateVerification) => {
    if (busy) return;
    setWorking('Building the report...');
    setActionError(null);
    setReportNote(null);
    try {
      const { downloadVerificationReport } = await import('../services/verificationReportDownload');
      const { fileName, logoMissing } = await downloadVerificationReport(target, userName);
      success(`Report ${fileName} downloaded.`);
      if (logoMissing) setReportNote('The company logo could not be downloaded; the report was made without it.');
    } catch (e: any) {
      const message = `The report could not be made: ${e?.message ?? String(e)}`;
      setActionError(message);
      showError(message, 10000);
    } finally {
      setWorking(null);
    }
  };

  const prepareReason = canPrepare ? null : noPermission(PREPARE);
  const storedReason = record?.correctionReason ?? '';
  const reasonBox = reasonText ?? storedReason;

  if (loading) return <div className="p-8 text-sm text-gray-400">Loading…</div>;

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          {/* App fix 41 (2026-12-16): back to the Template Verification list (open to preparers);
              Recorder Templates is Admin-only and sent non-admins to /jobs. */}
          <button type="button" className="text-xs text-gray-500 hover:text-gray-700" onClick={() => navigate('/template-verification')}>
            ← Template Verification
          </button>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">Template Verification</h1>
          {loaded && (
            <p className="text-sm text-gray-600 mt-1">
              {loaded.template.name}
              {latest ? ` — latest published version v${latest.version}` : ''}
            </p>
          )}
        </div>

        {loadError && <p className="text-sm text-red-600" role="alert">{loadError}</p>}
        {actionError && (
          <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2" role="alert" data-testid="action-error">
            {actionError}
          </p>
        )}
        {reportNote && (
          <p className="text-sm text-amber-800 border border-amber-200 bg-amber-50 rounded-lg px-3 py-2" data-testid="report-note">
            {reportNote}
          </p>
        )}
        {working && <p className="text-sm text-primary-700" role="status">{working}</p>}

        {leftover && (
          <section
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2"
            aria-label="Leftover calculator photos"
          >
            <p className="text-sm text-amber-900">{leftover.message}</p>
            <Action label="Delete leftover photos" onClick={deleteLeftoverPhotos} busy={busy} reason={prepareReason} />
          </section>
        )}

        {loaded && !latest && <p className="text-sm text-gray-600">{TEXT.noVersion}</p>}

        {loaded && latest && (
          <>
            <RangesSection
              loaded={loaded}
              templateId={templateId}
              rangeChoice={rangeChoice}
              setRangeChoice={setRangeChoice}
              onSave={saveRanges}
              reason={canSaveRanges ? null : noPermission(RANGES)}
              busy={busy}
              userName={userName}
            />

            {record === null && (
              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                <h2 className="text-sm font-semibold text-gray-900">Verification of v{latest.version}</h2>
                <p className="text-sm text-gray-600">{TEXT.noRecord}</p>
                <Action
                  label="Create verification draft"
                  onClick={createDraft}
                  busy={busy}
                  reason={
                    prepareReason ??
                    (loaded.rangesError !== null ? TEXT.rangesUnreadable : loaded.ranges === null ? TEXT.rangesFirst : null)
                  }
                />
              </section>
            )}

            {record !== null && (
              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-4" aria-label="Verification record">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900">Verification {record.id}</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Status: <span className="font-semibold uppercase">{record.status}</span>
                      {record.status === 'draft' && ` · created ${when(record.createdAt)} by ${userName(record.createdBy)}`}
                    </p>
                  </div>
                  <div className="flex items-start gap-3 flex-wrap">
                    <Action label="Download report" onClick={() => downloadReport(record)} busy={busy} reason={null} className={SECONDARY} />
                    {record.status === 'draft' && (
                      <>
                        {locked && record.sampleConfirmedAt !== null && (
                          <Action
                            label="Delete unused photos"
                            onClick={deleteUnusedPhotos}
                            busy={busy}
                            reason={prepareReason}
                            className={SECONDARY}
                          />
                        )}
                        <Action label="Delete draft" onClick={deleteDraft} busy={busy} reason={prepareReason} className={DANGER} />
                      </>
                    )}
                  </div>
                </div>

                {record.status !== 'draft' && <SignedRecord record={record} />}

                {record.status !== 'draft' && snapshot && (
                  <ReviewSection
                    key={`review-${record.id}`}
                    record={record}
                    template={snapshot}
                    userName={userName}
                    confirmations={cpConfirmations}
                    onEntriesLoaded={setReviewEntries}
                  />
                )}

                {record.status === 'draft' && snapshot && (
                  <>
                    {!locked && (
                      <div className="space-y-2">
                        <p className="text-sm text-gray-700">
                          Test data: {storedSets.length} sets. Check the values; edit any that should be different, then save
                          and lock them.
                        </p>
                        <div className="flex items-center gap-3 flex-wrap">
                          <Action
                            label="Save edits"
                            onClick={saveEdits}
                            busy={busy}
                            reason={prepareReason ?? (hasIssues ? TEXT.fixIssues : unsavedCount === 0 ? TEXT.noEdits : null)}
                          />
                          <Action
                            label="Discard edits"
                            onClick={discardEdits}
                            busy={busy}
                            className={SECONDARY}
                            reason={hasUnsaved || editedSets !== null ? null : TEXT.noEdits}
                          />
                          <Action
                            label="Lock test data"
                            onClick={lockSets}
                            busy={busy}
                            reason={prepareReason ?? (hasUnsaved ? TEXT.editsFirst : null)}
                          />
                          {unsavedCount > 0 && (
                            <span className="text-xs text-amber-700">{unsavedCount} unsaved edit{unsavedCount === 1 ? '' : 's'}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {locked && record.setsLockedAt && (
                      <p className="text-sm text-gray-700">
                        Test data locked {when(record.setsLockedAt)} by {userName(record.setsLockedBy)}.
                      </p>
                    )}

                    {keptEdits && (
                      <KeptEditsList
                        diffs={unsavedDiffs}
                        issues={issues}
                        typed={typed}
                        template={snapshot}
                        sets={storedSets}
                        onDiscard={discardEdits}
                        busy={busy}
                      />
                    )}

                    <SetEditsList edits={record.setEdits} template={snapshot} sets={storedSets} userName={userName} />

                    <SetsTables
                      views={setViews}
                      template={snapshot}
                      editable={!locked && canPrepare && !busy}
                      typed={typed}
                      issues={locked ? {} : issues}
                      onEdit={editLeaf}
                    />

                    {locked && plan && (
                      <section className="space-y-3" aria-label="Hand-calculation sample">
                        <h3 className="text-sm font-semibold text-gray-900">Hand-calculation sample</h3>
                        <p className="text-sm text-gray-700" data-testid="plan-totals">
                          {plan.totals.items} formulas, {plan.totals.outcomes} branch outcomes, {plan.totals.steps} steps
                        </p>
                        <PlanTable rows={plan.rows} />
                        {record.sampleConfirmedAt === null ? (
                          <Action label="Confirm sample" onClick={confirmSample} busy={busy} reason={prepareReason} />
                        ) : (
                          <p className="text-sm text-emerald-700">
                            Sample confirmed {when(record.sampleConfirmedAt)} by {userName(record.sampleConfirmedBy)}.
                          </p>
                        )}
                      </section>
                    )}

                    {locked && record.sampleConfirmedAt !== null && record.planJson !== null && (
                      <>
                        <HandEntrySection
                          record={record}
                          template={snapshot}
                          canPrepare={canPrepare}
                          uid={uid}
                          userName={userName}
                          onEntriesChange={setHandEntries}
                        />
                        <PreparerSection
                          record={record}
                          entries={handEntries}
                          canPrepare={canPrepare}
                          uid={uid}
                          signerName={uid ? userName(uid).trim() : ''}
                          signerPosition={currentUser?.position?.trim() ?? ''}
                          onChanged={async () => {
                            await load();
                          }}
                        />
                      </>
                    )}
                  </>
                )}

                {(record.status === 'draft' || record.status === 'prepared' || record.status === 'approved') && snapshot && (
                  <CpConfirmationSection
                    key={record.id}
                    record={record}
                    template={snapshot}
                    canApprove={canApprove}
                    uid={uid}
                    userName={userName}
                    onConfirmationsChange={setCpConfirmations}
                    onRecordChanged={async () => {
                      await load();
                    }}
                  />
                )}

                {record.status === 'prepared' && snapshot && (
                  <ApproveSection
                    key={`approval-${record.id}`}
                    record={record}
                    template={snapshot}
                    entries={reviewEntries}
                    confirmations={cpConfirmations}
                    canApprove={canApprove}
                    uid={uid}
                    signerName={uid ? userName(uid).trim() : ''}
                    signerPosition={currentUser?.position?.trim() ?? ''}
                    onChanged={async () => {
                      await load();
                    }}
                  />
                )}

                <ReturnToDraftSection
                  key={`return-${record.id}`}
                  record={record}
                  allowed={canPrepare || canApprove}
                  uid={uid}
                  onChanged={async () => {
                    await load();
                  }}
                />
                <ReturnsToDraftHistory record={record} userName={userName} />
              </section>
            )}

            {record !== null && (record.status === 'approved' || record.correctionNo >= 2) && (
              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-3" aria-label="Correction">
                <h2 className="text-sm font-semibold text-gray-900">Correction</h2>
                {record.correctionNo >= 2 && (
                  <div className="space-y-2">
                    <CorrectionLine record={record} />
                    {record.status === 'draft' && canApprove ? (
                      <div className="space-y-2">
                        <label className="block text-sm text-gray-700">
                          Reason for the correction
                          <textarea
                            className="input text-sm w-full mt-1"
                            rows={3}
                            value={reasonBox}
                            onChange={(e) => setReasonText(e.target.value)}
                            disabled={busy}
                          />
                        </label>
                        <Action
                          label="Save reason"
                          onClick={saveReason}
                          busy={busy}
                          reason={
                            reasonBox.trim() === ''
                              ? TEXT.reasonFirst
                              : reasonBox.trim() === storedReason
                                ? TEXT.reasonUnchanged
                                : null
                          }
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">{record.status === 'draft' ? TEXT.reasonApproverOnly : TEXT.reasonFrozen}</p>
                    )}
                  </div>
                )}
                {record.status === 'approved' && (
                  <div className="space-y-2">
                    <label className="block text-sm text-gray-700">
                      Reason for the correction
                      <textarea
                        className="input text-sm w-full mt-1"
                        rows={3}
                        value={correctionText}
                        onChange={(e) => setCorrectionText(e.target.value)}
                        disabled={busy}
                      />
                    </label>
                    <Action
                      label="Start a correction"
                      onClick={startCorrection}
                      busy={busy}
                      reason={!canApprove ? noPermission(APPROVE) : correctionText.trim() === '' ? TEXT.reasonFirst : null}
                    />
                  </div>
                )}
              </section>
            )}

            {others.length > 0 && (
              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
                <h2 className="text-sm font-semibold text-gray-900">Other verification records of this template</h2>
                <table className="text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500">
                      <th className="pr-6 font-medium">Record</th>
                      <th className="pr-6 font-medium">Status</th>
                      <th className="pr-6 font-medium">Note</th>
                      <th className="font-medium">
                        <span className="sr-only">View</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {others.map((r) => {
                      const by = supersededBy(r.id);
                      return (
                        <tr key={r.id}>
                          <td className="pr-6 font-mono text-xs">{r.id}</td>
                          <td className="pr-6 uppercase text-xs">{r.status}</td>
                          <td className="pr-6 text-xs text-gray-600">{by ? `Superseded by ${by.id}` : ''}</td>
                          <td className="py-0.5">
                            {r.status === 'approved' && (
                              <button type="button" className={SECONDARY} onClick={() => setViewedId(r.id)} disabled={busy}>
                                Open
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            )}

            {viewed !== null && viewedSnapshot !== null && (
              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-4" aria-label="Viewed record">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <h2 className="text-sm font-semibold text-gray-900">{viewed.id} (read only)</h2>
                  <div className="flex items-start gap-3 flex-wrap">
                    <Action label="Download report" onClick={() => downloadReport(viewed)} busy={busy} reason={null} className={SECONDARY} />
                    <button type="button" className={SECONDARY} onClick={() => setViewedId(null)} disabled={busy}>
                      Close
                    </button>
                  </div>
                </div>
                <SignedRecord record={viewed} />
                {viewed.correctionNo >= 2 && <CorrectionLine record={viewed} />}
                <ReviewSection
                  key={`viewed-review-${viewed.id}`}
                  record={viewed}
                  template={viewedSnapshot}
                  userName={userName}
                  confirmations={null}
                />
                <CpConfirmationSection
                  key={`viewed-cp-${viewed.id}`}
                  record={viewed}
                  template={viewedSnapshot}
                  canApprove={false}
                  uid={uid}
                  userName={userName}
                />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const RangesSection: React.FC<{
  loaded: Loaded;
  templateId: string;
  rangeChoice: number;
  setRangeChoice: (i: number) => void;
  onSave: () => void;
  reason: string | null;
  busy: boolean;
  userName: (uid: string | null) => string;
}> = ({ loaded, templateId, rangeChoice, setRangeChoice, onSave, reason, busy, userName }) => {
  const stored = loaded.ranges;
  const storedDefault = stored
    ? DEFAULT_TEMPLATE_RANGES.find((d) => JSON.stringify({ ...d.ranges, templateId }) === JSON.stringify(stored.ranges))
    : undefined;
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
      <h2 className="text-sm font-semibold text-gray-900">Ranges</h2>
      {loaded.rangesError !== null && <p className="text-sm text-red-600">{loaded.rangesError}</p>}
      {stored ? (
        <div className="space-y-1">
          <p className="text-sm text-gray-700">
            Ranges stored {when(stored.updatedAt)} by {userName(stored.updatedBy)}
            {storedDefault ? ` (the default set "${storedDefault.label}")` : ''}.
          </p>
          <details>
            <summary className="text-xs text-gray-500 cursor-pointer">Show the stored ranges</summary>
            <pre className="text-[11px] bg-gray-50 border border-gray-100 rounded p-2 overflow-auto max-h-96" data-testid="stored-ranges">
              {JSON.stringify(stored.ranges, null, 2)}
            </pre>
          </details>
        </div>
      ) : (
        loaded.rangesError === null && <p className="text-sm text-gray-600">{TEXT.noRanges}</p>
      )}
      <div className="flex items-center gap-3 flex-wrap">
        <label className="text-sm text-gray-700 flex items-center gap-2">
          Default range set
          <select
            className="input text-sm"
            value={rangeChoice}
            onChange={(e) => setRangeChoice(Number(e.target.value))}
            disabled={busy}
          >
            {rangeChoice < 0 && <option value={-1}>— Choose a range set —</option>}
            {DEFAULT_TEMPLATE_RANGES.map((d, i) => (
              <option key={d.label} value={i}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <Action label="Save ranges" onClick={onSave} busy={busy} reason={reason} className={SECONDARY} />
      </div>
    </section>
  );
};

const SignedRecord: React.FC<{ record: TemplateVerification }> = ({ record }) => {
  const line = (title: string, signature: VerificationSignature | null) =>
    signature ? (
      <p className="text-sm text-gray-700">
        {title}: {signature.signerName}, {when(signature.signedDate)}
      </p>
    ) : null;
  return (
    <div className="space-y-1">
      {line('Prepared by', record.preparedSignature)}
      {line('Approved by', record.approvedSignature)}
    </div>
  );
};

/** 80I3C (V100): what a correction corrects, and its stored reason. */
const CorrectionLine: React.FC<{ record: TemplateVerification }> = ({ record }) => (
  <div className="space-y-1">
    <p className="text-sm text-gray-700" data-testid="correction-line">
      {`Correction ${record.correctionNo - 1} of v${record.version}: corrects ${record.supersedes ?? '(none stored)'}`}
    </p>
    <p className="text-sm text-gray-700 whitespace-pre-wrap" data-testid="correction-reason">
      {`Reason: ${record.correctionReason ?? '(none stored)'}`}
    </p>
  </div>
);

const SetEditsList: React.FC<{
  edits: SetEdit[];
  template: RecorderTemplate;
  sets: MockInputSet[];
  userName: (uid: string | null) => string;
}> = ({ edits, template, sets, userName }) => {
  if (edits.length === 0) return <p className="text-xs text-gray-500">No value of the test data has been edited.</p>;
  const whereOf = (edit: SetEdit): string => {
    const set = sets.find((s) => s.setId === edit.setId);
    if (!set) return edit.path;
    try {
      return editableLeaves(template, set).find((leaf) => leaf.path === edit.path)?.where ?? edit.path;
    } catch {
      return edit.path;
    }
  };
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold text-gray-900">Edited values</h3>
      <table className="text-xs w-full" aria-label="Edited values">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="pr-3 font-medium">Set</th>
            <th className="pr-3 font-medium">Where</th>
            <th className="pr-3 font-medium">Original → new</th>
            <th className="pr-3 font-medium">By</th>
            <th className="font-medium">When</th>
          </tr>
        </thead>
        <tbody>
          {edits.map((edit) => (
            <tr key={`${edit.setId}|${edit.path}`}>
              <td className="pr-3">{edit.setId}</td>
              <td className="pr-3">{whereOf(edit)}</td>
              <td className="pr-3 font-mono">
                {edit.originalJson} → {edit.valueJson}
              </td>
              <td className="pr-3">{userName(edit.editedBy)}</td>
              <td>{when(edit.editedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** 80I2B (ruling on 4a): unsaved edits kept after a refusal once the sets are locked, listed apart from the test data. */
const KeptEditsList: React.FC<{
  diffs: SetDifference[];
  issues: Record<string, string>;
  typed: Record<string, string>;
  template: RecorderTemplate;
  sets: MockInputSet[];
  onDiscard: () => void;
  busy: boolean;
}> = ({ diffs, issues, typed, template, sets, onDiscard, busy }) => {
  const whereOf = (setId: string, path: string): string => {
    const set = sets.find((s) => s.setId === setId);
    if (!set) return path;
    try {
      return editableLeaves(template, set).find((leaf) => leaf.path === path)?.where ?? path;
    } catch {
      return path;
    }
  };
  const issueKeys = Object.keys(issues);
  return (
    <section className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2" aria-label={TEXT.keptEditsTitle}>
      <h3 className="text-sm font-semibold text-amber-900">{TEXT.keptEditsTitle}</h3>
      <p className="text-xs text-amber-900">{TEXT.keptEditsLocked}</p>
      <table className="text-xs w-full">
        <thead>
          <tr className="text-left text-amber-800">
            <th className="pr-3 font-medium">Set</th>
            <th className="pr-3 font-medium">Where</th>
            <th className="font-medium">Original → typed</th>
          </tr>
        </thead>
        <tbody>
          {diffs.map((diff) => (
            <tr key={fieldKey(diff.setId, diff.path)} data-testid="kept-edit">
              <td className="pr-3">{diff.setId}</td>
              <td className="pr-3">{whereOf(diff.setId, diff.path)}</td>
              <td className="font-mono">
                {diff.originalJson} → {diff.valueJson}
              </td>
            </tr>
          ))}
          {issueKeys.map((key) => {
            const [setId, path] = key.split('|');
            return (
              <tr key={key} data-testid="kept-edit">
                <td className="pr-3">{setId}</td>
                <td className="pr-3">{whereOf(setId, path)}</td>
                <td>
                  <span className="font-mono">"{typed[key] ?? ''}"</span> <span className="text-red-600">{issues[key]}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button type="button" className={SECONDARY} onClick={onDiscard} disabled={busy}>
        Discard edits
      </button>
    </section>
  );
};

const SetsTables: React.FC<{
  views: SetView[];
  template: RecorderTemplate;
  editable: boolean;
  typed: Record<string, string>;
  issues: Record<string, string>;
  onEdit: (leaf: SetLeaf, input: string | boolean) => void;
}> = ({ views, template, editable, typed, issues, onEdit }) => (
  <div className="space-y-2">
    <h3 className="text-sm font-semibold text-gray-900">Test data</h3>
    {views.map(({ set, leaves, error }) => {
      const groups: Array<{ group: string; leaves: SetLeaf[] }> = [];
      for (const leaf of leaves ?? []) {
        const group = groupOf(leaf);
        const found = groups.find((g) => g.group === group);
        if (found) found.leaves.push(leaf);
        else groups.push({ group, leaves: [leaf] });
      }
      const setIssues = (leaves ?? []).filter((leaf) => issues[fieldKey(leaf.setId, leaf.path)] !== undefined).length;
      return (
        <details key={set.setId} className="rounded-lg border border-gray-100">
          <summary className="px-3 py-2 text-sm font-semibold text-gray-800 cursor-pointer">
            <span>{set.setId}</span>
            {setIssues > 0 && <span className="ml-2 text-xs text-red-600">{setIssues} value(s) to correct</span>}
          </summary>
          <div className="px-3 pb-3 space-y-3">
            {error !== null && <p className="text-sm text-red-600">{error}</p>}
            {groups.map(({ group, leaves: groupLeaves }) => (
              <table key={group} className="text-xs w-full" aria-label={`${set.setId} ${groupTitle(group, template)}`}>
                <caption className="text-left text-xs font-semibold text-gray-600 py-1">{groupTitle(group, template)}</caption>
                <tbody>
                  {groupLeaves.map((leaf) => {
                    const key = fieldKey(leaf.setId, leaf.path);
                    const issue = issues[key];
                    const label = `${leaf.setId}: ${leaf.where}`;
                    return (
                      <tr key={key} className="border-t border-gray-50 align-top">
                        <td className="pr-3 py-0.5 text-gray-600 w-1/2">{leaf.where}</td>
                        <td className="py-0.5">
                          {editable && leaf.editable ? (
                            leaf.kind === 'boolean' ? (
                              <input type="checkbox" aria-label={label} checked={leaf.value === true} onChange={(e) => onEdit(leaf, e.target.checked)} />
                            ) : (
                              <input
                                type="text"
                                aria-label={label}
                                className={`input text-xs py-0.5 w-48 ${issue ? 'border-red-400' : ''}`}
                                value={typed[key] ?? boxText(leaf.value)}
                                onChange={(e) => onEdit(leaf, e.target.value)}
                              />
                            )
                          ) : (
                            <span className="font-mono">{shownLeaf(leaf)}</span>
                          )}
                          {issue && <p className="text-xs text-red-600 mt-0.5">{issue}</p>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ))}
          </div>
        </details>
      );
    })}
  </div>
);

const PlanTable: React.FC<{ rows: PlanStepRow[] }> = ({ rows }) => (
  <table className="text-xs w-full" aria-label="Plan steps">
    <thead>
      <tr className="text-left text-gray-500">
        <th className="pr-3 font-medium">Step</th>
        <th className="pr-3 font-medium">Set</th>
        <th className="pr-3 font-medium">Direction</th>
        <th className="pr-3 font-medium">Row</th>
        <th className="pr-3 font-medium">Formula name</th>
        <th className="pr-3 font-medium">Formula</th>
        <th className="font-medium">Functions called</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.stepNo} className="border-t border-gray-50 align-top" data-testid="plan-row">
          <td className="pr-3">{row.stepNo}</td>
          <td className="pr-3">{row.setId}</td>
          <td className="pr-3">{row.direction}</td>
          <td className="pr-3">{row.row}</td>
          <td className="pr-3">{row.label}</td>
          <td className="pr-3 font-mono">{row.readable}</td>
          <td>{row.functionsCalled.join(', ')}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
