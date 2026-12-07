/**
 * TemplateVerificationListPage.tsx
 *
 * Phase 80I2B Task 5a (owner rulings V71, V82): the way in to the Template
 * Verification page for every holder of templateVerification.prepare or
 * .approve (the side-menu item "Template Verification"; the Recorder Templates
 * list is admin-only).
 *
 * One row per Recorder Template with a published version: its name and status,
 * its latest published version, and the status of that version's newest
 * verification record (highest correctionNo), with Open to the verification
 * page. Owner ruling 80I2B (2026-11-20): the latest published version is the
 * highest STORED version (getAllVersions, as TemplateVerificationPage.tsx
 * picks it), not template.version: deleteVersion removes one stored version and
 * leaves the counter. template.version > 0 only skips templates never published.
 *
 * Phase 80I2C (ruling V86): templates whose status is 'archived' are hidden by
 * default; the tick box "Show archived templates (n)" shows them (not remembered).
 *
 * Phase 81B (V153-V164): the column "Re-verification" says whether the latest
 * stored version is still covered by an approved Template Verification
 * (ADR-018 D10): Never verified / Up to date / Covered by vN (no change or
 * cosmetic changes only) / New verification recommended (structural changes) /
 * New verification required (calculation changes). It compares the latest
 * stored version's snapshot with the snapshot of the newest approved record of
 * the template (revalidationState, templateImpact.ts); "Show changes (n)" lists
 * the differences under the row. Computed on page load; nothing is stored.
 *
 * Reads the records' version, correctionNo and status, and (for the
 * Re-verification comparison only) the records' snapshotJson and the latest
 * stored version's snapshot: no app value, plan or set. Every signed-in user
 * may open it (not under AdminRoute).
 * Firestore only through recorderTemplateService and templateVerificationService.
 * Loaded lazily by App.tsx.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { recorderTemplateService } from '../services/recorderTemplateService';
import { templateVerificationService } from '../services/templateVerificationService';
import {
  revalidationState,
  type RevalidationState,
  type TemplateChange,
} from '../services/templateVerification/templateImpact';
import type { RecorderTemplate, RecorderTemplateVersion } from '../types';
import type { TemplateVerification } from '../types/templateVerification';

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;

export const LIST_TEXT = {
  loading: 'Loading…',
  none: 'No Recorder Template has a published version yet.',
  noVerification: 'No verification',
  allArchived: 'Every listed template is archived. Tick Show archived templates to see them.',
} as const;

const STATUS_LABEL: Record<TemplateVerification['status'], string> = {
  draft: 'Draft',
  prepared: 'Prepared',
  approved: 'Approved',
};

/** "No verification", "Draft", "Prepared", "Approved", with " (correction n)" from the second record of a version. */
export function verificationStatusText(record: Pick<TemplateVerification, 'status' | 'correctionNo'> | null): string {
  if (record === null) return LIST_TEXT.noVerification;
  const label = STATUS_LABEL[record.status] ?? record.status;
  return record.correctionNo >= 2 ? `${label} (correction ${record.correctionNo})` : label;
}

export type RevalidationTone = 'grey' | 'green' | 'amber' | 'red';

const TONE_CLASS: Record<RevalidationTone, string> = {
  grey: 'text-gray-500',
  green: 'text-green-700',
  amber: 'text-amber-700',
  red: 'text-red-600',
};

const IMPACT_LABEL: Record<TemplateChange['impact'], string> = {
  cosmetic: 'Cosmetic',
  structural: 'Structural',
  computational: 'Computational',
};

/** "v1", or "v1 (correction 2)" from the second record of a version. */
function verifiedLabel(version: number, correctionNo: number): string {
  return correctionNo >= 2 ? `v${version} (correction ${correctionNo})` : `v${version}`;
}

/** Phase 81B (V163): the Re-verification text of a state and its colour. */
export function revalidationText(state: RevalidationState): { text: string; tone: RevalidationTone } {
  if (state.kind === 'neverVerified') return { text: 'Never verified', tone: 'grey' };
  if (state.kind === 'verified') return { text: 'Up to date', tone: 'green' };
  const v = verifiedLabel(state.verifiedVersion, state.verifiedCorrectionNo);
  if (state.kind === 'covered') {
    return state.diff.impact === 'none'
      ? { text: `Covered by ${v} – no change`, tone: 'green' }
      : { text: `Covered by ${v} – cosmetic changes only`, tone: 'green' };
  }
  if (state.kind === 'recommended') {
    return { text: `New verification recommended – structural changes since ${v}`, tone: 'amber' };
  }
  return { text: `New verification required – calculation changes since ${v}`, tone: 'red' };
}

