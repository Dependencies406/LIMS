/**
 * PDF Template Builder Canvas Component
 * Visual canvas for designing PDF templates
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import type { PdfElement, StandardsTableElement } from '../types';
import { getElementLabel } from '../models/PdfElement';
import { selectionOnPress, pressUnit } from '../groups';
import {
  STANDARDS_TABLE_COLUMN_PERCENTS,
  STANDARDS_TABLE_DATA_RECORD_HEADERS,
  STANDARDS_TABLE_DATA_RECORD_PERCENTS,
  STANDARDS_TABLE_HEADERS,
  STANDARDS_TABLE_LINE_COUNT,
  STANDARDS_TABLE_MANUFACTURER_HEADERS,
  STANDARDS_TABLE_MANUFACTURER_PERCENTS,
} from '../../../services/pdf-renderers/renderStandardsTable';

export interface PdfTemplateBuilderCanvasProps {
  elements: PdfElement[];
  pageSize: 'A4' | 'Letter' | 'A3' | 'A5';
  /** Page orientation; affects displayed page dimensions. Default: portrait */
  orientation?: 'portrait' | 'landscape';
  backgroundPdf?: string;
  selectedElementIds: string[];
  zoom?: number;
  onElementSelect?: (elementId: string | null, multiSelect?: boolean) => void;
  /** The group the user double-clicked into (editor state only): its members select one at a time. */
  enteredGroupId?: string | null;
  /**
   * Group-aware selection (Phase 48E): set at mouse-down, already expanded to whole groups.
   * `anchorId` is the pressed element. Without it, a click selects through onElementSelect as before.
   */
  onSelectionChange?: (ids: string[], enteredGroupId: string | null, anchorId: string) => void;
  onElementMove?: (elementId: string, x: number, y: number) => void;
  /** Batched move for multi-element drag — called instead of onElementMove when >1 element is selected */
  onElementsMove?: (updates: Array<{ elementId: string; x: number; y: number }>) => void;
  /** x/y are passed when the resize also moves the element (left or top handles) — one call, one update. */
  onElementResize?: (elementId: string, width: number, height: number, x?: number, y?: number) => void;
  onElementAdd?: (element: PdfElement) => void;
  onElementDelete?: (elementId: string) => void;
  /** Delete key: removes every selected element in one update. Falls back to onElementDelete per id. */
  onSelectedElementsDelete?: () => void;
  /** A drag or resize starts / ends — the parent groups the changes in between into one undo step. */
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
  onBackgroundPdfChange?: (pdfUrl: string | null) => void;
  /** Called when the user Ctrl+Scrolls over the canvas so the parent can update zoom state */
  onZoomChange?: (zoom: number) => void;
}

/**
 * True while focus is in a field the user types in (input, textarea, select,
 * contenteditable). Builder keyboard shortcuts do nothing then, so the field's
 * own undo / copy / paste / select-all / delete work as normal.
 */
export function isTypingInField(): boolean {
  const activeElement = document.activeElement;
  return !!activeElement && (
    activeElement.tagName === 'INPUT' ||
    activeElement.tagName === 'TEXTAREA' ||
    activeElement.tagName === 'SELECT' ||
    activeElement.getAttribute('contenteditable') === 'true' ||
    activeElement.closest('input, textarea, select, [contenteditable="true"]') !== null
  );
}

/**
 * Get page dimensions in pixels (at 72 DPI). For landscape, width and height are swapped.
 */
function getPageDimensions(pageSize: 'A4' | 'Letter' | 'A3' | 'A5', orientation: 'portrait' | 'landscape' = 'portrait'): { width: number; height: number } {
  // A4: 210mm x 297mm = 8.27" x 11.69" = 595px x 842px at 72 DPI
  // Letter: 8.5" x 11" = 612px x 792px at 72 DPI
  // A3: 297mm x 420mm = 11.69" x 16.54" = 842px x 1191px at 72 DPI
  // A5: 148mm x 210mm = 5.83" x 8.27" = 420px x 595px at 72 DPI
  
  const dimensions = {
    A4: { width: 595, height: 842 },
    Letter: { width: 612, height: 792 },
    A3: { width: 842, height: 1191 },
    A5: { width: 420, height: 595 },
  };
  
  const d = dimensions[pageSize];
  return orientation === 'landscape' ? { width: d.height, height: d.width } : d;
}

