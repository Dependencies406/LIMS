/**
 * ADR-021 Task 4 — rewrites `STD_UA` -> `STD_K1`, `STD_UB` -> `STD_K2` and
 * `STD_UC` -> `STD_K3` in every EDITABLE recorder template.
 *
 * The three uncertainty contributors moved from fixed fields on the conversion
 * equation to the equipment's own named constants. The values are the same
 * numbers; only the name a formula uses changes. This script performs that
 * rename and nothing else.
 *
 * ── WHAT IT DOES NOT TOUCH, AND WHY ────────────────────────────────────────
 *
 *   recorderTemplateVersions  — a PUBLISHED snapshot. ADR-005 pins an issued
 *                               record to the version it was issued under, and
 *                               the evaluator still resolves STD_UA/UB/UC
 *                               precisely so those keep reprinting unchanged.
 *                               Rewriting one would retroactively alter an
 *                               issued certificate.
 *   calibrationRecords        — same reasoning, one level down.
 *   equipmentControl          — the constants already exist and are already
 *                               filled in. Nothing here writes to them.
 *
 * Only `recorderTemplates` is rewritten: the editable documents, where a
 * template author will next open the formula bar.
 *
 * ── HOW THE REWRITE IS DONE ────────────────────────────────────────────────
 *
 * Through `src/services/templateIdRename.ts`'s lexer-based splice, which is
 * the project's ONE token-safe rewriter (ADR-020). Nothing in this file
 * applies `String.replace` or a regular expression to formula text. The only
 * hand-written scan is over PROSE — locating the `{...}` spans of a text
 * block — and even there, only the source BETWEEN the braces is handed to the
 * rewriter.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
 *     npm run migrate:std-constants                  # report only (default)
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
 *     npm run migrate:std-constants -- --apply        # actually writes
 *
 * Requires a Firebase service-account key with read+write access to
 * `recorderTemplates`, referenced via GOOGLE_APPLICATION_CREDENTIALS. Never
 * paste that key's contents into chat, a commit, or anywhere else — point the
 * env var at a local file only.
 *
 * Safe to re-run: a second run finds nothing left to rename and writes
 * nothing.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { renameIdentifiersInExpression } from '../src/services/templateIdRename';
import { verifyTemplate } from '../src/services/recorderTemplateValidation';
import { RETIRED_STANDARD_VARIABLE_NAMES } from '../src/services/referenceStandardVariables';
import { tokenize } from '../src/modules/recorder/formula';
import type { RecorderTemplate } from '../src/types';

const TEMPLATES_COLLECTION = 'recorderTemplates';

/** `STD_UA -> STD_K1`, … — the owner's mapping, taken from the source of truth. */
const RENAMES: ReadonlyMap<string, string> = new Map(
  Object.entries(RETIRED_STANDARD_VARIABLE_NAMES),
);

// ─── §1 The plan for ONE template ─────────────────────────────────────────

export type MigrationSite =
  | 'column-expression'
  | 'summary-expression'
  | 'block-column-expression'
  | 'block-text';

export interface MigrationChange {
  site: MigrationSite;
  /** Where it is, in the author's own terms. */
  where: string;
  before: string;
  after: string;
  replacements: number;
}

export interface TemplateMigrationPlan {
  id: string;
  name: string;
  status: string;
  changes: MigrationChange[];
  /** Total whole-token occurrences replaced across every site. */
  replacements: number;
  /** The rewritten arrays, ready to write. Undefined when `refusal` is set. */
  next?: {
    sections: unknown[];
    summaryFields: unknown[];
    reportBlocks?: unknown[];
  };
  /**
   * Set when this template must NOT be written. The rename is abandoned
   * WHOLE — never partially applied — and the reason is printed.
   */
  refusal?: string;
}

