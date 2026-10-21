/**
 * Phase 48D — the name a Layers row shows. Editor-only; the renderer never reads it.
 */

import { getDataSourceDiscovery } from '../../services/dataSourceDiscoveryService';
import { getElementLabel } from './models/PdfElement';
import type { PdfElement } from './types';

const STATIC_TEXT_MAX = 30;

/**
 * 1. the user's `layerName` (trimmed), if set;
 * 2. a static text: its first line in quotes, cut at 30 characters with "…";
 * 3. a data-bound element: the data source's label;
 * 4. otherwise today's label (getElementLabel without its leading emoji).
 */
export function layerDisplayName(element: PdfElement): string {
  const typed = typeof element.layerName === 'string' ? element.layerName.trim() : '';
  if (typed) return typed;

  const key = element.dataSource?.key;
  if (element.type === 'text' && typeof element.staticText === 'string' && element.staticText && !element.dataSource) {
    const firstLine = element.staticText.split(/\r?\n/)[0];
    const cut = firstLine.length > STATIC_TEXT_MAX ? `${firstLine.slice(0, STATIC_TEXT_MAX)}…` : firstLine;
    return `"${cut}"`;
  }

  if (key) {
    const label = getDataSourceDiscovery().getDataSource(key)?.label;
    if (label) return label;
  }

  return getElementLabel(element).replace(/^[^\s]+\s/, '');
}
