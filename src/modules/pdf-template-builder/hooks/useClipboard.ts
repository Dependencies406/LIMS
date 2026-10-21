/**
 * Clipboard Hook
 * Manages copy/paste/duplicate functionality for PDF elements
 */

import { useState, useCallback } from 'react';
import type { PdfElement, LineElement } from '../types';

/**
 * Clone with a new id, shifted by `offset`. A line is drawn from x1/y1/x2/y2,
 * so those move by the same amount as x/y (only where they are set).
 */
function offsetClone(el: PdfElement, offset: number): PdfElement {
  const clone = {
    ...el,
    id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    x: el.x + offset,
    y: el.y + offset,
  };
  if (el.type !== 'line') return clone;
  const line = el as LineElement;
  return {
    ...clone,
    ...(typeof line.x1 === 'number' ? { x1: line.x1 + offset } : {}),
    ...(typeof line.y1 === 'number' ? { y1: line.y1 + offset } : {}),
    ...(typeof line.x2 === 'number' ? { x2: line.x2 + offset } : {}),
    ...(typeof line.y2 === 'number' ? { y2: line.y2 + offset } : {}),
  } as PdfElement;
}

export function useClipboard() {
  const [clipboard, setClipboard] = useState<PdfElement[]>([]);

  const copy = useCallback((elements: PdfElement[]) => {
    if (elements.length === 0) return false;
    
    // Clone elements with new IDs, offset slightly for paste
    const copied = elements.map((el) => offsetClone(el, 10));
    
    setClipboard(copied);
    return true;
  }, []);

  const paste = useCallback(() => {
    if (clipboard.length === 0) return null;
    
    // Return cloned clipboard items with new IDs (copy already offset them)
    return clipboard.map((el) => ({
      ...el,
      id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }));
  }, [clipboard]);

  const duplicate = useCallback((elements: PdfElement[]) => {
    if (elements.length === 0) return null;
    
    // Create duplicates with offset positions
    return elements.map((el) => offsetClone(el, 20));
  }, []);

  const hasClipboard = clipboard.length > 0;

  return {
    copy,
    paste,
    duplicate,
    hasClipboard,
  };
}
