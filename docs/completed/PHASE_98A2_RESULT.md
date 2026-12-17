# Phase 98A2 — RESULT (complete after owner ruling A)

Date: 2026-12-13. Branch `feature/trace-ui`, HEAD `53b74df`. Nothing committed, nothing deployed, seed not run.

**Status: COMPLETE.** The first run stopped at Task 3c, as the prompt says to (finding in §3c). The owner
then ruled **A** (2026-12-13): add one mock line to `SettingsPage.phase48g.test.tsx`. With that line, the §9 diff
was re-applied unchanged, and Tasks 4 and 5 were done. Final: vitest 362 files / 6602 tests, 0 failed; tsc 0;
build 0.

**Existing test changed (by ruling A only):** `src/pages/__tests__/SettingsPage.phase48g.test.tsx:32`, one added line,
`vi.mock('../../services/emailService', () => ({ getEmailSettings: vi.fn(async () => null) }));`. No other existing
test was changed.

## 1. Pre-work

```
git branch            -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 53b74df
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status            -> 24 modified + untracked files from earlier phases (none of the 98A2 target files were modified)
node.exe processes    -> none (Get-CimInstance returned 0); nothing listening on :5173
```
Nothing runs from LIMS-New-Backup. The phase-75 worktree is there and was left alone (RULE 6). `git worktree list`
and `--porcelain` do NOT mark it "prunable", although the prompt says "(prunable)". This is only a wording difference.

## 2. Baseline — carried

`$since` = 13/12/2026 08:42:41 (PHASE_98A1_RESULT.md). The changed-files list was empty (count=0), and HEAD = 53b74df
as expected. The baseline is therefore 98A1's final result: **359 files / 6556 tests, 0 failed, tsc 0**. The suite was not run before the work started.

## 3. Task 1 gate (run before Task 2 started)

- New `src/components/__tests__/phase98a2JobTerms.test.tsx`: **17 passed**.
- The 10 JobModal-related files plus the new one in one run: **11 files / 128 tests passed**, 0 failed.
  The 10 existing files give 128 − 17 = 111 tests: InstrumentPickPopup 16, ItemSearchPopup 23,
  JobAssignmentModal 15, JobModal.phase48c 10, phase49c 4, phase50h3 2, phase94 16,
  JobModalCertificateNumberGenerateControl 6, phase70bJobFormPopups 16, phase84JobItemsMobile 3.
- No existing test was changed.
- The new file prints `No "getDocs" export is defined on the "../../services/firebase" mock` from
  popupListService. That noise comes with the mocks it copies: `JobModal.phase94.test.tsx` alone prints the same
  line 64 times today.

## 3c. Why Task 3 stopped (the finding)

Task 3b says the page loads with a dynamic import of emailService on mount. Task 3c says
`SettingsPage.phase48g.test.tsx` must pass unchanged without network access. Those two cannot both hold:
- That test mocks every modal and hook one by one (:11-42), but not `services/emailService` or `services/firebase`.
- So in that test the mount-time `import('../services/emailService')` resolves to the real module.
  The real module imports the real `src/services/firebase.ts`. Vitest fills `import.meta.env` from `.env`,
  so the module calls `initializeApp` with the live project config.

Proof (vitest config in the session scratchpad; it changes nothing in `src/` or the test file on disk.
It only prints a marker when a module is evaluated):
1. Normal run: 2/2 passed. The SettingsPage marker printed; the firebase marker did not. The file finished
   before the dynamic import settled.
2. Same run, but the probe adds an in-memory `afterAll` that waits 3 s:
   `MARKER_REAL_FIREBASE_MODULE_EVALUATED`, then `MARKER_GETDOC_CALLED` ×2, then
   `Error loading e-mail settings: [FirebaseError: Missing or insufficient permissions.] code: 'permission-denied'`.
   Tests still 2/2 passed.

So the test passes today only because it ends before the import finishes. When it lives long enough, it reads
`system/emailSettings` from the **live Firestore**. The live server refused the read, so the request did reach it.
**Disclosure:** probe run 2 made those two unauthenticated read requests to the live database. Both were refused
(permission-denied). Nothing was written, and no Cloud Function was called.

