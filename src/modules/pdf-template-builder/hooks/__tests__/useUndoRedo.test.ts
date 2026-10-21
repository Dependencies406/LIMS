/** @vitest-environment jsdom */
/**
 * Phase 48A — history that cannot erase a template.
 * - undo after load + one edit returns to the LOADED template, never the blank starter;
 * - a whole drag (beginGroup..endGroup) is one step;
 * - typing in one field (same merge key, < 500 ms apart) is one step;
 * - resetHistory clears redo;
 * - several functional updates in one event all apply (no stale closure).
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUndoRedo, GROUP_WINDOW_MS } from '../useUndoRedo';
import type { PdfTemplate, PdfElement } from '../../types';

afterEach(() => {
  vi.restoreAllMocks();
});

const blank: PdfTemplate = { name: '', description: '', pageSize: 'A4', orientation: 'portrait', elements: [] };

const box = (x: number): PdfElement => ({ id: 'r1', type: 'rectangle', x, y: 50, width: 100, height: 40 } as PdfElement);

const loaded: PdfTemplate = { ...blank, id: 't1', name: 'Saved layout', elements: [box(10)] };

describe('useUndoRedo — Phase 48A', () => {
  it('undo after load + one edit returns to the loaded template, never the blank', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));
    expect(result.current.canUndo).toBe(false);

    act(() => result.current.updateTemplate({ ...loaded, name: 'Edited' }));
    expect(result.current.template.name).toBe('Edited');
    expect(result.current.canUndo).toBe(true);

    act(() => { result.current.undo(); });
    expect(result.current.template).toBe(loaded);

    // A second undo has nowhere to go: still the loaded template, not the blank
    act(() => { result.current.undo(); });
    expect(result.current.template).toBe(loaded);
    expect(result.current.template.name).toBe('Saved layout');
    expect(result.current.canUndo).toBe(false);
  });

  it('a grouped drag is ONE step, however many moves it has', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));

    act(() => result.current.beginGroup());
    for (let x = 11; x <= 80; x++) {
      // 70 moves — more than the 50-step history limit
      act(() => result.current.updateTemplate((prev) => ({ ...prev, elements: [box(x)] })));
    }
    act(() => result.current.endGroup());
    expect(result.current.template.elements[0].x).toBe(80);

    act(() => { result.current.undo(); });
    expect(result.current.template.elements[0].x).toBe(10); // where the drag started
    expect(result.current.canUndo).toBe(false);

    act(() => { result.current.redo(); });
    expect(result.current.template.elements[0].x).toBe(80);
  });

  it('the next change after endGroup is a new step', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));
    act(() => result.current.beginGroup());
    act(() => result.current.updateTemplate((prev) => ({ ...prev, elements: [box(20)] })));
    act(() => result.current.endGroup());
    act(() => result.current.beginGroup());
    act(() => result.current.updateTemplate((prev) => ({ ...prev, elements: [box(30)] })));
    act(() => result.current.endGroup());

    act(() => { result.current.undo(); });
    expect(result.current.template.elements[0].x).toBe(20);
    act(() => { result.current.undo(); });
    expect(result.current.template.elements[0].x).toBe(10);
  });

  it('typing in one field is one step; a pause or another field starts a new one', () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));

    for (const name of ['S', 'Sa', 'Sav', 'Save']) {
      now += 100;
      act(() => result.current.updateTemplate((prev) => ({ ...prev, name }), true, 'template:name'));
    }
    now += GROUP_WINDOW_MS + 1; // pause → new step
    act(() => result.current.updateTemplate((prev) => ({ ...prev, name: 'Saved' }), true, 'template:name'));
    now += 100; // another field → new step
    act(() => result.current.updateTemplate((prev) => ({ ...prev, description: 'd' }), true, 'template:description'));

    act(() => { result.current.undo(); });
    expect(result.current.template.name).toBe('Saved');
    expect(result.current.template.description).toBe('');
    act(() => { result.current.undo(); });
    expect(result.current.template.name).toBe('Save');
    act(() => { result.current.undo(); });
    expect(result.current.template.name).toBe('Saved layout');
    expect(result.current.canUndo).toBe(false);
  });

  it('changes without a merge key are never merged', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));
    act(() => result.current.updateTemplate((prev) => ({ ...prev, name: 'A' })));
    act(() => result.current.updateTemplate((prev) => ({ ...prev, name: 'B' })));
    act(() => { result.current.undo(); });
    expect(result.current.template.name).toBe('A');
  });

  it('resetHistory clears redo and undo', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));
    act(() => result.current.updateTemplate({ ...loaded, name: 'Edited' }));
    act(() => { result.current.undo(); });
    expect(result.current.canRedo).toBe(true);

    const saved = { ...loaded, name: 'Saved again' };
    act(() => result.current.resetHistory(saved));
    expect(result.current.template).toBe(saved);
    expect(result.current.canRedo).toBe(false);
    expect(result.current.canUndo).toBe(false);
    let redone = true;
    act(() => { redone = result.current.redo(); });
    expect(redone).toBe(false);
    expect(result.current.template).toBe(saved);
  });

  it('two functional updates in the same event both apply (no stale closure)', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));
    act(() => {
      result.current.updateTemplate((prev) => ({ ...prev, elements: [{ ...prev.elements[0], width: 300 }] }));
      result.current.updateTemplate((prev) => ({ ...prev, elements: [{ ...prev.elements[0], x: 5 }] }));
    });
    expect(result.current.template.elements[0]).toMatchObject({ x: 5, width: 300 });
  });

  it('updateTemplate(t, false) adds no step', () => {
    const { result } = renderHook(() => useUndoRedo(blank));
    act(() => result.current.resetHistory(loaded));
    act(() => result.current.updateTemplate({ ...loaded, pages: [] }, false));
    expect(result.current.canUndo).toBe(false);
  });
});
