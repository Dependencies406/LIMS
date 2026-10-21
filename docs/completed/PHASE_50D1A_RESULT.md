# Phase 50D1A — Result: admin script that writes the 50D1 test PDF template

Date: 2026-10-13. Model: Claude Opus 5.5. Worked only in `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`.
Nothing committed, stashed or deployed. **The script was not run against the database.** No login, no dev server.

## 1. Pre-work and baseline

```
git branch --show-current → feature/trace-ui
git worktree list         → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (the only worktree)
git status                → 235 entries (earlier phases' uncommitted work; saved before editing)
node processes            → 23132  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio
                            21284  "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
```
No dev server is running. Nothing runs from `LIMS-New-Backup`. The two processes are a PDF-viewer MCP helper, not the app.
`package.json` (the only existing file edited) was copied to the session temp folder first.

Baseline: `npm test` → **175 files, 3171 tests passed**. `npx tsc --noEmit` → **0 errors**.

## 2. Task 1

**Failing (the function did not exist yet):**
```
 FAIL  src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts
Error: Cannot find module '../../../scripts/createDirectionTestPdfTemplate' imported from '…/phase50d1aDirectionTestPdfTemplate.test.ts'
 Test Files  1 failed (1)
      Tests  no tests
```
**Passing**, after the script was written. On the first run, test 4 failed with `ReferenceError: recordTemplate is not defined`,
a naming slip in the test's context object. After I fixed it:
```
   ✓ 1. … T / C: three pages in order, each element and rule where described
   ✓ 1. … other ids, other order: three pages in order, each element and rule where described
   ✓ 1. … record tables carry what the builder writes …
   ✓ 1. … element ids and page ids are unique
   ✓ 1. … top-level elements are page 1's, as the builder saves them
   ✓ 2. … createTemplate → getTemplate keeps every directionRule, directionId and recorderTemplateId
   ✓ 2. … the script's document equals createTemplate's, key for key; createdAt/updatedAt are admin Timestamps
   ✓ 3. wrong directions throw > none / one / three / labels not Tension/Compression / Tension twice
   ✓ 4. renderTemplateWithContext, Tension-only record > 2 pages, "Page 2 of 2", the Tension rows and End of Certificate on page 2
   ✓ 5. (the run) report only / --apply writes ONE document / second --apply stops / 0 matches / 2 matches / one direction / lists what was found / parseArgs
      Tests  21 passed (21)
```

**Read-back (test 2).** `documentToTemplate` and `templateToDocument` are **not exported** from `pdfTemplateService.ts`.
The nearest exported path is `pdfTemplateService.createTemplate(built)` followed by `pdfTemplateService.getTemplate(id)`, which
runs both private functions. It ran on the in-memory fake (`firebase/firestore` mocked as in
`pdfTemplateService.phase48f.test.ts`). Every `directionRule` (pages 2 and 3, and End of Certificate on page 2), every `directionId`
and every `recorderTemplateId` came back unchanged. Both are kept because `documentToTemplate` spreads each page (`...p`)
and `withPaginationDefaults` copies each element (`{ ...element }`), adding only pagination defaults.

**What the builder writes for a record table:**
- A new element comes from `createPdfElement('record-table', …)` (`src/modules/pdf-template-builder/models/PdfElement.ts:244-263`).
  Its defaults are `paginationMode 'dynamic'`, `repeatOnOverflowPages true`, `width 500`, `height 200`, `columns undefined`,
  `showSectionHeaders true`, borders, font sizes and header styles. It sets no `sections`.
- Picking a recorder template (`ElementPropertiesPanel.tsx:1675`) writes
  `{ recorderTemplateId, sections: undefined, columns: undefined, directionId: undefined }`.
- Picking a direction (`:1688`) writes `{ directionId }`.

The script calls the same factory, with fixed ids, width 515, height 600, `recorderTemplateId` and `directionId`. So `sections` and
`columns` stay undefined, exactly like a freshly built table.

**What undefined `sections` / `columns` print.** `renderRecordTable.ts:90-99` (`getRecordTableColumns`): `undefined` means
every section, and every column of those sections, in template order (`[]` would mean none). `recordTableSource`
(`:125-139`) then takes the rows of `record.directions[directionId]`. So each table prints every column of its own direction's
points. Test 4 confirms this: page 2 draws `Measurement`, `Cal. point`, `111`, `222`.

**Top-level `elements`.** The builder saves `elements = pages[0].elements` (`PdfTemplateBuilderModal.tsx:273-277`), and the
script does the same.

## 3. Files changed