/**
 * Rewrites the expression inside each `{...}` placeholder of a text block,
 * leaving the prose around them byte-identical.
 *
 * Phase 39's own result file records placeholders as a genuine expression
 * site: `recorderTemplateValidation.ts` validates every one of them in block
 * context (ADR-017 D6), so a rename that skipped them would leave an
 * unknown-variable error behind at Verify.
 *
 * Spans are found the way `reportBlockText.ts` finds them — no nesting, ending
 * at the first closing brace — scanned by hand rather than by regular
 * expression, so that no pattern is ever applied to formula text. Only the
 * source BETWEEN the braces reaches the lexer, and only that is spliced, so
 * the author's spacing inside the braces survives untouched.
 *
 * (`reportBlockText.extractPlaceholders` is not used here: it returns the
 * placeholder's expression TRIMMED and carries no offsets, so it cannot drive
 * a splice that preserves the original spacing.)
 */
function renameInBlockText(text: string): { text: string; replacements: number; error?: string } {
  if (!text) return { text, replacements: 0 };

  const out: string[] = [];
  let cursor = 0;
  let replacements = 0;
  let error: string | undefined;
  let i = 0;

  while (i < text.length) {
    if (text[i] !== '{') {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < text.length && text[j] !== '{' && text[j] !== '}') j += 1;
    if (j >= text.length) break; // no closing brace at all — nothing is a placeholder
    if (text[j] === '{') {
      i = j; // an inner open brace restarts the candidate, exactly as the pattern does
      continue;
    }

    const inner = text.slice(i + 1, j);
    const rewrite = renameIdentifiersInExpression(inner, RENAMES);
    if (rewrite.error && error === undefined) error = rewrite.error;
    if (rewrite.replacements > 0) {
      out.push(text.slice(cursor, i + 1), rewrite.text);
      cursor = j;
      replacements += rewrite.replacements;
    }
    i = j + 1;
  }

  if (replacements === 0) return { text, replacements: 0, error };
  out.push(text.slice(cursor));
  return { text: out.join(''), replacements, error };
}

/** Whether a source still contains a retired name as a whole IDENTIFIER token. */
function retiredNamesRemaining(source: string): string[] {
  if (!source) return [];
  let tokens;
  try {
    tokens = tokenize(source);
  } catch {
    // Cannot be read, so cannot be cleared. Reported by the caller as a
    // refusal rather than quietly passing re-verification.
    return Object.keys(RETIRED_STANDARD_VARIABLE_NAMES).filter((name) => source.includes(name));
  }
  const found = new Set<string>();
  for (const token of tokens) {
    if (token.type === 'identifier' && RENAMES.has(token.value)) found.add(token.value);
  }
  return [...found];
}

/** Every expression site of a template, so re-verification walks the same set the rewrite did. */
function everyExpression(template: any): string[] {
  const out: string[] = [];
  for (const section of template.sections ?? []) {
    for (const column of section.columns ?? []) {
      if (column.type === 'formula' && column.expression) out.push(column.expression);
    }
  }
  for (const field of template.summaryFields ?? []) {
    if (field.expression) out.push(field.expression);
  }
  for (const block of template.reportBlocks ?? []) {
    for (const column of block.columns ?? []) {
      if (column.type === 'formula' && column.expression) out.push(column.expression);
    }
    if (block.kind === 'text' && block.text) out.push(block.text);
  }
  return out;
}

/**
 * Plans the rename for one raw template document.
 *
 * Pure: no Firestore, no console. Given the same document it always produces
 * the same plan, which is what makes the report-only run a truthful preview of
 * what --apply will write — one walk produces BOTH, so the two cannot drift.
 */
