/**
 * Phase 50D2B — the one place a certificate-text element's sentence is picked,
 * used by pdfTemplateRenderer.resolveTextElementContent and
 * pdfDataResolver.validateTemplate.
 *
 * The sentences were filled and frozen at commit (Phase 50D2): per direction in
 * `record.directions[id].reportText` when the PINNED template has directions,
 * else in `record.reportText`; keyed by text-block id. "Performed" has the
 * directionRule.ts meaning. The text is returned exactly as stored — an
 * `[unresolved: …]` marker passes through untouched.
 */

interface CertificateTextContext {
  record?: {
    reportText?: Record<string, string>;
    directions?: Record<string, { reportText?: Record<string, string> } | undefined>;
  } | null;
  recordTemplate?: { directions?: Array<{ id: string }> } | null;
}

export function certificateTextFor(
  source: { blockId: string; directionId?: string },
  context: unknown,
): { text: string; missing: boolean } {
  const { record, recordTemplate } = (context as CertificateTextContext | null | undefined) ?? {};
  // R1: a Job or Documents PDF has no record.
  if (!record) return { text: '', missing: false };
  // R2: no sentence chosen yet.
  if (!source.blockId) return { text: '', missing: true };

  const templateDirections = recordTemplate?.directions ?? [];
  if (templateDirections.length === 0) {
    // R4: directionId is ignored, as the Record Table ignores it.
    const text = record.reportText?.[source.blockId];
    return text === undefined ? { text: '', missing: true } : { text, missing: false };
  }

  // R3
  const directions = record.directions ?? {};
  const sentenceOf = (id: string): string | undefined => directions[id]?.reportText?.[source.blockId];

  if (source.directionId) {
    if (!Object.hasOwn(directions, source.directionId)) return { text: '', missing: false };
    const text = sentenceOf(source.directionId);
    return text === undefined ? { text: '', missing: true } : { text, missing: false };
  }

  const parts: string[] = [];
  for (const { id } of templateDirections) {
    if (!Object.hasOwn(directions, id)) continue;
    const text = sentenceOf(id);
    if (text === undefined) return { text: '', missing: true };
    if (text !== '') parts.push(text);
  }
  return { text: parts.join('; '), missing: false };
}
