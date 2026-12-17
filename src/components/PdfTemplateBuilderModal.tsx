/**
 * PDF Template Builder Modal
 * Main UI for creating and editing PDF templates (replaces old PDF settings)
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { PdfTemplateBuilderCanvas, isTypingInField } from '../modules/pdf-template-builder/components/PdfTemplateBuilderCanvas';
import { ElementPropertiesPanel } from '../modules/pdf-template-builder/components/ElementPropertiesPanel';
import { AlignmentToolbar } from '../modules/pdf-template-builder/components/AlignmentToolbar';
import { AddElementPanel } from '../modules/pdf-template-builder/components/AddElementPanel';
import { createPdfElement, updateElement } from '../modules/pdf-template-builder/models/PdfElement';
import { layerDisplayName } from '../modules/pdf-template-builder/layerNames';
import { TEMPLATE_MODULES, isAssigned } from '../modules/pdf-template-builder/templateModules';
import {
  groupElements, ungroupElements, renameGroup, regroupCopies, dissolveSmallGroups,
  canGroup, canUngroup, groupMemberIds,
} from '../modules/pdf-template-builder/groups';
import type { ComponentDefinition } from '../modules/pdf-template-builder/components/sections/types';
import { pdfTemplateService } from '../services/pdfTemplateService';
import { pdfTemplateActorOf } from '../modules/pdf-template-builder/types';
import { useAuth } from '../contexts/AuthContext';
import { useUndoRedo } from '../modules/pdf-template-builder/hooks/useUndoRedo';
import { useClipboard } from '../modules/pdf-template-builder/hooks/useClipboard';
import type { PdfTemplate, PdfElement, PdfElementType, PdfPage, PdfTemplateScope } from '../modules/pdf-template-builder/types';
import { PdfComponentScannerModal } from './PdfComponentScannerModal';
import { PdfTemplateBuilderPreviewPanel } from './PdfTemplateBuilderPreviewPanel';
import { Button } from './common';

export interface PdfTemplateBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateId?: string; // If provided, load existing template
  onSave?: (template: PdfTemplate) => void;
  /** When creating a new template, pre-set its scope so it appears in the right module picker. */
  initialScope?: PdfTemplateScope;
}

const UNSAVED_CHANGES_MESSAGE = 'You have unsaved changes to this template. Close without saving?';

/** Give a legacy single-page template its `pages` array (multi-page migration). Same object if it has pages. */
function withPages(t: PdfTemplate): PdfTemplate {
  if (t.pages && t.pages.length > 0) return t;
  const initialPage: PdfPage = {
    id: `page_${Date.now()}`,
    pageNumber: 1,
    pageSize: t.pageSize || 'A4',
    orientation: t.orientation ?? 'portrait',
    elements: t.elements || [],
    backgroundPdf: t.backgroundPdf,
  };
  return {
    ...t,
    pages: [initialPage],
    elements: t.elements || [],
  };
}

/** Undo merge key for a partial update: same target + same fields = same step while typing. */
function mergeKeyFor(target: string, updates: object): string {
  return `${target}:${Object.keys(updates).sort().join(',')}`;
}