| File | Lines | What |
|---|---|---|
| `scripts/createDirectionTestPdfTemplate.ts` | new, 320 lines | `buildDirectionTestPdfTemplate`, `buildPdfTemplateDocument`, `createDirectionTestPdfTemplate`, `parseArgs`, `main` |
| `src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts` | new, 398 lines | the test (in `src/`, see §6) |
| `package.json` | 16-17 | `,` added to the `import:template` line, plus the new line `"create:test-pdf-template": "tsx scripts/createDirectionTestPdfTemplate.ts"` |


## 4. Totals after

`npm test` → **176 files, 3192 tests passed, 0 failures** (175 + 1 files; 3171 + 21 tests). No existing test was edited.
`npx tsc --noEmit` → **0 errors**.

I ran the full suite three times after the change:
1. **176 / 3192, all passed.** This was before a one-line type fix in the new test, which did not change what it tests.
2. **1 failed, 3191 passed:** `PdfTemplateBuilderModal.phase48e.test.tsx > Phase 48E — group and ungroup > Ctrl+G with 3 selected →
   grouped as "Group 1"; one undo restores the ungrouped state`.
3. **176 / 3192, all passed.**

That 48E file then passed 3 times out of 3 when run on its own (25/25 each time). It also passed in the baseline. This phase changes
no `src` code, only a new test file, `package.json` and a new script. So I take it to be an intermittent failure when the suite
runs under load, but I have not found its cause. It is recorded here so it can be watched.

