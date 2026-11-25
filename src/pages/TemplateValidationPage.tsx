/**
 * TemplateValidationPage.tsx
 *
 * Phase 79B (ADR-018 D11; owner rulings R17, R20): the Validation Dossier of a
 * Recorder Template's LATEST published version. An admin runs the built-in
 * Reference Cases on it and saves the result as a draft, runs them again
 * (replacing the draft) or deletes the draft, and reads the stored evidence:
 * per case the counts, the comparison lines, what was not checked, and the
 * stored Calculation Trace of any value.
 *
 * Phase 79C (owner rulings R21-R26): the admin writes the deviations of a draft
 * (kept on screen until 'Save deviations') and signs it with RecordSignOffModal.
 * Sign dossier is disabled, with the reason, for everything signDossier refuses
 * (validationDossierBuild.ts holds the shared checks), and the service is given
 * the updatedAt of the dossier on screen, so a draft changed meanwhile is refused.
 * Phase 79D (R35-R39): the page shows the latest version's record with the highest correctionNo; its newest signed
 * record is corrected with a written reason (copied deviations, reason editable on the draft); Run again / Delete warn first.
 * Phase 80B (R46, R49, R52, R53) showed the SHA-256 of a full-results file and two report downloads; Phase 80J3 (V121)
 * removed them: the app no longer makes a report of an old validation record (src/services/validationReport/ is unused).
 * Phase 80D (R64, R69-R72): the Platform Validation Report the record relies on - written and saved on the draft (any
 * correctionNo), required before signing, shown in the header of every record; frozen once signed.
 *
 * Firestore only through recorderTemplateService and validationDossierService.
 * The stored evidence is read through dossierView.ts, which refuses anything
 * it cannot place exactly; the page then says so instead of showing it.
 * Loaded lazily by App.tsx (it brings the 3,498-line built-in case).
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { recorderTemplateService } from '../services/recorderTemplateService';
import { validationDossierService } from '../services/validationDossierService';
import { BUILT_IN_REFERENCE_CASES } from '../services/referenceCases';
import {
  failedCasesWithoutDeviation,
  LEGACY_WORKBOOK_STATEMENT,
  legacyCasesWithoutStatement,
  signatureDataRoom,
} from '../services/validationDossierBuild';
import { readDossierView, refName, traceFor, type DossierCaseView, type DossierDirectionView } from '../services/dossierView';
import type { ComparisonLine } from '../services/referenceCaseComparison';
import { DossierTraceViewer, type DossierTraceViewerProps } from '../modules/validation/components/DossierTraceViewer';
import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';
import { useUsers } from '../hooks/useUsers';
import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion } from '../types';
import type { DossierDeviation, DossierDirectionTrace, DossierSignature, ValidationDossier } from '../types/validationDossier';

/**
 * Owner ruling R6 (79B, Option C): a case from a legacy workbook shows only that
 * the application reproduces that workbook. The screen says so in writing. Owner
 * ruling R23 (79C): the signed dossier stores the sentence too, as the case's
 * `sourceStatement`; the constant moved to validationDossierBuild.ts, which writes
 * it, and is exported here under the same name. The screen shows the stored
 * sentence, and the constant for a draft stored before 79C (which cannot be signed).
 */
export { LEGACY_WORKBOOK_STATEMENT } from '../services/validationDossierBuild';

type LineFilter = 'all' | 'failed' | 'deviation';

interface Loaded {
  template: RecorderTemplate;
  latest: RecorderTemplateVersion | null;
  dossier: ValidationDossier | null;
  traces: DossierDirectionTrace[];
  others: ValidationDossier[];
  /** 79D: every validation record of the template (for the "Replaced by" column). */
  all: ValidationDossier[];
}

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';

/** Full precision: String() of a number, never rounded; a text in quotes. */
function shown(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '(no value)';
  return typeof value === 'string' ? `"${value}"` : String(value);
}

function when(date: Date): string {
  return date.toLocaleString();
}

/** The record page's words for a blank Position (RecordEntryPage.tsx positionGateReason). */
const POSITION_BLANK = 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.';

/** 80D (R64): why Sign is disabled while the stored Platform Validation Report is null or blank, or while it has an unsaved edit. */
const PLATFORM_REPORT_NOT_FILLED = 'The Platform Validation Report is not filled in. Fill it in and save it, then sign.';
const PLATFORM_REPORT_UNSAVED = 'Save or discard the change to the Platform Validation Report first.';
/** 80D (R70): the hint under the input; the form of the text is not checked. */
const PLATFORM_REPORT_HINT =
  "The file name of the Platform Validation Report (in docs/validation-reports) for the app release this record's cases " +
  'were run on, e.g. platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';

/** D1, D2, ...: one more than the highest number in use. */
function nextDeviationId(deviations: DossierDeviation[]): string {
  const numbers = deviations
    .map((d) => /^D(\d+)$/.exec(d.id))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => Number(m[1]));
  return `D${Math.max(0, ...numbers) + 1}`;
}

/** The deviation being written: a new one (`isNew`) or an edit of the one with `id`. */
interface DeviationForm {
  id: string;
  isNew: boolean;
  text: string;
  appliesTo: string;
}

