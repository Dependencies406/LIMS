# Phase 83A — RESULT: key monitor for the Record grid (diagnosis only)

Date: 2026-11-16 · Branch: `feature/trace-ui` · Folder: `C:\Users\seela\Desktop\LIMS-New` · Nothing committed, deployed or pushed.

## Summary
- Built: the temporary monitor `GridKeyMonitor.tsx`, a three-part edit to `RecordingGrid.tsx`, and a new test file with 6 tests.
- The monitor shows only when the URL has `keylog=1`. Without it, the grid renders exactly as before.
- Tests after: **298 files / 5301 tests / 0 failed, exit 0**. tsc exit 0. Build exit 0.
- **Owner ruling during the phase (2026-11-16):** the focus column has a separate `treb-grid` label. See "Facts in the prompt found wrong" #1.
- Enter/Tab is not fixed here. That is Phase 83B.

## Pre-work (CLAUDE.md RULE 3/4/8)
`git branch` → `* feature/trace-ui` (others: `claude/phase-75-email-code-login-5aad3b` (+, checked out in a worktree), `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`, `feature/data-recorder`, `master`, `recovery-before-20251128-113145`, `recovery/20251128-115142`).

`git worktree list`:
```
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
```
The Phase 75 worktree is the known leftover. Per the owner's earlier ruling it was left alone and not touched.

