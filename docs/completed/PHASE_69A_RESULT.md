# Phase 69A — RESULT

Built 2026-11-04. Not committed. Not verified by the owner on a real draft.

## Pre-work
- Branch: `feature/trace-ui` (expected). Worktrees: one, `C:/Users/seela/Desktop/LIMS-New` at `b0a48b8`.
- Dev server: `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 2364), `npm run dev` parent PID 35904. Nothing runs from `LIMS-New-Backup`.
- `git status --short` before: 179 lines, saved as `status_before.txt` in the scratchpad (outside the repo).
- Key file: the path named in the prompt, `C:\Users\seela\keys\scs-lims-service-account.json`, did not exist. The owner supplied `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`.

## Task 1 — real data (read only, `.get()` calls only; script kept in the scratchpad, not the repo)
Job doc `job-1793686447355`, `jobId` field `SCS-CAL-26048` (the doc id is NOT the printed job number). Two items, two records, both `draft`, both template `QEib8ZCJMfvIcreCVYNJ`.

| Item id | name | serialNumber | assetTag | accessories |
|---|---|---|---|---|
| 1793686447364_lksol | Universal Testing Machine | 738236 | `-` | Loadcell 10kN.Type Xforce K. SN:789524 |
| 1793689952974_m0q9p | Universal Testing Machine | 738236 | `-` | Loadcell 500 N. Type XforceP. SN:788109 |

Record `1AhPH4DUTd2zI6Jtac9n` (item 1793686447364_lksol, capturedAt 2026-11-03T06:18:39Z):

| field | Job item now | record snapshot |
|---|---|---|
| name | Universal Testing Machine | Universal Testing Machine |
| serialNumber | 738236 | `''` |
| assetTag | `-` | `''` |
| accessories | Loadcell 10kN.Type Xforce K. SN:789524 | `''` |

Record `Tk6bAkMugGmQRMn0tOuM` (item 1793689952974_m0q9p, capturedAt 2026-11-03T07:25:17Z):

| field | Job item now | record snapshot |
|---|---|---|
| name | Universal Testing Machine | Universal Testing Machine |
| serialNumber | 738236 | 738236 |
| assetTag | `-` | `-` |
| accessories | Loadcell 500 N. Type XforceP. SN:788109 | Loadcell 500 N. Type XforceP. SN:788109 |

**Decision:** record 1 = Job has the value, snapshot is `''` → cause confirmed, continued. Record 2 was captured after the values were typed, so it already holds them (it is the "typed before the Record was started" case; the code explains only the second case, as the prompt said). I cannot tell which of the two records the owner saw print "-".

**Finding for the owner:** the Job's "Asset tag / ID tag" is literally `-` on both items. After this fix ID still prints `-` on both records, because that is the Job's value. Serial and Accessory change on record 1.

## Prompt-fact check (Context anchors)
| Fact | Real line | Match |
|---|---|---|
| `buildContextSnapshot` :1341, copies serialNumber/assetTag/accessories | :1341; copies at :1376-1378 post-edit (:1359-1361 before) | yes |
| called only at draft creation :1568 and revision :2123 | :1568, :2123 (pre-edit numbers) | yes |
| `CommitInputs` :620, `currentItemCertificate` :634-638 | :620, :634-638 | yes |
| `readCommitInputs` :650, fills :755-759 | :650, :755-759 | yes |
| `CommitEvaluation.itemCertificate` :803, returned :1067 | :803, :1067 | yes |
| fail-closed :922-932 | :922, :928, :931 | yes |
| commitRecord writes item :1784-1792; buildDraftPreview :1868-1874 | :1783-1792; :1867-1874 | yes |
| baseline "unchanged" results for `phase50cFreezeJobItem.test.ts` | one assertion encodes the old behaviour | **WRONG** (below) |
| key at `C:\Users\seela\keys\...` | not present; owner gave `D:\key\...` | **WRONG** |
| job number may also be the doc id ("check") | doc id `job-1793686447355`, differs | checked |
| PDF templates, scripts, JobModal anchors | not opened (the prompt said not to survey other files) | not verified |

## Tests
Baseline suite (before any edit): 268 files / 4819 tests passed; exit 1 from the known worker RPC timeout (`onTaskUpdate`) only; no failing test.

New file `src/services/__tests__/phase69aItemIdentityLive.test.ts`, run alone BEFORE the change: 4 failed, 1 passed.
- a (preview) FAIL, b (commit freezes) FAIL, e (no trim) FAIL — as predicted.
- c (frozen after commit) FAIL — the prompt said it might pass; it fails because it commits through b's freeze first.
- d (blank commits, frozen `''`) PASS.
After the change: 5 of 5 pass.

**Existing test failed after the change (prompt STOP, owner ruled "Yes, update it"):**
`phase50cFreezeJobItem.test.ts` › "still freezes resolution and unit exactly as 49B did, and changes nothing else" edited the serial to `SN-EDITED` and asserted the committed record kept `SN-1`. That is the opposite of R7. Updated that one test only (comment, the `toEqual` gets `serialNumber: 'SN-EDITED'`, the serial assertion expects `SN-EDITED`, plus a check that `name` is still `Load cell`). No other existing test was touched. `phase50c2DraftPreview.test.ts` unchanged and passing.

Three files together after the update: 3 files / 32 tests passed.

Suite after: **269 files / 4824 tests passed** (+1 file, +5 tests), exit 1 from the same single worker RPC timeout only; no failing test.
`npx tsc --noEmit`: exit 0. `npm run build`: exit 0.

## Changed lines (`src/services/calibrationRecordService.ts`, post-edit)
- :638-640 `CommitInputs.currentItemCertificate` + `serialNumber`, `assetTag`, `accessories`
- :740-742 same keys on the local variable in `readCommitInputs`
- :765-768 filled from the Job item, `|| ''`, no trim, comment "Phase 69A (R7)"
- :817-819 `CommitEvaluation.itemCertificate`
- :1809-1812 `commitRecord` writes the three keys on `contextSnapshot.item`
- :1895-1897 `buildDraftPreview` the same
- Not changed: fail-closed check, `buildContextSnapshot` (:1376-1378 is its existing copy), revision path, PDF templates, scripts, Job form, Record page. No new issue or refusal for a blank value.

Test files: new `phase69aItemIdentityLive.test.ts`; edited `phase50cFreezeJobItem.test.ts` (one test, ruling above).

## git status vs `status_before.txt`
Two differences only: ` M src/services/__tests__/phase50cFreezeJobItem.test.ts` and `?? src/services/__tests__/phase69aItemIdentityLive.test.ts`. `calibrationRecordService.ts` was already ` M` before; `docs/` files are not listed individually here.

## Not verified
- The owner's check on a real draft (Done-when 1-3): change Serial / ID / Accessory on the Job, Preview both PDFs, Commit, print, change the Job again.
- Records already committed are untouched (R8); they print what they hold until Revision.
- Which of the two SCS-CAL-26048 records printed "-" is unknown to me.