export function planTemplateConstantMigration(raw: any): TemplateMigrationPlan {
  const id = String(raw.id ?? '');
  const name = String(raw.name ?? '(unnamed)');
  const status = String(raw.status ?? '(no status)');
  const changes: MigrationChange[] = [];
  const errors: string[] = [];

  const note = (
    site: MigrationSite,
    where: string,
    before: string,
    rewrite: { text: string; replacements: number; error?: string },
  ): string => {
    if (rewrite.error) {
      // Only worth refusing over when the expression plausibly mentions a
      // name being renamed — a template can hold several unrelated half-typed
      // draft formulas, and refusing over those would block a valid migration.
      const mentions = Object.keys(RETIRED_STANDARD_VARIABLE_NAMES).some((n) => before.includes(n));
      if (mentions) errors.push(`${where}: ${rewrite.error}`);
    }
    if (rewrite.replacements > 0) {
      changes.push({ site, where, before, after: rewrite.text, replacements: rewrite.replacements });
    }
    return rewrite.text;
  };

  const sections = (raw.sections ?? []).map((section: any) => ({
    ...section,
    columns: (section.columns ?? []).map((column: any) => {
      if (column.type !== 'formula' || !column.expression) return column;
      const label = column.label ? ` (${column.label})` : '';
      const after = note(
        'column-expression',
        `Formula column ${section.id}_${column.id}${label}`,
        column.expression,
        renameIdentifiersInExpression(column.expression, RENAMES),
      );
      return after === column.expression ? column : { ...column, expression: after };
    }),
  }));

  const summaryFields = (raw.summaryFields ?? []).map((field: any) => {
    if (!field.expression) return field;
    const label = field.label ? ` (${field.label})` : '';
    const after = note(
      'summary-expression',
      `SUMMARY_${field.id}${label}`,
      field.expression,
      renameIdentifiersInExpression(field.expression, RENAMES),
    );
    return after === field.expression ? field : { ...field, expression: after };
  });

  const reportBlocks = raw.reportBlocks?.map((block: any) => {
    let next = block;

    const columns = (block.columns ?? []).map((column: any) => {
      if (column.type !== 'formula' || !column.expression) return column;
      const label = column.label ? ` (${column.label})` : '';
      const after = note(
        'block-column-expression',
        `Report block ${block.id}, column ${column.id}${label}`,
        column.expression,
        renameIdentifiersInExpression(column.expression, RENAMES),
      );
      return after === column.expression ? column : { ...column, expression: after };
    });
    if (columns.some((c: any, i: number) => c !== block.columns[i])) next = { ...next, columns };

    if (block.kind === 'text' && block.text) {
      const label = block.label ? ` (${block.label})` : '';
      const after = note(
        'block-text',
        `Report block ${block.id}${label} — default text placeholders`,
        block.text,
        renameInBlockText(block.text),
      );
      if (after !== block.text) next = { ...next, text: after };
    }

    return next;
  });

  const replacements = changes.reduce((sum, change) => sum + change.replacements, 0);
  const plan: TemplateMigrationPlan = { id, name, status, changes, replacements };
  if (replacements === 0 && errors.length === 0) return plan;

  // ── Re-verification. A template that cannot be re-verified cleanly is not
  // ── written at all, and is named with the reason.
  const next = { ...raw, sections, summaryFields, ...(reportBlocks ? { reportBlocks } : {}) };

  for (const source of everyExpression(next)) {
    const remaining = retiredNamesRemaining(source);
    if (remaining.length > 0) {
      errors.push(`a retired name survived the rewrite: ${remaining.join(', ')} in "${source}"`);
    }
  }

  // Only issues the rename INTRODUCED count. A template already failing Verify
  // for an unrelated reason (a half-finished draft, a broken column id) must
  // still be migratable — refusing over a pre-existing fault would leave the
  // retired names in exactly the templates most in need of the rename.
  const before = new Set(safeVerify(raw).map((issue) => issue.message));
  for (const message of safeVerify(next).map((issue) => issue.message)) {
    if (!before.has(message)) errors.push(`the rewrite introduced a new Verify issue: ${message}`);
  }

  if (errors.length > 0) {
    plan.refusal = errors.join('; ');
    return plan;
  }

  plan.next = { sections, summaryFields, ...(reportBlocks ? { reportBlocks } : {}) };
  return plan;
}