export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = ({
  isOpen,
  onClose,
  templateId,
  onSave,
  initialScope,
}) => {
  const { currentUser } = useAuth();
  const initialTemplate: PdfTemplate = {
    name: '',
    description: '',
    pageSize: 'A4',
    orientation: 'portrait',
    elements: [],
  };
  
  const {
    template, updateTemplate, undo, redo, canUndo, canRedo,
    resetHistory, beginGroup, endGroup, getCurrentTemplate,
  } = useUndoRedo(initialTemplate);
  const { copy, paste, duplicate, hasClipboard } = useClipboard();
  /**
   * 'loading' / 'error': an existing template is not (yet) in the editor. Editing and
   * Save are blocked, so a blank page can never be saved over a stored template.
   */
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(() => (templateId ? 'loading' : 'ready'));
  const [loadError, setLoadError] = useState<string | null>(null);
  const isReady = loadState === 'ready';
  /** The stored template's id: the prop, or the id returned by the first create. */
  const savedTemplateIdRef = useRef<string | undefined>(templateId);
  /** The last loaded or saved template — "unsaved changes" are measured against it. */
  const baselineRef = useRef<PdfTemplate | null>(null);
  
  // Ensure template.name is always a string (never undefined)
  const templateName = template.name || '';
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [showSections, setShowSections] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [saving, setSaving] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [showComponentScanner, setShowComponentScanner] = useState(false);
  /** Phase 89A: the template as it was on screen when Preview PDF was clicked (null = panel closed). */
  const [previewTemplate, setPreviewTemplate] = useState<PdfTemplate | null>(null);
  const [activePageId, setActivePageId] = useState<string>('');
  const [activeLeftSidebarTab, setActiveLeftSidebarTab] = useState<'add' | 'layers' | 'pages'>('layers');
  /** The element just added from the Add tab: its selection must not switch to Layers. */
  const addedFromPanelIdRef = useRef<string | null>(null);
  /** Layers: the row being renamed (inline input) and its draft text. */
  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [layerFilter, setLayerFilter] = useState('');
  /** Set by Escape so the blur that closes the rename input does not save. */
  const renameCancelledRef = useRef(false);
  /** Groups (48E): the group double-clicked into on the canvas. Editor state only, never saved. */
  const [enteredGroupId, setEnteredGroupId] = useState<string | null>(null);
  /** Layers: the group folder being renamed, and the folders collapsed (not saved). */
  const [renamingGroupId, setRenamingGroupId] = useState<string | null>(null);
  const [collapsedGroupIds, setCollapsedGroupIds] = useState<Set<string>>(() => new Set());
  const hasInitializedRef = useRef(false);
  const [leftSidebarCollapsed, setLeftSidebarCollapsed] = useState(false);
  const [rightSidebarCollapsed, setRightSidebarCollapsed] = useState(false);
  /** null = use default CSS position (bottom-center); after first drag, stores explicit x/y */
  const [counterPos, setCounterPos] = useState<{ x: number; y: number } | null>(null);
  const [isCounterDragging, setIsCounterDragging] = useState(false);
  const counterRef = useRef<HTMLDivElement>(null);
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  /** Scroll container for the Layers list — used to bring selected element into view. */
  const layersScrollRef = useRef<HTMLDivElement>(null);
  /**
   * Anchor element for range-selection in the Layers panel.
   * Set on every plain/ctrl click; unchanged on shift (range) clicks.
   * Stored in a ref so it doesn't cause extra re-renders.
   */
  const selectionAnchorRef = useRef<string | null>(null);
  const counterDragRef = useRef<{
    startMouseX: number;
    startMouseY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);

  // Load template if templateId is provided - only on mount/open, not on every update
  useEffect(() => {
    // Reset initialization flag when modal closes
    if (!isOpen) {
      hasInitializedRef.current = false;
      return;
    }

    // Skip if already initialized
    if (hasInitializedRef.current) {
      return;
    }

    let isMounted = true;
    savedTemplateIdRef.current = templateId;

    // The loaded (or new) template becomes the only history entry and the
    // "unsaved changes" baseline: undo can never go back to a blank page.
    const startFrom = (t: PdfTemplate) => {
      const ready = withPages(t);
      baselineRef.current = ready;
      resetHistory(ready);
      setSelectedElementIds([]);
      setLoadError(null);
      setLoadState('ready');
    };

    const loadTemplateSafe = async () => {
      if (templateId) {
        setLoadState('loading');
        setLoadError(null);
        try {
          const loaded = await pdfTemplateService.getTemplate(templateId);
          if (!isMounted) return;
          if (!loaded) {
            setLoadError('This template was not found. It may have been deleted.');
            setLoadState('error');
            return;
          }
          hasInitializedRef.current = true;
          startFrom(loaded);
        } catch (error) {
          if (isMounted) {
            console.error('Failed to load template:', error);
            setLoadError(error instanceof Error ? error.message : String(error));
            setLoadState('error');
          }
        }
      } else {
        // Reset to new template only on initial open
        if (isMounted) {
          hasInitializedRef.current = true;
          startFrom({
            name: '',
            description: '',
            scope: initialScope ?? 'global',
            pageSize: 'A4',
            orientation: 'portrait',
            elements: [],
          });
        }
      }
    };

    loadTemplateSafe();

    return () => {
      isMounted = false;
    };
    // Only depend on isOpen, templateId, and initialScope - not resetHistory
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, templateId, initialScope]);

  // Removed - loadTemplate logic moved to useEffect to prevent race conditions

  // Ensure pages exist for multi-page templates (migrate legacy single-page templates)
  useEffect(() => {
    if (!isOpen) return;
    if (template.pages && template.pages.length > 0) {
      if (!activePageId || !template.pages.find(page => page.id === activePageId)) {
        setActivePageId(template.pages[0].id);
      }
      return;
    }
    const migrated = withPages(template);
    updateTemplate(migrated, false);
    setActivePageId(migrated.pages![0].id);
  }, [isOpen, template, activePageId, updateTemplate]);

  useEffect(() => {
    setSelectedElementIds([]);
    setEnteredGroupId(null);
  }, [activePageId]);

  // Safety net: prevent the browser's built-in Ctrl+Scroll zoom while the modal is open.
  // The canvas component handles its own Ctrl+Scroll, but this catches events that fire
  // outside the canvas (e.g. over the sidebars or toolbar).
  useEffect(() => {
    if (!isOpen) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isOpen]);

  const pages = template.pages || [];
  const activePage = pages.find(page => page.id === activePageId) || pages[0];
  const activeElements = activePage?.elements || [];
  const activePageSize = activePage?.pageSize || template.pageSize;
  const activePageOrientation = activePage?.orientation ?? template.orientation ?? 'portrait';
  const activeBackgroundPdf = activePage?.backgroundPdf || template.backgroundPdf;

  const renumberPages = useCallback((list: PdfPage[]) => {
    return list.map((page, index) => ({
      ...page,
      pageNumber: index + 1,
    }));
  }, []);

  /**
   * Rebuilds from the LATEST template (functional update), so several updates in
   * one event all apply. A function returning its input unchanged is a no-op.
   */
  const updatePages = useCallback((
    update: PdfPage[] | ((prevPages: PdfPage[]) => PdfPage[]),
    mergeKey?: string,
  ) => {
    updateTemplate((prev) => {
      const prevPages = prev.pages || [];
      const updatedPages = typeof update === 'function' ? update(prevPages) : update;
      if (updatedPages === prevPages) return prev;
      const normalizedPages = renumberPages(updatedPages);
      return {
        ...prev,
        pages: normalizedPages,
        elements: normalizedPages[0]?.elements || [],
      };
    }, true, mergeKey);
  }, [updateTemplate, renumberPages]);

  /** The page being edited, looked up in the given (latest) page list. */
  const findActivePage = useCallback((list: PdfPage[]) => (
    list.find(page => page.id === activePageId) || list[0]
  ), [activePageId]);

  const updateActivePage = useCallback((updates: Partial<PdfPage>) => {
    updatePages((prevPages) => {
      const target = findActivePage(prevPages);
      if (!target) return prevPages;
      return prevPages.map(page => page.id === target.id ? { ...page, ...updates } : page);
    }, mergeKeyFor(`page:${activePageId}`, updates));
  }, [updatePages, findActivePage, activePageId]);

  const updateActiveElements = useCallback((
    updateFn: (elements: PdfElement[]) => PdfElement[],
    mergeKey?: string,
  ) => {
    updatePages((prevPages) => {
      const target = findActivePage(prevPages);
      if (!target) return prevPages;
      return prevPages.map(page => {
        if (page.id !== target.id) return page;
        return {
          ...page,
          elements: updateFn(page.elements || []),
        };
      });
    }, mergeKey);
  }, [updatePages, findActivePage]);

  const handleSave = async () => {
    // Prevent multiple simultaneous saves
    if (saving) {
      return;
    }

    // Never save while the stored template is not in the editor (loading or failed)
    if (!isReady) {
      return;
    }

    if (!templateName.trim()) {
      alert('Please enter a template name');
      return;
    }

    setSaving(true);
    const snapshot = getCurrentTemplate();
    try {
      // The template's own id: the prop, or the id from this builder's first create —
      // so a second Save updates that template instead of creating another copy.
      const existingId = savedTemplateIdRef.current;
      let stored = snapshot;
      if (existingId) {
        // Every Save is a new version, recorded with who saved it (Phase 50G1).
        await pdfTemplateService.updateTemplate(
          existingId,
          snapshot,
          currentUser ? pdfTemplateActorOf(currentUser) : undefined
        );
      } else {
        const id = await pdfTemplateService.createTemplate({
          ...snapshot,
          metadata: {
            author: currentUser?.uid || 'unknown',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        });
        savedTemplateIdRef.current = id;
        const saved = await pdfTemplateService.getTemplate(id);
        if (saved) {
          stored = withPages(saved);
        }
      }
      // The saved state is the new floor for undo and the new "no unsaved changes"
      // point. If something was edited while saving, keep that edit (still unsaved).
      if (getCurrentTemplate() === snapshot) {
        baselineRef.current = stored;
        resetHistory(stored);
      } else {
        baselineRef.current = snapshot;
      }
      // Show success modal instead of closing
      console.log('[PdfTemplateBuilder] Save successful, showing success modal');
      setShowSaveSuccess(true);
      // Call onSave callback but don't let it close the modal
      onSave?.(snapshot);
    } catch (error) {
      console.error('Failed to save template:', error);
      alert('Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  /** True when the template differs from the last loaded or saved one. */
  const hasUnsavedChanges = useCallback(() => {
    const current = getCurrentTemplate();
    const baseline = baselineRef.current;
    if (!baseline || current === baseline) return false;
    return JSON.stringify(current) !== JSON.stringify(baseline);
  }, [getCurrentTemplate]);

  const handleClose = useCallback(() => {
    if (isReady && hasUnsavedChanges() && !window.confirm(UNSAVED_CHANGES_MESSAGE)) {
      return;
    }
    onClose();
  }, [isReady, hasUnsavedChanges, onClose]);

  const clonePageElements = useCallback((elements: PdfElement[]) => {
    // Groups on the copied page get new ids, so they never share a group with the original
    return regroupCopies(elements.map((el) => ({
      ...el,
      id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    })));
  }, []);

  const handleAddPage = useCallback(() => {
    const pageId = `page_${Date.now()}`;
    const newPage: PdfPage = {
      id: pageId,
      pageNumber: pages.length + 1,
      pageSize: activePage?.pageSize || template.pageSize,
      orientation: activePage?.orientation ?? template.orientation ?? 'portrait',
      elements: [],
      backgroundPdf: activePage?.backgroundPdf || template.backgroundPdf,
    };
    updatePages([...pages, newPage]);
    setActivePageId(pageId);
  }, [pages, activePage, template.pageSize, template.orientation, template.backgroundPdf, updatePages]);

  const handleDuplicatePage = useCallback(() => {
    if (!activePage) return;
    const pageId = `page_${Date.now()}`;
    const duplicated: PdfPage = {
      ...activePage,
      id: pageId,
      pageNumber: pages.length + 1,
      elements: clonePageElements(activePage.elements || []),
    };
    updatePages([...pages, duplicated]);
    setActivePageId(pageId);
  }, [activePage, pages, updatePages, clonePageElements]);

  const handleDeletePage = useCallback((pageId: string) => {
    if (pages.length <= 1) return;
    const updated = pages.filter(page => page.id !== pageId);
    updatePages(updated);
    if (activePageId === pageId) {
      setActivePageId(updated[0]?.id || '');
    }
  }, [pages, updatePages, activePageId]);

  const handleMovePage = useCallback((pageId: string, direction: 'up' | 'down') => {
    const index = pages.findIndex(page => page.id === pageId);
    if (index === -1) return;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= pages.length) return;
    const updated = [...pages];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    updatePages(updated);
  }, [pages, updatePages]);

  const handleElementSelect = useCallback((elementId: string | null, multiSelect?: boolean) => {
    if (!elementId) {
      setSelectedElementIds([]);
      setEnteredGroupId(null);
      selectionAnchorRef.current = null;
      return;
    }

    if (multiSelect) {
      setSelectedElementIds(prev =>
        prev.includes(elementId) ? prev.filter(id => id !== elementId) : [...prev, elementId]
      );
    } else {
      setSelectedElementIds([elementId]);
    }
    // Keep anchor in sync for canvas clicks (so range-select from layers panel is sensible)
    selectionAnchorRef.current = elementId;
  }, []);

  /** Canvas press / click / double-click (48E): the selection is already expanded to groups. */
  const handleCanvasSelectionChange = useCallback((ids: string[], entered: string | null, anchorId: string) => {
    setSelectedElementIds(ids);
    setEnteredGroupId(entered);
    selectionAnchorRef.current = anchorId;
  }, []);

  /**
   * Click handler for layer rows in the Layers panel.
   * Plain click  → single select  (anchor = clicked)
   * Ctrl/Cmd     → toggle         (anchor = clicked)
   * Shift        → range from anchor to clicked (anchor unchanged)
   * Ctrl+Shift   → same as Shift
   */
  const handleLayerClick = useCallback((elementId: string, isShift: boolean, isCtrl: boolean) => {
    if (isShift) {
      const anchorId = selectionAnchorRef.current;
      if (!anchorId) {
        // No anchor yet — treat as single select and set anchor
        setSelectedElementIds([elementId]);
        selectionAnchorRef.current = elementId;
        return;
      }
      const anchorIdx  = activeElements.findIndex(el => el.id === anchorId);
      const clickedIdx = activeElements.findIndex(el => el.id === elementId);
      if (anchorIdx === -1) {
        setSelectedElementIds([elementId]);
        selectionAnchorRef.current = elementId;
        return;
      }
      const lo = Math.min(anchorIdx, clickedIdx);
      const hi = Math.max(anchorIdx, clickedIdx);
      setSelectedElementIds(activeElements.slice(lo, hi + 1).map(el => el.id));
      // Anchor stays at the anchor element — do NOT update selectionAnchorRef
    } else if (isCtrl) {
      // Toggle single element
      setSelectedElementIds(prev =>
        prev.includes(elementId) ? prev.filter(id => id !== elementId) : [...prev, elementId]
      );
      selectionAnchorRef.current = elementId;
    } else {
      // Plain click — single select
      setSelectedElementIds([elementId]);
      selectionAnchorRef.current = elementId;
    }
  }, [activeElements]);

  // When an element is selected (from canvas or elsewhere), switch to the Layers
  // tab and scroll that element's row into view automatically.
  // For multi-select we scroll to the last element in the array (most recently
  // added / toggled) so the user sees the element they just interacted with.
  useEffect(() => {
    if (selectedElementIds.length === 0) return;
    const targetId = selectedElementIds[selectedElementIds.length - 1];

    // An add from the Add tab selects the new element; keep the Add tab open for it
    if (addedFromPanelIdRef.current !== null) {
      const added = addedFromPanelIdRef.current;
      addedFromPanelIdRef.current = null;
      if (selectedElementIds.length === 1 && targetId === added) return;
    }

    // Switch to layers tab so the user can see the row
    setActiveLeftSidebarTab('layers');

    // Defer scroll by one tick so the tab content has rendered
    requestAnimationFrame(() => {
      const row = layersScrollRef.current?.querySelector<HTMLElement>(
        `[data-element-id="${targetId}"]`
      );
      row?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, [selectedElementIds]);

  const handleElementMove = useCallback((elementId: string, x: number, y: number) => {
    updateActiveElements((elements) => elements.map(el => {
      if (el.id === elementId) {
        if (el.type === 'line') {
          const lineEl = el as any;
          const oldX1 = lineEl.x1 !== undefined ? lineEl.x1 : el.x;
          const oldY1 = lineEl.y1 !== undefined ? lineEl.y1 : el.y;
          const oldX2 = lineEl.x2 !== undefined ? lineEl.x2 : el.x + 200;
          const oldY2 = lineEl.y2 !== undefined ? lineEl.y2 : el.y;
          const oldMinX = Math.min(oldX1, oldX2);
          const oldMinY = Math.min(oldY1, oldY2);
          const deltaX = x - oldMinX;
          const deltaY = y - oldMinY;
          return {
            ...el,
            x,
            y,
            x1: oldX1 + deltaX,
            y1: oldY1 + deltaY,
            x2: oldX2 + deltaX,
            y2: oldY2 + deltaY,
          };
        }
        return { ...el, x, y };
      }
      return el;
    }));
  }, [updateActiveElements]);

  // Handle multiple elements move (for alignment/distribution)
  const handleElementsMove = useCallback((updates: Array<{ elementId: string; x: number; y: number }>) => {
    updateActiveElements((elements) => elements.map(el => {
      const update = updates.find(u => u.elementId === el.id);
      if (update) {
        if (el.type === 'line') {
          const lineEl = el as any;
          const oldX1 = lineEl.x1 !== undefined ? lineEl.x1 : el.x;
          const oldY1 = lineEl.y1 !== undefined ? lineEl.y1 : el.y;
          const oldX2 = lineEl.x2 !== undefined ? lineEl.x2 : el.x + 200;
          const oldY2 = lineEl.y2 !== undefined ? lineEl.y2 : el.y;
          const oldMinX = Math.min(oldX1, oldX2);
          const oldMinY = Math.min(oldY1, oldY2);
          const deltaX = update.x - oldMinX;
          const deltaY = update.y - oldMinY;
          return {
            ...el,
            x: update.x,
            y: update.y,
            x1: oldX1 + deltaX,
            y1: oldY1 + deltaY,
            x2: oldX2 + deltaX,
            y2: oldY2 + deltaY,
          };
        }
        return { ...el, x: update.x, y: update.y };
      }
      return el;
    }));
  }, [updateActiveElements]);

  // Size and (for left/top handles) position in ONE update
  const handleElementResize = useCallback((elementId: string, width: number, height: number, x?: number, y?: number) => {
    updateActiveElements((elements) => elements.map(el => {
      if (el.id !== elementId) return el;
      return x !== undefined && y !== undefined
        ? { ...el, width, height, x, y }
        : { ...el, width, height };
    }));
  }, [updateActiveElements]);

  /** Adds the element and selects it. Returns the new element's id (null if nothing was added). */
  const handleElementAdd = useCallback((type: PdfElementType | PdfElement | ComponentDefinition): string | null => {
    let newElement: PdfElement;
    
    if (typeof type === 'string') {
      // Basic element type (from toolbar)
      newElement = createPdfElement(type, 100, 100);
    } else if ('type' in type && 'defaultProperties' in type) {
      // Component definition from section (has defaultProperties)
      const componentDef = type as ComponentDefinition;
      const defaultProps = componentDef.defaultProperties || {};
      
      // Create element with default properties from component definition
      newElement = createPdfElement(
        componentDef.type as PdfElementType,
        100,
        100,
        {
          ...defaultProps,
          // Ensure dataSource is properly set
          dataSource: defaultProps.dataSource || (componentDef.type === 'text'
            ? { type: 'text', key: 'job.title' }
            : componentDef.type === 'image'
            ? { type: 'image', key: 'company.logo' }
            : componentDef.type === 'chart'
            ? { type: 'chart', key: 'measurements.data' }
            : undefined),
        }
      ) as PdfElement;
    } else {
      // Already a PdfElement
      newElement = type as PdfElement;
    }
    
    // Ensure element has valid id
    if (!newElement || !newElement.id) {
      console.error('Failed to create element: invalid element', newElement);
      return null;
    }

    const currentElements = activeElements || [];
    const updatedElements = [...currentElements, newElement];
    updateActiveElements(() => updatedElements);

    setSelectedElementIds([newElement.id]);
    return newElement.id;
  }, [activeElements, updateActiveElements]);

  /** Add from the Add tab: same path as before, but the Add tab stays open. */
  const handleAddFromPanel = useCallback((payload: PdfElementType | PdfElement) => {
    const id = handleElementAdd(payload);
    if (id) addedFromPanelIdRef.current = id;
  }, [handleElementAdd]);

  /** Layers rename: one undo step. An empty name removes `layerName` (automatic name again). */
  const handleLayerRename = useCallback((elementId: string, name: string) => {
    const trimmed = name.trim();
    const current = activeElements.find((el) => el.id === elementId);
    // Unchanged → no undo step
    if (!current || (trimmed ? current.layerName === trimmed : !('layerName' in current))) return;
    updateActiveElements((elements) => elements.map((el) => {
      if (el.id !== elementId) return el;
      if (trimmed) return updateElement(el, { layerName: trimmed });
      const { layerName: _removed, ...rest } = el;
      return rest as PdfElement;
    }));
  }, [activeElements, updateActiveElements]);

  /** Group folder rename: one undo step. A blank or unchanged name changes nothing. */
  const handleGroupRename = useCallback((groupId: string, name: string) => {
    if (renameGroup(activeElements, groupId, name) === activeElements) return;
    updateActiveElements((elements) => renameGroup(elements, groupId, name));
  }, [activeElements, updateActiveElements]);

  /** Group the selection (2+ elements, not already exactly one group): one undo step. */
  const handleGroup = useCallback(() => {
    if (!canGroup(activeElements, selectedElementIds)) return;
    updateActiveElements((elements) => groupElements(elements, selectedElementIds));
    setEnteredGroupId(null);
  }, [activeElements, selectedElementIds, updateActiveElements]);

  /** Ungroup every group the selection touches: one undo step. */
  const handleUngroup = useCallback(() => {
    if (!canUngroup(activeElements, selectedElementIds)) return;
    updateActiveElements((elements) => ungroupElements(elements, selectedElementIds));
    setEnteredGroupId(null);
  }, [activeElements, selectedElementIds, updateActiveElements]);

  /** Layers folder row: plain click selects the whole group; Ctrl/Cmd toggles it in or out. */
  const handleGroupRowClick = useCallback((groupId: string, isCtrl: boolean) => {
    const members = groupMemberIds(activeElements, groupId);
    if (members.length === 0) return;
    if (isCtrl) {
      setSelectedElementIds(prev => (members.every(id => prev.includes(id))
        ? prev.filter(id => !members.includes(id))
        : [...prev, ...members.filter(id => !prev.includes(id))]));
    } else {
      setSelectedElementIds(members);
    }
    setEnteredGroupId(null);
    selectionAnchorRef.current = members[0];
  }, [activeElements]);

  // A delete that leaves a group with one member dissolves that group (same undo step)
  const handleElementDelete = useCallback((elementId: string) => {
    updateActiveElements((elements) => dissolveSmallGroups(elements.filter(el => el.id !== elementId)));
    setSelectedElementIds(prev => prev.filter(id => id !== elementId));
  }, [updateActiveElements]);

  const handleSelectedElementsDelete = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    updateActiveElements((elements) => dissolveSmallGroups(elements.filter(el => !selectedElementIds.includes(el.id))));
    setSelectedElementIds([]);
  }, [selectedElementIds, updateActiveElements]);

  const handleElementReorder = useCallback((elementId: string, direction: 'up' | 'down') => {
    const currentElements = [...activeElements];
    const currentIndex = currentElements.findIndex(el => el.id === elementId);
    
    if (currentIndex === -1) return;
    
    // Later in saved order is drawn on top: 'up' (bring forward) moves one step later
    const newIndex = direction === 'up' ? currentIndex + 1 : currentIndex - 1;
    
    // Check bounds
    if (newIndex < 0 || newIndex >= currentElements.length) return;
    
    // Swap elements
    [currentElements[currentIndex], currentElements[newIndex]] = 
      [currentElements[newIndex], currentElements[currentIndex]];
    
    updateActiveElements(() => currentElements);
  }, [activeElements, updateActiveElements]);

  const handleElementUpdate = useCallback((updates: Partial<PdfElement>) => {
    if (selectedElementIds.length === 0) return;

    // Ensure we preserve all elements and only update selected ones
    const updatedElements = activeElements.map(el => {
      if (selectedElementIds.includes(el.id)) {
        return updateElement(el, updates);
      }
      return el;
    });
    
    // Verify no elements were lost
    if (updatedElements.length !== activeElements.length) {
      console.warn('Element count mismatch during update', {
        before: activeElements.length,
        after: updatedElements.length
      });
      return;
    }

    // Typing in one Properties field is one undo step
    updateActiveElements(() => updatedElements, mergeKeyFor(`elements:${selectedElementIds.join(',')}`, updates));
  }, [selectedElementIds, activeElements, updateActiveElements]);

  const handleTemplateFieldsUpdate = useCallback((updates: Partial<PdfTemplate>) => {
    updateTemplate((prev) => ({ ...prev, ...updates }), true, mergeKeyFor('template', updates));
  }, [updateTemplate]);

  // Copy/Paste/Duplicate handlers
  const handleCopy = useCallback(() => {
    const selectedElements = activeElements.filter(el => selectedElementIds.includes(el.id));
    if (copy(selectedElements)) {
      console.log('Copied', selectedElements.length, 'element(s)');
    }
  }, [activeElements, selectedElementIds, copy]);

  // Copies form their own new group, never the original's (48E)
  const handlePaste = useCallback(() => {
    const pasted = paste();
    const pastedElements = pasted ? regroupCopies(pasted) : null;
    if (pastedElements && pastedElements.length > 0) {
      updateActiveElements((elements) => [...elements, ...pastedElements]);
      setSelectedElementIds(pastedElements.map(el => el.id));
    }
  }, [paste, updateActiveElements]);

  const handleDuplicate = useCallback(() => {
    const selectedElements = activeElements.filter(el => selectedElementIds.includes(el.id));
    const copies = duplicate(selectedElements);
    const duplicated = copies ? regroupCopies(copies) : null;
    if (duplicated && duplicated.length > 0) {
      updateActiveElements((elements) => [...elements, ...duplicated]);
      setSelectedElementIds(duplicated.map(el => el.id));
    }
  }, [activeElements, selectedElementIds, duplicate, updateActiveElements]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Nothing to edit until the template has loaded
      if (!isReady) return;
      // Don't trigger shortcuts when typing in ANY field (name, Properties panel,
      // Data Source browser, ...): the field's own undo/copy/paste/select-all work.
      if (isTypingInField()) return;

      const isCtrl = e.ctrlKey || e.metaKey;

      // Group / Ungroup (Shift makes the key 'G')
      if (isCtrl && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) handleUngroup();
        else handleGroup();
      }
      // Undo/Redo
      else if (isCtrl && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (isCtrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
      // Copy
      else if (isCtrl && e.key === 'c') {
        e.preventDefault();
        handleCopy();
      }
      // Paste
      else if (isCtrl && e.key === 'v') {
        e.preventDefault();
        handlePaste();
      }
      // Duplicate
      else if (isCtrl && e.key === 'd') {
        e.preventDefault();
        handleDuplicate();
      }
      // Select All
      else if (isCtrl && e.key === 'a') {
        e.preventDefault();
        setSelectedElementIds(activeElements.map(el => el.id));
        setEnteredGroupId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isReady, undo, redo, handleCopy, handlePaste, handleDuplicate, handleGroup, handleUngroup, activeElements]);

  // A mouse-up always closes the current undo step (backs up the canvas's own drag/resize end).
  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('mouseup', endGroup);
    return () => window.removeEventListener('mouseup', endGroup);
  }, [isOpen, endGroup]);

  const handleCounterDragStart = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const containerEl = canvasAreaRef.current;
    const counterEl = counterRef.current;
    if (!containerEl || !counterEl) return;

    const containerRect = containerEl.getBoundingClientRect();
    const counterRect = counterEl.getBoundingClientRect();

    // Compute current position relative to the canvas container
    counterDragRef.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPosX: counterRect.left - containerRect.left,
      startPosY: counterRect.top - containerRect.top,
    };

    setIsCounterDragging(true);
    document.body.style.cursor = 'grabbing';

    const handleMouseMove = (ev: MouseEvent) => {
      if (!counterDragRef.current || !containerEl || !counterRef.current) return;
      const { startMouseX, startMouseY, startPosX, startPosY } = counterDragRef.current;
      const counterW = counterRef.current.offsetWidth;
      const counterH = counterRef.current.offsetHeight;
      setCounterPos({
        x: Math.max(8, Math.min(containerEl.clientWidth - counterW - 8, startPosX + ev.clientX - startMouseX)),
        y: Math.max(8, Math.min(containerEl.clientHeight - counterH - 8, startPosY + ev.clientY - startMouseY)),
      });
    };

    const handleMouseUp = () => {
      counterDragRef.current = null;
      setIsCounterDragging(false);
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, []);

  const selectedElement = selectedElementIds.length === 1
    ? activeElements.find(el => el.id === selectedElementIds[0]) || null
    : null;

  if (!isOpen) return null;

  // ─── Dark-theme palette (Photoshop-inspired) ─────────────────────────────────
  // All colours are defined here so a single-line change updates the whole UI.
  // (Tailwind arbitrary-value classes like hover:bg-gray-100 also reference these.)

  return (
    <>
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif', backgroundColor: '#1a1a1a' }}
    >
      <div
        className="w-full h-full flex flex-col overflow-hidden"
        style={{ backgroundColor: '#1a1a1a' }}
        // Not editable (no clicks, no keyboard focus) until the template has loaded
        {...(!isReady ? { inert: '', 'aria-hidden': true } : {})}
      >
        {/* ── Top Toolbar ── */}
        <div
          className="flex items-center flex-shrink-0 px-3 gap-1"
          style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#ffffff', minHeight: '48px' }}
        >
          {/* Template name */}
          <input
            type="text"
            placeholder="Untitled Template"
            value={templateName}
            onChange={(e) => handleTemplateFieldsUpdate({ name: e.target.value || '' })}
            className="text-sm font-semibold bg-transparent border-none outline-none px-2 py-1 rounded flex-shrink-0 min-w-0 max-w-[180px] hover:bg-gray-100 focus:bg-gray-50 transition-colors"
            style={{ color: '#111827', fontFamily: 'inherit' }}
          />

          {/* Used for: the one module that prints from this template. Not assigned = 'global'. */}
          <label className="flex items-center gap-1 text-xs flex-shrink-0" style={{ color: '#6b7280' }}>
            Used for
            <select
              value={isAssigned(template) ? template.scope : ''}
              onChange={(e) => handleTemplateFieldsUpdate({ scope: (e.target.value || 'global') as PdfTemplateScope })}
              className="text-xs border border-gray-300 rounded px-1 py-0.5 bg-white"
              style={{ color: '#111827' }}
            >
              <option value="">— Not assigned —</option>
              {TEMPLATE_MODULES.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </label>
          {!isAssigned(template) && (
            <span className="text-[11px] px-1.5 py-0.5 rounded flex-shrink-0 whitespace-nowrap" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
              Choose which module uses this template
            </span>
          )}

          {/* ── Tool groups ── App fix 43 (2026-12-16): 'safe center' + scroll, so on a narrow
              window (1280 px) the first buttons (Copy / Paste / Duplicate) are no longer pushed
              out of sight; centred when there is room, scrollable when there is not. */}
          <div className="flex items-center gap-0.5 flex-1 min-w-0 overflow-x-auto" style={{ justifyContent: 'safe center' }}>

            {/* Edit actions */}
            <div className="flex items-center gap-0.5" style={{ borderRight: '1px solid #e5e7eb', paddingRight: 8, marginRight: 4 }}>
              <button onClick={handleCopy} disabled={selectedElementIds.length === 0} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Copy (Ctrl+C)">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              </button>
              <button onClick={handlePaste} disabled={!hasClipboard} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Paste (Ctrl+V)">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </button>
              <button onClick={handleDuplicate} disabled={selectedElementIds.length === 0} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Duplicate (Ctrl+D)">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <button type="button" onClick={handleGroup} disabled={!canGroup(activeElements, selectedElementIds)} className="h-8 px-1.5 flex items-center justify-center rounded text-[11px] font-medium hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Group (Ctrl+G)">
                Group
              </button>
              <button type="button" onClick={handleUngroup} disabled={!canUngroup(activeElements, selectedElementIds)} className="h-8 px-1.5 flex items-center justify-center rounded text-[11px] font-medium hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Ungroup (Ctrl+Shift+G)">
                Ungroup
              </button>
            </div>

            {/* Alignment & Distribution */}
            <AlignmentToolbar
              elements={activeElements}
              pageSize={activePageSize}
              orientation={activePageOrientation}
              selectedElementIds={selectedElementIds}
              onElementsMove={handleElementsMove}
            />

            {/* Undo / Redo */}
            <div className="flex items-center gap-0.5" style={{ borderRight: '1px solid #e5e7eb', paddingRight: 8, marginRight: 4 }}>
              <button onClick={undo} disabled={!canUndo} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Undo (Ctrl+Z)">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
              </button>
              <button onClick={redo} disabled={!canRedo} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#374151' }} title="Redo (Ctrl+Y)">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" /></svg>
              </button>
            </div>

            {/* Zoom */}
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.1) * 100) / 100))} className="w-6 h-6 flex items-center justify-center rounded text-sm font-medium leading-none hover:bg-gray-100 transition-colors" style={{ color: '#6b7280' }} title="Zoom out">−</button>
              <input type="range" min="0.25" max="3" step="0.05" value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="w-16" style={{ accentColor: '#4688d7' }} />
              <button type="button" onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.1) * 100) / 100))} className="w-6 h-6 flex items-center justify-center rounded text-sm font-medium leading-none hover:bg-gray-100 transition-colors" style={{ color: '#6b7280' }} title="Zoom in">+</button>
              <button type="button" onClick={() => setZoom(1)} className="text-xs min-w-[3rem] hover:text-blue-600 transition-colors tabular-nums text-left" style={{ color: '#6b7280' }} title="Reset zoom to 100%">{Math.round(zoom * 100)}%</button>
            </div>
          </div>

          {/* Right: Scan / Save / Close */}
          <div className="flex items-center gap-2 flex-shrink-0 ml-1">
            <button type="button" onClick={() => setShowComponentScanner(true)} className="px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap hover:bg-gray-100 transition-colors" style={{ backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }} title="Scan all available PDF components">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <span>Scan</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewTemplate(getCurrentTemplate())}
              disabled={!isReady || !isAssigned(template)}
              className="px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}
              title={isAssigned(template) ? 'Preview this template, as on screen, filled with existing data' : 'Choose the module (Used for) first'}
            >
              Preview PDF
            </button>
            <Button variant="primary" size="sm" loading={saving} disabled={saving || !isReady || !templateName.trim()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSave(); }}>
              Save
            </Button>
            <button type="button" onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded text-xl leading-none hover:bg-gray-100 transition-colors" style={{ color: '#6b7280' }} title="Close">
              ×
            </button>
          </div>
        </div>

        {/* ── Main content ── */}
        <div className="flex-1 flex overflow-hidden">

          {/* ── Left Sidebar ── */}
          <div
            className={`${leftSidebarCollapsed ? 'w-10' : 'w-[260px]'} flex flex-col flex-shrink-0 transition-all duration-200 overflow-hidden`}
            style={{ borderRight: '1px solid #e5e7eb', backgroundColor: '#ffffff' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-2 flex-shrink-0" style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb', minHeight: '30px' }}>
              {!leftSidebarCollapsed && (
                <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#6b7280' }}>Elements</span>
              )}
              <button
                type="button"
                onClick={() => setLeftSidebarCollapsed((c) => !c)}
                className={`w-5 h-5 flex items-center justify-center rounded hover:bg-gray-100 transition-colors flex-shrink-0 ${leftSidebarCollapsed ? 'mx-auto' : 'ml-auto'}`}
                style={{ color: '#6b7280' }}
                title={leftSidebarCollapsed ? 'Expand panel' : 'Collapse panel'}
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {leftSidebarCollapsed
                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />}
                </svg>
              </button>
            </div>

            {leftSidebarCollapsed && (
              <div className="flex-1 flex flex-col items-center justify-center">
                <span className="text-[10px] select-none" style={{ color: '#9ca3af', writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>Elements</span>
              </div>
            )}

            {!leftSidebarCollapsed && (<>
              {/* ── Tab bar ── */}
              <div className="flex flex-shrink-0" style={{ borderBottom: '1px solid #e5e7eb' }}>
                {(['add', 'layers', 'pages'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveLeftSidebarTab(tab)}
                    className="flex-1 py-1.5 text-[11px] font-medium capitalize transition-colors"
                    style={{
                      color: activeLeftSidebarTab === tab ? '#4688d7' : '#6b7280',
                      borderBottom: activeLeftSidebarTab === tab ? '2px solid #4688d7' : '2px solid transparent',
                      backgroundColor: 'transparent',
                    }}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              {/* ── Tab content ── */}
              <div className="flex-1 overflow-y-auto p-3 min-h-0">

                {/* Pages */}
                {activeLeftSidebarTab === 'pages' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold" style={{ color: '#6b7280' }}>Pages ({pages.length})</span>
                      <button type="button" onClick={handleAddPage} className="text-[11px] px-2 py-0.5 rounded hover:bg-gray-100 transition-colors" style={{ backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}>+ Add</button>
                    </div>
                    <div className="space-y-0.5 mb-3">
                      {pages.map((page, index) => (
                        <div
                          key={page.id}
                          className="flex items-center gap-1 rounded px-2 py-1 overflow-hidden"
                          style={{
                            backgroundColor: activePage?.id === page.id ? '#1b4f8a' : 'transparent',
                            border: activePage?.id === page.id ? '1px solid #4688d7' : '1px solid transparent',
                          }}
                        >
                          <button type="button" onClick={() => setActivePageId(page.id)} className="flex-1 text-left text-xs font-medium" style={{ color: activePage?.id === page.id ? '#fff' : '#374151' }}>
                            Page {page.pageNumber}
                          </button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); handleMovePage(page.id, 'up'); }} disabled={index === 0} className="w-4 h-4 flex items-center justify-center rounded text-xs hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Move up">↑</button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); handleMovePage(page.id, 'down'); }} disabled={index === pages.length - 1} className="w-4 h-4 flex items-center justify-center rounded text-xs hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Move down">↓</button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); handleDeletePage(page.id); }} disabled={pages.length <= 1} className="w-4 h-4 flex items-center justify-center rounded text-xs hover:bg-red-900 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#e74c3c' }} title="Delete page">✕</button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={handleAddPage} className="text-[11px] px-2 py-1 rounded hover:bg-gray-100 transition-colors" style={{ backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}>Add Page</button>
                      <button type="button" onClick={handleDuplicatePage} disabled={!activePage} className="text-[11px] px-2 py-1 rounded hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed" style={{ backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}>Duplicate</button>
                    </div>
                  </div>
                )}

                {/* Add — the one place elements are added from */}
                {activeLeftSidebarTab === 'add' && (
                  <AddElementPanel onAdd={handleAddFromPanel} />
                )}

                {/* Layers */}
                {activeLeftSidebarTab === 'layers' && (
                  <div>
                    <p className="text-[11px] font-semibold mb-2" style={{ color: '#6b7280' }}>Layers ({activeElements.length})</p>
                    {activeElements.length === 0 ? (
                      <p className="text-[11px]" style={{ color: '#9ca3af' }}>No elements yet. Add from the Add tab.</p>
                    ) : (<>
                      <input
                        type="search"
                        value={layerFilter}
                        onChange={(e) => setLayerFilter(e.target.value)}
                        placeholder="Search layers…"
                        aria-label="Search layers"
                        className="w-full text-[11px] px-2 py-1 rounded mb-2 outline-none focus:ring-1"
                        style={{ border: '1px solid #d1d5db', color: '#111827', backgroundColor: '#ffffff' }}
                      />
                      <div ref={layersScrollRef} className="space-y-0.5">
                        {(() => {
                          // A filter shows a partial list: hide reordering so the order cannot change from it
                          const filter = layerFilter.trim().toLowerCase();
                          const matches = (name: string) => !filter || name.toLowerCase().includes(filter);

                          const renderRow = (element: PdfElement, index: number, inGroup: boolean) => {
                            const displayName = layerDisplayName(element);
                            const isSel = selectedElementIds.includes(element.id);
                            const isRenaming = renamingLayerId === element.id;
                            return (
                              <div
                                key={element.id}
                                data-element-id={element.id}
                                className="flex items-center rounded overflow-hidden"
                                style={{ backgroundColor: isSel ? '#1b4f8a' : 'transparent', ...(inGroup ? { marginLeft: 14 } : {}) }}
                              >
                                {/* Reorder (hidden while a filter is set) */}
                                {!filter && <div className="flex flex-col gap-0.5 px-0.5 py-0.5 flex-shrink-0">
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleElementReorder(element.id, 'up'); }} disabled={index === activeElements.length - 1} className="w-4 h-4 flex items-center justify-center rounded text-[10px] hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Bring forward">↑</button>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleElementReorder(element.id, 'down'); }} disabled={index === 0} className="w-4 h-4 flex items-center justify-center rounded text-[10px] hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Send backward">↓</button>
                                </div>}
                                {/* Index, counted from the top: the top-most element is 1 */}
                                <span className="text-[10px] font-medium min-w-[14px] text-center flex-shrink-0" style={{ color: '#9ca3af' }}>{activeElements.length - index}</span>
                                {/* Rename (double-click the name): Enter or blur saves, Escape cancels */}
                                {isRenaming ? (
                                  <input
                                    type="text"
                                    autoFocus
                                    value={renameDraft}
                                    aria-label="Layer name"
                                    onChange={(e) => setRenameDraft(e.target.value)}
                                    onFocus={(e) => e.target.select()}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        e.currentTarget.blur();
                                      } else if (e.key === 'Escape') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        renameCancelledRef.current = true;
                                        e.currentTarget.blur();
                                      }
                                    }}
                                    onBlur={() => {
                                      if (!renameCancelledRef.current) handleLayerRename(element.id, renameDraft);
                                      renameCancelledRef.current = false;
                                      setRenamingLayerId(null);
                                    }}
                                    className="flex-1 min-w-0 mx-1 my-0.5 px-1 py-1 text-[11px] rounded outline-none"
                                    style={{ border: '1px solid #4688d7', color: '#111827', backgroundColor: '#ffffff' }}
                                  />
                                ) : (
                                <button
                                  onClick={(e) => handleLayerClick(element.id, e.shiftKey, e.ctrlKey || e.metaKey)}
                                  onDoubleClick={() => {
                                    renameCancelledRef.current = false;
                                    setRenameDraft(displayName);
                                    setRenamingLayerId(element.id);
                                  }}
                                  title="Double-click to rename"
                                  className="flex-1 text-left px-1.5 py-1.5 text-[11px] flex items-center gap-1.5 min-w-0 hover:bg-blue-50 transition-colors"
                                  style={{ color: isSel ? '#fff' : '#374151' }}
                                >
                                  <span className="flex-shrink-0 flex justify-center" style={{ color: isSel ? '#9ec8ff' : '#6b7280', width: 14 }}>
                                    {element.type === 'text' ? (
                                      <span className="text-[11px] font-bold">T</span>
                                    ) : element.type === 'line' ? (
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 12h14" /></svg>
                                    ) : element.type === 'rectangle' ? (
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1" strokeWidth={2} /></svg>
                                    ) : element.type === 'image' ? (
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                    ) : element.type === 'equipment-table' || element.type === 'documents-table' || element.type === 'treb-table' || element.type === 'record-table' || element.type === 'standards-table' || element.type === 'lab-equipment-table' ? (
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18M10 3v18M3 3h18v18H3z" /></svg>
                                    ) : element.type === 'chart' ? (
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                                    ) : (
                                      <span>•</span>
                                    )}
                                  </span>
                                  <span className="font-medium truncate">{displayName}</span>
                                </button>
                                )}
                              </div>
                            );
                          };

                          // Rows run top-most first (reverse saved order; later is drawn on top).
                          // A group shows once, as a folder where its top-most member is, members under it top-most first.
                          const shownGroups = new Set<string>();
                          const topDown = activeElements.map((el, i) => ({ el, i })).reverse();
                          return topDown.map(({ el: element, i: index }) => {
                            const groupId = element.groupId;
                            if (!groupId) return matches(layerDisplayName(element)) ? renderRow(element, index, false) : null;
                            if (shownGroups.has(groupId)) return null;
                            shownGroups.add(groupId);
                            const members = topDown.filter(({ el }) => el.groupId === groupId);
                            const groupName = element.groupName || 'Group';
                            // A group whose name matches shows with all its members
                            const shown = matches(groupName) ? members : members.filter(({ el }) => matches(layerDisplayName(el)));
                            if (shown.length === 0) return null;
                            const collapsed = collapsedGroupIds.has(groupId);
                            const groupSelected = members.every(({ el }) => selectedElementIds.includes(el.id));
                            const isRenamingGroup = renamingGroupId === groupId;
                            return (
                              <div key={`group-${groupId}`} data-group-id={groupId} className="space-y-0.5">
                                <div className="flex items-center rounded overflow-hidden" style={{ backgroundColor: groupSelected ? '#1b4f8a' : 'transparent' }}>
                                  <button
                                    type="button"
                                    onClick={() => setCollapsedGroupIds((prev) => {
                                      const next = new Set(prev);
                                      if (next.has(groupId)) next.delete(groupId);
                                      else next.add(groupId);
                                      return next;
                                    })}
                                    aria-label={collapsed ? 'Expand group' : 'Collapse group'}
                                    aria-expanded={!collapsed}
                                    className="w-5 h-6 flex items-center justify-center flex-shrink-0 text-[10px] rounded hover:bg-gray-100 transition-colors"
                                    style={{ color: groupSelected ? '#9ec8ff' : '#6b7280' }}
                                  >
                                    {collapsed ? '▸' : '▾'}
                                  </button>
                                  {/* Rename (double-click the folder): Enter or blur saves, Escape cancels, blank keeps the name */}
                                  {isRenamingGroup ? (
                                    <input
                                      type="text"
                                      autoFocus
                                      value={renameDraft}
                                      aria-label="Group name"
                                      onChange={(e) => setRenameDraft(e.target.value)}
                                      onFocus={(e) => e.target.select()}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          e.currentTarget.blur();
                                        } else if (e.key === 'Escape') {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          renameCancelledRef.current = true;
                                          e.currentTarget.blur();
                                        }
                                      }}
                                      onBlur={() => {
                                        if (!renameCancelledRef.current) handleGroupRename(groupId, renameDraft);
                                        renameCancelledRef.current = false;
                                        setRenamingGroupId(null);
                                      }}
                                      className="flex-1 min-w-0 mx-1 my-0.5 px-1 py-1 text-[11px] rounded outline-none"
                                      style={{ border: '1px solid #4688d7', color: '#111827', backgroundColor: '#ffffff' }}
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => handleGroupRowClick(groupId, e.ctrlKey || e.metaKey)}
                                      onDoubleClick={() => {
                                        renameCancelledRef.current = false;
                                        setRenameDraft(groupName);
                                        setRenamingGroupId(groupId);
                                      }}
                                      title="Double-click to rename"
                                      className="flex-1 text-left px-1 py-1.5 text-[11px] flex items-center gap-1.5 min-w-0 hover:bg-blue-50 transition-colors"
                                      style={{ color: groupSelected ? '#fff' : '#374151' }}
                                    >
                                      <span className="flex-shrink-0" aria-hidden="true">📁</span>
                                      <span className="font-semibold truncate">{groupName}</span>
                                    </button>
                                  )}
                                </div>
                                {!collapsed && shown.map(({ el, i }) => renderRow(el, i, true))}
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </>)}
                  </div>
                )}
              </div>
            </>)}
          </div>

          {/* ── Canvas Area ── */}
          <div
            ref={canvasAreaRef}
            className="flex-1 relative overflow-hidden"
            style={{ backgroundColor: '#ffffff' }}
          >
            <PdfTemplateBuilderCanvas
              elements={activeElements}
              pageSize={activePageSize}
              orientation={activePageOrientation}
              backgroundPdf={activeBackgroundPdf}
              selectedElementIds={selectedElementIds}
              zoom={zoom}
              onElementSelect={handleElementSelect}
              enteredGroupId={enteredGroupId}
              onSelectionChange={handleCanvasSelectionChange}
              onElementMove={handleElementMove}
              onElementsMove={handleElementsMove}
              onElementResize={handleElementResize}
              onElementDelete={handleElementDelete}
              onSelectedElementsDelete={handleSelectedElementsDelete}
              onInteractionStart={beginGroup}
              onInteractionEnd={endGroup}
              onZoomChange={(newZoom) => setZoom(Math.min(3, Math.max(0.25, newZoom)))}
            />

            {/* Draggable page counter */}
            {(() => {
              const currentIdx = pages.findIndex((p) => p.id === activePageId);
              const total = Math.max(1, pages.length);
              const current = Math.max(1, currentIdx + 1);
              return (
                <div
                  ref={counterRef}
                  onMouseDown={handleCounterDragStart}
                  className="flex items-center gap-1.5 rounded-full pl-2 pr-3 py-1.5 shadow-xl"
                  style={{
                    position: 'absolute',
                    zIndex: 20,
                    cursor: isCounterDragging ? 'grabbing' : 'grab',
                    userSelect: 'none',
                    backgroundColor: '#2c2c2c',
                    border: '1px solid #555',
                    ...(counterPos
                      ? { left: counterPos.x, top: counterPos.y }
                      : { bottom: 16, left: '50%', transform: 'translateX(-50%)' }),
                  }}
                  title="Drag to reposition"
                >
                  <svg width="8" height="12" viewBox="0 0 8 12" fill="#555" className="flex-shrink-0">
                    <circle cx="2" cy="2" r="1.3"/><circle cx="6" cy="2" r="1.3"/>
                    <circle cx="2" cy="6" r="1.3"/><circle cx="6" cy="6" r="1.3"/>
                    <circle cx="2" cy="10" r="1.3"/><circle cx="6" cy="10" r="1.3"/>
                  </svg>
                  <button type="button" onMouseDown={(e) => e.stopPropagation()} onClick={() => { if (currentIdx > 0) setActivePageId(pages[currentIdx - 1].id); }} disabled={currentIdx <= 0} className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-[#3a3a3a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#aaa' }} title="Previous page">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <span className="text-xs font-medium tabular-nums whitespace-nowrap" style={{ color: '#d4d4d4' }}>Page {current} of {total}</span>
                  <button type="button" onMouseDown={(e) => e.stopPropagation()} onClick={() => { if (currentIdx < pages.length - 1) setActivePageId(pages[currentIdx + 1].id); }} disabled={currentIdx >= pages.length - 1} className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-[#3a3a3a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed" style={{ color: '#aaa' }} title="Next page">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              );
            })()}
          </div>

          {/* ── Right Sidebar ── */}
          <div
            className={`${rightSidebarCollapsed ? 'w-10' : 'w-[300px]'} flex flex-col flex-shrink-0 transition-all duration-200 overflow-hidden`}
            style={{ borderLeft: '1px solid #e5e7eb', backgroundColor: '#ffffff' }}
          >
            <div className="flex items-center justify-between px-2 flex-shrink-0" style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb', minHeight: '30px' }}>
              <button
                type="button"
                onClick={() => setRightSidebarCollapsed((c) => !c)}
                className={`w-5 h-5 flex items-center justify-center rounded hover:bg-gray-100 transition-colors flex-shrink-0 ${rightSidebarCollapsed ? 'mx-auto' : 'mr-auto'}`}
                style={{ color: '#6b7280' }}
                title={rightSidebarCollapsed ? 'Expand panel' : 'Collapse panel'}
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {rightSidebarCollapsed
                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />}
                </svg>
              </button>
              {!rightSidebarCollapsed && (
                <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#6b7280' }}>Properties</span>
              )}
            </div>
            {rightSidebarCollapsed && (
              <div className="flex-1 flex flex-col items-center justify-center">
                <span className="text-[10px] select-none" style={{ color: '#9ca3af', writingMode: 'vertical-rl' }}>Properties</span>
              </div>
            )}
            {!rightSidebarCollapsed && (
              <div className="flex-1 overflow-y-auto">
                <ElementPropertiesPanel
                  element={selectedElement}
                  template={template}
                  page={activePage}
                  onUpdate={handleElementUpdate}
                  onTemplateUpdate={handleTemplateFieldsUpdate}
                  onPageUpdate={(updates) => updateActivePage(updates)}
                  onDelete={handleSelectedElementsDelete}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Loading / load-failed cover: nothing can be edited or saved underneath */}
      {!isReady && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ zIndex: 60, backgroundColor: 'rgba(26,26,26,0.85)' }}
        >
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 px-6 py-6 text-center">
            {loadState === 'loading' ? (
              <p role="status" className="text-sm font-medium text-gray-700">Loading template…</p>
            ) : (
              <div role="alert">
                <p className="text-base font-semibold text-red-700 mb-2">This template could not be loaded.</p>
                <p className="text-sm text-gray-700 mb-2 break-words">{loadError}</p>
                <p className="text-sm text-gray-600">Nothing can be edited or saved. Close and try again.</p>
              </div>
            )}
            <div className="mt-5 flex justify-center">
              <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Save Success Modal */}
    {showSaveSuccess && (
      <div
        className="fixed inset-0 flex items-center justify-center"
        style={{ position: 'fixed', zIndex: 9999, fontFamily: 'inherit', backgroundColor: 'rgba(0,0,0,0.7)' }}
        onClick={(e) => { if (e.target === e.currentTarget) setShowSaveSuccess(false); }}
      >
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-900">Success</h3>
            <button onClick={() => setShowSaveSuccess(false)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none w-6 h-6 flex items-center justify-center" type="button">×</button>
          </div>
          <div className="px-6 py-8 text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-lg font-medium text-gray-900 mb-2">Template Saved Successfully</p>
            <p className="text-sm text-gray-600">Your PDF template has been saved. You can continue editing or close this window.</p>
          </div>
          <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
            <Button variant="success" onClick={() => setShowSaveSuccess(false)}>OK</Button>
          </div>
        </div>
      </div>
    )}
    <PdfComponentScannerModal isOpen={showComponentScanner} onClose={() => setShowComponentScanner(false)} />
    {previewTemplate && (
      <PdfTemplateBuilderPreviewPanel template={previewTemplate} onClose={() => setPreviewTemplate(null)} />
    )}
    </>
  );
};