No design inside the constraints avoids this. Any mount-time load imports emailService, and that pulls in
`./firebase`. The only alternative would be to route the load through a module the test already mocks (for
example CompanyInfoContext), which is a hack and touches files outside the list.

**Ruling (owner, 2026-12-13): A.** Options offered were:
- **A (recommended):** allow ONE added line in `SettingsPage.phase48g.test.tsx`, in the file's own style:
  `vi.mock('../../services/emailService', () => ({ getEmailSettings: vi.fn(async () => null) }));`
  Then re-apply the §9 diff unchanged.
- B: load the settings only when the card is clicked. The card then shows no sender/"Not set" badge, which
  changes ruling T2.
- C: keep the mount-time load and accept that the test may read the live Firestore. Not recommended.

**After ruling A:** the same probe, still with the 3 s in-memory wait, printed only `MARKER_SETTINGSPAGE_EVALUATED`
and `MARKER_WAIT_DONE`: the real Firebase did not load and getDoc was not called. Tests 2/2 passed with the probe
and 2/2 in a plain run.

## 4. Files changed or added (as left in the tree)

| File | Change |
|---|---|
| `src/components/JobModal.tsx` | :10 import `useOptionalCompanyInfo`; :146-173 constant replaced by exported `buildWorkAuthTerms()` (:151) and `workAuthStatementFor()` (:166); :226-233 `companyName` from `useOptionalCompanyInfo()` and one `workAuthStatement` per render; :707-712 effect on `[companyName]`: `if (formWasClean()) requestFormSnapshot();` (declared before the `lastFormJobRef` effect, like the users effect); :768 `getJobForPreview`, :1760 `handleSubmit` (comment :1758-1759), :3956 display — all use `workAuthStatement` |
| `src/contexts/CompanyInfoContext.tsx` | :74-76 new `useOptionalCompanyInfo()` = `useContext(CompanyInfoContext)`, never throws. Nothing else changed. |
| `src/services/emailService.ts` | Header mentions 98A2; import adds `db, doc, getDoc` (:14); `sendTestEmail` unchanged; twin `UpdateEmailSettingsResult` (:36-43, comment "Twin: UpdateEmailSettingsResult in functions/src/updateEmailSettings.ts:28"); `EmailSettingsInput` (:45); `updateEmailSettings()` (:55, callable created inside); `getEmailSettings()` (:67, `system/emailSettings`, null when missing or a field is not a non-empty string); `callableErrorMessage()` (:85, same clean-up as SettingsPage.tsx:172-178). Nothing imported from functions/. |
| NEW `src/components/EmailSettingsModal.tsx` | Task 3a, complete. Its only emailService import is `import type` (erased at build), and Save loads emailService with a dynamic import. It does not import firebase. Two labelled fields; Save is disabled while a field is empty (after trim) or while saving; "Testing and saving…" while busy; error shown inline via `callableErrorMessage(err, 'The e-mail settings could not be saved. Please try again.')`; the note text as specified. Extra beyond the prompt: placeholders `lab@example.com` / `LAB LIMS`. Used by SettingsPage (:473). |
| NEW `src/components/__tests__/phase98a2JobTerms.test.tsx` | 17 tests (Task 1) |
| NEW `src/components/__tests__/phase98a2EmailSettingsModal.test.tsx` | 9 tests (Task 3a): trimmed values + onSaved; " [400]" rejection keeps modal open, no onSaved; bare-code fallback; Save disabled when empty; Cancel; closed renders nothing |
| NEW `src/services/__tests__/phase98a2EmailService.test.ts` | 20 tests (Task 2) |
| `src/pages/SettingsPage.tsx` | The §9 diff, re-applied unchanged after ruling A (64+ / 2−): :1 React hooks; :19 `EmailSettingsModal`; :20 `import type` from emailService; :132-167 modal state, load state, mounted ref, `loadEmailSettings` (:144, dynamic import, try/catch, runs on mount), badge text/style (:161-167); :222-227 `handleEmailSettingsSaved` (closes the modal, shows the toast, reloads); :394-404 new first card "Sender E-mail" (title :399); :411 Send Test Email description; :473-478 `<EmailSettingsModal>`. `handleSendTestEmail` is unchanged. |
| `src/pages/__tests__/SettingsPage.phase48g.test.tsx` | :32, one added mock line (ruling A). |
| `src/components/CertificateNumberManagerModal.tsx` | :402 `placeholder="SCS-UTM"` → `"LAB-UTM"` |
| `src/components/DocumentIndexEditorModal.tsx` | :446 `"e.g. SCS-QP-01"` → `"e.g. LAB-QP-01"` |
| `src/components/JobIdSettingsModal.tsx` | :155 `"SCS"` → `"LAB"` |
| `src/pages/equipment/RegistrationWizardPage.tsx` | :487 → `"user1@example.com, user2@example.com"` |
| `src/services/templateVerification/cpCodeModel.ts` | :23 → `'For example: LAB-CP-01 Issue 3'` (the phase80j2 test reads it by reference and passes) |
| `scripts/seedEmailSettings.ts` | :15 comment `set()s` → `create()s` (file is untracked; comment only) |