/** `verifyTemplate` over a raw document, treating a throw as one opaque issue. */
function safeVerify(raw: any): Array<{ message: string }> {
  try {
    return verifyTemplate(raw as RecorderTemplate);
  } catch (e: any) {
    return [{ message: `verifyTemplate threw: ${e?.message ?? String(e)}` }];
  }
}

// ─── §2 The report ────────────────────────────────────────────────────────

export function formatMigrationReport(plans: TemplateMigrationPlan[]): string {
  const lines: string[] = [];
  const touched = plans.filter((p) => p.replacements > 0 || p.refusal);

  lines.push(`Scanned ${plans.length} editable template(s) in ${TEMPLATES_COLLECTION}.`);
  lines.push('');

  if (touched.length === 0) {
    lines.push('Nothing to rename — no editable template mentions STD_UA, STD_UB or STD_UC.');
    return lines.join('\n');
  }

  for (const plan of touched) {
    lines.push('─'.repeat(72));
    lines.push(`TEMPLATE  ${plan.name}`);
    lines.push(`  id      ${plan.id}`);
    lines.push(`  status  ${plan.status}`);
    lines.push(`  renames ${plan.replacements}`);
    if (plan.refusal) {
      lines.push('  REFUSED — this template will NOT be written:');
      for (const reason of plan.refusal.split('; ')) lines.push(`    - ${reason}`);
    }
    lines.push('');
    for (const change of plan.changes) {
      lines.push(`  ${change.where}   [${change.site}, ${change.replacements} rename(s)]`);
      lines.push(`    before: ${change.before}`);
      lines.push(`    after:  ${change.after}`);
      lines.push('');
    }
  }

  lines.push('─'.repeat(72));
  const writable = touched.filter((p) => !p.refusal);
  const refused = touched.filter((p) => p.refusal);
  const total = writable.reduce((sum, p) => sum + p.replacements, 0);
  lines.push(`${writable.length} template(s) would be rewritten, ${total} rename(s) in total.`);
  if (refused.length > 0) {
    lines.push(`${refused.length} template(s) REFUSED and left untouched: ${refused.map((p) => p.name).join(', ')}`);
  }
  lines.push('Published versions and calibration records are not touched by this script.');
  return lines.join('\n');
}

// ─── §3 The run ───────────────────────────────────────────────────────────

async function main() {
  const apply = process.argv.includes('--apply');
  console.log(apply
    ? 'Running in APPLY mode — editable recorder templates WILL be rewritten.'
    : 'Running in report-only mode (pass --apply to actually write).');
  console.log('Published template versions and calibration records are never touched.');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const db = getFirestore();

  const snapshot = await db.collection(TEMPLATES_COLLECTION).get();
  const plans = snapshot.docs.map((doc) =>
    planTemplateConstantMigration({ ...doc.data(), id: doc.id }),
  );

  console.log('');
  console.log(formatMigrationReport(plans));
  console.log('');

  if (!apply) {
    console.log('No changes written (report-only mode). Re-run with --apply to write.');
    return;
  }

  const writable = plans.filter((p) => p.next && p.replacements > 0);
  if (writable.length === 0) {
    console.log('Nothing to write.');
    return;
  }

  for (const plan of writable) {
    await db.collection(TEMPLATES_COLLECTION).doc(plan.id).update({
      ...plan.next,
      updatedAt: FieldValue.serverTimestamp(),
    });
    console.log(`Updated ${plan.name} (${plan.id}): ${plan.replacements} rename(s).`);
  }

  const refused = plans.filter((p) => p.refusal);
  console.log('');
  console.log(`Done — ${writable.length} template(s) rewritten.`);
  if (refused.length > 0) {
    console.log(`${refused.length} template(s) were REFUSED and left exactly as they were:`);
    for (const plan of refused) console.log(`  - ${plan.name} (${plan.id}): ${plan.refusal}`);
    console.log('Fix those by hand, then re-run.');
  }
}

// Guarded so importing this module for its pure planner does not start a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('migrateStandardUncertaintyToConstants.ts');
if (invokedDirectly) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
