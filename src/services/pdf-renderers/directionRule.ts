/**
 * Phase 50D1 — the one place a page's or element's direction rule is read,
 * used by renderTemplateWithContext and pdfDataResolver.validateTemplate.
 *
 * "Performed" = the record's `directions` holds the id: commit and the 50C2
 * draft preview store no entry for an unticked direction. No record (a Job or
 * Documents context) means not performed. No rule = always prints.
 */

import type { PdfDirectionRule, PdfElement } from '../../modules/pdf-template-builder/types';

interface DirectionContext {
  record?: { directions?: Record<string, unknown> } | null;
}

export function directionRuleMet(rule: PdfDirectionRule | undefined, context: unknown): boolean {
  if (!rule) return true;
  const directions = (context as DirectionContext | null | undefined)?.record?.directions ?? {};
  const performed = Object.hasOwn(directions, rule.directionId);
  return rule.when === 'notPerformed' ? !performed : performed;
}

export function visibleElements<T extends PdfElement>(elements: T[], context: unknown): T[] {
  return elements.filter((el) => directionRuleMet(el.directionRule, context));
}
