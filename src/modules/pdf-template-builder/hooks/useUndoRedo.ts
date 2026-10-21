/**
 * Undo/Redo Hook
 * Manages action history for undo/redo functionality
 *
 * Phase 48A:
 * - The current template, the history and the index live in refs, so every call
 *   reads the latest state — also several calls made in one event.
 * - `updateTemplate` accepts a function of the previous template.
 * - `resetHistory(t)` makes `t` the only entry: undo can never go back past it.
 * - Continuous changes are ONE step: everything between `beginGroup()` and
 *   `endGroup()` (a drag or a resize), and repeated changes that pass the same
 *   `mergeKey` less than GROUP_WINDOW_MS apart (typing in one field).
 */

import { useState, useCallback, useRef } from 'react';
import type { PdfTemplate } from '../types';

export interface HistoryState {
  template: PdfTemplate;
  timestamp: number;
}

export type TemplateUpdate = PdfTemplate | ((prev: PdfTemplate) => PdfTemplate);

const MAX_HISTORY = 50; // Maximum number of undo steps

/** Changes with the same merge key closer together than this are one undo step. */
export const GROUP_WINDOW_MS = 500;

export function useUndoRedo(initialTemplate: PdfTemplate) {
  const [template, setTemplate] = useState<PdfTemplate>(initialTemplate);
  const templateRef = useRef<PdfTemplate>(initialTemplate);
  const historyRef = useRef<HistoryState[]>([{ template: initialTemplate, timestamp: Date.now() }]);
  const indexRef = useRef(0);
  /** The step that further changes merge into; null = the next change starts a new step. */
  const openStepRef = useRef<{ key: string | null; at: number } | null>(null);
  /** True between beginGroup() and endGroup(). */
  const gestureRef = useRef(false);
  // Re-render when only the history moved (canUndo / canRedo are read from refs).
  const [, setVersion] = useState(0);

  const show = useCallback((next: PdfTemplate) => {
    templateRef.current = next;
    setTemplate(next);
    setVersion((v) => v + 1);
  }, []);

  const updateTemplate = useCallback((update: TemplateUpdate, addToHistory = true, mergeKey?: string) => {
    const next = typeof update === 'function' ? update(templateRef.current) : update;
    if (next === templateRef.current) return;

    templateRef.current = next;
    setTemplate(next);

    const history = historyRef.current;
    const index = indexRef.current;
    const now = Date.now();
    const entry: HistoryState = { template: next, timestamp: now };

    if (!addToHistory) {
      // No new step: the current step now holds what is on screen.
      historyRef.current = [...history.slice(0, index), entry, ...history.slice(index + 1)];
      return;
    }

    const open = openStepRef.current;
    const merge = open !== null && (
      gestureRef.current ||
      (mergeKey !== undefined && open.key === mergeKey && now - open.at < GROUP_WINDOW_MS)
    );

    if (merge) {
      // The open step is always the last entry (it was pushed by this group).
      historyRef.current = [...history.slice(0, index), entry];
    } else {
      // Remove any history after current index (when undoing and then making new changes)
      let updated = [...history.slice(0, index + 1), entry];
      // Limit history size
      if (updated.length > MAX_HISTORY) {
        updated = updated.slice(-MAX_HISTORY);
      }
      historyRef.current = updated;
      indexRef.current = updated.length - 1;
    }
    openStepRef.current = { key: mergeKey ?? null, at: now };
  }, []);

  const undo = useCallback(() => {
    openStepRef.current = null;
    if (indexRef.current === 0) return false;
    indexRef.current -= 1;
    show(historyRef.current[indexRef.current].template);
    return true;
  }, [show]);

  const redo = useCallback(() => {
    openStepRef.current = null;
    if (indexRef.current >= historyRef.current.length - 1) return false;
    indexRef.current += 1;
    show(historyRef.current[indexRef.current].template);
    return true;
  }, [show]);

  /** Make `t` the current template and the ONLY history entry (after a load or a save). */
  const resetHistory = useCallback((t: PdfTemplate) => {
    historyRef.current = [{ template: t, timestamp: Date.now() }];
    indexRef.current = 0;
    openStepRef.current = null;
    show(t);
  }, [show]);

  const clearHistory = useCallback(() => {
    resetHistory(templateRef.current);
  }, [resetHistory]);

  /** Start a continuous change (drag/resize): every change until endGroup() is one step. */
  const beginGroup = useCallback(() => {
    gestureRef.current = true;
    openStepRef.current = null;
  }, []);

  /** Close the current step; the next change starts a new one. */
  const endGroup = useCallback(() => {
    gestureRef.current = false;
    openStepRef.current = null;
  }, []);

  /** The latest template, including changes not yet rendered. */
  const getCurrentTemplate = useCallback(() => templateRef.current, []);

  const canUndo = indexRef.current > 0;
  const canRedo = indexRef.current < historyRef.current.length - 1;

  return {
    template,
    updateTemplate,
    undo,
    redo,
    canUndo,
    canRedo,
    clearHistory,
    resetHistory,
    beginGroup,
    endGroup,
    getCurrentTemplate,
  };
}