/**
 * Phase 50E. What a Reference Standards element looks like while authoring:
 * the header row and the six line rows it always prints, empty — the lines
 * themselves come from the record at print time, so there is nothing to show
 * here but the shape the author is positioning.
 */
const StandardsTablePreview: React.FC<{ columnsLayout?: 'certificate' | 'dataRecord'; showManufacturer?: boolean }> = ({
  columnsLayout,
  showManufacturer,
}) => {
  // Phase 54C1: the chosen layout's headers and widths.
  const dataRecord = columnsLayout === 'dataRecord';
  // Phase 61B: the certificate with Manufacturer, when switched on.
  const withManufacturer = !dataRecord && showManufacturer === true;
  const headers: readonly string[] = dataRecord
    ? STANDARDS_TABLE_DATA_RECORD_HEADERS
    : withManufacturer ? STANDARDS_TABLE_MANUFACTURER_HEADERS : STANDARDS_TABLE_HEADERS;
  const percents: readonly number[] = dataRecord
    ? STANDARDS_TABLE_DATA_RECORD_PERCENTS
    : withManufacturer ? STANDARDS_TABLE_MANUFACTURER_PERCENTS : STANDARDS_TABLE_COLUMN_PERCENTS;
  return (
    <div className="w-full h-full overflow-hidden" data-testid="standards-table-preview">
      <table className="w-full h-full table-fixed border-collapse text-[7px] leading-none">
        <thead>
          <tr>
            {headers.map((header, i) => (
              <th
                key={header}
                className="border border-gray-400 bg-gray-100 font-semibold text-gray-700 px-0.5 truncate"
                style={{ width: `${percents[i]}%` }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: STANDARDS_TABLE_LINE_COUNT }, (_, row) => (
            <tr key={row}>
              {headers.map((header) => (
                <td key={header} className="border border-gray-400 px-0.5">&nbsp;</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** The box an element is drawn in on this canvas (same defaults as the render below). */
function canvasBounds(element: PdfElement): { left: number; top: number; right: number; bottom: number } {
  if (element.type === 'line') {
    const lineEl = element as any;
    const x1 = lineEl.x1 || element.x;
    const y1 = lineEl.y1 || element.y;
    const x2 = lineEl.x2 || element.x + 200;
    const y2 = lineEl.y2 || element.y;
    return { left: Math.min(x1, x2), top: Math.min(y1, y2), right: Math.max(x1, x2), bottom: Math.max(y1, y2) };
  }
  if (element.type === 'treb-table') {
    return { left: element.x, top: element.y, right: element.x + (element.width ?? 300), bottom: element.y + 60 };
  }
  const isTable = element.type === 'equipment-table' || element.type === 'documents-table'
    || element.type === 'record-table' || element.type === 'standards-table';
  const width = element.width ?? (element.type === 'text' ? 150 : isTable ? 500 : 200);
  // Phase 50E: a standards table is header + 6 rows, 112pt — not a tall table.
  const height = element.height
    ?? (element.type === 'text' ? 30 : element.type === 'standards-table' ? 112 : isTable ? 200 : 100);
  return { left: element.x, top: element.y, right: element.x + width, bottom: element.y + height };
}

export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> = ({
  elements,
  pageSize,
  orientation = 'portrait',
  backgroundPdf,
  selectedElementIds,
  zoom = 1,
  onElementSelect,
  enteredGroupId = null,
  onSelectionChange,
  onElementMove,
  onElementsMove,
  onElementResize,
  onElementAdd,
  onElementDelete,
  onSelectedElementsDelete,
  onInteractionStart,
  onInteractionEnd,
  onBackgroundPdfChange,
  onZoomChange,
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  // Store callbacks in refs to avoid dependency array issues
  const onElementMoveRef = useRef(onElementMove);
  const onElementsMoveRef = useRef(onElementsMove);
  const onElementResizeRef = useRef(onElementResize);
  const onInteractionEndRef = useRef(onInteractionEnd);
  // Keep zoom and onZoomChange in refs so the wheel handler is never stale
  const zoomRef = useRef(zoom);
  const onZoomChangeRef = useRef(onZoomChange);

  // Update refs when callbacks/values change
  useEffect(() => {
    onElementMoveRef.current = onElementMove;
    onElementsMoveRef.current = onElementsMove;
    onElementResizeRef.current = onElementResize;
    onInteractionEndRef.current = onInteractionEnd;
  }, [onElementMove, onElementsMove, onElementResize, onInteractionEnd]);

  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { onZoomChangeRef.current = onZoomChange; }, [onZoomChange]);
  
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [draggedElement, setDraggedElement] = useState<string | null>(null);
  /** Initial positions of every selected element captured at drag start — used for group move. */
  const [multiDragData, setMultiDragData] = useState<Record<string, { x: number; y: number }> | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeStart, setResizeStart] = useState<{ 
    x: number; 
    y: number; 
    width: number; 
    height: number; 
    elementX: number;
    elementY: number;
    handle: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';
  } | null>(null);
  const [resizedElement, setResizedElement] = useState<string | null>(null);

  const pageDimensions = getPageDimensions(pageSize, orientation);

  /** Report a new selection only when it differs (ids or entered group). */
  const emitSelection = useCallback((ids: string[], entered: string | null, anchorId: string) => {
    const same = entered === enteredGroupId
      && ids.length === selectedElementIds.length
      && ids.every((id, i) => id === selectedElementIds[i]);
    if (!same) onSelectionChange?.(ids, entered, anchorId);
  }, [enteredGroupId, selectedElementIds, onSelectionChange]);

  // Handle element click
  const handleElementClick = useCallback((e: React.MouseEvent, elementId: string) => {
    e.stopPropagation();
    // Don't preventDefault - we want normal mouse behavior for dragging
    // Ctrl / Cmd / Shift all trigger multi-select (Shift is the primary UX)
    const multiSelect = e.ctrlKey || e.metaKey || e.shiftKey;
    if (!onSelectionChange) {
      onElementSelect?.(elementId, multiSelect);
      return;
    }
    // Ctrl / Shift already toggled at mouse-down
    if (multiSelect) return;
    // A plain click selects the element (or its whole group unless entered), as before:
    // a click on one element of a multi-selection narrows to it
    const element = elements.find(el => el.id === elementId);
    const entered = element?.groupId && element.groupId === enteredGroupId ? enteredGroupId : null;
    emitSelection(pressUnit(elements, elementId, entered), entered, elementId);
  }, [elements, enteredGroupId, onElementSelect, onSelectionChange, emitSelection]);

  // Double-click a group member: enter its group and select only that member
  const handleElementDoubleClick = useCallback((e: React.MouseEvent, elementId: string) => {
    e.stopPropagation();
    const element = elements.find(el => el.id === elementId);
    if (!element?.groupId || !onSelectionChange) return;
    emitSelection([elementId], element.groupId, elementId);
  }, [elements, onSelectionChange, emitSelection]);

  // Handle canvas click (deselect)
  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    // Only deselect if clicking directly on canvas background, not on elements
    const target = e.target as HTMLElement;
    // Check if click is on canvas background or page background, not on an element
    if (
      target === canvasRef.current || 
      target.classList.contains('canvas-background') ||
      (target.classList.contains('canvas-content') && !target.closest('.absolute'))
    ) {
      onElementSelect?.(null);
    }
  }, [onElementSelect]);

  // Handle element drag start
  const handleElementDragStart = useCallback((e: React.MouseEvent, elementId: string) => {
    e.stopPropagation();
    const element = elements.find(el => el.id === elementId);
    if (!element) return;

    // Select at mouse-down (Phase 48E), so this same press drags what it selected:
    // a group member brings its whole group unless that group is entered.
    let dragIds = selectedElementIds;
    if (onSelectionChange) {
      const multiSelect = e.ctrlKey || e.metaKey || e.shiftKey;
      const press = selectionOnPress(elements, selectedElementIds, elementId, multiSelect, enteredGroupId);
      emitSelection(press.selection, press.enteredGroupId, elementId);
      // Ctrl / Shift toggled it out: nothing to drag
      if (!press.selection.includes(elementId)) return;
      dragIds = press.selection;
    }

    // Get canvas content container position for coordinate conversion
    const canvasContentRect = canvasRef.current?.querySelector('.canvas-content')?.getBoundingClientRect();
    
    // Calculate element position (for line elements, use bounds minX, minY)
    let elementX = element.x;
    let elementY = element.y;
    
    if (element.type === 'line') {
      const lineEl = element as any;
      const x1 = lineEl.x1 !== undefined ? lineEl.x1 : element.x;
      const y1 = lineEl.y1 !== undefined ? lineEl.y1 : element.y;
      const x2 = lineEl.x2 !== undefined ? lineEl.x2 : element.x + 200;
      const y2 = lineEl.y2 !== undefined ? lineEl.y2 : element.y;
      elementX = Math.min(x1, x2);
      elementY = Math.min(y1, y2);
    }

    // Calculate mouse position relative to canvas content in canvas coordinates
    // Fallback to simple calculation if canvas rect not available
    let mouseXCanvas: number;
    let mouseYCanvas: number;
    
    if (canvasContentRect) {
      mouseXCanvas = (e.clientX - canvasContentRect.left) / zoom;
      mouseYCanvas = (e.clientY - canvasContentRect.top) / zoom;
    } else {
      // Fallback: assume canvas is at origin (less accurate but works)
      mouseXCanvas = e.clientX / zoom;
      mouseYCanvas = e.clientY / zoom;
    }

    // Store offset from mouse to element position (in canvas coordinates)
    onInteractionStart?.();
    setIsDragging(true);
    setDragStart({ x: mouseXCanvas - elementX, y: mouseYCanvas - elementY });
    setDraggedElement(elementId);

    // If this element is part of a multi-selection, snapshot initial positions of
    // all selected elements so they can all move together.
    if (dragIds.length > 1 && dragIds.includes(elementId)) {
      const positions: Record<string, { x: number; y: number }> = {};
      for (const id of dragIds) {
        const el = elements.find(e => e.id === id);
        if (!el) continue;
        if (el.type === 'line') {
          const le = el as any;
          const lx1 = le.x1 ?? el.x;
          const ly1 = le.y1 ?? el.y;
          const lx2 = le.x2 ?? el.x + 200;
          const ly2 = le.y2 ?? el.y;
          positions[id] = { x: Math.min(lx1, lx2), y: Math.min(ly1, ly2) };
        } else {
          positions[id] = { x: el.x, y: el.y };
        }
      }
      setMultiDragData(positions);
    } else {
      setMultiDragData(null);
    }
  }, [elements, zoom, selectedElementIds, enteredGroupId, onSelectionChange, emitSelection, onInteractionStart]);

  // Handle mouse move for dragging (single or multi-element)
  useEffect(() => {
    if (!isDragging || !dragStart || !draggedElement) return;

    const handleMouseMove = (e: MouseEvent) => {
      const element = elements.find(el => el.id === draggedElement);
      if (!element || !dragStart) return;

      // Canvas-coordinate mouse position
      const canvasContentRect = canvasRef.current?.querySelector('.canvas-content')?.getBoundingClientRect();
      let mouseXCanvas: number;
      let mouseYCanvas: number;
      if (canvasContentRect) {
        mouseXCanvas = (e.clientX - canvasContentRect.left) / zoom;
        mouseYCanvas = (e.clientY - canvasContentRect.top) / zoom;
      } else {
        mouseXCanvas = e.clientX / zoom;
        mouseYCanvas = e.clientY / zoom;
      }

      // New position of the primary dragged element
      const newX = mouseXCanvas - dragStart.x;
      const newY = mouseYCanvas - dragStart.y;

      // ── Multi-element group drag ──────────────────────────────────────────────
      // The snapshot taken at mouse-down is the set that moves (the selection that press made)
      if (multiDragData && multiDragData[draggedElement]) {
        const primaryInit = multiDragData[draggedElement];

        // Delta from the primary element's initial position
        const deltaX = newX - primaryInit.x;
        const deltaY = newY - primaryInit.y;

        const updates = Object.keys(multiDragData)
          .map(id => {
            const init = multiDragData[id];
            if (!init) return null;
            return {
              elementId: id,
              x: Math.max(0, init.x + deltaX),
              y: Math.max(0, init.y + deltaY),
            };
          })
          .filter((u): u is { elementId: string; x: number; y: number } => u !== null);

        onElementsMoveRef.current?.(updates);
        return;
      }

      // ── Single-element drag ───────────────────────────────────────────────────
      let elementWidth: number;
      let elementHeight: number;
      if (element.type === 'line') {
        const lineEl = element as any;
        const x1 = lineEl.x1 ?? element.x;
        const y1 = lineEl.y1 ?? element.y;
        const x2 = lineEl.x2 ?? element.x + 200;
        const y2 = lineEl.y2 ?? element.y;
        elementWidth = Math.abs(x2 - x1);
        elementHeight = Math.abs(y2 - y1);
      } else {
        elementWidth  = element.width  || (element.type === 'text' ? 150 : 200);
        elementHeight = element.height || (element.type === 'text' ? 30  : 100);
      }

      const constrainedX = Math.max(0, Math.min(newX, pageDimensions.width  - elementWidth));
      const constrainedY = Math.max(0, Math.min(newY, pageDimensions.height - elementHeight));
      onElementMoveRef.current?.(draggedElement, constrainedX, constrainedY);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setDragStart(null);
      setDraggedElement(null);
      setMultiDragData(null);
      onInteractionEndRef.current?.();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart, draggedElement, multiDragData, elements, zoom, pageDimensions]);

  // Handle resize
  const handleResizeStart = useCallback((e: React.MouseEvent, elementId: string, handle: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e') => {
    e.stopPropagation();
    const element = elements.find(el => el.id === elementId);
    if (!element) return;

    // For elements without width/height, use default display dimensions
    const currentWidth = element.width || (element.type === 'text' ? 150 : 200);
    const currentHeight = element.height || (element.type === 'text' ? 30 : 100);

    onInteractionStart?.();
    setIsResizing(true);
    setResizeStart({ 
      x: e.clientX, 
      y: e.clientY, 
      width: currentWidth, 
      height: currentHeight,
      elementX: element.x,
      elementY: element.y,
      handle: handle
    });
    setResizedElement(elementId);
  }, [elements, onInteractionStart]);

  useEffect(() => {
    if (!isResizing || !resizeStart || !resizedElement) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = (e.clientX - resizeStart.x) / zoom;
      const deltaY = (e.clientY - resizeStart.y) / zoom;

      let newWidth = resizeStart.width;
      let newHeight = resizeStart.height;
      let newX = resizeStart.elementX;
      let newY = resizeStart.elementY;

      const { handle } = resizeStart;

      // Calculate new dimensions and position based on which handle is being dragged
      if (handle === 'nw' || handle === 'w' || handle === 'sw') {
        // Resizing from left side - adjust width and x position
        newWidth = Math.max(20, resizeStart.width - deltaX);
        newX = resizeStart.elementX + (resizeStart.width - newWidth);
      } else if (handle === 'ne' || handle === 'e' || handle === 'se') {
        // Resizing from right side - adjust width only
        newWidth = Math.max(20, resizeStart.width + deltaX);
      }

      if (handle === 'nw' || handle === 'n' || handle === 'ne') {
        // Resizing from top side - adjust height and y position
        newHeight = Math.max(20, resizeStart.height - deltaY);
        newY = resizeStart.elementY + (resizeStart.height - newHeight);
      } else if (handle === 'sw' || handle === 's' || handle === 'se') {
        // Resizing from bottom side - adjust height only
        newHeight = Math.max(20, resizeStart.height + deltaY);
      }

      // Update element position and size
      // When resizing from left/top, size AND position change in ONE call: two separate
      // calls would each rebuild from the same template and the second would undo the first.
      if (newX !== resizeStart.elementX || newY !== resizeStart.elementY) {
        onElementResizeRef.current?.(resizedElement, newWidth, newHeight, newX, newY);
      } else {
        // Only resize (position unchanged - resizing from right/bottom)
        onElementResizeRef.current?.(resizedElement, newWidth, newHeight);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setResizeStart(null);
      setResizedElement(null);
      onInteractionEndRef.current?.();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, resizeStart, resizedElement, zoom]);

  // Intercept Ctrl+Scroll over the canvas to zoom the canvas instead of the browser
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      const delta = -e.deltaY * 0.001;
      const newZoom = Math.min(3, Math.max(0.25, zoomRef.current + delta));
      const rounded = Math.round(newZoom * 100) / 100;
      onZoomChangeRef.current?.(rounded);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []); // attach once — handler reads from refs

  // Handle keyboard delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // Only delete element if NOT typing in an input field
        if (!isTypingInField() && selectedElementIds.length > 0 && !isDragging && !isResizing) {
          e.preventDefault();
          if (onSelectedElementsDelete) {
            // One update for all selected elements
            onSelectedElementsDelete();
          } else {
            selectedElementIds.forEach(id => onElementDelete?.(id));
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementIds, isDragging, isResizing, onElementDelete, onSelectedElementsDelete]);

  const CANVAS_PADDING = 48;
  const scaledW = pageDimensions.width * zoom;
  const scaledH = pageDimensions.height * zoom;

  return (
    <div
      ref={canvasRef}
      className="pdf-template-canvas overflow-auto"
      style={{ width: '100%', height: '100%', backgroundColor: '#ffffff' }}
      onClick={handleCanvasClick}
    >
      {/*
        Outer wrapper: sets the true visual size so the scroll container knows
        how big the scaled page really is. Using `top left` transform-origin
        means the page grows toward bottom-right, matching the top-left anchor.
      */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          minWidth: `${scaledW + CANVAS_PADDING * 2}px`,
          minHeight: `${scaledH + CANVAS_PADDING * 2}px`,
          padding: `${CANVAS_PADDING}px`,
          boxSizing: 'border-box',
        }}
      >
        {/* Size placeholder — occupies the scaled footprint so scroll is correct */}
        <div
          style={{
            width: `${scaledW}px`,
            height: `${scaledH}px`,
            position: 'relative',
            flexShrink: 0,
          }}
        >
        {/* Actual canvas content — lives at natural size, scaled with top-left origin */}
        <div
          className="canvas-content bg-white"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${pageDimensions.width}px`,
            height: `${pageDimensions.height}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          }}
        >
          {/* Background PDF (if any) */}
          {backgroundPdf && (
            <iframe
              src={backgroundPdf}
              className="canvas-background absolute inset-0 w-full h-full pointer-events-none opacity-30"
              style={{ border: 'none' }}
            />
          )}

          {/* Page background */}
          <div
            className="canvas-background absolute inset-0 border border-gray-200"
            style={{
              width: `${pageDimensions.width}px`,
              height: `${pageDimensions.height}px`,
              backgroundColor: '#ffffff',
              borderRadius: '2px',
            }}
          />

        {/* PDF elements */}
        {elements.filter(el => el != null && el.id).map((element) => {
          const isSelected = selectedElementIds.includes(element.id);
          const label = getElementLabel(element);

          // Render based on element type
          if (element.type === 'line') {
            const lineEl = element as any;
            return (
              <svg
                key={element.id}
                className={`absolute cursor-move ${isSelected ? 'z-10' : 'z-0'}`}
                style={{
                  left: 0,
                  top: 0,
                  width: `${pageDimensions.width}px`,
                  height: `${pageDimensions.height}px`,
                  pointerEvents: 'none',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleElementClick(e, element.id);
                }}
                onDoubleClick={(e) => handleElementDoubleClick(e, element.id)}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  handleElementDragStart(e, element.id);
                }}
              >
                <line
                  x1={lineEl.x1 || element.x}
                  y1={lineEl.y1 || element.y}
                  x2={lineEl.x2 || element.x + 200}
                  y2={lineEl.y2 || element.y}
                  stroke={lineEl.color || '#000000'}
                  strokeWidth={lineEl.width || 1}
                  style={{ pointerEvents: 'all', cursor: 'move' }}
                />
                {isSelected && (
                  <>
                    <circle
                      cx={lineEl.x1 || element.x}
                      cy={lineEl.y1 || element.y}
                      r={4}
                      fill="#3b82f6"
                      style={{ pointerEvents: 'all', cursor: 'move' }}
                    />
                    <circle
                      cx={lineEl.x2 || element.x + 200}
                      cy={lineEl.y2 || element.y}
                      r={4}
                      fill="#3b82f6"
                      style={{ pointerEvents: 'all', cursor: 'move' }}
                    />
                  </>
                )}
              </svg>
            );
          }

          // TREB table: placeholder with dashed border and hint text
          if (element.type === 'treb-table') {
            const trebWidth = element.width ?? 300;
            const trebHeight = 60;
            return (
              <div
                key={element.id}
                className={`absolute cursor-move border-2 border-dashed transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-gray-400 bg-gray-100 hover:border-gray-500'
                }`}
                style={{
                  left: `${element.x}px`,
                  top: `${element.y}px`,
                  width: `${trebWidth}px`,
                  height: `${trebHeight}px`,
                  zIndex: isSelected ? 10 : 0,
                  pointerEvents: 'auto',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleElementClick(e, element.id);
                }}
                onDoubleClick={(e) => handleElementDoubleClick(e, element.id)}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  handleElementDragStart(e, element.id);
                }}
              >
                <div className="w-full h-full p-2 flex items-center justify-center text-center text-xs text-gray-600 overflow-hidden">
                  Spreadsheet Table Placeholder: [Select a Template & Tab in Properties]
                </div>
                {isSelected && (
                  <>
                    <div
                      className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-nw-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'nw'); }}
                    />
                    <div
                      className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-ne-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'ne'); }}
                    />
                    <div
                      className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-sw-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'sw'); }}
                    />
                    <div
                      className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-se-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'se'); }}
                    />
                    <div
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-n-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'n'); }}
                    />
                    <div
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-s-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 's'); }}
                    />
                    <div
                      className="absolute -left-1 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-w-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'w'); }}
                    />
                    <div
                      className="absolute -right-1 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-e-resize rounded-sm"
                      onMouseDown={(e) => { e.stopPropagation(); handleResizeStart(e, element.id, 'e'); }}
                    />
                  </>
                )}
              </div>
            );
          }

          // For other element types (text, rectangle, image, equipment-table, chart)
          const displayWidth =
            element.width ??
            (element.type === 'text' ? 150 : element.type === 'equipment-table' || element.type === 'documents-table' || element.type === 'record-table' || element.type === 'standards-table' ? 500 : 200);
          const displayHeight =
            element.height ??
            (element.type === 'text' ? 30 : element.type === 'standards-table' ? 112 : element.type === 'equipment-table' || element.type === 'documents-table' || element.type === 'record-table' ? 200 : 100);
          
          return (
            <div
              key={element.id}
              className={`absolute cursor-move border-2 transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 bg-white hover:border-gray-400'
              }`}
              style={{
                left: `${element.x}px`,
                top: `${element.y}px`,
                width: `${displayWidth}px`,
                height: `${displayHeight}px`,
                zIndex: isSelected ? 10 : 0,
                pointerEvents: 'auto', // Ensure elements can receive clicks
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleElementClick(e, element.id);
              }}
              onDoubleClick={(e) => handleElementDoubleClick(e, element.id)}
              onMouseDown={(e) => {
                e.stopPropagation();
                handleElementDragStart(e, element.id);
              }}
            >
              {/* Element content */}
              {element.type === 'standards-table' ? (
                <StandardsTablePreview
                  columnsLayout={(element as StandardsTableElement).columnsLayout}
                  showManufacturer={(element as StandardsTableElement).showManufacturer}
                />
              ) : (
                <div className="w-full h-full p-2 text-xs overflow-hidden">
                  {label}
                </div>
              )}

              {/* Resize handles - show for all selected elements */}
              {isSelected && (
                <>
                  {/* Corner handles */}
                  <div
                    className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-nw-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'nw');
                    }}
                  />
                  <div
                    className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-ne-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'ne');
                    }}
                  />
                  <div
                    className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-sw-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'sw');
                    }}
                  />
                  <div
                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border border-blue-700 cursor-se-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'se');
                    }}
                  />
                  {/* Edge handles */}
                  <div
                    className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-n-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'n');
                    }}
                  />
                  <div
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-s-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 's');
                    }}
                  />
                  <div
                    className="absolute -left-1 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-w-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'w');
                    }}
                  />
                  <div
                    className="absolute -right-1 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 border border-blue-700 cursor-e-resize rounded-sm"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleResizeStart(e, element.id, 'e');
                    }}
                  />
                </>
              )}
            </div>
          );
        })}

        {/* Group outlines (canvas only): solid around a selected group, dashed around the entered one */}
        {(() => {
          const groups = new Map<string, PdfElement[]>();
          for (const el of elements) {
            if (el?.groupId) groups.set(el.groupId, [...(groups.get(el.groupId) ?? []), el]);
          }
          const selectedSet = new Set(selectedElementIds);
          return [...groups].map(([groupId, members]) => {
            const entered = groupId === enteredGroupId;
            if (!entered && !members.every(m => selectedSet.has(m.id))) return null;
            const boxes = members.map(canvasBounds);
            const left = Math.min(...boxes.map(b => b.left));
            const top = Math.min(...boxes.map(b => b.top));
            const right = Math.max(...boxes.map(b => b.right));
            const bottom = Math.max(...boxes.map(b => b.bottom));
            const pad = 4;
            return (
              <div
                key={`group-outline-${groupId}`}
                data-testid="group-outline"
                data-group-id={groupId}
                className="absolute"
                style={{
                  left: `${left - pad}px`,
                  top: `${top - pad}px`,
                  width: `${right - left + pad * 2}px`,
                  height: `${bottom - top + pad * 2}px`,
                  border: `1px ${entered ? 'dashed' : 'solid'} rgba(70, 136, 215, 0.7)`,
                  borderRadius: '2px',
                  pointerEvents: 'none',
                  zIndex: 11,
                }}
              />
            );
          });
        })()}
        </div>
        </div> {/* /size-placeholder */}
      </div>   {/* /outer-wrapper */}
    </div>
  );
};

