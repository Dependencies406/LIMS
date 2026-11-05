# Phase 67C — Result: built with Option A (after a stop at Task 2)

Date: 2026-10-30. Folder: `C:\Users\seela\Desktop\LIMS-New`. Uncommitted, as instructed.

The session first stopped at Task 2 (§3): a `kind` key on every line would break existing whole-object tests.
The owner ruled **Option A** (2026-10-30): carry the kind beside the line. §5 onward is the build.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status --short`: the dirty tree from Phases 61A–67B, as expected (38 modified, the rest untracked; nothing staged).
- node processes: four, all the PDF viewer MCP server
  (`C:\Program Files\nodejs\node.exe ... npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` and
  `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio`).
  **No dev server is running**, and nothing runs from `LIMS-New-Backup`.

## 2. Gate (Task 1)

**a. Baseline:** `npx vitest run --reporter=default --testTimeout=30000` → **259 files / 4613 tests, all passed**
(267.7 s). Matches the 67B close.

**b. Anchors — every one confirmed by content:**

| Fact | Found |
|---|---|
| `certificateStandards.ts` 7231 bytes, 180 lines, LF (0 CR) | yes |
| `CertificateStandardLine` :21-30, no kind | yes |
| `toRecordStandardSnapshot` :80-85 | yes |
| `instrumentLine` :128-140, Capacity as range :134 | yes |
| `deviceLine` :142-158 | yes |
| `certificateStandardsList` :164-180, thermometer :168, devices :170-178 | yes |
| `renderStandardsTable.ts` 20351 bytes, 537 lines, LF (0 CR) | yes |
| `STANDARDS_TABLE_LINE_COUNT` :54; refusals :81, :128, :213 | yes |
| `standardsTableCells` :75-96, `standardsTableManufacturerCells` :122-144, `dataRecordStandardsTableCells` :206-247 | yes |
| thermometer by position :221; device equation lookup :225-237; used-line count :500 | yes |
| `types/index.ts` `RecordStandardSnapshot` :884-886; `recordStandardSnapshots` :1467 | yes |
| commit freeze `calibrationRecordService.ts:889-901`; draft preview :1857 | yes |

Also checked: commit writes `recordStandardSnapshots` only when the template declares record standards
(`calibrationRecordService.ts:889-891` leaves it `null`, `:1755` spreads it only when set), and the read path
(`:1144-1157`) converts its dates. So Force and Displacement records carry no `recordStandardSnapshots` at all.

**c. Other printing paths — none.** Non-test hits in `src/`:

| Hit | Prints standards? |
|---|---|
| `certificateStandardsList` / the three cell builders — only `renderStandardsTable.ts:80, :127, :212, :379, :497-498, :500` | yes (the path this phase changes) |
| `ElementPropertiesPanel.tsx:2901`, `pdf-template-builder/types.ts:566` | comments only |
| `PdfTemplateBuilderCanvas.tsx:11-17, :104-107` | headers/percents placeholder only, no record data |
| `pdfTemplateRenderer.ts:705-706` | calls `renderStandardsTable` (same path) |
| `pdfTemplateRenderer.ts:1368` + `recordStandardLabel.ts:28-37` | record-table cell names from `standardSnapshots`, not a standards list |
| `RecordEntryPage.tsx:557-590, :1296-1297` | screen only (grid labels, thermometer line on the page) |
| `RecordingGrid.tsx:260`, `recordingGridDocument.ts:531`, `recordCalculationTrace.ts:1350` | comments / screen |
| `calibrationRecordService.ts` (many) | commit / read / write of snapshots, not printing |

## 3. Why the session stopped

Task 2.1 says: *"If adding a key breaks an existing test that compares whole line objects (toEqual on the list),
STOP and report instead of adding it — then propose another way to carry the kind."*

`src/services/__tests__/phase49hCertificateStandards.test.ts` compares whole line objects with `toEqual`, with no
`kind` in the expected objects:

- `:162` — the thermometer + device list,
- `:187` — a single thermometer line,
- `:474` — the list from a committed record.

`toEqual` ignores only keys whose value is `undefined`; a `kind: 'environment'` / `'device'` set on every line would
make all three fail. (Other tests read single fields, or `phase61bStandardsManufacturer.test.ts:111` compares two
results of the same function, which would still pass.) So the `kind` key was **not added**, and nothing else was
built, because Task 2.2 depends on how the kind is carried.

**The error in the prompt:** Task 2.1 asks for `kind` "on every line" of `CertificateStandardLine`, which is
incompatible with the existing whole-object assertions above.

## 4. Proposals (owner to choose)

- **A (recommended) — the kind beside the line, not inside it.** Add an exported
  `certificateStandardsEntries(record): Array<{ kind: 'environment' | 'recordStandard' | 'device'; line: CertificateStandardLine }>`
  in `certificateStandards.ts`, holding the new order (thermometer → record standards by id → devices).
  `certificateStandardsList` becomes `entries.map((e) => e.line)`, so every line object stays exactly what it is
  today. `dataRecordStandardsTableCells` uses the entries and decides "n/a"/"None" by `kind`. Same two files,
  no existing test touched.
- **B — infer the kind in the data-record builder** by matching `line.equipmentId` against
  `environmentInstrument.equipmentId` and the `recordStandardSnapshots` equipment ids. No new export, but it is
  identity by id rather than by what the line is: if one piece of equipment were ever both a record standard and a
  row device, its device line would wrongly print "n/a". Not recommended.
- **C — add `kind` and update the three `toEqual` assertions** in `phase49hCertificateStandards.test.ts`. Breaks
  the "no existing test edited" rule; only with an explicit owner ruling.

Owner ruling: **A**.

## 5. What changed (Option A)

- `src/services/certificateStandards.ts` (LF kept, 180 → 212 lines)
  - New `CertificateStandardKind` (`'environment' | 'recordStandard' | 'device'`) and `CertificateStandardEntry`
    (`{ kind, line }`): the kind sits beside the line, so `CertificateStandardLine` is unchanged (no new key).
  - New `certificateStandardsEntries(record)`: thermometer → each `recordStandardSnapshots` entry by its key
    ascending, built by the existing `instrumentLine` (Capacity as Calibrated Range, "-" for blanks, manufacturer only
    when frozen; `constants` is not copied) → devices exactly as before.
  - `certificateStandardsList` now returns `certificateStandardsEntries(record).map((e) => e.line)`. Its parameter
    Picks `recordStandardSnapshots` too (optional in `CalibrationRecord`, so every caller still compiles). Absent or
    `{}` adds nothing, so the list is exactly today's.
- `src/services/pdf-renderers/renderStandardsTable.ts` (LF kept, 537 → 540 lines)
  - The three cell builders' Pick types widened with `recordStandardSnapshots` (optional).
  - `dataRecordStandardsTableCells` iterates `certificateStandardsEntries` and decides "n/a"/"None" by
    `kind !== 'device'` instead of `index === 0 && environmentInstrument`. A device line keeps today's
    equation/unit code unchanged. Its doc comment names the new order.
  - Nothing else changed: headers, percents, the 6-line limit and its message, drawing, fonts, wrapping, and the
    used-line count at `renderStandardsTable` (it already calls `certificateStandardsList` with the whole record).

## 6. New tests

`src/services/__tests__/phase67cRecordStandardsTables.test.ts` — **26 tests**, all passing:

| Group | Proves |
|---|---|
| a (3) | thermometer → stopwatch (SW, CAL-ELC-001, S/N 2O0140, SEIKO) → two DMN devices, every field; Calibrated Range = Capacity; no `kind`/`constants`/`capacity` key on the line; kinds `environment, recordStandard, device, device`; entries' lines = the list |
| b (3) | exact cell arrays from `standardsTableCells`, `standardsTableManufacturerCells`, `dataRecordStandardsTableCells`; stopwatch data-record cells `n/a` / `None` and `Digital Stopwatch / S/N 2O0140 / 10 h` |
| c (4) | no thermometer: the stopwatch is line 1, still `n/a`/`None`, the DMN keeps its equation; **a record standard that shares a device's equipment id is still `n/a` while the device line keeps its equation** (the only case where the old position/id rule and the kind rule differ); a device as line 1 keeps its equation |
| d (2) | a bare stopwatch snapshot: `-` exactly where the thermometer prints `-`, no manufacturer/dueDate keys; manufacturer cell `-` |
| e (1) | record standards `SW` and `AB`: AB before SW, in the list and the data record |
| f (2) | thermometer + stopwatch + 5 devices refused with `tooManyStandardsMessage(7)` by all three builders and all three layouts of `renderStandardsTable`; + 4 devices: header + 6 rows drawn in every layout |
| g (11) | Force record = the phase54c1 data-record golden; Displacement exact certificate and data-record cells; kinds without record standards; Force and Displacement with `recordStandardSnapshots: {}` give deep-equal list and cells to the field absent, and `renderStandardsTable` makes the same jsPDF call list for the certificate, manufacturer and data-record layouts |

No existing test was edited. The phase49h whole-object assertions (`:162`, `:187`, `:474`) pass unchanged.

## 7. Test counts and tsc

- Before: **259 files / 4613 tests**, green.
- After: **260 files / 4639 tests**, green (4613 + 26). Run: `npx vitest run --reporter=default --testTimeout=30000`.
  No flake seen.
- `npx tsc --noEmit -p .`: **clean** (exit 0). Note: tsconfig.json excludes test files, so tsc does not type-check
  the new test file; vitest ran it.

## 8. git status --short — lines this phase added

Before (start of session): the two edited files were already ` M` from earlier phases, and
`?? docs/PHASE_67C_PROMPT_STANDARDS_TABLES.md` was already there. After, new lines:

    ?? docs/PHASE_67C_RESULT.md
    ?? src/services/__tests__/phase67cRecordStandardsTables.test.ts

(` M src/services/certificateStandards.ts` and ` M src/services/pdf-renderers/renderStandardsTable.ts` stay ` M`,
now with this phase's edits too.)

## 9. Facts in the prompt found wrong

Only one: Task 2.1's `kind` key "on every line" conflicts with the whole-object `toEqual` assertions in
`phase49hCertificateStandards.test.ts:162, :187, :474` (§3). Resolved by owner ruling A. Every other stated fact
(§2b) was correct.

## 10. Owner browser check

1. Generate the **certificate PDF** and the **data record PDF** of an existing committed **Force** record and of
   **SCS-CAL-26040**. The standards table must look exactly as before: same lines, same order, same text.
2. The stopwatch line itself appears in a real PDF only once the speed template exists (67E/67G). Before then, fill in
   **CAL-ELC-001**'s **Capacity** in Equipment Control, or its Calibrated Range will print "-".
