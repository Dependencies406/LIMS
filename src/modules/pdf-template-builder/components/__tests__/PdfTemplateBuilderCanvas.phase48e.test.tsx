/** @vitest-environment jsdom */
/**
 * Phase 48E — canvas press selection.
 * - mouse-down on a group member reports the whole group and the SAME press drags every member,
 *   even before the parent re-renders with the new selection;
 * - Ctrl+press that toggles an element out starts no drag;
 * - without onSelectionChange the canvas selects on click through onElementSelect, as before.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { PdfTemplateBuilderCanvas } from '../PdfTemplateBuilderCanvas';
import type { PdfElement } from '../../types';

afterEach(() => {
  cleanup();
});

const a = { id: 'a', type: 'rectangle', x: 100, y: 100, width: 50, height: 50, groupId: 'g1', groupName: 'Group 1' } as PdfElement;
const b = { id: 'b', type: 'rectangle', x: 200, y: 150, width: 50, height: 50, groupId: 'g1', groupName: 'Group 1' } as PdfElement;
const d = { id: 'd', type: 'rectangle', x: 100, y: 400, width: 50, height: 50 } as PdfElement;

function renderCanvas(selected: string[], extra: Record<string, unknown> = {}) {
  const props = {
    onElementSelect: vi.fn(),
    onSelectionChange: vi.fn(),
    onElementMove: vi.fn(),
    onElementsMove: vi.fn(),
    onInteractionStart: vi.fn(),
    onInteractionEnd: vi.fn(),
    ...extra,
  };
  const utils = render(
    <PdfTemplateBuilderCanvas elements={[a, b, d]} pageSize="A4" selectedElementIds={selected} {...props} />,
  );
  const box = (x: number, y: number) => [...utils.container.querySelectorAll<HTMLElement>('.canvas-content > div.cursor-move')]
    .find((el) => el.style.left === `${x}px` && el.style.top === `${y}px`)!;
  return { ...utils, props, box };
}

describe('PdfTemplateBuilderCanvas — Phase 48E', () => {
  it('a press on a member reports the whole group, and the same press moves every member', () => {
    const { props, box } = renderCanvas([]);
    fireEvent.mouseDown(box(100, 100), { clientX: 110, clientY: 110 });
    expect(props.onSelectionChange).toHaveBeenCalledWith(['a', 'b'], null, 'a');
    fireEvent.mouseMove(window, { clientX: 130, clientY: 115 });
    fireEvent.mouseUp(window);
    expect(props.onElementsMove).toHaveBeenLastCalledWith([
      { elementId: 'a', x: 120, y: 105 },
      { elementId: 'b', x: 220, y: 155 },
    ]);
    expect(props.onElementMove).not.toHaveBeenCalled();
    expect(props.onInteractionStart).toHaveBeenCalledTimes(1);
    expect(props.onInteractionEnd).toHaveBeenCalledTimes(1);
  });

  it('a press on an unselected ungrouped element selects it and moves it alone', () => {
    const { props, box } = renderCanvas(['a', 'b']);
    fireEvent.mouseDown(box(100, 400), { clientX: 110, clientY: 410 });
    expect(props.onSelectionChange).toHaveBeenCalledWith(['d'], null, 'd');
    fireEvent.mouseMove(window, { clientX: 120, clientY: 410 });
    fireEvent.mouseUp(window);
    expect(props.onElementMove).toHaveBeenLastCalledWith('d', 110, 400);
    expect(props.onElementsMove).not.toHaveBeenCalled();
  });

  it('inside the entered group a press drags only that member', () => {
    const { props, box } = renderCanvas(['a'], { enteredGroupId: 'g1' });
    fireEvent.mouseDown(box(200, 150), { clientX: 210, clientY: 160 });
    expect(props.onSelectionChange).toHaveBeenCalledWith(['b'], 'g1', 'b');
    fireEvent.mouseMove(window, { clientX: 215, clientY: 160 });
    fireEvent.mouseUp(window);
    expect(props.onElementMove).toHaveBeenLastCalledWith('b', 205, 150);
    expect(props.onElementsMove).not.toHaveBeenCalled();
  });

  it('double-click on a member enters its group with only that member selected', () => {
    const { props, box } = renderCanvas(['a', 'b']);
    fireEvent.doubleClick(box(200, 150));
    expect(props.onSelectionChange).toHaveBeenCalledWith(['b'], 'g1', 'b');
  });

  it('double-click on an ungrouped element changes nothing', () => {
    const { props, box } = renderCanvas(['d']);
    fireEvent.doubleClick(box(100, 400));
    expect(props.onSelectionChange).not.toHaveBeenCalled();
  });

  it('Ctrl+press that toggles the group out starts no drag', () => {
    const { props, box } = renderCanvas(['a', 'b', 'd']);
    fireEvent.mouseDown(box(100, 100), { clientX: 110, clientY: 110, ctrlKey: true });
    expect(props.onSelectionChange).toHaveBeenCalledWith(['d'], null, 'a');
    expect(props.onInteractionStart).not.toHaveBeenCalled();
    fireEvent.click(box(100, 100), { ctrlKey: true });
    expect(props.onSelectionChange).toHaveBeenCalledTimes(1);
  });

  it('without onSelectionChange: click selects through onElementSelect as before, press selects nothing', () => {
    const { props, box } = renderCanvas([], { onSelectionChange: undefined });
    fireEvent.mouseDown(box(100, 400), { clientX: 110, clientY: 410 });
    expect(props.onElementSelect).not.toHaveBeenCalled();
    fireEvent.mouseUp(window);
    fireEvent.click(box(100, 400));
    expect(props.onElementSelect).toHaveBeenCalledWith('d', false);
  });

  it('a selected group is outlined; a partly selected group is not', () => {
    const whole = renderCanvas(['a', 'b']);
    expect(whole.container.querySelectorAll('[data-testid="group-outline"]')).toHaveLength(1);
    cleanup();
    const part = renderCanvas(['a']);
    expect(part.container.querySelectorAll('[data-testid="group-outline"]')).toHaveLength(0);
  });
});