Each Task 4 file has exactly one changed line (`git diff --stat`: 5 files, 5+/5−; the seed script is untracked). Line endings stay LF.

## 5. Terms text for companyName "Acme"

The test `trims the name` asserts `buildWorkAuthTerms('  Acme  ')` equals the old constant with only the two
"SCS" replaced by "Acme":

```
Traceability: All calibration results are traceable to SI units via NIMT or equivalent NMI. Calibration certificates will reference the traceability chain.

Confidentiality: Acme treats all customer data and technical information as strictly confidential and will not disclose it to third parties without prior written consent.

Subcontracting: Acme does not normally subcontract calibration work. If subcontracting is required, prior written customer approval will be obtained.

No Urgent Service: Express or urgent service is not available. Standard turnaround time will be confirmed at contract review. This policy is in line with current operational capacity.
```
(paragraphs separated by '\n\n', as before)

## 6. Final results (Task 5, after ruling A)

- `npx vitest run` (whole suite): **362 files / 6602 tests, 0 failed**, exit 0. That is 98A1's 359 / 6556 plus
  3 new files / 46 tests (17 + 20 + 9).
- `npx tsc --noEmit`: **exit 0**.
- `npm run build`: **exit 0** ("built in 40.62s"). The chunk-size warning (>500 kB) is the same one as before this phase.
- (Earlier, at the stop, the tree with SettingsPage restored also passed: 362 / 6602, tsc 0.)

## 7. Task 5 git grep

`git grep -n "SCS" -- src ":(exclude)src/**/__tests__/**"`, with and without `--untracked`, gives the same 7 hits:
```
src/components/PdfTemplateBuilderPreviewPanel.tsx:191   // Owner B1: ... (SCS-CAL-26054 above 26053 …)   -> comment
src/pages/JobsPage.tsx:207                              // ... (e.g. SCS-CAL-26011 first)              -> comment
src/services/certificateNumberGeneratorService.ts:98     *  e.g. SCS-UMT-26001                          -> comment
src/services/driveBackupService.ts:137                   *  ├── SCS-CAL-26001 - Job Title/              -> comment
src/services/driveBackupService.ts:142                   *  └── SCS-CAL-26002 - Another Job/            -> comment
src/services/templateVerification/cpCodeModel.ts:5       * ... (e.g. "SCS-CP-01 Issue 3") ...           -> comment
src/services/templateVerificationService.ts:970          * V116: ... (e.g. "SCS-CP-01 Issue 3") ...     -> comment
```
All 7 are comments. They are exactly the `src` entries of the 98A1 STATUS "Comments only" line. No `scss`/`Csv`
false hits appear, because `git grep "SCS"` is case-sensitive. **No user-visible "SCS" is left in src.**

