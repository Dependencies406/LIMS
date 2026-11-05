# Phase 68 — Customer instrument register: RESULT (2026-11-03)

Built as specified, with no STOP. Nothing was deployed, nothing was written to Firestore, nothing was committed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch --show-current` → `feature/trace-ui`
- `git worktree list` → `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` (one worktree only)
- `Get-CimInstance Win32_Process -Filter "Name='node.exe'"` → 8 node processes, all
  `@modelcontextprotocol/server-pdf --stdio` (the PDF viewer, under `C:\Users\seela\AppData\Local\npm-cache\_npx\...`).
  **No dev server is running**, and nothing runs from `LIMS-New-Backup`.
- `git status --short` before: 144 lines (saved to scratch `status_before.txt`).

## 2. Task 1 — gate (real lines)
| Prompt fact | Found | Match |
|---|---|---|
| CustomerDetailPage.tsx 10,895 bytes | 10,895 | yes |
| `STATUS_BADGE_CLASS` :18, `TH` :26 | :18-24, :26 | yes |
| `rows = useMemo(` :112 | :112-119. The expression is `buildEquipmentRows(...).filter(customerCode).sort(newest first)`; the prompt quotes only the filter | yes (by content) |
| table ternary :214, `{showEditModal && (` :261 | :214-259, :261 | yes |
| "Edit customer" not permission-gated | :161-163, no gate (only the portal buttons use `canEditCustomer`, :184) | yes |
| customerEquipmentHistory.ts 10,159 bytes | 10,159 | yes |
| `CustomerEquipmentRow` :20, no asset tag / location | :20-44 | yes |
| `buildEquipmentRows` :140, serial key | :140; :163 `str(item.serialNumber).trim().toUpperCase()` | **yes: `trim().toUpperCase()`** |
| owner key / group key | :166 `customerCode \|\| NAME:<name upper>`; :171-174 owner + serial + item-name type key | yes |
| `summarize` :244, `summarizeByCustomer` :260 | :244, :260 (skips empty code :263, sort :275-280) | yes |
| other callers | customerPortalService.ts:103, CustomerFollowUpPage.tsx:57 (and CustomersPage.tsx:26) | yes |
| `Equipment` types/index.ts:103-133 | :103-133, `assetTag?` :110, `machineLocation` :114 | yes |
| CustomersPage.tsx:26-38, `summarizeByCustomer` :30 | :26-38, :30 | yes |
| CustomerCalibrationDashboard.tsx:18 `summarize(rows)` | :18 | yes |
| App.tsx routes :112-114 | :112-114 | yes |
| firestore.rules `match /customers` :53, delete :102, close :103 | :53, :102, :103 | yes |
| firebase.ts export block :67-90 | **:67-98** (`export { ... };`). `auth` and `db` are exported separately at :53/:54 | names all present; line range wrong |

Whole-row comparisons: `customerEquipmentHistory.test.ts` (`toEqual` at :104, 109, 118, 217, 321, 380, 381, 388, 405, 411) and
`customerPortalService.test.ts` (:226 customer, :228 keys) compare `[]`, summaries or keys only. **The planner missed one file:**
`src/utils/__tests__/portalForm.test.ts:61` builds a full `CustomerEquipmentRow` literal (`function row()`). That file's
`toEqual`s compare `equipmentFromPortalRow(...)` output, not rows, so it still passes (19/19). Its literal no longer has the two
new fields. That is only a type gap: tests are excluded from tsc (`tsconfig.json` `exclude`) and vitest does not type-check. Not edited (rule).

Firebase names used: `auth` (:53), `db` (:54), `collection`, `doc`, `query`, `where`, `addDoc`, `updateDoc`, `getDocs`,
`onSnapshot`, `serverTimestamp` (all in :67-98).

## 3. Test first, then green
- `src/services/__tests__/phase68CustomerInstruments.test.ts` written first. Run alone → **FAIL**:
  `Error: Cannot find module '../customerInstrumentList'`, Test Files 1 failed, no tests (scratch `test68_first.txt`).
- After Task 2 → **11/11 pass**. Tests 1-10 are the 10 required cases. The 11th checks that rows carry `assetTag` / `machineLocation`.
  With the 3 neighbouring files (customerEquipmentHistory, customerPortalService, portalForm): 4 files / 69 tests pass.

## 4. Suite, tsc, build (run one after another; full output kept in scratch)
| Run | Files | Tests | Failing | Exit |
|---|---|---|---|---|
| Baseline `npx.cmd vitest run --testTimeout=30000` | 264 passed | 4784 passed | none | 1 |
| After | **265 passed** | **4795 passed** (+11) | none | 1 |
| `npx.cmd tsc --noEmit -p tsconfig.json` | | | | **0** (no output) |
| `npm.cmd run build` | 1037 modules | | | **0** |

Both vitest exit-1s come from the known worker RPC timeout only: "Errors 1 error — `Error: [vitest-worker]: Timeout calling
"onTaskUpdate"`". No test failed in either run.

## 5. Files changed (post-edit lines)
| File | Change |
|---|---|
| `src/services/customerEquipmentHistory.ts` | additions only: row fields `assetTag`, `machineLocation` :37-39; `serialKeyOf` :137-141; serial-key line now `serialKeyOf(...)` :171; row fill :201-202; `machinesOf` / `summarizeMachines` / `summarizeMachinesByCustomer` :292-361. Grouping, statuses, `summarize`, `summarizeByCustomer` untouched |
| `src/services/customerInstrumentList.ts` (new, 188 lines) | `InstrumentFields`, `CustomerInstrument`, `INSTRUMENT_FIELDS` (10 labels of R2), `REQUIRED_INSTRUMENT_FIELDS`, `dossierKeyOf`, `missingRequiredFields`, `buildInstrumentList` |
| `src/services/customerInstrumentService.ts` (new, 131 lines) | `subscribeToCustomerInstruments`, `findInstrumentByDossierKey(key, exceptId = null)`, `saveCustomerInstrument(input, existingId)` |
| `src/services/__tests__/phase68CustomerInstruments.test.ts` (new, 280 lines) | 11 tests |
| `src/components/customers/EquipmentStatusBadge.tsx` (new, 17 lines) | classes and labels as the old CustomerDetailPage.tsx:18-24 + `STATUS_LABELS` |
| `src/pages/CustomerDetailPage.tsx` | imports :2-12 (badge constant removed); `navigate` :20; instruments state :23-24; subscription + `buildInstrumentList` :114-130; loading also waits for instruments :132; instruments table + "Equipment without Serial No." + empty message :225-327 (was :214-259). Header card, portal card and modal unchanged |
| `src/pages/CustomerInstrumentPage.tsx` (new, 297 lines) | back link, not-found, data card + Incomplete badge + Edit form, Calibration status, History |
| `src/pages/CustomersPage.tsx` | :18 import and :30 `summarizeMachinesByCustomer` only |
| `src/components/customers/CustomerCalibrationDashboard.tsx` | :4 import and :18 `summarizeMachines` only |
| `src/App.tsx` | import :14, route :116 |
| `firestore.rules` | new block :105-117 directly after the customers block (blank line :104). No other rule changed. **Not deployed** |
| `docs/PHASE_68_RESULT.md`, `docs/PHASE_68_STATUS.md` (new) | this report, series status |

`git status --short` after: 155 lines before these two docs. The diff against "before" is exactly the 6 `M` and 5 `??` lines of the
files above (157 lines once the two docs exist). No other file changed. All edited files keep LF line endings (0 CR bytes, checked).

## 6. Prompt facts found wrong / decisions to note
1. firebase.ts export block is :67-98, not :67-90; `auth` is outside it (:53).
2. The "no test compares whole rows" check missed `portalForm.test.ts:61`, which builds a full row literal (see §2). No effect on results.
3. "Done when" item 2 says "You deploy the rules". The constraints say **do NOT deploy**, so I did not. That step is the owner's.
4. **Name of an unsaved instrument = the newest calibration's job item name** (as designed: `name ← equipmentName`). Job items have no
   machine-name field: `name` is the calibration type. So an unsaved UTM is listed as e.g. "Crosshead Speed" or "Force" until
   someone types its real name. Every such row also shows "Incomplete" (Dossier No. is never in the jobs).
5. `findInstrumentByDossierKey` takes an optional second argument `exceptId`. Without it, a duplicate key held by this instrument
   AND another one could return this instrument and hide the clash. The prompt's one-argument call still works.
6. The portal's Cloud Function decides which item fields it sends. If it does not send `assetTag` / `machineLocation`, portal rows
   carry `''` for them. The portal never shows those fields; portal code untouched.
7. Before the rules are deployed, the instrument subscription is refused (permission denied). The pages handle that: the list
   still shows every instrument from job rows, and Save shows "Could not save the instrument". **Deploy the rules before (or with)
   hosting.**

## 7. Not verified (no signed-in session, no dev server, rules not deployed)
Browser checks ("Done when" 3-7): one row for a Force + Crosshead UTM, Incomplete badge, Calibration status dates equal to the
old page, History Job links, the Dossier No. refusals, saving, and the Customers list counting the UTM once. The pure logic behind
each one is covered by tests 1-10. The rendered pages and the Firestore writes are not covered.
