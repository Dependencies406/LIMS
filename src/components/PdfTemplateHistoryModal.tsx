/**
 * PDF Template History (Phase 50G1) — the saved versions of one template, newest first.
 * View only: no revert. Phase 50G3: an Admin can reset the versions (current content
 * becomes Version 1); the service refuses it for a template a certificate has used.
 */

import React, { useEffect, useState } from 'react';
import { pdfTemplateService } from '../services/pdfTemplateService';
import type { PdfTemplate, PdfTemplateActor, PdfTemplateVersion } from '../modules/pdf-template-builder/types';

export interface PdfTemplateHistoryModalProps {
  template: PdfTemplate;
  onClose: () => void;
  /** Phase 50G3: Reset shows only for an Admin with an actor, above Version 1. */
  isAdmin?: boolean;
  actor?: PdfTemplateActor;
  /** Called after a successful reset (the manager reloads its list). */
  onReset?: () => void;
}

const BEFORE_HISTORY = 'saved before version history';

const pad = (n: number) => String(n).padStart(2, '0');

/** DD/MM/YYYY HH:mm in local time; '' when there is no valid time. */
const formatSavedAt = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const lineFor = (version: number, savedByName: string, savedAt?: string, reset?: boolean): string => {
  const when = formatSavedAt(savedAt);
  const who = reset ? `Reset by ${savedByName}` : savedByName || BEFORE_HISTORY;
  return `Version ${version} · ${who}${when ? ` · ${when}` : ''}`;
};

export const PdfTemplateHistoryModal: React.FC<PdfTemplateHistoryModalProps> = ({
  template,
  onClose,
  isAdmin = false,
  actor,
  onReset,
}) => {
  const [versions, setVersions] = useState<PdfTemplateVersion[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  // The template prop keeps its version until the manager reloads; after a reset it is 1.
  const [resetDone, setResetDone] = useState(false);
  const currentVersion = template.metadata?.version ?? 1;
  const showReset = isAdmin && !!actor && currentVersion > 1 && !resetDone;

  useEffect(() => {
    if (!template.id) return;
    let cancelled = false;
    pdfTemplateService
      .getVersions(template.id)
      .then((loaded) => {
        if (!cancelled) setVersions(loaded);
      })
      .catch((error) => {
        console.error('Failed to load template history:', error);
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [template.id]);

  const handleReset = async () => {
    if (!template.id || !actor) return;
    const name = template.name || 'Untitled Template';
    if (!confirm(`Reset the versions of "${name}"? Its current content becomes Version 1 and Versions 1–${currentVersion} are removed. This cannot be undone.`)) return;
    setResetError(null);
    setResetting(true);
    try {
      await pdfTemplateService.resetVersions(template.id, actor);
    } catch (error) {
      console.error('Failed to reset template versions:', error);
      setResetError(error instanceof Error ? error.message : String(error));
      setResetting(false);
      return;
    }
    setResetDone(true);
    try {
      setVersions(await pdfTemplateService.getVersions(template.id));
    } catch (error) {
      console.error('Failed to load template history:', error);
      setLoadError(true);
    }
    setResetting(false);
    onReset?.();
  };

  const lines =
    versions === null
      ? []
      : versions.length === 0
        ? [lineFor(1, '', template.metadata?.updatedAt)]
        : versions.map((v) => lineFor(v.version, v.savedByName, v.savedAt, v.reset === true));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[80vh] flex flex-col" role="dialog" aria-label="Template history">
        <div className="px-5 py-3 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">
            History — {template.name || 'Untitled Template'}
          </h2>
          <button
            onClick={onClose}
            title="Close history"
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none w-6 h-6 flex items-center justify-center"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-3 text-sm text-gray-700">
          {loadError ? (
            <p className="text-red-600">Could not load the history.</p>
          ) : versions === null ? (
            <p className="text-gray-500">Loading…</p>
          ) : (
            <ul className="space-y-1">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          {resetError && <p className="mt-3 text-red-600">{resetError}</p>}
        </div>
        {showReset && (
          <div className="px-5 py-3 border-t border-gray-200 flex justify-end">
            <button
              onClick={handleReset}
              disabled={resetting}
              title="Reset versions"
              className="px-3 py-1.5 rounded-md text-sm text-red-700 border border-red-300 hover:bg-red-50 disabled:opacity-50"
            >
              Reset versions
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