`git grep -n "scs.lims1" -- src`: no hits. With `--untracked`: one hit,
`src/services/__tests__/phase98a1EmailSettingsRules.test.ts:155` (98A1 test data). Not user-visible.

## 8. Errors found in the prompt

1. **Tasks 3b and 3c conflict** (§3c). The planner foresaw this as an "e.g." STOP case, and it happened.
   It was resolved by ruling A.
2. Pre-work says the phase-75 worktree is "(prunable)". `git worktree list` (and `--porcelain`) does not mark it
   prunable. It is shown as `0a77e73 (detached HEAD)`.
3. Every other Context fact I checked matched the files: line numbers of updateEmailSettings.ts, emailService.ts,
   firebase.ts, SettingsPage.tsx, JobModal.tsx, CompanyInfoContext.tsx, types, App.tsx, emailSettingsRules.ts,
   seedEmailSettings.ts, the five placeholder lines, and the claim that the 10 tests render without a provider.
   Also: no test mocks CompanyInfoContext AND renders JobModal. The two App-level tests that mock that context
   stub JobsPage/JobDetailPage.
4. Task 5 says to expect "false hits (scss/Csv)". `git grep "SCS"` is case-sensitive, so they do not appear. No
   impact.

## 9. SettingsPage diff (re-applied unchanged after ruling A)

Applies to HEAD `b169346` of the file. Contents: the "Sender E-mail" card (first in Email), the badge states
Loading… / Could not load / `<sender> · <name>` / Not set (amber), a load on mount and after a successful save (dynamic
import, try/catch), the success toast "Saved. Test e-mail sent to <to>" / "Saved", the new Send Test Email description,
and `<EmailSettingsModal>` wired with `current` and `onSaved`. `handleSendTestEmail` itself is unchanged.