`tsconfig.json` includes only `src` and excludes every test, so `npx tsc` checks **neither the script nor its test**. The
49I2 script has the same gap. I type-checked both once with a temporary tsconfig in the session temp folder (extends the
project's, includes the two files plus `src/vite-env.d.ts` and `src/types/linebreak.d.ts`): **0 errors**. This found one
`erasableSyntaxOnly` error in the test's fake Timestamp class, which I had copied from the 48F test. I fixed it in the new
test only. The project's tsconfig was not changed.

## 5. What the owner runs

PowerShell, in `C:\Users\seela\Desktop\LIMS-New`. Use `npm.cmd`, not `npm` (PowerShell's `npm` drops the `--`).

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
```
```powershell
npm.cmd run create:test-pdf-template -- --recorder-template "<exact Force template name>"
```
**Report only.** You should see:
```
--recorder-template  '<the name>'
--apply              no

Report-only mode (add --apply to write).
This script never updates or deletes any document.

Recorder template: <the name> (id <its id>)
Tension:           id <id>
Compression:       id <id>
PDF template:      TEST 50D1 - delete me (scope calibrationRecords, A4 portrait)
Pages:             3
Elements:          8
  page 1: always - FRONT, page counter
  page 2: only when Tension (<id>) was performed - record table (<id>), End of Certificate only when Compression (<id>) was NOT performed, page counter
  page 3: only when Compression (<id>) was performed - record table (<id>), End of Certificate, page counter
Report only - nothing written. Add --apply to write.
```
Check that there is one recorder template and two directions, Tension and Compression. If it stops instead, the message says
why and ends with `STOPPED - nothing written.`. The possible reasons:
- 0 or 2+ recorder templates have that exact name (it lists what it found);
- the directions are not exactly Tension and Compression;
- "TEST 50D1 - delete me" already exists;
- the key is not set.

```powershell
npm.cmd run create:test-pdf-template -- --recorder-template "<exact Force template name>" --apply
```
**Apply.** The same lines, with `APPLY mode - one new PDF template 'TEST 50D1 - delete me' WILL be written …` at the top and
`Written: pdf_templates/<document id>` at the end. Note the id. Running it a second time stops: "already exists".

Then, in the app:
1. PDF Templates lists "TEST 50D1 - delete me".
2. Open the Tension-only Force draft, choose Preview Certificate (Draft), and pick this template.
3. You should get 2 pages: FRONT, then the Tension table with End of Certificate. There should be no Compression page and no
   warning about Compression.
4. Delete the test template afterwards.

The template has no `author`, because the script has no signed-in user. `createTemplate` also leaves it out when no metadata
author is given; the builder normally sets it to your uid.

## 6. What in the prompt proved wrong

- **"scripts/__tests__/ — the 49I2 test of that script".** The 49I2 test is not there. It is
  `src/services/__tests__/phase49i2ImportTemplate.test.ts`. `scripts/__tests__/` holds only `adminScriptImports.test.ts`, and
  `npm test` never runs it, because `vite.config.ts:17` includes only `src/**/*.{test,spec}.{ts,tsx}`. As the prompt
  allowed, the new test sits next to the 49I2 test.
  - Side effect: that firebase-admin import guard does not run today. The new script follows its rule anyway: it imports
    from `firebase-admin/app` and does not use the namespaced import.
- **"read back through documentToTemplate".** It is not exported, and neither is `templateToDocument`. I used
  `createTemplate` → `getTemplate`, which runs both (§2).
- **"tsc 0" as a check of the script.** `npx tsc --noEmit` does not cover `scripts/` or any test file (§4).
- Every other anchor matched:
  - `importRecorderTemplate.ts` :22, :111, :253, :265-282, :320-333 (key check :320-324, `initializeApp` :332-334), :343, :26-28;
  - `package.json:16`;
  - `pdfTemplateService.ts` :62-92, :96-119, :122, :134-151.

## 7. `git status`: changes compared with the start

```
?? scripts/createDirectionTestPdfTemplate.ts                                  (new)
?? src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts          (new)
?? docs/PHASE_50D1A_RESULT.md                                                 (new, this file)
 M package.json                                                               (already " M" at the start; one script line added)
```
No other entry changed.

## Appendix A: `scripts/createDirectionTestPdfTemplate.ts`

```ts
/**
 * Phase 50D1A — writes ONE test PDF template for the owner's 50D1 check
 * (pages and elements that print only when a direction was performed).
 *
 * The template is named exactly "TEST 50D1 - delete me", module
 * "Calibration certificate (Record)" (scope 'calibrationRecords'), A4
 * portrait, three pages:
 *   1. "FRONT" and a page counter;
 *   2. printed only when Tension was performed: a record table for Tension,
 *      "- End of Certificate -" printed only when Compression was NOT
 *      performed, and a page counter;
 *   3. printed only when Compression was performed: a record table for
 *      Compression, "- End of Certificate -" and a page counter.
 * The direction ids are read from the recorder template in the database,
 * never typed in. The document is the one pdfTemplateService.createTemplate
 * writes (same fields, undefined removed, Timestamps for createdAt/updatedAt);
 * phase50d1aDirectionTestPdfTemplate.test.ts proves that key for key.
 *
 * ── WHAT IT NEVER DOES ─────────────────────────────────────────────────────
 *
 *   - It never updates or deletes. If a PDF template with this name already
 *     exists, it stops.
 *   - It writes to `pdf_templates` only, one new document, and only with
 *     --apply. It only reads `recorderTemplates`.
 *
 * Report-only by default. Pass --apply to write.
 *
 * Usage (Windows PowerShell — `npm.cmd`, not `npm`: PowerShell runs `npm` as
 * npm.ps1, which drops the `--`, so npm would keep every --option for itself):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>"
 *   npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>" --apply
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { createPdfElement } from '../src/modules/pdf-template-builder/models/PdfElement';
import type { PdfElement, PdfPage, PdfTemplate } from '../src/modules/pdf-template-builder/types';
import type { RecorderTemplate } from '../src/types';

export const TEST_TEMPLATE_NAME = 'TEST 50D1 - delete me';
const PDF_TEMPLATES_COLLECTION = 'pdf_templates';
const RECORDER_TEMPLATES_COLLECTION = 'recorderTemplates';
const END_OF_CERTIFICATE = '- End of Certificate -';

// ─── §1 The database, as far as this script uses it ───────────────────────
//
// The subset of the firebase-admin Firestore API used below, so the test can
// pass a fake. `getFirestore()` satisfies it as it is.

export interface ScriptDocSnapshot {
  id: string;
  data(): Record<string, any>;
}

export interface ScriptDb {
  collection(name: string): {
    where(field: string, op: '==', value: unknown): { get(): Promise<{ docs: ScriptDocSnapshot[] }> };
    doc(): { id: string; set(data: Record<string, any>): Promise<unknown> };
  };
}

// ─── §2 Arguments ─────────────────────────────────────────────────────────

export interface ScriptOptions {
  recorderTemplateName: string;
  apply: boolean;
}

export const USAGE = 'Usage: npm.cmd run create:test-pdf-template -- --recorder-template "<exact name>" [--apply]';

/** The options, or the reason they are not usable. */
export function parseArgs(argv: string[]): ScriptOptions | { error: string } {
  const index = argv.indexOf('--recorder-template');
  const value = index === -1 ? undefined : argv[index + 1];
  if (!value || value.startsWith('--')) {
    // Windows PowerShell runs `npm` as npm.ps1 and drops the `--`, so npm keeps
    // every --option for itself and only the bare values arrive here.
    return {
      error:
        `Missing --recorder-template.\n${USAGE}\n` +
        'In Windows PowerShell type npm.cmd instead of npm (plain npm drops the "--" and the options with it).',
    };
  }
  return { recorderTemplateName: value, apply: argv.includes('--apply') };
}

// ─── §3 The template ──────────────────────────────────────────────────────

type DirectionSource = Pick<RecorderTemplate, 'id' | 'name' | 'directions'>;

/** Tension and Compression of the recorder template, by label. Throws unless there are exactly those two. */
export function tensionAndCompression(recorderTemplate: DirectionSource): { tension: string; compression: string } {
  const directions = recorderTemplate.directions ?? [];
  const tension = directions.filter((d) => d.label === 'Tension');
  const compression = directions.filter((d) => d.label === 'Compression');
  if (directions.length !== 2 || tension.length !== 1 || compression.length !== 1) {
    const found = directions.map((d) => `${d.id} "${d.label}"`).join(', ') || '(none)';
    throw new Error(
      `Recorder template '${recorderTemplate.name}' must have exactly two directions, labelled "Tension" and "Compression". Found: ${found}.`,
    );
  }
  return { tension: tension[0].id, compression: compression[0].id };
}

/**
 * The 3-page test template. Elements come from the builder's own factory
 * (createPdfElement) with fixed ids. A record table carries what the builder
 * writes when an author picks a recorder template and a direction
 * (ElementPropertiesPanel: `recorderTemplateId`, then `directionId`;
 * `sections`/`columns` left undefined = every column of that direction).
 */
export function buildDirectionTestPdfTemplate(recorderTemplate: DirectionSource): Omit<PdfTemplate, 'id'> {
  const { tension, compression } = tensionAndCompression(recorderTemplate);

  const text = (id: string, staticText: string, y: number, extra: Partial<PdfElement> = {}): PdfElement =>
    createPdfElement('text', 40, y, { id, staticText, width: 300, fontSize: 12, ...extra });
  const counter = (id: string): PdfElement =>
    createPdfElement('text', 40, 800, { id, width: 200, fontSize: 10, dataSource: { type: 'text', key: 'page.counter' } });
  const table = (id: string, directionId: string): PdfElement =>
    createPdfElement('record-table', 40, 60, { id, width: 515, height: 600, recorderTemplateId: recorderTemplate.id, directionId });
  const page = (pageNumber: number, elements: PdfElement[], extra: Partial<PdfPage> = {}): PdfPage => ({
    id: `test50d1-page-${pageNumber}`,
    pageNumber,
    pageSize: 'A4',
    orientation: 'portrait',
    elements,
    ...extra,
  });

  const pages: PdfPage[] = [
    page(1, [text('test50d1-p1-front', 'FRONT', 40), counter('test50d1-p1-counter')]),
    page(2, [
      table('test50d1-p2-table', tension),
      text('test50d1-p2-end', END_OF_CERTIFICATE, 700, { directionRule: { directionId: compression, when: 'notPerformed' } }),
      counter('test50d1-p2-counter'),
    ], { directionRule: { directionId: tension, when: 'performed' } }),
    page(3, [
      table('test50d1-p3-table', compression),
      text('test50d1-p3-end', END_OF_CERTIFICATE, 700),
      counter('test50d1-p3-counter'),
    ], { directionRule: { directionId: compression, when: 'performed' } }),
  ];

  return {
    name: TEST_TEMPLATE_NAME,
    description: `Phase 50D1 test template for '${recorderTemplate.name}'. Delete after the check.`,
    scope: 'calibrationRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    // The builder saves page 1's elements here too (PdfTemplateBuilderModal updatePages).
    elements: pages[0].elements,
    pages,
  };
}

// ─── §4 The document — what pdfTemplateService.createTemplate writes ──────
//
// `templateToDocument` and `removeUndefined` (pdfTemplateService.ts) are not
// exported, so their rules are restated here for the call createTemplate makes
// (metadata = { createdAt, updatedAt } of now, no author). The test compares
// the result with what createTemplate actually writes.

/** Removes `undefined` keys, descending into plain objects and arrays (as removeUndefined). */
function removeUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => removeUndefined(item)) as unknown as T;
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item !== undefined) out[key] = removeUndefined(item);
    }
    return out as T;
  }
  return value;
}