export const TemplateValidationPage: React.FC = () => {
  const { templateId = '' } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const { users } = useUsers();

  // The dossier stores uids (createdBy / updatedBy); show the person's name, as
  // InstrumentLogEntryPage.tsx does: display name, else first + last name, else the uid.
  const userName = (uid: string): string => {
    const u = users.find((x) => x.uid === uid);
    if (!u) return uid || '—';
    return u.displayName?.trim() || `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.email || uid;
  };

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [viewer, setViewer] = useState<Omit<DossierTraceViewerProps, 'onClose'> | null>(null);
  // 79C: deviation changes kept on screen until 'Save deviations' (null = none), the
  // deviation being written, and whether the sign-off modal is open.
  const [editedDeviations, setEditedDeviations] = useState<DossierDeviation[] | null>(null);
  const [deviationForm, setDeviationForm] = useState<DeviationForm | null>(null);
  const [signing, setSigning] = useState(false);
  // 79D: the reason of a correction draft being changed (null = not being changed), and the
  // "Correct this validation record" form (null = closed) with its on-screen refusal.
  const [reasonEdit, setReasonEdit] = useState<string | null>(null);
  const [correctForm, setCorrectForm] = useState<string | null>(null);
  const [correctFormError, setCorrectFormError] = useState<string | null>(null);
  // 80D (R69): the Platform Validation Report of a draft being written (null = not being changed).
  const [platformReportEdit, setPlatformReportEdit] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [template, versions] = await Promise.all([
        recorderTemplateService.getTemplateById(templateId),
        recorderTemplateService.getAllVersions(templateId),
      ]);
      if (!template) throw new Error(`Recorder template '${templateId}' was not found.`);
      // R20: the latest published version = the highest version number.
      const latest = versions.reduce<RecorderTemplateVersion | null>((top, v) => (!top || v.version > top.version ? v : top), null);
      let dossier: ValidationDossier | null = null;
      let traces: DossierDirectionTrace[] = [];
      let others: ValidationDossier[] = [];
      let all: ValidationDossier[] = [];
      if (latest) {
        const id = `${templateId}_v${latest.version}`;
        const [found, listed] = await Promise.all([
          validationDossierService.getDossier(id),
          validationDossierService.listDossiers(templateId),
        ]);
        all = listed;
        // 79D (3a): the record shown is the latest version's record with the highest correctionNo
        // (R36 keeps the history one line, so that is its newest signed record or its one open draft).
        const newest = listed
          .filter((d) => d.version === latest.version)
          .reduce<ValidationDossier | null>((top, d) => (!top || d.correctionNo > top.correctionNo ? d : top), null);
        dossier = newest && newest.id !== id ? ((await validationDossierService.getDossier(newest.id)) ?? found) : found;
        const shownId = dossier ? dossier.id : id;
        others = listed.filter((d) => d.id !== shownId);
        if (dossier) traces = await validationDossierService.getDossierTraces(dossier.id);
      }
      setLoaded({ template, latest, dossier, traces, others, all });
    } catch (e: any) {
      const message = e?.message || 'Failed to load the validation record';
      setLoadError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId]);

  useEffect(() => {
    load();
  }, [load]);

  const latest = loaded?.latest ?? null;
  const dossier = loaded?.dossier ?? null;

  // A dossier read again (saved, rebuilt, signed, deleted) starts with no unsaved deviation change.
  const dossierVersion = dossier ? `${dossier.id}@${dossier.updatedAt.getTime()}@${dossier.status}` : '';
  useEffect(() => {
    setEditedDeviations(null);
    setDeviationForm(null);
    setSigning(false);
  }, [dossierVersion]);

  // 79D: another record shown (a correction started or deleted, a draft signed) closes the reason
  // and correction forms. Saving the deviations does not: the stored reason is unchanged by it.
  const dossierIdentity = dossier ? `${dossier.id}@${dossier.status}` : '';
  useEffect(() => {
    setReasonEdit(null);
    setCorrectForm(null);
    setCorrectFormError(null);
    setPlatformReportEdit(null); // 80D: as the reason
  }, [dossierIdentity]);

  const deviations = editedDeviations ?? dossier?.deviations ?? [];
  const deviationsChanged = editedDeviations !== null || deviationForm !== null;
  const reasonChanged = reasonEdit !== null;
  // 80D (R64): the STORED value decides signing; an unsaved edit blocks Sign.
  const platformReportChanged = platformReportEdit !== null;
  const platformReportBlank = (dossier?.platformValidationReport ?? '').trim() === '';

  // 79C Task 3b: who signs, and the room their signature has (signatureDataRoom, as signDossier measures).
  const uid = currentUser?.uid ?? '';
  const signerName = uid ? userName(uid).trim() : '';
  const signerPosition = currentUser?.position?.trim() ?? '';
  const signatureRoom = useMemo(
    () =>
      dossier?.status === 'draft' && uid
        ? signatureDataRoom(dossier, uid, {
            signerName,
            ...(signerPosition ? { signerPosition } : {}),
            signedDate: new Date(),
          })
        : 0,
    [dossier, uid, signerName, signerPosition],
  );
  const signBlockedBy: string[] = [];
  if (dossier?.status === 'draft') {
    if (!uid) signBlockedBy.push('You are not signed in.');
    if (!signerPosition) signBlockedBy.push(POSITION_BLANK);
    if (deviationsChanged) signBlockedBy.push('Save or discard the deviation changes first.');
    if (reasonChanged) signBlockedBy.push('Save or discard the change to the reason for correction first.');
    if (platformReportChanged) signBlockedBy.push(PLATFORM_REPORT_UNSAVED);
    // The SAVED value: signDossier checks what is stored (R64).
    if (platformReportBlank) signBlockedBy.push(PLATFORM_REPORT_NOT_FILLED);
    // The SAVED deviations: signDossier checks what is stored.
    for (const caseId of failedCasesWithoutDeviation(dossier.cases, dossier.deviations)) {
      signBlockedBy.push(
        `Case ${caseId} did not pass and no saved deviation names it in 'Applies to'. ` +
          'Record why the difference is acceptable as a deviation, then save it.',
      );
    }
    for (const caseId of legacyCasesWithoutStatement(dossier.cases)) {
      signBlockedBy.push(
        `Case ${caseId} was stored before the R6 statement was kept with the evidence. ` +
          "Run the reference cases again first ('Run again').",
      );
    }
    if (uid && signatureRoom === 0) signBlockedBy.push('This validation record is too large to hold any signature.');
    if (working) signBlockedBy.push('Wait for the current work to finish.');
  }

  const cases = useMemo(
    () => (latest ? BUILT_IN_REFERENCE_CASES.filter((c) => c.templateName === latest.snapshot.name).map((c) => c.referenceCase) : []),
    [latest],
  );

  const view = useMemo((): { cases: DossierCaseView[] } | { error: string } | null => {
    if (!loaded?.dossier) return null;
    try {
      return { cases: readDossierView(loaded.dossier, loaded.traces) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [loaded]);

  /**
   * 79D (R39): before Run again or Delete draft throws away unsaved changes (deviations, the reason
   * for correction), ask. True when there is nothing unsaved or the admin agrees.
   */
  const throwAwayUnsaved = (action: string): boolean => {
    const what = [
      deviationsChanged ? 'the deviations' : null,
      reasonChanged ? 'the reason for correction' : null,
      platformReportChanged ? 'the Platform Validation Report' : null, // 80D
    ].filter((w): w is string => w !== null);
    if (what.length === 0) return true;
    return window.confirm(`${action} throws away your unsaved changes to ${what.join(' and ')}. Throw them away?`);
  };

  const run = async (replace: boolean) => {
    if (!latest || cases.length === 0) return;
    // 79D (3d): Run again on a correction draft rebuilds that draft (saveCorrectionDraft).
    const correction = replace && dossier !== null && dossier.correctionNo >= 2 ? dossier : null;
    const id = correction ? correction.id : `${templateId}_v${latest.version}`;
    if (replace && !throwAwayUnsaved('Run again')) return;
    if (replace && !window.confirm(`Run the reference cases again on v${latest.version}? This replaces the draft "${id}" and its stored evidence.`)) return;
    if (!currentUser?.uid) {
      showError('You are not signed in.');
      return;
    }
    setWorking(true);
    try {
      if (correction) await validationDossierService.saveCorrectionDraft(correction.id, cases, currentUser.uid);
      else await validationDossierService.saveDraft(templateId, latest.version, cases, currentUser.uid);
      success(`Draft "${id}" saved`);
      setReasonEdit(null);
      setPlatformReportEdit(null);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to save the draft');
    } finally {
      setWorking(false);
    }
  };

  const remove = async () => {
    if (!dossier) return;
    if (!throwAwayUnsaved('Delete draft')) return;
    if (!window.confirm(`Delete the draft "${dossier.id}" and its trace documents? This cannot be undone.`)) return;
    setWorking(true);
    try {
      await validationDossierService.deleteDraft(dossier.id);
      success(`Draft "${dossier.id}" deleted`);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to delete the draft');
    } finally {
      setWorking(false);
    }
  };

  // -- 79D Task 3c: starting a correction; 3b: the reason of a correction draft ----------

  const startCorrection = async () => {
    if (!dossier || dossier.status !== 'signed' || correctForm === null) return;
    const reason = correctForm.trim();
    if (!reason) {
      setCorrectFormError('Write the reason for the correction first: a correction needs a written reason (R37).');
      return;
    }
    if (!uid) {
      showError('You are not signed in.');
      return;
    }
    setCorrectFormError(null);
    setWorking(true);
    try {
      const started = await validationDossierService.startCorrection(dossier.id, cases, uid, reason);
      success(`Correction "${started.id}" of "${dossier.id}" started`);
      setCorrectForm(null);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to start the correction');
    } finally {
      setWorking(false);
    }
  };

  const saveReason = async () => {
    if (!dossier || reasonEdit === null || !reasonEdit.trim()) return;
    if (!uid) {
      showError('You are not signed in.');
      return;
    }
    setWorking(true);
    try {
      await validationDossierService.setCorrectionReason(dossier.id, reasonEdit, uid);
      success(`Reason for correction of "${dossier.id}" saved`);
      setReasonEdit(null);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to save the reason for correction');
    } finally {
      setWorking(false);
    }
  };

  // -- 80D Task 2a: the Platform Validation Report of a draft (R64, R69) ------------------

  const savePlatformReport = async () => {
    if (!dossier || platformReportEdit === null || !platformReportEdit.trim() || deviationsChanged) return;
    if (!uid) {
      showError('You are not signed in.');
      return;
    }
    setWorking(true);
    try {
      await validationDossierService.setPlatformValidationReport(dossier.id, platformReportEdit, uid);
      success(`Platform Validation Report of "${dossier.id}" saved`);
      setPlatformReportEdit(null);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to save the Platform Validation Report');
    } finally {
      setWorking(false);
    }
  };

  // -- 79C Task 3a: deviations, kept on screen until saved -----------------------------

  const openNewDeviation = () =>
    setDeviationForm({ id: nextDeviationId(deviations), isNew: true, text: '', appliesTo: '' });
  const openEditDeviation = (d: DossierDeviation) =>
    setDeviationForm({ id: d.id, isNew: false, text: d.text, appliesTo: d.appliesTo ?? '' });
  const keepDeviationForm = () => {
    if (!deviationForm || !deviationForm.text.trim()) return;
    const entry: DossierDeviation = {
      id: deviationForm.id,
      text: deviationForm.text,
      appliesTo: deviationForm.appliesTo.trim() || null,
    };
    setEditedDeviations(
      deviationForm.isNew ? [...deviations, entry] : deviations.map((d) => (d.id === entry.id ? entry : d)),
    );
    setDeviationForm(null);
  };
  const removeDeviation = (id: string) => setEditedDeviations(deviations.filter((d) => d.id !== id));
  const discardDeviations = () => {
    setEditedDeviations(null);
    setDeviationForm(null);
  };

  const saveDeviations = async () => {
    if (!dossier || editedDeviations === null) return;
    if (!uid) {
      showError('You are not signed in.');
      return;
    }
    setWorking(true);
    try {
      await validationDossierService.setDeviations(dossier.id, editedDeviations, uid);
      success(`Deviations of "${dossier.id}" saved`);
      setEditedDeviations(null);
      setDeviationForm(null);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to save the deviations');
    } finally {
      setWorking(false);
    }
  };

  // -- 79C Task 3b: signing -------------------------------------------------------------

  const sign = async (signature: DigitalSignature) => {
    if (!dossier || !uid) return;
    // Measured again with the signature as it will be stored (the date is the signing moment).
    const room = signatureDataRoom(dossier, uid, signature);
    if (signature.signatureData.length > room) {
      showError(
        `The signature is ${signature.signatureData.length.toLocaleString('en-US')} characters, but this validation record ` +
          `can hold at most ${room.toLocaleString('en-US')}. Draw it again, or upload a smaller image.`,
      );
      return;
    }
    setWorking(true);
    try {
      await validationDossierService.signDossier(dossier.id, signature, uid, dossier.updatedAt);
      success(`Validation record "${dossier.id}" signed`);
      setSigning(false);
      await load();
    } catch (e: any) {
      showError(e?.message || 'Failed to sign the validation record');
    } finally {
      setWorking(false);
    }
  };

  const openTrace = (direction: DossierDirectionView, line: ComparisonLine) => {
    try {
      const node = traceFor(direction, line);
      if (!node) return;
      const where =
        line.kind === 'column'
          ? refName({ kind: 'row', rowIndex: line.row as number, key: line.key })
          : refName({ kind: 'summary', key: line.key });
      setViewer({ title: `${direction.directionLabel} (${direction.directionId})`, trace: direction.trace, start: { where, node } });
    } catch (e) {
      showError((e as Error).message);
    }
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <button type="button" onClick={() => navigate('/recorder-templates')} className="text-sm text-gray-500 hover:text-gray-800">
            &larr; Recorder Templates
          </button>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">Template Validation Record</h1>
          <p className="text-sm text-gray-500 mt-1">
            Runs the built-in reference cases on the template&rsquo;s latest published version and keeps the result as a
            draft; the deviations are written and the validation record is signed on this page.
          </p>
        </div>

        {loading && !loaded ? (
          <div className="flex items-center justify-center h-40 text-sm text-gray-400">Loading…</div>
        ) : loadError && !loaded ? (
          <p className="text-sm font-medium text-red-700">{loadError}</p>
        ) : loaded ? (
          <>
            <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 space-y-2">
              <p className="text-sm font-semibold text-gray-900">{loaded.template.name}</p>
              {!latest ? (
                <p className="text-sm text-gray-600">This template is not published, so there is no version to validate.</p>
              ) : (
                <>
                  <p className="text-sm text-gray-700">
                    Latest published version: <span className="font-semibold">v{latest.version}</span>{' '}
                    <span className="text-gray-400">(version name &ldquo;{latest.snapshot.name}&rdquo;)</span>
                  </p>
                  {latest.version !== loaded.template.version && (
                    <p role="alert" className="text-sm text-amber-700">
                      The template says v{loaded.template.version}, but the highest published version is v{latest.version}.
                      This page uses v{latest.version}.
                    </p>
                  )}
                  {cases.length === 0 ? (
                    <p className="text-sm text-gray-600">No built-in reference case for this template</p>
                  ) : (
                    <p className="text-sm text-gray-700">
                      Built-in reference cases: {cases.map((c) => c.id).join(', ')}
                    </p>
                  )}
                </>
              )}
            </section>

            {latest && cases.length > 0 && (
              <section className="flex flex-wrap items-center gap-2">
                {!dossier && (
                  <button type="button" onClick={() => run(false)} disabled={working} className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}>
                    Run reference cases and save draft
                  </button>
                )}
                {dossier?.status === 'draft' && (
                  <>
                    <button type="button" onClick={() => run(true)} disabled={working} className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}>
                      Run again (replaces this draft)
                    </button>
                    <button type="button" onClick={remove} disabled={working} className={`${BUTTON} text-red-600 border border-red-200 hover:bg-red-50`}>
                      Delete draft
                    </button>
                  </>
                )}
                {dossier?.status === 'signed' && correctForm === null && (
                  <button
                    type="button"
                    onClick={() => {
                      setCorrectForm('');
                      setCorrectFormError(null);
                    }}
                    disabled={working}
                    className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}
                  >
                    Correct this validation record
                  </button>
                )}
                {working && <span className="text-sm text-gray-500">Working…</span>}
              </section>
            )}
            {latest && cases.length > 0 && dossier?.status === 'signed' && correctForm !== null && (
              <CorrectionForm
                correctedId={dossier.id}
                reason={correctForm}
                error={correctFormError}
                working={working}
                onChange={setCorrectForm}
                onStart={startCorrection}
                onCancel={() => {
                  setCorrectForm(null);
                  setCorrectFormError(null);
                }}
              />
            )}
            {latest && cases.length === 0 && dossier?.status === 'draft' && (
              <section>
                <button type="button" onClick={remove} disabled={working} className={`${BUTTON} text-red-600 border border-red-200 hover:bg-red-50`}>
                  Delete draft
                </button>
              </section>
            )}

            {loaded.others.length > 0 && (
              <section className="space-y-1">
                <h2 className="text-sm font-semibold text-gray-900">Other validation records of this template</h2>
                <table className="text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500">
                      <th className="pr-4">Id</th><th className="pr-4">Status</th><th className="pr-4">Updated</th><th>Replaced by</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loaded.others.map((d) => (
                      <tr key={d.id}>
                        <td className="pr-4 font-mono">{d.id}</td>
                        <td className="pr-4">{d.status}</td>
                        <td className="pr-4">{when(d.updatedAt)}</td>
                        {/* 79D: the record whose `supersedes` names this one (empty if none). */}
                        <td className="font-mono" data-testid={`replaced-by-${d.id}`}>
                          {loaded.all.find((x) => x.supersedes === d.id)?.id ?? ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {latest && !dossier && (
              <p className="text-sm text-gray-500">No validation record for v{latest.version} yet.</p>
            )}

            {dossier && (
              <DossierSection
                dossier={dossier}
                view={view}
                onOpenTrace={openTrace}
                userName={userName}
              >
                {dossier.status === 'draft' && dossier.correctionNo >= 2 && (
                  <CorrectionReasonSection
                    stored={dossier.correctionReason ?? ''}
                    edit={reasonEdit}
                    working={working}
                    deviationsChanged={deviationsChanged}
                    onOpen={() => setReasonEdit(dossier.correctionReason ?? '')}
                    onChange={setReasonEdit}
                    onSave={saveReason}
                    onDiscard={() => setReasonEdit(null)}
                  />
                )}
                {dossier.status === 'draft' && (
                  <PlatformValidationReportSection
                    stored={dossier.platformValidationReport ?? null}
                    edit={platformReportEdit}
                    working={working}
                    deviationsChanged={deviationsChanged}
                    onOpen={() => setPlatformReportEdit(dossier.platformValidationReport ?? '')}
                    onChange={setPlatformReportEdit}
                    onSave={savePlatformReport}
                    onDiscard={() => setPlatformReportEdit(null)}
                  />
                )}
                <DeviationsSection
                  deviations={deviations}
                  readOnly={dossier.status !== 'draft'}
                  form={deviationForm}
                  failedCaseIds={dossier.cases.filter((c) => !c.passed).map((c) => c.caseId)}
                  changed={deviationsChanged}
                  working={working}
                  onAdd={openNewDeviation}
                  onEdit={openEditDeviation}
                  onRemove={removeDeviation}
                  onFormChange={setDeviationForm}
                  onKeep={keepDeviationForm}
                  onCancelForm={() => setDeviationForm(null)}
                  onSave={saveDeviations}
                  onDiscard={discardDeviations}
                />
                {dossier.status === 'draft' && (
                  <SigningSection
                    room={signatureRoom}
                    blockedBy={signBlockedBy}
                    onSign={() => setSigning(true)}
                    platformReport={dossier.platformValidationReport ?? null}
                  />
                )}
              </DossierSection>
            )}
          </>
        ) : null}
      </div>

      {viewer && <DossierTraceViewer {...viewer} onClose={() => setViewer(null)} />}
      {signing && dossier?.status === 'draft' && currentUser?.uid && (
        <RecordSignOffModal
          title={`Sign Template Validation Record ${dossier.id}`}
          signerName={userName(currentUser.uid)}
          signerPosition={currentUser.position}
          onCancel={() => setSigning(false)}
          onConfirm={sign}
          isSubmitting={working}
        />
      )}
    </div>
  );
};

function DossierSection({
  dossier,
  view,
  onOpenTrace,
  userName,
  children,
}: {
  dossier: ValidationDossier;
  view: { cases: DossierCaseView[] } | { error: string } | null;
  onOpenTrace: (direction: DossierDirectionView, line: ComparisonLine) => void;
  userName: (uid: string) => string;
  /** 79C: the deviations and signing, between the dossier's header and its cases. */
  children?: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-1" aria-label="Validation record">
        <p>
          <span className="text-gray-500">Validation record </span>
          <span className="font-mono font-semibold">{dossier.id}</span>
          <span className={`ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide ${dossier.status === 'signed' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
            {dossier.status}
          </span>
        </p>
        <p className="text-gray-600">
          {dossier.templateName}, v{dossier.version}
        </p>
        {/* 79D (R37): what a correction corrects, and why. */}
        {dossier.supersedes !== null && (
          <p className="text-gray-700">
            Corrects <span className="font-mono">{dossier.supersedes}</span>
          </p>
        )}
        {dossier.correctionNo >= 2 && (
          <p className="text-gray-700 whitespace-pre-wrap">Reason for correction: {dossier.correctionReason ?? '(none stored)'}</p>
        )}
        {/* 80D (R64, R72): the Platform Validation Report relied on, for every record. */}
        <p className="text-gray-700 break-all">
          Platform Validation Report:{' '}
          {(dossier.platformValidationReport ?? '').trim() !== ''
            ? dossier.platformValidationReport
            : dossier.status === 'signed'
              ? 'Not stated (signed before this field existed)'
              : 'not filled in yet'}
        </p>
        <p className="text-gray-600">
          Created by <span title={`uid ${dossier.createdBy}`}>{userName(dossier.createdBy)}</span> at{' '}
          {when(dossier.createdAt)}; updated by <span title={`uid ${dossier.updatedBy}`}>{userName(dossier.updatedBy)}</span> at{' '}
          {when(dossier.updatedAt)}
        </p>
        {dossier.status === 'signed' && <p className="text-emerald-700">Signed. A signed validation record is never changed or deleted.</p>}
      </div>

      {dossier.status === 'signed' && dossier.signature && <SignatureBlock signature={dossier.signature} />}
      {children}

      {view && 'error' in view ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          The stored evidence cannot be shown: {view.error}
        </p>
      ) : view ? (
        view.cases.map((c) => <CaseSection key={c.evidence.caseId} view={c} onOpenTrace={onOpenTrace} />)
      ) : null}
    </section>
  );
}