```diff
diff --git a/src/pages/SettingsPage.tsx b/src/pages/SettingsPage.tsx
index b169346..86138b0 100644
--- a/src/pages/SettingsPage.tsx
+++ b/src/pages/SettingsPage.tsx
@@ -1,4 +1,4 @@
-import React, { useState } from 'react';
+import React, { useState, useEffect, useCallback, useRef } from 'react';
 import { useNavigate } from 'react-router-dom';
 import { useToast } from '../hooks/useToast';
 import { JobIdSettingsModal } from '../components/JobIdSettingsModal';
@@ -16,6 +16,8 @@ import { CertificateNumberManagerModal } from '../components/CertificateNumberMa
 import { MasterListsManagementModal } from '../components/MasterListsManagementModal';
 import { DriveBackupModal } from '../components/DriveBackupModal';
 import { UnitConversionRulesManagerModal } from '../components/UnitConversionRulesManagerModal';
+import { EmailSettingsModal } from '../components/EmailSettingsModal';
+import type { EmailSettingsInput, UpdateEmailSettingsResult } from '../services/emailService';
 import {
   HashIcon,
   BuildingIcon,
@@ -127,6 +129,42 @@ export const SettingsPage: React.FC = () => {
   const [showDriveBackup, setShowDriveBackup] = useState(false);
   const [showUnitConversionRules, setShowUnitConversionRules] = useState(false);
   const [sendingTestEmail, setSendingTestEmail] = useState(false);
+  const [showEmailSettings, setShowEmailSettings] = useState(false);
+  /** Phase 98A2: the sender e-mail and system name, as read from system/emailSettings. */
+  const [emailSettingsLoad, setEmailSettingsLoad] = useState<
+    { state: 'loading' } | { state: 'loaded'; settings: EmailSettingsInput | null } | { state: 'error' }
+  >({ state: 'loading' });
+  const mountedRef = useRef(true);
+  useEffect(() => {
+    mountedRef.current = true;
+    return () => { mountedRef.current = false; };
+  }, []);
+
+  // Phase 98A2. Dynamic import, for the same reason as handleSendTestEmail below.
+  const loadEmailSettings = useCallback(async () => {
+    setEmailSettingsLoad({ state: 'loading' });
+    try {
+      const { getEmailSettings } = await import('../services/emailService');
+      const settings = await getEmailSettings();
+      if (mountedRef.current) setEmailSettingsLoad({ state: 'loaded', settings });
+    } catch (err) {
+      console.error('Error loading e-mail settings:', err);
+      if (mountedRef.current) setEmailSettingsLoad({ state: 'error' });
+    }
+  }, []);
+
+  useEffect(() => {
+    loadEmailSettings();
+  }, [loadEmailSettings]);
+
+  const emailSettings = emailSettingsLoad.state === 'loaded' ? emailSettingsLoad.settings : null;
+  const emailSettingsBadge =
+    emailSettingsLoad.state === 'loading' ? 'Loading…'
+    : emailSettingsLoad.state === 'error' ? 'Could not load'
+    : emailSettings ? `${emailSettings.senderEmail} · ${emailSettings.systemName}`
+    : 'Not set';
+  const emailSettingsBadgeStyle =
+    emailSettingsLoad.state === 'loaded' && !emailSettings ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700';
 
   // ── Handlers ─────────────────────────────────────────────────────────────
   const handleSaveJobIdSettings = async (newSettings: typeof jobIdSettings) => {
@@ -181,6 +219,13 @@ export const SettingsPage: React.FC = () => {
     }
   };
 
+  // Phase 98A2: the modal has saved; it shows its own errors, so only success comes here.
+  const handleEmailSettingsSaved = (result: UpdateEmailSettingsResult) => {
+    setShowEmailSettings(false);
+    showSuccess(result.tested && result.to ? `Saved. Test e-mail sent to ${result.to}` : 'Saved');
+    loadEmailSettings();
+  };
+
   // ── Render ────────────────────────────────────────────────────────────────
   return (
     <div className="flex-1 overflow-auto">
@@ -346,13 +391,24 @@ export const SettingsPage: React.FC = () => {
         <section>
           <SectionHeader title="Email" />
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
+            <SettingsCard
+              icon={<MailIcon className="w-5 h-5" />}
+              iconBg="bg-blue-50"
+              iconColor="text-blue-600"
+              accentHover="hover:border-blue-300"
+              title="Sender E-mail"
+              description="The address e-mails are sent from and the system name shown on them. A new address is saved only after a test e-mail from it goes through."
+              badge={emailSettingsBadge}
+              badgeStyle={emailSettingsBadgeStyle}
+              onClick={() => setShowEmailSettings(true)}
+            />
             <SettingsCard
               icon={<MailIcon className="w-5 h-5" />}
               iconBg="bg-blue-50"
               iconColor="text-blue-600"
               accentHover="hover:border-blue-300"
               title="Send Test Email"
-              description="Sends one test email from scs.lims1@gmail.com to your own login email. Proves the email setup works."
+              description="Sends one test email from the sender e-mail above to your own login email. Proves the email setup works."
               badge={sendingTestEmail ? 'Sending…' : undefined}
               badgeStyle="bg-blue-50 text-blue-700"
               onClick={handleSendTestEmail}
@@ -414,6 +470,12 @@ export const SettingsPage: React.FC = () => {
         isOpen={showUnitConversionRules}
         onClose={() => setShowUnitConversionRules(false)}
       />
+      <EmailSettingsModal
+        isOpen={showEmailSettings}
+        onClose={() => setShowEmailSettings(false)}
+        current={emailSettings}
+        onSaved={handleEmailSettingsSaved}
+      />
     </div>
   );
 };
```

## Still open (not testable here)

- The planner's Chrome check on the dev server (Done-when 2), which needs the owner to run `npm run dev`. Expected:
  the card shows "Not set" (the seed has not run, and signed-in users can read the doc once the 98A1 rules are deployed;
  until then the live rules may refuse the read, and the badge would show "Could not load" instead); the modal opens
  with two empty fields; Cancel closes it; a new Job shows the Company Info name; an existing Job still shows "SCS treats…".
- A real Save in the modal, which needs the end-of-series deploy (E6: seed → functions → rules → hosting).
