/** @vitest-environment jsdom */
/**
 * Phase 48A — a line is drawn from x1/y1/x2/y2 (canvas and renderer), so copy,
 * paste and duplicate must offset those by the same amount as x/y.
 */
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useClipboard } from '../useClipboard';
import type { PdfElement } from '../../types';

const line = {
  id: 'line-1', type: 'line', x: 50, y: 60, x1: 50, y1: 60, x2: 250, y2: 60, color: '#000000', width: 1,
} as unknown as PdfElement;

const rect = { id: 'rect-1', type: 'rectangle', x: 10, y: 20, width: 100, height: 40 } as PdfElement;

describe('useClipboard — Phase 48A line offsets', () => {
  it('a pasted line is offset (x1/y1/x2/y2 move with x/y)', () => {
    const { result } = renderHook(() => useClipboard());
    act(() => { result.current.copy([line]); });
    let pasted: PdfElement[] | null = null;
    act(() => { pasted = result.current.paste(); });
    expect(pasted).toHaveLength(1);
    expect(pasted![0]).toMatchObject({ type: 'line', x: 60, y: 70, x1: 60, y1: 70, x2: 260, y2: 70 });
    expect(pasted![0].id).not.toBe(line.id);
  });

  it('a duplicated line is offset by 20', () => {
    const { result } = renderHook(() => useClipboard());
    const [dup] = result.current.duplicate([line])!;
    expect(dup).toMatchObject({ x: 70, y: 80, x1: 70, y1: 80, x2: 270, y2: 80 });
  });

  it('other elements are unchanged apart from x/y, and gain no line fields', () => {
    const { result } = renderHook(() => useClipboard());
    const [dup] = result.current.duplicate([rect])!;
    expect(dup).toMatchObject({ x: 30, y: 40, width: 100, height: 40 });
    expect(dup).not.toHaveProperty('x1');
  });

  it('a line without stored end points gets none added (the canvas falls back to x/y)', () => {
    const { result } = renderHook(() => useClipboard());
    const bare = { id: 'line-2', type: 'line', x: 5, y: 5 } as PdfElement;
    const [dup] = result.current.duplicate([bare])!;
    expect(dup).toMatchObject({ x: 25, y: 25 });
    expect(dup).not.toHaveProperty('x1');
    expect(dup).not.toHaveProperty('y2');
  });
});