export function buildPdfTemplateDocument(
  template: Omit<PdfTemplate, 'id'>,
  now: () => unknown = () => Timestamp.now(),
): Record<string, any> {
  const doc: Record<string, any> = {
    name: template.name,
    description: template.description || '',
    pageSize: template.pageSize,
    orientation: template.orientation ?? 'portrait',
    pagePattern: template.pagePattern,
    elements: template.elements || template.pages?.[0]?.elements || [],
    pages: template.pages,
    author: template.metadata?.author,
  };
  if (template.backgroundPdf !== undefined) doc.backgroundPdf = template.backgroundPdf;
  if (template.scope !== undefined) doc.scope = template.scope;
  const clean = removeUndefined(doc);
  clean.createdAt = now();
  clean.updatedAt = now();
  return clean;
}

// ─── §5 The checks and the run ────────────────────────────────────────────

export type ScriptOutcome =
  | { kind: 'stopped'; lines: string[] }
  | { kind: 'report'; lines: string[]; document: Record<string, any> }
  | { kind: 'written'; lines: string[]; document: Record<string, any>; id: string };

const describeDoc = (doc: ScriptDocSnapshot, fields: string[]): string =>
  `  - ${doc.id}: ${fields.map((field) => `${field}=${JSON.stringify(doc.data()[field])}`).join(', ')}`;