node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
| PID | Command line |
|---|---|
| 34800 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev` |
| 31140 | `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (listening on `[::1]:5173`) |
| 27808, 24840, 26196 | `npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` (Claude's PDF tool, not the app) |
| 28944, 34628, 24024 | `...\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio` (same) |

- Dev server folder: `GET http://localhost:5173/src/utils/flashMessage.ts` → 200. That file is untracked and exists only in this folder, so vite is serving `C:\Users\seela\Desktop\LIMS-New`.
- `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists, but no node process runs from it.

## Task 1a — baseline
| Run | Files | Tests | Failed | Exit |
|---|---|---|---|---|
| Run 1 | — | — | — | stopped by me (see note) |
| Run 2 (the baseline) | 297 (1 failed, 296 passed) | 5295 (1 failed, 5294 passed) | 1 | 1 |
| That one file alone (`npx vitest run src/services/__tests__/phase80dPlatformValidationField.test.tsx`) | 1 | 19 passed | 0 | 0 |

- **Note on Run 1:** I edited `RecordingGrid.tsx` while Run 1 was still going, so Run 1 could have loaded the new code. I stopped it, put `RecordingGrid.tsx` back to its original text (SHA-256 `C4E3D2E1…AED1B`), ran Run 2, and then put the edit back. `GridKeyMonitor.tsx` was on disk during Run 2, but nothing imported it, and it is not a test file.
- **The Run 2 failure:** `phase80dPlatformValidationField.test.tsx` › "Task 2d … Fill in: the hint word for word …", at line 589 (`expected false to be true`). That file took 47.5 s inside the full suite.
  - It passed alone (19/19, 28 s), and it passed in the full "after" run.
  - So it is a timing-sensitive failure under full-suite load. It is not the `onTaskUpdate` message the prompt describes, and no `onTaskUpdate` message appeared.
  - The cause is not proven. Phase 83A does not touch that page.
- `vite.config.ts` was not changed.

## Task 1b — facts confirmed (quoted)
- `node_modules/@trebco/treb/package.json` version: **38.6.2**.
- `treb-grid/src/editors/overlay_editor.ts:132`: `this.edit_node = this.container_node.querySelector('.treb-overlay-editor') as HTMLElement & ElementContentEditable;`
  - `:139`: `this.edit_node.inputMode = 'none';`
- `RecordingGrid.tsx:872` (before the edit): `const sheetRef = useRef<EmbeddedSpreadsheet | null>(null);`
  - `:1012`: `sheetRef.current = sheet;` (set right after `CreateSpreadsheet`)
  - `:1170`: `sheetRef.current = null;` (in cleanup)
- **Is the editor node inside the container passed to CreateSpreadsheet? Yes.**
  - `treb-embed/src/custom-element/treb-global.ts:60-61`: `const container = options.container; const instance = new SpreadsheetConstructor<USER_DATA_TYPE>(container);`
  - `spreadsheet-constructor.ts:121`: `this.root = root;`
  - `:312`: `this.root.innerHTML = html;` (html = `treb-embed/markup/layout.html`). There is no shadow root.
  - `layout.html:76-87`: `.treb-spreadsheet-body` > `<div class="treb-grid" tabindex="-1">` > `.treb-overlay-container` > `.treb-overlay-inset` > `<div class="treb-overlay-editor" contenteditable tabindex="-1" …>`.
  - Full chain: RecordingGrid div > `.treb-main` > `.treb-layout-spreadsheet` > `.treb-view` > `.treb-spreadsheet-body` > `.treb-grid` > … > `.treb-overlay-editor`.
- Other Context facts checked and found correct:
  - `ua.ts`: is_ipad at `:40`, is_android at `:46`, is_mobile at `:49`.
  - `grid.ts`: Focus() at `:1880-1885`, the commented container listener at `:7335`, the editor listener at `:7336`, `OverlayKeyDown` at `:5110`, the `'commit'` handling at `:5120-5160`, Tab at `:5363`, Enter at `:5369`.
  - `overlay_editor.ts:425`, and `:452-454` (Enter/Tab → `'commit'`).
  - `RecordingGrid.tsx`: `:869`, `:871`, `:972`, `:990`, `:1000`, `:1100`, `:1161`, `:1616`, and `setEditorInputMode` in `:675-709`.
  - No `keylog` anywhere in `src/` (grep, before the change).
  - Phase 82's last counts 297 / 5295.
- Note on "the only key listener … → OverlayKeyDown": `grid.ts` also calls `OverlayKeyDown` from the external-editor callback (`:2134`) and the formula-bar editor (`:3294`). An annotation node also has its own keydown listener (`:965`). With `formula_bar: false` and no external editor, the editor node's listener at `:7336` is the only one that applies to this grid.

## Facts in the prompt found wrong
1. **The focus label "grid if it is the container".** On a device TREB counts as mobile, `Focus()` runs `this.container?.focus()` (`grid.ts:1881`). That `this.container` is TREB's own inner `.treb-grid` div:
   - `grid.ts:1592-1593`: `const higher_level_container = view_node.querySelector('.treb-spreadsheet-body')` … `const container = higher_level_container.querySelector('div')`
   - `grid.ts:1663`: `this.container = container;`

   It is **not** the RecordingGrid div that is passed to CreateSpreadsheet. Built as written, the box would show `DIV` on phones and never "grid". I stopped and asked.

   **Owner ruling (2026-11-16): add a separate label.** The focus column now shows:
   | Focus label | Focused element |
   |---|---|
   | `editor` | `.treb-overlay-editor` |
   | `treb-grid` | TREB's inner `.treb-grid` |
   | `container` | the RecordingGrid div |
   | the element's tagName | anything else |
2. **"Done when" step 1 cites `App.tsx:115`** for the Record route. The route is at **`App.tsx:114`** (`<Route path="jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />`). This is only a line number; it changes nothing. No code builds a `/record?` link (grep), so the address has no `?` yet, as the prompt says.

## What was built
**`src/modules/recorder/components/GridKeyMonitor.tsx`** (new)
- Listeners on `document`, capture phase: keydown, keyup, beforeinput, input, compositionstart, compositionend, focusin.
- It never calls preventDefault or stopPropagation. Every listener is removed on unmount.
- Each handler is wrapped in try/catch, so a monitor error cannot break typing.
- Each event adds one line:
  - time in ms since the monitor started · type · key · code · keyCode · isComposing
  - inputType and data, for beforeinput/input only
  - focus (labels as above)
  - cell = `GetSelection(false)`, or `-`
- For a keydown of Enter or Tab, one more line 150 ms later: `after <key>: cell = <selection>`. Pending timers are cleared on unmount.
- The first line is shown once: `UA: … · maxTouchPoints=N · TREB mobile=true|false`. The TREB test is written out in the file: `/iPad|iPhone/` or `/android|samsung/i`. Nothing is imported from TREB.
- The box: inline style, `position: fixed`, top, full width, `max-height: 35vh`, scrolls inside, 10 px monospace, light background, `z-index: 2147483000`, `pointer-events: none`.
- It does not write to the sheet, the record, Firestore or localStorage. No new dependency.
- Two small choices the prompt did not spell out:
  - The device line stays pinned at the top, with the last 20 event lines under it. Otherwise it would scroll away after 20 events.
  - The box scrolls itself to the newest line, because with `pointer-events: none` it cannot be scrolled by hand.

**`RecordingGrid.tsx`** (targeted edit, three places, nothing else changed)
1. `:82`: `useState` was added to the React import. `:84`: `import { GridKeyMonitor } from './GridKeyMonitor';`
2. `:874-877`: `const [showMonitor] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('keylog') === '1');` This is read once, at the first render.
3. `:1620-1627`: `return (<><div ref={containerRef} className={className || 'w-full'} />{showMonitor && (<GridKeyMonitor getContainer={() => containerRef.current} getSheet={() => sheetRef.current} />)}</>);`

Deviation: the prompt asks for the container **element** as a prop. On the first render `containerRef.current` is still null, and the grid never renders again just because the ref is set, so a plain element prop would always be null. The monitor therefore gets `getContainer()` and reads it when each event happens.

**`src/modules/recorder/components/__tests__/phase83aKeyMonitor.test.tsx`** (new, jsdom)
- It has its own minimal fake TREB, copied from `phase58aTabletKeyboard.test.tsx`. The editor is nested inside a `.treb-grid` div, as in TREB.
- Cases:
  - a. No `keylog` → no monitor.
  - a2. `keylog=0` → no monitor.
  - b. `?keylog=1` → monitor present. The device line has the expected format. focusin on the editor gives `focus=editor`. keydown Enter gives a line with `keydown`, `Enter`, `focus=editor` and `cell=A3`. After 150 ms (fake timers) the line `after Enter: cell = A4` is there.
  - b2. Tab with focus on `.treb-grid` gives `focus=treb-grid`. beforeinput gives `inputType=insertText` and `data="1"`.
  - c. `defaultPrevented` stays false, and the editor's own keydown listener still runs once.
  - d. After unmount, all 7 capture listeners are removed with the same function. The pending "after" timer is cleared (timer count 0). A keydown adds no line and throws nothing.
- No existing test was changed.

## Mutation check
`{showMonitor && (` was changed to `{(showMonitor || true) && (`:
- **a and a2 failed** (2 failed, 4 passed, exit 1).
- After restoring the line, the file's SHA-256 matched the saved copy, and the new file ran 6/6 green again.

## Counts and checks
| | Files | Tests | Failed | Exit |
|---|---|---|---|---|
| Before (baseline Run 2) | 297 | 5295 | 1 (80D test, passes alone) | 1 |
| After `npm test` | **298** | **5301** | **0** | **0** |
| `npx tsc --noEmit` | | | | **0** (no output) |
| `npm run build` | | | | **0** (`✓ built in 48.72s`) |

The change is +1 file and +6 tests, which is the new file. The suite, tsc and build were run one after another, not side by side.

## One monitor line, as printed by test b
```
0ms · keydown · key=Enter · code=Enter · keyCode=13 · isComposing=false · focus=editor · cell=A3
after Enter: cell = A4
```
`0ms` appears because fake timers freeze the clock in the test. On a device the time counts up. A beforeinput/input line adds `· inputType=insertText · data="1"` before `focus=`.

## git status
- **Before** (session start): the long listing printed at pre-work. `RecordingGrid.tsx` was already ` M` (Phase 82 and earlier, uncommitted), together with all the Phase 80E/82 files.
- **After** (`git status --short`, 142 lines before this RESULT file was written). Compared with the start listing (checked by reading, not by a script), the only new lines are:
  ```
  ?? src/modules/recorder/components/GridKeyMonitor.tsx
  ?? src/modules/recorder/components/__tests__/phase83aKeyMonitor.test.tsx
  ```
  plus `?? docs/PHASE_83A_RESULT.md` (this file). `RecordingGrid.tsx` is still ` M`. `test-results/vitest-report.json` is gitignored (`.gitignore:66`).

**Files this phase touched:**
- `src/modules/recorder/components/RecordingGrid.tsx` (the edit above)
- `src/modules/recorder/components/GridKeyMonitor.tsx` (new)
- `src/modules/recorder/components/__tests__/phase83aKeyMonitor.test.tsx` (new)
- `docs/PHASE_83A_RESULT.md` (new)

Nothing else was touched, including the Phase 80E files.

## Not done / not verified
- No browser or device check. The owner's "Done when" steps 1-4 (PC, then iPhone, iPad, Android phone and Android tablet, with the on-screen and attached keyboards) are the real test.
- The dev server already running (PID 31140) was started with plain `npm run dev`, not `--host`. For the device test it has to be restarted with `npm.cmd run dev -- --host`, because PowerShell's `npm` drops the `--`.