/** 79D Task 3c: the reason for a correction of a signed record, written before it starts (R37). */
function CorrectionForm({
  correctedId,
  reason,
  error,
  working,
  onChange,
  onStart,
  onCancel,
}: {
  correctedId: string;
  reason: string;
  error: string | null;
  working: boolean;
  onChange: (reason: string) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Correct this validation record">
      <h2 className="text-base font-semibold text-gray-900">Correct validation record {correctedId}</h2>
      <p className="text-gray-700">
        A correction is a new draft validation record that names this one. This signed validation record stays as it is. The
        draft starts with this record&rsquo;s deviations; you can change them before signing.
      </p>
      <label className="block">
        <span className="block text-xs text-gray-600 mb-0.5">Reason for correction (required)</span>
        <textarea
          aria-label="Reason for the correction"
          rows={3}
          value={reason}
          onChange={(e) => onChange(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm"
        />
      </label>
      {error && <p className="text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onStart} disabled={working} className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}>
          Start correction
        </button>
        <button type="button" onClick={onCancel} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
          Cancel
        </button>
      </div>
    </section>
  );
}

/** 79D Task 3b: the reason of a correction draft, changed on screen until saved (R37). */
function CorrectionReasonSection({
  stored,
  edit,
  working,
  deviationsChanged,
  onOpen,
  onChange,
  onSave,
  onDiscard,
}: {
  stored: string;
  edit: string | null;
  working: boolean;
  deviationsChanged: boolean;
  onOpen: () => void;
  onChange: (reason: string) => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const blank = edit !== null && edit.trim() === '';
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Reason for correction">
      <h2 className="text-base font-semibold text-gray-900">Reason for correction</h2>
      {edit === null ? (
        <>
          <p className="text-gray-700 whitespace-pre-wrap">{stored}</p>
          <button type="button" onClick={onOpen} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
            Change reason
          </button>
        </>
      ) : (
        <>
          <textarea
            aria-label="Reason for correction text"
            rows={3}
            value={edit}
            onChange={(e) => onChange(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm"
          />
          {blank && <p className="text-red-700">The reason cannot be blank: a correction needs a written reason (R37).</p>}
          {deviationsChanged && (
            <p className="text-amber-700">Save or discard the deviation changes first: saving the reason reads the validation record again.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-amber-700">Unsaved change: the reason above is not stored yet.</span>
            <button
              type="button"
              onClick={onSave}
              disabled={working || blank || deviationsChanged}
              className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}
            >
              Save reason
            </button>
            <button type="button" onClick={onDiscard} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
              Discard reason change
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/**
 * 80D Task 2a: the Platform Validation Report of a draft (R64, R69, R70), changed on screen until saved, as
 * CorrectionReasonSection. Free text with an example as the hint; only a blank text is refused here.
 */
function PlatformValidationReportSection({
  stored,
  edit,
  working,
  deviationsChanged,
  onOpen,
  onChange,
  onSave,
  onDiscard,
}: {
  stored: string | null;
  edit: string | null;
  working: boolean;
  deviationsChanged: boolean;
  onOpen: () => void;
  onChange: (text: string) => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const filled = stored !== null && stored.trim() !== '';
  const blank = edit !== null && edit.trim() === '';
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Platform Validation Report">
      <h2 className="text-base font-semibold text-gray-900">Platform Validation Report</h2>
      {edit === null ? (
        <>
          <p className={filled ? 'text-gray-700 break-all' : 'text-gray-500'}>{filled ? stored : 'Not filled in yet.'}</p>
          <button type="button" onClick={onOpen} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
            {filled ? 'Change' : 'Fill in'}
          </button>
        </>
      ) : (
        <>
          <input
            type="text"
            aria-label="Platform Validation Report text"
            value={edit}
            onChange={(e) => onChange(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm font-mono"
          />
          <p className="text-xs text-gray-500">{PLATFORM_REPORT_HINT}</p>
          {blank && <p className="text-red-700">The Platform Validation Report cannot be blank (R64).</p>}
          {deviationsChanged && (
            <p className="text-amber-700">
              Save or discard the deviation changes first: saving the Platform Validation Report reads the validation record again.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-amber-700">Unsaved change: the Platform Validation Report above is not stored yet.</span>
            <button
              type="button"
              onClick={onSave}
              disabled={working || blank || deviationsChanged}
              className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}
            >
              Save Platform Validation Report
            </button>
            <button type="button" onClick={onDiscard} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
              Discard Platform Validation Report change
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** 79C Task 3c: the stored signature of a signed dossier, as it was frozen at signing. */
function SignatureBlock({ signature }: { signature: DossierSignature }) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3.5 text-sm space-y-1" aria-label="Signature">
      <p>
        Signed by <span className="font-semibold" title={`uid ${signature.signedByUid}`}>{signature.signerName}</span>
      </p>
      {signature.signerPosition && <p className="text-gray-700">Position: {signature.signerPosition}</p>}
      <p className="text-gray-700">Signed at {when(signature.signedDate)}</p>
      <img
        src={signature.signatureData}
        alt={`Signature of ${signature.signerName}`}
        className="max-h-24 max-w-xs border border-gray-100 rounded bg-white"
      />
    </div>
  );
}

/** 79C Task 3a: the deviations - editable on a draft (until saved), read-only once signed. */
function DeviationsSection({
  deviations,
  readOnly,
  form,
  failedCaseIds,
  changed,
  working,
  onAdd,
  onEdit,
  onRemove,
  onFormChange,
  onKeep,
  onCancelForm,
  onSave,
  onDiscard,
}: {
  deviations: DossierDeviation[];
  readOnly: boolean;
  form: DeviationForm | null;
  failedCaseIds: string[];
  changed: boolean;
  working: boolean;
  onAdd: () => void;
  onEdit: (deviation: DossierDeviation) => void;
  onRemove: (id: string) => void;
  onFormChange: (form: DeviationForm) => void;
  onKeep: () => void;
  onCancelForm: () => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const busy = working || form !== null;
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-3" aria-label="Deviations">
      <h2 className="text-base font-semibold text-gray-900">Deviations</h2>
      {!readOnly && (
        <p className="text-xs text-gray-500">
          Any difference from the expected result is recorded here, with the reason it is acceptable. A case that did
          not pass needs a deviation whose &ldquo;Applies to&rdquo; names its case id before the validation record can be signed.
        </p>
      )}
      {deviations.length === 0 ? (
        <p className="text-gray-600">No deviations</p>
      ) : (
        <table className="text-sm w-full" aria-label="Deviation list">
          <thead>
            <tr className="text-left text-xs text-gray-500">
              <th className="pr-4">Id</th>
              <th className="pr-4">Applies to</th>
              <th className="pr-4">Text</th>
              {!readOnly && <th />}
            </tr>
          </thead>
          <tbody>
            {deviations.map((d) => (
              <tr key={d.id} className="align-top">
                <td className="pr-4 font-mono">{d.id}</td>
                <td className="pr-4">{d.appliesTo ?? 'Whole validation record'}</td>
                <td className="pr-4 whitespace-pre-wrap">{d.text}</td>
                {!readOnly && (
                  <td className="whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      aria-label={`Edit ${d.id}`}
                      onClick={() => onEdit(d)}
                      disabled={busy}
                      className="text-primary-700 underline hover:text-primary-900 disabled:opacity-40"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${d.id}`}
                      onClick={() => onRemove(d.id)}
                      disabled={busy}
                      className="text-red-600 underline hover:text-red-800 disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!readOnly &&
        (form ? (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2" aria-label="Deviation form">
            <p className="font-medium text-gray-900">{form.isNew ? `New deviation ${form.id}` : `Edit deviation ${form.id}`}</p>
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="flex-1 space-y-2">
                <label className="block">
                  <span className="block text-xs text-gray-600 mb-0.5">Text: what differs, and why it is acceptable</span>
                  <textarea
                    aria-label="Deviation text"
                    rows={4}
                    value={form.text}
                    onChange={(e) => onFormChange({ ...form, text: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-gray-600 mb-0.5">Applies to (empty = the whole validation record)</span>
                  <input
                    type="text"
                    aria-label="Applies to"
                    value={form.appliesTo}
                    onChange={(e) => onFormChange({ ...form, appliesTo: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm"
                  />
                </label>
              </div>
              <div className="lg:w-72 space-y-1" aria-label="Cases that did not pass">
                <p className="text-xs text-gray-600">Cases that did not pass (copy an id into &ldquo;Applies to&rdquo;):</p>
                {failedCaseIds.length === 0 ? (
                  <p className="text-xs text-gray-500">None. Every case passed.</p>
                ) : (
                  <ul className="space-y-0.5">
                    {failedCaseIds.map((id) => (
                      <li key={id} className="font-mono text-xs select-all">
                        {id}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onKeep}
                disabled={!form.text.trim()}
                className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}
              >
                {form.isNew ? 'Add to list' : 'Update in list'}
              </button>
              <button type="button" onClick={onCancelForm} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={onAdd} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
            Add deviation
          </button>
        ))}

      {!readOnly && changed && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-amber-700">
            {form ? 'Add the deviation to the list, or cancel it, before saving.' : 'Unsaved changes: the list above is not stored yet.'}
          </span>
          <button
            type="button"
            onClick={onSave}
            disabled={working || form !== null}
            className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}
          >
            Save deviations
          </button>
          <button type="button" onClick={onDiscard} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
            Discard changes
          </button>
        </div>
      )}
    </section>
  );
}

/** 79C Task 3b: what signing means, the size limit, and why the button is disabled (if it is). */
function SigningSection({
  room,
  blockedBy,
  onSign,
  platformReport,
}: {
  room: number;
  blockedBy: string[];
  onSign: () => void;
  /** 80D (R69): the SAVED Platform Validation Report, shown next to the Sign button (null = not filled in). */
  platformReport: string | null;
}) {
  return (
    <section className="rounded-xl border border-amber-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Signing">
      <h2 className="text-base font-semibold text-gray-900">Signing</h2>
      <p className="font-medium text-gray-900">Once signed, this validation record can never be changed or deleted.</p>
      <p className="text-gray-700" data-testid="signature-room">
        The largest signature this validation record can hold is {room.toLocaleString('en-US')} characters (roughly{' '}
        {Math.floor((room * 3) / 4 / 1000).toLocaleString('en-US')} kB of an uploaded image).
      </p>
      <p className="text-gray-700 break-all" data-testid="signing-platform-report">
        Platform Validation Report: {platformReport !== null && platformReport.trim() !== '' ? platformReport : 'not filled in yet'}
      </p>
      <button
        type="button"
        onClick={onSign}
        disabled={blockedBy.length > 0}
        className={`${BUTTON} bg-emerald-600 text-white hover:bg-emerald-700`}
      >
        Sign validation record
      </button>
      {blockedBy.length > 0 && (
        <ul className="list-disc pl-5 text-amber-800 space-y-0.5" aria-label="Why the validation record cannot be signed yet">
          {blockedBy.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CaseSection({
  view,
  onOpenTrace,
}: {
  view: DossierCaseView;
  onOpenTrace: (direction: DossierDirectionView, line: ComparisonLine) => void;
}) {
  const { evidence, referenceCase, run, directions } = view;
  const [filter, setFilter] = useState<LineFilter>('all');
  const keep = (line: ComparisonLine) =>
    filter === 'all' ? true : filter === 'failed' ? line.outcome === 'fail' : line.deviation !== undefined;
  const passedLines = run.lines.filter((l) => l.outcome === 'pass').length;
  const worst = run.worstRelativeDifference;

  return (
    <article className="rounded-xl border border-gray-200 bg-white px-4 py-4 space-y-4" aria-label={`Case ${evidence.caseId}`}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-gray-900">{evidence.caseTitle}</h2>
        <p className="text-xs text-gray-500 font-mono">{evidence.caseId}</p>
        <p className="text-sm text-gray-700">Source: {evidence.source}</p>
        <p className="text-sm text-gray-700 whitespace-pre-wrap">Source note: {referenceCase.sourceNote}</p>
        {(evidence.sourceStatement !== null || evidence.source === 'legacy-workbook') && (
          <p className="text-sm font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
            {/* 79C (R23): the stored sentence; the constant for a draft stored before 79C. */}
            {evidence.sourceStatement ?? LEGACY_WORKBOOK_STATEMENT}
          </p>
        )}
        <p className="text-sm text-gray-700">
          Tolerance: relative {String(referenceCase.tolerance.relative)}, absolute {String(referenceCase.tolerance.absolute)}
        </p>
      </div>

      <table className="text-sm" aria-label="Counts">
        <tbody>
          <tr><td className="pr-4 text-gray-500">Stored values</td><td data-testid="stored-counts">{evidence.counts.stored.pass} pass, {evidence.counts.stored.fail} fail</td></tr>
          <tr><td className="pr-4 text-gray-500">Printed text</td><td data-testid="reported-counts">{evidence.counts.reported.pass} pass, {evidence.counts.reported.fail} fail</td></tr>
          <tr><td className="pr-4 text-gray-500">Lines</td><td data-testid="line-counts">{passedLines} of {run.lines.length} passed</td></tr>
          <tr><td className="pr-4 text-gray-500">Not checked</td><td data-testid="not-checked-count">{run.notChecked.length}</td></tr>
          <tr><td className="pr-4 text-gray-500">Passed</td><td data-testid="case-passed">{evidence.passed ? 'Yes' : 'No'}</td></tr>
          <tr>
            <td className="pr-4 text-gray-500">Worst relative difference</td>
            <td data-testid="worst">
              {worst
                ? `${String(worst.value)} (${worst.direction}${worst.row !== undefined ? `, row ${worst.row + 1}` : ''}, ${worst.key})`
                : 'none'}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-gray-900">Reference standards of the case</h3>
        <p className="text-xs text-gray-500">
          From the stored case. The stored trace&rsquo;s reference-standard lines carry no equipment identity.
        </p>
        <table className="text-xs font-mono">
          <tbody>
            {Object.entries(referenceCase.inputs.standards).map(([id, s]) => (
              <tr key={id} className="align-top">
                <td className="pr-4">{id}</td>
                <td className="pr-4">coefficients [{s.coefficients.map((c) => String(c)).join(', ')}] {s.outputUnit}</td>
                <td>
                  {[
                    s.resolution !== undefined ? `resolution ${String(s.resolution)}` : null,
                    s.uCal !== undefined ? `uCal ${String(s.uCal)}` : null,
                    s.uA !== undefined ? `uA ${String(s.uA)}` : null,
                    s.uB !== undefined ? `uB ${String(s.uB)}` : null,
                    s.uC !== undefined ? `uC ${String(s.uC)}` : null,
                    ...Object.entries(s.constants ?? {}).map(([k, v]) => `${k} ${String(v)}`),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-900 mr-2">Comparison lines</h3>
          {(['all', 'failed', 'deviation'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`px-2 py-0.5 text-xs rounded border ${filter === f ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}
            >
              {f === 'all' ? 'All' : f === 'failed' ? 'Failed' : 'With a deviation note'}
            </button>
          ))}
        </div>
        {directions.map((direction) => {
          const lines = run.lines.filter((l) => l.direction === direction.directionId && keep(l));
          return (
            <div key={direction.traceDocId} className="space-y-1">
              <h4 className="text-sm font-medium text-gray-800">
                {direction.directionLabel} ({direction.directionId}): {lines.length} lines
              </h4>
              {lines.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="text-xs" aria-label={`Lines ${direction.directionId}`}>
                    <thead>
                      <tr className="text-left text-gray-500">
                        <th className="pr-3">Kind</th><th className="pr-3">Row</th><th className="pr-3">Key</th><th className="pr-3">Check</th>
                        <th className="pr-3">Expected</th><th className="pr-3">Actual</th><th className="pr-3">Outcome</th>
                        <th className="pr-3">Defect class</th><th className="pr-3">Detail</th><th className="pr-3">Deviation</th><th>Trace</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, i) => (
                        <tr key={`${line.kind}-${line.row ?? ''}-${line.key}-${line.check}-${i}`} className={`align-top ${line.outcome === 'fail' ? 'bg-red-50' : ''}`}>
                          <td className="pr-3">{line.kind}</td>
                          <td className="pr-3">{line.row !== undefined ? line.row + 1 : ''}</td>
                          <td className="pr-3 font-mono">{line.key}</td>
                          <td className="pr-3">{line.check}</td>
                          <td className="pr-3 font-mono">{shown(line.expected)}</td>
                          <td className="pr-3 font-mono">{shown(line.actual)}</td>
                          <td className={`pr-3 font-semibold ${line.outcome === 'fail' ? 'text-red-700' : 'text-emerald-700'}`}>{line.outcome}</td>
                          <td className="pr-3">{line.defectClass ?? ''}</td>
                          <td className="pr-3">{line.detail ?? ''}</td>
                          <td className="pr-3">{line.deviation ?? ''}</td>
                          <td>
                            <TraceCell direction={direction} line={line} onOpenTrace={onOpenTrace} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-gray-900">Not checked ({run.notChecked.length})</h3>
        <table className="text-xs" aria-label="Not checked">
          <thead>
            <tr className="text-left text-gray-500"><th className="pr-3">Direction</th><th className="pr-3">Kind</th><th className="pr-3">Key</th><th>Rows</th></tr>
          </thead>
          <tbody>
            {run.notChecked.map((entry) => (
              <tr key={`${entry.direction}-${entry.kind}-${entry.key}`}>
                <td className="pr-3">{entry.direction}</td>
                <td className="pr-3">{entry.kind}</td>
                <td className="pr-3 font-mono">{entry.key}</td>
                <td>{entry.rows ? entry.rows.map((r) => r + 1).join(', ') : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function TraceCell({
  direction,
  line,
  onOpenTrace,
}: {
  direction: DossierDirectionView;
  line: ComparisonLine;
  onOpenTrace: (direction: DossierDirectionView, line: ComparisonLine) => void;
}) {
  if (line.kind === 'text') return <span className="text-gray-400">trace not stored</span>;
  if (line.kind === 'column' && direction.enteredColumnKeys.includes(line.key)) {
    return <span className="text-gray-400">Entered value: no calculation to trace</span>;
  }
  const where =
    line.kind === 'column'
      ? refName({ kind: 'row', rowIndex: line.row ?? -1, key: line.key })
      : refName({ kind: 'summary', key: line.key });
  return (
    <button
      type="button"
      onClick={() => onOpenTrace(direction, line)}
      aria-label={`Trace of ${direction.directionId} ${where} (${line.check})`}
      className="text-primary-700 underline hover:text-primary-900"
    >
      Trace
    </button>
  );
}

export default TemplateValidationPage;