/** Stops at the first failed check and writes nothing. With `apply`, writes ONE new document to pdf_templates. */
export async function createDirectionTestPdfTemplate(db: ScriptDb, options: ScriptOptions): Promise<ScriptOutcome> {
  const stop = (...lines: string[]): ScriptOutcome => ({ kind: 'stopped', lines: [...lines, 'STOPPED - nothing written.'] });

  // 1. The recorder template: exactly one with this exact name.
  const found = (await db.collection(RECORDER_TEMPLATES_COLLECTION).where('name', '==', options.recorderTemplateName).get()).docs;
  if (found.length !== 1) {
    return stop(
      `Recorder template '${options.recorderTemplateName}': ${found.length} match(es) in ${RECORDER_TEMPLATES_COLLECTION} (exactly 1 is needed).`,
      ...(found.length > 0
        ? ['Found with this exact name:', ...found.map((doc) => describeDoc(doc, ['name', 'status', 'version']))]
        : ['Nothing has this exact name (check spelling, spaces and capital letters).']),
    );
  }
  const recorderDoc = found[0];
  const recorderTemplate: DirectionSource = {
    id: recorderDoc.id,
    name: recorderDoc.data().name,
    directions: recorderDoc.data().directions,
  };

  // 2. The template (throws unless Tension and Compression, exactly).
  let template: Omit<PdfTemplate, 'id'>;
  try {
    template = buildDirectionTestPdfTemplate(recorderTemplate);
  } catch (error: any) {
    return stop(error?.message ?? String(error));
  }

  // 3. Never update or overwrite.
  const sameName = (await db.collection(PDF_TEMPLATES_COLLECTION).where('name', '==', TEST_TEMPLATE_NAME).get()).docs;
  if (sameName.length > 0) {
    return stop(
      `A PDF template named '${TEST_TEMPLATE_NAME}' already exists, so nothing is created:`,
      ...sameName.map((doc) => describeDoc(doc, ['name', 'scope'])),
      'Delete it in PDF Templates first.',
    );
  }

  // 4. Report, then write only with --apply.
  const { tension, compression } = tensionAndCompression(recorderTemplate);
  const document = buildPdfTemplateDocument(template);
  const pages = template.pages ?? [];
  const lines = [
    `Recorder template: ${recorderTemplate.name} (id ${recorderTemplate.id})`,
    `Tension:           id ${tension}`,
    `Compression:       id ${compression}`,
    `PDF template:      ${TEST_TEMPLATE_NAME} (scope calibrationRecords, A4 portrait)`,
    `Pages:             ${pages.length}`,
    `Elements:          ${pages.reduce((sum, p) => sum + p.elements.length, 0)}`,
    `  page 1: always - FRONT, page counter`,
    `  page 2: only when Tension (${tension}) was performed - record table (${tension}), End of Certificate only when Compression (${compression}) was NOT performed, page counter`,
    `  page 3: only when Compression (${compression}) was performed - record table (${compression}), End of Certificate, page counter`,
  ];
  if (!options.apply) {
    return { kind: 'report', document, lines: [...lines, 'Report only - nothing written. Add --apply to write.'] };
  }
  const ref = db.collection(PDF_TEMPLATES_COLLECTION).doc();
  await ref.set(document);
  return { kind: 'written', document, id: ref.id, lines: [...lines, `Written: ${PDF_TEMPLATES_COLLECTION}/${ref.id}`] };
}

async function main(): Promise<number> {
  const options = parseArgs(process.argv.slice(2));
  if ('error' in options) {
    console.error(options.error);
    return 1;
  }

  // Echoed exactly as received, so a name split by the shell shows up here.
  console.log(`--recorder-template  '${options.recorderTemplateName}'`);
  console.log(`--apply              ${options.apply ? 'yes' : 'no'}`);
  console.log('');

  // Checked before connecting, so a missing key never falls back to some other
  // credential on this computer.
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('GOOGLE_APPLICATION_CREDENTIALS is not set. Point it at the service-account key file first.');
    console.error('STOPPED - nothing written.');
    return 1;
  }

  console.log(options.apply
    ? `APPLY mode - one new PDF template '${TEST_TEMPLATE_NAME}' WILL be written if every check passes.`
    : 'Report-only mode (add --apply to write).');
  console.log('This script never updates or deletes any document.');
  console.log('');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const outcome = await createDirectionTestPdfTemplate(getFirestore(), options);
  for (const line of outcome.lines) {
    (outcome.kind === 'stopped' ? console.error : console.log)(line);
  }
  return outcome.kind === 'stopped' ? 1 : 0;
}

