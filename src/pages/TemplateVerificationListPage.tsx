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
 * Reads only the records' version, correctionNo and status: no app value, plan
 * or set. Every signed-in user may open it (not under AdminRoute).
 * Firestore only through recorderTemplateService and templateVerificationService.
 * Loaded lazily by App.tsx.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { recorderTemplateService } from '../services/recorderTemplateService';
import { templateVerificationService } from '../services/templateVerificationService';
import type { RecorderTemplate } from '../types';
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

interface Row {
  template: RecorderTemplate;
  /** The highest stored version; null when it could not be read. */
  version: number | null;
  /** The status text of the newest record of that version, or why it could not be read. */
  status: { ok: true; text: string } | { ok: false; reason: string };
}

const messageOf = (e: any): string => e?.message ?? String(e);

/** The row of one template, or null when it has no stored version (not listed). */
async function rowOf(template: RecorderTemplate): Promise<Row | null> {
  let version: number;
  try {
    const versions = await recorderTemplateService.getAllVersions(template.id);
    if (versions.length === 0) return null;
    version = versions.reduce((top, v) => (v.version > top ? v.version : top), versions[0].version);
  } catch (e) {
    return { template, version: null, status: { ok: false, reason: `Its versions could not be read: ${messageOf(e)}` } };
  }
  try {
    const records = (await templateVerificationService.listForTemplate(template.id)).filter((r) => r.version === version);
    const newest = records.reduce<TemplateVerification | null>((top, r) => (!top || r.correctionNo > top.correctionNo ? r : top), null);
    return { template, version, status: { ok: true, text: verificationStatusText(newest) } };
  } catch (e) {
    return { template, version, status: { ok: false, reason: `Its verification records could not be read: ${messageOf(e)}` } };
  }
}

export const TemplateVerificationListPage: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const templates = (await recorderTemplateService.getAllTemplates()).filter((t) => t.version > 0);
      const settled = await Promise.allSettled(templates.map((t) => rowOf(t)));
      const loaded = settled.flatMap((result, i): Row[] => {
        if (result.status === 'fulfilled') return result.value === null ? [] : [result.value];
        return [{ template: templates[i], version: null, status: { ok: false, reason: messageOf(result.reason) } }];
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
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {shownRows.map((row) => (
                    <tr key={row.template.id} className="border-t border-gray-50 align-top" data-testid="verification-row">
                      <td className="px-3 py-2 text-gray-900">{row.template.name}</td>
                      <td className="px-3 py-2 text-gray-600">{row.template.status}</td>
                      <td className="px-3 py-2 font-mono">{row.version === null ? '—' : `v${row.version}`}</td>
                      <td className="px-3 py-2">
                        {row.status.ok ? row.status.text : <span className="text-red-600">{row.status.reason}</span>}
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
                  ))}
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