/** A before / after value in the changes table: never truncated. */
function changeValueText(value: unknown): string {
  if (value === undefined) return '—';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

interface Row {
  template: RecorderTemplate;
  /** The highest stored version; null when it could not be read. */
  version: number | null;
  /** The status text of the newest record of that version, or why it could not be read. */
  status: { ok: true; text: string } | { ok: false; reason: string };
  /** Phase 81B: the re-verification state, why it could not be worked out, or null when the versions or the records could not be read. */
  revalidation: { ok: true; state: RevalidationState } | { ok: false; reason: string } | null;
}

const messageOf = (e: any): string => e?.message ?? String(e);

/** The re-verification state of the latest stored version against ALL records of the template; never throws. */
function revalidationOf(latest: RecorderTemplateVersion, records: TemplateVerification[]): Row['revalidation'] {
  try {
    const summaries = records.map((r) => ({
      version: r.version,
      correctionNo: r.correctionNo,
      status: r.status,
      snapshotJson: r.snapshotJson,
    }));
    return { ok: true, state: revalidationState(latest.version, latest.snapshot, summaries) };
  } catch (e) {
    return { ok: false, reason: `Its re-verification state could not be worked out: ${messageOf(e)}` };
  }
}

/** The row of one template, or null when it has no stored version (not listed). */
async function rowOf(template: RecorderTemplate): Promise<Row | null> {
  let latest: RecorderTemplateVersion;
  try {
    const versions = await recorderTemplateService.getAllVersions(template.id);
    if (versions.length === 0) return null;
    latest = versions.reduce((top, v) => (v.version > top.version ? v : top), versions[0]);
  } catch (e) {
    return {
      template,
      version: null,
      status: { ok: false, reason: `Its versions could not be read: ${messageOf(e)}` },
      revalidation: null,
    };
  }
  const version = latest.version;
  try {
    const all = await templateVerificationService.listForTemplate(template.id);
    const records = all.filter((r) => r.version === version);
    const newest = records.reduce<TemplateVerification | null>((top, r) => (!top || r.correctionNo > top.correctionNo ? r : top), null);
    return { template, version, status: { ok: true, text: verificationStatusText(newest) }, revalidation: revalidationOf(latest, all) };
  } catch (e) {
    return {
      template,
      version,
      status: { ok: false, reason: `Its verification records could not be read: ${messageOf(e)}` },
      revalidation: null,
    };
  }
}

/** The Re-verification cell: the text, why it could not be worked out, or "—"; with Show / Hide changes when there are any. */
function RevalidationCell({ revalidation, open, onToggle }: { revalidation: Row['revalidation']; open: boolean; onToggle: () => void }) {
  if (revalidation === null) return <>—</>;
  if (!revalidation.ok) return <span className="text-red-600">{revalidation.reason}</span>;
  const { text, tone } = revalidationText(revalidation.state);
  const count = 'diff' in revalidation.state ? revalidation.state.diff.changes.length : 0;
  return (
    <div className="space-y-1">
      <span className={TONE_CLASS[tone]}>{text}</span>
      {count > 0 && (
        <div>
          <button type="button" className={SECONDARY} aria-expanded={open} onClick={onToggle}>
            {open ? `Hide changes (${count})` : `Show changes (${count})`}
          </button>
        </div>
      )}
    </div>
  );
}

/** The changes under a row: one line per change, in the order the diff gives. */
function ChangesTable({ state }: { state: Extract<RevalidationState, { diff: unknown }> }) {
  const value = 'font-mono text-xs whitespace-pre-wrap break-all';
  return (
    <table
      className="text-sm w-full"
      aria-label={`Changes since ${verifiedLabel(state.verifiedVersion, state.verifiedCorrectionNo)}`}
    >
      <thead>
        <tr className="text-left text-xs text-gray-500">
          <th className="px-2 py-1 font-medium">Where</th>
          <th className="px-2 py-1 font-medium">Change</th>
          <th className="px-2 py-1 font-medium">Class</th>
          <th className="px-2 py-1 font-medium">Before</th>
          <th className="px-2 py-1 font-medium">After</th>
        </tr>
      </thead>
      <tbody>
        {state.diff.changes.map((change, i) => (
          <tr key={`${i}:${change.path}`} className="border-t border-gray-100 align-top">
            <td className="px-2 py-1 font-mono text-xs break-all">{change.path}</td>
            <td className="px-2 py-1 text-gray-700">{change.rule}</td>
            <td className="px-2 py-1 text-gray-700">{IMPACT_LABEL[change.impact]}</td>
            <td className={`px-2 py-1 ${value}`}>{changeValueText(change.before)}</td>
            <td className={`px-2 py-1 ${value}`}>{changeValueText(change.after)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const TemplateVerificationListPage: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  /** Phase 81B: template ids whose changes are open under the row (closed on load, not remembered). */
  const [openChanges, setOpenChanges] = useState<Record<string, boolean>>({});
  const toggleChanges = (templateId: string) => setOpenChanges((prev) => ({ ...prev, [templateId]: !prev[templateId] }));

  const load = useCallback(async () => {
    setError(null);
    try {
      const templates = (await recorderTemplateService.getAllTemplates()).filter((t) => t.version > 0);
      const settled = await Promise.allSettled(templates.map((t) => rowOf(t)));
      const loaded = settled.flatMap((result, i): Row[] => {
        if (result.status === 'fulfilled') return result.value === null ? [] : [result.value];
        return [{ template: templates[i], version: null, status: { ok: false, reason: messageOf(result.reason) }, revalidation: null }];
      });
      loaded.sort((a, b) => a.template.name.localeCompare(b.template.name));
      setRows(loaded);
    } catch (e) {
      setError(messageOf(e));
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const archivedCount = (rows ?? []).filter((r) => r.template.status === 'archived').length;
  const shownRows = (rows ?? []).filter((r) => showArchived || r.template.status !== 'archived');

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Template Verification</h1>
          <p className="text-sm text-gray-600 mt-1">
            The latest published version of each Recorder Template and the status of its verification.
          </p>
        </div>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        {rows === null ? (
          <p className="text-sm text-gray-400">{LIST_TEXT.loading}</p>
        ) : rows.length === 0 && !error ? (
          <p className="text-sm text-gray-600">{LIST_TEXT.none}</p>
        ) : (
          rows.length > 0 && (
            <>
            {archivedCount > 0 && (
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                {`Show archived templates (${archivedCount})`}
              </label>
            )}
            {shownRows.length === 0 && <p className="text-sm text-gray-600">{LIST_TEXT.allArchived}</p>}
            {shownRows.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white overflow-x-auto">
              <table className="text-sm w-full" aria-label="Recorder Templates to verify">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                    <th className="px-3 py-2 font-medium">Template</th>
                    <th className="px-3 py-2 font-medium">Template status</th>
                    <th className="px-3 py-2 font-medium">Latest version</th>
                    <th className="px-3 py-2 font-medium">Verification</th>
                    <th className="px-3 py-2 font-medium">Re-verification</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {shownRows.map((row) => {
                    const state = row.revalidation?.ok ? row.revalidation.state : null;
                    const withChanges = state !== null && 'diff' in state && state.diff.changes.length > 0 ? state : null;
                    const open = withChanges !== null && openChanges[row.template.id] === true;
                    return (
                    <React.Fragment key={row.template.id}>
                    <tr className="border-t border-gray-50 align-top" data-testid="verification-row">
                      <td className="px-3 py-2 text-gray-900">{row.template.name}</td>
                      <td className="px-3 py-2 text-gray-600">{row.template.status}</td>
                      <td className="px-3 py-2 font-mono">{row.version === null ? '—' : `v${row.version}`}</td>
                      <td className="px-3 py-2">
                        {row.status.ok ? row.status.text : <span className="text-red-600">{row.status.reason}</span>}
                      </td>
                      <td className="px-3 py-2">
                        <RevalidationCell
                          revalidation={row.revalidation}
                          open={open}
                          onToggle={() => toggleChanges(row.template.id)}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          className={SECONDARY}
                          onClick={() => navigate(`/recorder-templates/${row.template.id}/verification`)}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                    {open && withChanges !== null && (
                      <tr className="align-top" data-testid="revalidation-changes">
                        <td colSpan={6} className="px-3 py-2 bg-gray-50">
                          <ChangesTable state={withChanges} />
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
            </>
          )
        )}
      </div>
    </div>
  );
};