// Guarded so importing this module (the test does) never starts a run.
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('createDirectionTestPdfTemplate.ts');
if (invokedDirectly) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Create failed:', err);
      process.exit(1);
    });
}
```

## Appendix B: `src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts`

```ts
/**
 * phase50d1aDirectionTestPdfTemplate.test.ts
 *
 * Phase 50D1A: scripts/createDirectionTestPdfTemplate.ts writes the 3-page
 * PDF template the owner uses for the 50D1 on-screen check. Proven here, with
 * the in-memory fake, no real Firestore:
 *   1. the pages and elements, with the direction ids read from the recorder
 *      template (also with ids other than 'T'/'C');
 *   2. the document reads back through the app's own pdfTemplateService
 *      (createTemplate → getTemplate, i.e. templateToDocument →
 *      documentToTemplate, which are not exported) with every directionRule,
 *      directionId and recorderTemplateId kept; the script's document equals
 *      createTemplate's key for key, createdAt/updatedAt aside;
 *   3. wrong directions throw;
 *   4. rendered for a Tension-only record: 2 pages, "Page 2 of 2", End of
 *      Certificate on page 2;
 *   5. the run: report only by default, one document with --apply, and the
 *      refusals.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 49I2
 * test (phase49i2ImportTemplate.test.ts), not in scripts/__tests__/.
 * firebase/firestore mock as in pdfTemplateService.phase48f.test.ts; fake
 * jsPDF as in phase50d1DirectionPages.test.ts.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';

const hoisted = vi.hoisted(() => {
  const state = { page: 0, texts: [] as Array<{ s: string; page: number }> };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      rect: vi.fn(),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
      internal: { pageSize: { width: 595, height: 842 } },
    } as any;
  }
  return { state, makePdf };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => hoisted.makePdf()),
}));

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  class Timestamp {
    private readonly date: Date;
    constructor(date: Date) { this.date = date; }
    toDate() { return this.date; }
    static now() { return new Timestamp(new Date()); }
    static fromDate(d: Date) { return new Timestamp(d); }
  }
  return { ...fake, Timestamp, setDoc: vi.fn(fake.setDoc) };
});
vi.mock('../firebase', () => ({ db: {} }));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import {
  TEST_TEMPLATE_NAME,
  buildDirectionTestPdfTemplate,
  buildPdfTemplateDocument,
  createDirectionTestPdfTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createDirectionTestPdfTemplate';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecorderTemplate } from '../../types';

type Store = Map<string, { data: Record<string, any>; version: number }>;
const fake = firestoreMock as any;
const store = () => fake.store as Store;
const setDocSpy = () => fake.setDoc as ReturnType<typeof vi.fn>;

const FORCE = {
  id: 'forceTplId',
  name: 'Force ISO 7500-1',
  directions: [
    { id: 'T', label: 'Tension', enabledBy: 'TENS' },
    { id: 'C', label: 'Compression', enabledBy: 'COMP' },
  ],
};
/** Other ids, in the other order: nothing may be hard-coded. */
const ODD_IDS = {
  id: 'otherTplId',
  name: 'Other',
  directions: [
    { id: 'CMP9', label: 'Compression', enabledBy: 'A' },
    { id: 'TEN7', label: 'Tension', enabledBy: 'B' },
  ],
};

const texts = (els: PdfElement[]) => els.filter((e) => e.type === 'text');
const byId = (t: PdfTemplate) => new Map(t.pages!.flatMap((p) => p.elements).map((e) => [e.id, e]));

// ── 1. The pages and elements ───────────────────────────────────────────────

