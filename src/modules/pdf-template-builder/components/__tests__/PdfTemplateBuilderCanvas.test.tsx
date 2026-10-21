/** @vitest-environment jsdom */
/**
 * Phase 48A — canvas resize and Delete key.
 * - A left/top-edge resize reports the new size AND position in ONE call
 *   (before: a resize call then a move call, and the move overwrote the size).
 * - The Delete key removes all selected elements with one call.
 * - Neither fires while focus is in a field.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { PdfTemplateBuilderCanvas } from '../PdfTemplateBuilderCanvas';
import type { PdfElement } from '../../types';

afterEach(() => {
  cleanup();
});

const r1 = { id: 'r1', type: 'rectangle', x: 100, y: 100, width: 200, height: 100 } as PdfElement;
const r2 = { id: 'r2', type: 'rectangle', x: 300, y: 400, width: 50, height: 50 } as PdfElement;

function renderCanvas(selected: string[], extra: Record<string, unknown> = {}) {
  const props = {
    onElementResize: vi.fn(),
    onElementMove: vi.fn(),
    onElementDelete: vi.fn(),
    onSelectedElementsDelete: vi.fn(),
    onInteractionStart: vi.fn(),
    onInteractionEnd: vi.fn(),
    ...extra,
  };
  const utils = render(
    <PdfTemplateBuilderCanvas
      elements={[r1, r2]}
      pageSize="A4"
      selectedElementIds={selected}
      {...props}
    />,
  );
  return { ...utils, props };
}

function dragHandle(container: HTMLElement, cursorClass: string, dx: number, dy: number) {
  const handle = container.querySelector(`.${cursorClass}`) as HTMLElement;
  expect(handle).toBeTruthy();
  fireEvent.mouseDown(handle, { clientX: 100, clientY: 100 });
  fireEvent.mouseMove(window, { clientX: 100 + dx, clientY: 100 + dy });
  fireEvent.mouseUp(window);
}

describe('PdfTemplateBuilderCanvas — Phase 48A', () => {
  it('a left-edge resize gives the new width AND x in one call', () => {
    const { container, props } = renderCanvas(['r1']);
    dragHandle(container, 'cursor-w-resize', -30, 0);
    expect(props.onElementResize).toHaveBeenCalledTimes(1);
    expect(props.onElementResize).toHaveBeenCalledWith('r1', 230, 100, 70, 100);
    expect(props.onElementMove).not.toHaveBeenCalled();
  });

  it('a top-left corner resize gives the new size AND x/y in one call', () => {
    const { container, props } = renderCanvas(['r1']);
    dragHandle(container, 'cursor-nw-resize', -30, -20);
    expect(props.onElementResize).toHaveBeenCalledWith('r1', 230, 120, 70, 80);
    expect(props.onElementMove).not.toHaveBeenCalled();
  });

  it('a right-edge resize changes only the size (no position passed)', () => {
    const { container, props } = renderCanvas(['r1']);
    dragHandle(container, 'cursor-e-resize', 40, 0);
    expect(props.onElementResize).toHaveBeenCalledWith('r1', 240, 100);
  });

  it('a resize is wrapped in interaction start/end (one undo step)', () => {
    const { container, props } = renderCanvas(['r1']);
    dragHandle(container, 'cursor-s-resize', 0, 25);
    expect(props.onInteractionStart).toHaveBeenCalledTimes(1);
    expect(props.onInteractionEnd).toHaveBeenCalledTimes(1);
  });

  it('Delete with two selected removes both with ONE call', () => {
    const { props } = renderCanvas(['r1', 'r2']);
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(props.onSelectedElementsDelete).toHaveBeenCalledTimes(1);
    expect(props.onElementDelete).not.toHaveBeenCalled();
  });

  it('Delete while focus is in a select does nothing', () => {
    const { props } = renderCanvas(['r1', 'r2']);
    const select = document.createElement('select');
    document.body.appendChild(select);
    select.focus();
    fireEvent.keyDown(select, { key: 'Delete' });
    expect(props.onSelectedElementsDelete).not.toHaveBeenCalled();
    expect(props.onElementDelete).not.toHaveBeenCalled();
    select.remove();
  });
});