describe('1. buildDirectionTestPdfTemplate', () => {
  it.each([
    ['T / C', FORCE, 'T', 'C'],
    ['other ids, other order', ODD_IDS, 'TEN7', 'CMP9'],
  ] as const)('%s: three pages in order, each element and rule where described', (_name, rt, tension, compression) => {
    const t = buildDirectionTestPdfTemplate(rt);
    expect(t.name).toBe(TEST_TEMPLATE_NAME);
    expect(t.scope).toBe('calibrationRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('portrait');
    expect(t.pages).toHaveLength(3);
    const [p1, p2, p3] = t.pages!;
    expect(t.pages!.map((p) => p.pageNumber)).toEqual([1, 2, 3]);

    // Page 1: FRONT and a counter, no rule.
    expect(p1.directionRule).toBeUndefined();
    expect(p1.elements.map((e) => [e.type, e.staticText ?? e.dataSource?.key])).toEqual([
      ['text', 'FRONT'],
      ['text', 'page.counter'],
    ]);

    // Page 2: Tension performed; table for Tension; End of Certificate unless Compression; counter.
    expect(p2.directionRule).toEqual({ directionId: tension, when: 'performed' });
    expect(p2.elements.map((e) => e.type)).toEqual(['record-table', 'text', 'text']);
    expect(p2.elements[0]).toMatchObject({ recorderTemplateId: rt.id, directionId: tension });
    expect(p2.elements[1]).toMatchObject({ staticText: '- End of Certificate -', directionRule: { directionId: compression, when: 'notPerformed' } });
    expect(p2.elements[2].dataSource).toEqual({ type: 'text', key: 'page.counter' });

    // Page 3: Compression performed; table for Compression; End of Certificate with no rule; counter.
    expect(p3.directionRule).toEqual({ directionId: compression, when: 'performed' });
    expect(p3.elements.map((e) => e.type)).toEqual(['record-table', 'text', 'text']);
    expect(p3.elements[0]).toMatchObject({ recorderTemplateId: rt.id, directionId: compression });
    expect(p3.elements[1].staticText).toBe('- End of Certificate -');
    expect(p3.elements[1].directionRule).toBeUndefined();
    expect(p3.elements[2].dataSource).toEqual({ type: 'text', key: 'page.counter' });

    // No rule on any other element.
    for (const el of [...p1.elements, p2.elements[0], p2.elements[2], ...p3.elements]) {
      expect(el.directionRule).toBeUndefined();
    }
  });

  it('record tables carry what the builder writes: the factory defaults, the template and direction, sections/columns undefined (= every column)', () => {
    const table = buildDirectionTestPdfTemplate(FORCE).pages![1].elements[0];
    expect(table).toMatchObject({
      type: 'record-table',
      paginationMode: 'dynamic',
      repeatOnOverflowPages: true,
      showSectionHeaders: true,
      recorderTemplateId: 'forceTplId',
      directionId: 'T',
    });
    expect(table.sections).toBeUndefined();
    expect(table.columns).toBeUndefined();
    expect(table.height).toBeGreaterThan(0);
  });

  it('element ids and page ids are unique', () => {
    const t = buildDirectionTestPdfTemplate(FORCE);
    const ids = t.pages!.flatMap((p) => p.elements.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(t.pages!.map((p) => p.id)).size).toBe(3);
  });

  it('top-level elements are page 1\'s, as the builder saves them', () => {
    const t = buildDirectionTestPdfTemplate(FORCE);
    expect(t.elements).toEqual(t.pages![0].elements);
  });
});

// ── 2. Read back through the app's own service ─────────────────────────────

describe('2. the document reads back through pdfTemplateService', () => {
  beforeEach(() => {
    store().clear();
    setDocSpy().mockClear();
  });

  it('createTemplate → getTemplate keeps every directionRule, directionId and recorderTemplateId', async () => {
    const built = buildDirectionTestPdfTemplate(ODD_IDS);
    const id = await pdfTemplateService.createTemplate(built);
    const read = (await pdfTemplateService.getTemplate(id))!;

    expect(read.name).toBe(TEST_TEMPLATE_NAME);
    expect(read.scope).toBe('calibrationRecords');
    expect(read.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      { directionId: 'TEN7', when: 'performed' },
      { directionId: 'CMP9', when: 'performed' },
    ]);
    const els = byId(read);
    const builtEls = byId(built);
    expect([...els.keys()]).toEqual([...builtEls.keys()]);
    for (const [elId, el] of builtEls) {
      expect(els.get(elId)!.directionRule).toEqual(el.directionRule);
      expect(els.get(elId)!.directionId).toEqual(el.directionId);
      expect(els.get(elId)!.recorderTemplateId).toEqual(el.recorderTemplateId);
    }
    expect(els.get(built.pages![1].elements[1].id)!.directionRule).toEqual({ directionId: 'CMP9', when: 'notPerformed' });
  });

  it('the script\'s document equals createTemplate\'s, key for key; createdAt/updatedAt are admin Timestamps', async () => {
    const built = buildDirectionTestPdfTemplate(FORCE);
    await pdfTemplateService.createTemplate(built);
    expect(setDocSpy()).toHaveBeenCalledTimes(1);
    const service = setDocSpy().mock.calls[0][1] as Record<string, any>;

    const script = buildPdfTemplateDocument(built);
    expect(Object.keys(script).sort()).toEqual(Object.keys(service).sort());
    const { createdAt: sc, updatedAt: su, ...scriptRest } = script;
    const { createdAt: _vc, updatedAt: _vu, ...serviceRest } = service;
    expect(scriptRest).toStrictEqual(serviceRest);
    expect(sc).toBeInstanceOf(AdminTimestamp);
    expect(su).toBeInstanceOf(AdminTimestamp);
  });
});

// ── 3. Wrong directions ────────────────────────────────────────────────────

describe('3. wrong directions throw', () => {
  const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
  it.each([
    ['none', undefined],
    ['one', [dir('T', 'Tension')]],
    ['three', [dir('T', 'Tension'), dir('C', 'Compression'), dir('X', 'Extra')]],
    ['labels not Tension/Compression', [dir('T', 'Tension'), dir('S', 'Shear')]],
    ['Tension twice', [dir('T', 'Tension'), dir('T2', 'Tension')]],
  ])('%s', (_name, directions) => {
    expect(() => buildDirectionTestPdfTemplate({ id: 'x', name: 'X', directions } as any))
      .toThrow(/exactly two directions, labelled "Tension" and "Compression"/);
  });
});

// ── 4. Rendered for a Tension-only record ──────────────────────────────────

describe('4. renderTemplateWithContext, Tension-only record', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
    hoisted.state.page = 0;
    hoisted.state.texts = [];
  });
  afterEach(() => vi.unstubAllGlobals());

  it('2 pages, "Page 2 of 2", the Tension rows and End of Certificate on page 2', async () => {
    const recorderTemplate = {
      ...ODD_IDS,
      sections: [{ id: 'M', label: 'Measurement', order: 0, columns: [{ id: 'PT', label: 'Cal. point', order: 0, type: 'number' }] }],
      summaryFields: [],
    } as unknown as RecorderTemplate;
    const record = {
      id: 'rec',
      status: 'draft',
      rows: [],
      summary: {},
      directions: { TEN7: { rows: [{ M_PT: 111 }, { M_PT: 222 }], summary: {}, conversionSnapshots: {} } },
      conversionSnapshots: {},
      columnUnits: {},
    } as unknown as CalibrationRecord;
    const context = { record, recordTemplate: recorderTemplate, conversionRules: [], footer: { text: '', page_number: 1, total_pages: 1 } };

    const result = await pdfTemplateRenderer.renderTemplateWithContext(buildDirectionTestPdfTemplate(ODD_IDS), context as any);

    expect((result.pdf.addPage as any).mock.calls.length + 1).toBe(2);
    const onPage = (n: number) => hoisted.state.texts.filter((t) => t.page === n).map((t) => t.s);
    expect(onPage(0)).toEqual(['FRONT', 'Page 1 of 2']);
    expect(onPage(1)).toEqual(['Measurement', 'Cal. point', '111', '222', '- End of Certificate -', 'Page 2 of 2']);
  });
});

// ── 5. The run ─────────────────────────────────────────────────────────────

describe('5. createDirectionTestPdfTemplate (the run)', () => {
  let writes: Array<{ collection: string; id: string; data: Record<string, any> }> = [];

  function adminDb(): ScriptDb {
    return {
      collection: (name) => ({
        where: (field, op, value) => ({
          get: async () => fake.getDocs(fake.query(fake.collection(fake.db, name), fake.where(field, op, value))),
        }),
        doc: () => {
          const ref = fake.doc(fake.collection(fake.db, name));
          return {
            id: ref.id,
            set: async (data: Record<string, any>) => {
              writes.push({ collection: name, id: ref.id, data });
              store().set(ref.path, { data, version: 0 });
            },
          };
        },
      }),
    };
  }
  const seed = (path: string, data: Record<string, any>) => store().set(path, { data, version: 0 });
  const snapshot = () => JSON.stringify([...store().entries()].sort(([a], [b]) => a.localeCompare(b)));

  beforeEach(() => {
    store().clear();
    writes = [];
    seed('recorderTemplates/forceTplId', { name: FORCE.name, status: 'active', version: 2, directions: FORCE.directions });
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Calibration certificate', scope: 'calibrationRecords' });
  });

  it('report only by default: the ids and labels, the counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    expect(outcome.kind).toBe('report');
    expect(outcome.lines).toEqual(expect.arrayContaining([
      'Recorder template: Force ISO 7500-1 (id forceTplId)',
      'Tension:           id T',
      'Compression:       id C',
      'Pages:             3',
      'Elements:          8',
      'Report only - nothing written. Add --apply to write.',
    ]));
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id', async () => {
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe(TEST_TEMPLATE_NAME);
    expect(writes[0].data.pages[1].directionRule).toEqual({ directionId: 'T', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Calibration certificate', scope: 'calibrationRecords' });
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    const again = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain(`already exists`);
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Force', /0 match/],
    ['two recorder templates have the name', FORCE.name, /2 match/],
    ['the recorder template has one direction', 'UTM', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/forceCopy', { name: FORCE.name, status: 'draft', version: 0, directions: FORCE.directions });
    const before = snapshot();
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/forceCopy', { name: FORCE.name, status: 'draft', version: 0, directions: FORCE.directions });
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain('forceTplId');
    expect(text).toContain('forceCopy');
  });

  it('parses the documented command line; --apply is off unless given', () => {
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1', apply: false });
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1', '--apply'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1', apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
  });
});
```
