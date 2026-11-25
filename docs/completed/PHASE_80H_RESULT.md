# Phase 80H RESULT: storing the template verification (Firestore, no screen, no files)

Done 2026-11-18 on `feature/trace-ui` in `C:\Users\seela\Desktop\LIMS-New`. Prompt:
`docs/PHASE_80H_PROMPT_VERIFICATION_STORAGE.md`. Model Opus 5.5, effort Max.

- Nothing is committed, pushed or deployed. The two new rules blocks are in `firestore.rules`, but they are not live.
  They go live with 80I.
- There was one STOP, at gate 1b (§8.1). The owner ruled **"Use stored form"**, and the work went on with that ruling.
- Final checks:
  - full suite, final run: 304 files and 5509 tests passed, 0 failed, exit 0. An earlier run of the same code hit the
    known worker timeout, and the next one had one Phase 77 test time out under load. That test passes alone (§7.1);
  - `npx tsc --noEmit`: exit 0;
  - `npm run build`: exit 0.

  §7 has the details.

---

## 1. Pre-work

**Commands.** These are the prompt's commands, run in PowerShell at 2026-11-18 11:59:57 local time (04:59:57Z). The
working directory was `C:\Users\seela\Desktop\LIMS-New`.

```
PWD: C:\Users\seela\Desktop\LIMS-New
git branch
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
git rev-parse --short HEAD
4cf4cb4
git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line
165
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
ProcessId 37524  "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npm-cli.js" run dev
ProcessId 34108  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
ProcessId 37936, 19952, 37388, 13928: npx-cli.js -y @modelcontextprotocol/server-pdf --stdio and
  C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js
  (the PDF viewer tool, not the app)
```

**Which folder the dev server serves.** A process's command line cannot show which folder vite serves. So I asked the
server for a file that only the main folder has:

- `src\services\templateVerification\samplePlan.ts` exists in each folder as follows:
  - `C:\Users\seela\Desktop\LIMS-New`: True
  - `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`: False. The folder itself exists: `Test-Path` gives True.
  - `C:\Users\seela\Desktop\LIMS-New\.claude\worktrees\phase-75-email-code-login-5aad3b`: False
- `GET http://localhost:5173/src/services/templateVerification/samplePlan.ts` answered HTTP 200, with 71,797
  characters. The text starts `import {` / `evaluateWithProbe,` / `parseExpression,`.
- `netstat -ano | Select-String ":5173"` printed no line in that run. The HTTP answer above is the evidence for the
  port.

**What this shows:**
- The dev server on :5173 serves `C:\Users\seela\Desktop\LIMS-New`.
- No process runs from `LIMS-New-Backup`: no command line names it.
- Every edit went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`, the folder the dev server serves.
- The phase-75 worktree was not touched.
- The prompt's expectations held: `feature/trace-ui` at 4cf4cb4, 165 lines, and the main folder plus that one worktree.

## 2. Baseline

```
$since = (Get-Item docs\completed\PHASE_80G2_RESULT.md).LastWriteTime      -> 11/18/2026 09:53:37
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
  Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
(the list was empty)
```

HEAD was 4cf4cb4 and the list held no app file, so the suite was not run before the work. The baseline is carried from
PHASE_80G2_RESULT: 302 test files and 5416 tests, 0 failed, and tsc exit 0.

## 3. Files

### 3.1 Created and changed

| File | Change | Lines now |
|---|---|---|
| `src/types/templateVerification.ts` | new: the data model as the prompt gives it | 147 |
| `src/services/templateVerification/verificationRecord.ts` | new: pure record logic (Task 1) | 501 |
| `src/services/templateVerification/defaultRanges.ts` | new: the three range sets, copied (Task 2d) | 397 |
| `src/services/templateVerificationService.ts` | new: the service (Task 3) | 1214 |
| `src/services/__tests__/phase80hVerificationRecord.test.ts` | new: 61 tests (54 gate + 7 Task 2) | 630 |
| `src/services/__tests__/phase80hVerificationService.test.ts` | new: 32 tests (Task 5) | 892 |
| `src/types/index.ts` | +1 line (1864 -> 1865; CRLF kept, 1865 CR bytes) | 1865 |
| `src/services/roleService.ts` | +3 lines (731 -> 734) | 734 |
| `firestore.rules` | +242 lines (1235 -> 1477); no existing line changed | 1477 |
| `docs/PHASE_80H_RESULT.md` | new: this file | |

The "before" line counts are from `wc -l`, run at the start of the phase.

All new files use LF. Nothing else changed: §3.5 lists every file newer than the prompt.

### 3.2 `src/types/index.ts` (PermissionAction only)

```
@@ -19,0 +20 @@ export type PermissionAction =
+  | 'templateVerification.prepare' | 'templateVerification.approve'
```

`git diff --stat` shows 18 added lines in this file. The other 17 are uncommitted lines of earlier phases (Customer and
RecordColumn fields), and this phase did not touch them. The hunk above is the only one in the PermissionAction type.

### 3.3 `src/services/roleService.ts` (two entries and one exclusion line only)

`git diff` of this file is exactly this phase's three lines. It had no other uncommitted change.

```
@@ -100,4 +100,6 @@ export const ALL_PERMISSIONS: Array<{ action: PermissionAction; category: string
   { action: 'recorderTemplates.edit', category: 'Recorder Templates', description: 'Create and edit recorder template drafts' },
   { action: 'recorderTemplates.publish', category: 'Recorder Templates', description: 'Publish a recorder template version, making it live for its equipment type' },
+  { action: 'templateVerification.prepare', category: 'Template Verification', description: 'Prepare a template verification: lock test data, enter hand calculations, sign as preparer' },
+  { action: 'templateVerification.approve', category: 'Template Verification', description: 'Confirm formulas against the calibration procedure and approve a template verification' },

   // Calibration Records permissions (ADR-005 lifecycle transitions)
@@ -131,4 +133,5 @@ export const DEFAULT_ROLE_PERMISSIONS = {
     if (action.startsWith('equipmentTypes.')) return false;
     if (action.startsWith('recorderTemplates.')) return false;
+    if (action.startsWith('templateVerification.')) return false;
     // Review and approve are admin-only (ADR-005, Phase 5d) - technicians
```

The roles screen needs no change. RoleManagementModal.tsx:245 groups permissions with
`roleService.getPermissionsByCategory()`, which is built from ALL_PERMISSIONS. So the new "Template Verification"
group shows by itself.

### 3.4 `firestore.rules`: the whole added blocks

**What changed.** A copy of the file was taken before the edit. `diff <copy> firestore.rules` gives `446a447,688`:

- 242 lines were added after line 446, and 0 lines were removed or changed.
- Line 446 is the blank line after the recorderTemplateValidations block, which closes at :445.
- Each block has its own fail-closed `callerHasPermission`. It is copied from :62-66.

`git diff --stat` against HEAD shows 329 added lines. They are these 242 plus 87 uncommitted lines of earlier phases.

The added lines, numbered as they are now (every one is an addition):

```
447:     // Template Verifications (Phase 80H; owner rulings V43, V46-V55; ADR-018
448:     // D11 storage pattern) - the verification of a published Recorder Template
449:     // version by the new process. Its id is `${templateId}_v${version}`
450:     // (correctionNo 1), or `${templateId}_v${version}_c${n}` (n >= 2) for a
451:     // correction of an APPROVED record of the same template version, which
452:     // `supersedes` names. Read: any authenticated user. Create, change and
453:     // delete: templateVerification.prepare; approval and the formula
454:     // confirmations: templateVerification.approve. A draft changes in two
455:     // stages: until its test sets are locked, the sets and the texts; once they
456:     // are locked, never the sets, the lock or the plan. A prepared record
457:     // changes only to 'approved', by someone other than its preparer; an
458:     // approved record never changes. Only a draft is deleted, in the same
459:     // transaction as its entries and confirmations. What rules cannot check
460:     // (the plan's steps, a hand value for every step, the inventory, that the
461:     // approver confirmed every formula and entered no hand value, the
462:     // conclusion, the 900,000-byte limit) templateVerificationService.ts checks
463:     // before writing. FR1-FR9: docs/PHASE_80H_RESULT.md section 6.
464:     //
465:     // entries/{entryId} and cpConfirmations/{confirmationId} are never changed.
466:     // Create checks the record with getAfter(), as the transaction will leave
467:     // it, so neither is written in the transaction that signs or approves the
468:     // record. Delete checks it with get(), and only together with the record
469:     // (!existsAfter): deleteDraft deletes the record in the same transaction,
470:     // where get() still sees the draft it was.
471:     match /templateVerifications/{verificationId} {
472:       function callerRole() {
473:         return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
474:       }
475:       // Fails CLOSED (ADR-005, Phase 5d; the customers block's helper): a
476:       // missing role document grants NOTHING, for every role including admin.
477:       function callerHasPermission(action) {
478:         let role = callerRole();
479:         return exists(/databases/$(database)/documents/roles/$(role)) &&
480:           action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
481:       }
482:       function canPrepare() {
483:         return request.auth != null && callerHasPermission('templateVerification.prepare');
484:       }
485:       function canApprove() {
486:         return request.auth != null && callerHasPermission('templateVerification.approve');
487:       }
488:       // FR2: `${templateId}_v${version}`, the first verification of a version; it corrects nothing.
489:       function isFirstVerification(data) {
490:         return data.correctionNo == 1 &&
491:           data.supersedes == null &&
492:           verificationId == data.templateId + '_v' + string(data.version);
493:       }
494:       // FR2: `${templateId}_v${version}_c${n}`, n >= 2: corrects an approved record of the same version, with a reason.
495:       function isCorrection(data) {
496:         return data.correctionNo is int &&
497:           data.correctionNo >= 2 &&
498:           verificationId == data.templateId + '_v' + string(data.version) + '_c' + string(data.correctionNo) &&
499:           data.supersedes is string &&
500:           correctsApprovedRecord(data) &&
501:           data.correctionReason is string &&
502:           data.correctionReason.size() > 0;
503:       }
504:       function correctsApprovedRecord(data) {
505:         let corrected = get(/databases/$(database)/documents/templateVerifications/$(data.supersedes)).data;
506:         return corrected.status == 'approved' &&
507:           corrected.templateId == data.templateId &&
508:           corrected.version == data.version;
509:       }
510:       function changedKeys() {
511:         return request.resource.data.diff(resource.data).affectedKeys();
512:       }
513:       // FR3: never changed in a draft.
514:       function keepsFrozenFields() {
515:         return !changedKeys().hasAny(['templateId', 'templateName', 'version', 'correctionNo', 'supersedes',
516:           'createdAt', 'createdBy', 'snapshotJson', 'rangesJson', 'seed', 'generatedReportJson',
517:           'acceptanceCriterionJson', 'approvedSignature', 'conclusionJson']);
518:       }
519:       // FR3 until the lock: the sets and the texts; or the lock itself, its three fields together.
520:       function isUnlockedDraftUpdate() {
521:         return resource.data.setsLockedAt == null && (
522:           changedKeys().hasOnly(['setsJson', 'setEdits', 'calculatorUsed', 'platformValidationReport',
523:             'correctionReason', 'updatedAt', 'updatedBy']) ||
524:           (changedKeys().hasOnly(['setsJson', 'setEdits', 'calculatorUsed', 'platformValidationReport',
525:               'correctionReason', 'updatedAt', 'updatedBy', 'setsLockedAt', 'setsLockedBy', 'planJson']) &&
526:             changedKeys().hasAll(['setsLockedAt', 'setsLockedBy', 'planJson']) &&
527:             request.resource.data.setsLockedAt == request.time &&
528:             request.resource.data.setsLockedBy == request.auth.uid &&
529:             request.resource.data.planJson is string));
530:       }
531:       // FR3 once locked: the sets, the lock and the plan never change; the sample is confirmed once;
532:       // the texts may change; the status may become 'prepared' with the caller's signature.
533:       function isLockedDraftUpdate() {
534:         return resource.data.setsLockedAt != null &&
535:           changedKeys().hasOnly(['sampleConfirmedAt', 'sampleConfirmedBy', 'calculatorUsed',
536:             'platformValidationReport', 'correctionReason', 'status', 'preparedSignature', 'updatedAt', 'updatedBy']) &&
537:           confirmsSampleOnce() &&
538:           (staysDraft() || becomesPrepared());
539:       }
540:       function confirmsSampleOnce() {
541:         return !changedKeys().hasAny(['sampleConfirmedAt', 'sampleConfirmedBy']) || (
542:           resource.data.sampleConfirmedAt == null &&
543:           request.resource.data.sampleConfirmedAt == request.time &&
544:           request.resource.data.sampleConfirmedBy == request.auth.uid);
545:       }
546:       function staysDraft() {
547:         return request.resource.data.status == 'draft' && request.resource.data.preparedSignature == null;
548:       }
549:       function becomesPrepared() {
550:         return request.resource.data.status == 'prepared' &&
551:           request.resource.data.preparedSignature.signedByUid == request.auth.uid &&
552:           request.resource.data.sampleConfirmedAt != null &&
553:           request.resource.data.calculatorUsed is string &&
554:           request.resource.data.calculatorUsed.size() > 0 &&
555:           request.resource.data.platformValidationReport is string &&
556:           request.resource.data.platformValidationReport.size() > 0;
557:       }
558:       // FR4: prepared -> approved, by someone other than the preparer.
559:       function isApproval() {
560:         return canApprove() &&
561:           resource.data.status == 'prepared' &&
562:           request.resource.data.status == 'approved' &&
563:           changedKeys().hasOnly(['status', 'approvedSignature', 'conclusionJson', 'updatedAt', 'updatedBy']) &&
564:           request.resource.data.approvedSignature.signedByUid == request.auth.uid &&
565:           request.auth.uid != resource.data.preparedSignature.signedByUid &&
566:           request.resource.data.conclusionJson is string &&
567:           request.resource.data.updatedBy == request.auth.uid &&
568:           request.resource.data.updatedAt == request.time;
569:       }
570:
571:       // FR1
572:       allow read: if request.auth != null;
573:       // FR2
574:       allow create: if canPrepare() &&
575:         request.resource.data.status == 'draft' &&
576:         request.resource.data.version is int &&
577:         request.resource.data.preparedSignature == null &&
578:         request.resource.data.approvedSignature == null &&
579:         request.resource.data.setsLockedAt == null &&
580:         request.resource.data.setsLockedBy == null &&
581:         request.resource.data.planJson == null &&
582:         request.resource.data.sampleConfirmedAt == null &&
583:         request.resource.data.sampleConfirmedBy == null &&
584:         request.resource.data.conclusionJson == null &&
585:         request.resource.data.createdBy == request.auth.uid &&
586:         request.resource.data.updatedBy == request.auth.uid &&
587:         request.resource.data.createdAt == request.time &&
588:         request.resource.data.updatedAt == request.time &&
589:         (isFirstVerification(request.resource.data) || isCorrection(request.resource.data));
590:       // FR3 (a draft), FR4 (prepared -> approved); FR5: no other update.
591:       allow update: if (canPrepare() &&
592:           resource.data.status == 'draft' &&
593:           request.resource.data.updatedBy == request.auth.uid &&
594:           request.resource.data.updatedAt == request.time &&
595:           keepsFrozenFields() &&
596:           (isUnlockedDraftUpdate() || isLockedDraftUpdate())) ||
597:         isApproval();
598:       // FR6
599:       allow delete: if canPrepare() && resource.data.status == 'draft';
600:
601:       // FR7: one hand value; never changed.
602:       match /entries/{entryId} {
603:         function isLockedConfirmedDraft() {
604:           let record = getAfter(/databases/$(database)/documents/templateVerifications/$(verificationId)).data;
605:           return record.status == 'draft' && record.setsLockedAt != null && record.sampleConfirmedAt != null;
606:         }
607:         allow read: if request.auth != null;
608:         allow create: if canPrepare() &&
609:           isLockedConfirmedDraft() &&
610:           request.resource.data.enteredBy == request.auth.uid &&
611:           request.resource.data.enteredAt == request.time &&
612:           request.resource.data.stepNo is int &&
613:           request.resource.data.stepNo >= 1 &&
614:           request.resource.data.n is int &&
615:           entryId == 's' + string(request.resource.data.stepNo) + '_' + string(request.resource.data.n) &&
616:           request.resource.data.valueText is string &&
617:           request.resource.data.valueText.size() >= 1 &&
618:           request.resource.data.valueText.size() <= 64 &&
619:           ((request.resource.data.kind == 'entry' &&
620:             request.resource.data.n == 1 &&
621:             request.resource.data.correctsEntryId == null &&
622:             request.resource.data.reason == null &&
623:             (request.resource.data.stepNo == 1 ||
624:              exists(/databases/$(database)/documents/templateVerifications/$(verificationId)/entries/$('s' + string(request.resource.data.stepNo - 1) + '_1')))) ||
625:            (request.resource.data.kind == 'correction' &&
626:             request.resource.data.n >= 2 &&
627:             request.resource.data.reason is string &&
628:             request.resource.data.reason.size() > 0 &&
629:             request.resource.data.correctsEntryId == 's' + string(request.resource.data.stepNo) + '_' + string(request.resource.data.n - 1) &&
630:             exists(/databases/$(database)/documents/templateVerifications/$(verificationId)/entries/$(request.resource.data.correctsEntryId))));
631:         allow update: if false;
632:         allow delete: if canPrepare() &&
633:           !existsAfter(/databases/$(database)/documents/templateVerifications/$(verificationId)) &&
634:           get(/databases/$(database)/documents/templateVerifications/$(verificationId)).data.status == 'draft';
635:       }
636:
637:       // FR8: one confirmation of a formula against the calibration procedure; never changed.
638:       match /cpConfirmations/{confirmationId} {
639:         allow read: if request.auth != null;
640:         allow create: if canApprove() &&
641:           getAfter(/databases/$(database)/documents/templateVerifications/$(verificationId)).data.status in ['draft', 'prepared'] &&
642:           request.resource.data.confirmedBy == request.auth.uid &&
643:           request.resource.data.confirmedAt == request.time &&
644:           request.resource.data.itemKey is string &&
645:           request.resource.data.n is int &&
646:           confirmationId == request.resource.data.itemKey + '_' + string(request.resource.data.n) &&
647:           request.resource.data.conforms is bool &&
648:           request.resource.data.cpClause is string &&
649:           request.resource.data.cpClause.size() > 0 &&
650:           ((request.resource.data.n == 1 && request.resource.data.reason == null) ||
651:            (request.resource.data.n >= 2 &&
652:             request.resource.data.reason is string &&
653:             request.resource.data.reason.size() > 0 &&
654:             exists(/databases/$(database)/documents/templateVerifications/$(verificationId)/cpConfirmations/$(request.resource.data.itemKey + '_' + string(request.resource.data.n - 1)))));
655:         allow update: if false;
656:         allow delete: if canPrepare() &&
657:           !existsAfter(/databases/$(database)/documents/templateVerifications/$(verificationId)) &&
658:           get(/databases/$(database)/documents/templateVerifications/$(verificationId)).data.status == 'draft';
659:       }
660:     }
661:
662:     // Template Verification Ranges (Phase 80H) - the ranges a new verification
663:     // of a template is generated from: one document per template (id =
664:     // templateId), the TemplateRanges as JSON text. Read: any authenticated
665:     // user. Create and update: recorderTemplates.edit (the ranges belong to the
666:     // template's set-up). Never deleted: a verification keeps its own copy of
667:     // the ranges it used (V50), and nothing removes them.
668:     match /templateVerificationRanges/{templateId} {
669:       function callerRole() {
670:         return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
671:       }
672:       // Fails CLOSED (ADR-005, Phase 5d; the customers block's helper).
673:       function callerHasPermission(action) {
674:         let role = callerRole();
675:         return exists(/databases/$(database)/documents/roles/$(role)) &&
676:           action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
677:       }
678:       // FR9
679:       allow read: if request.auth != null;
680:       allow create, update: if request.auth != null &&
681:         callerHasPermission('recorderTemplates.edit') &&
682:         request.resource.data.templateId == templateId &&
683:         request.resource.data.rangesJson is string &&
684:         request.resource.data.updatedBy == request.auth.uid &&
685:         request.resource.data.updatedAt == request.time;
686:       allow delete: if false;
687:     }
688:
```

### 3.5 Files newer than the prompt, outside docs/

```
$since = (Get-Item docs\PHASE_80H_PROMPT_VERIFICATION_STORAGE.md).LastWriteTime     -> 11/18/2026 11:55:25
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
  Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) } |
  ForEach-Object { "{0}  {1}" -f (Get-Item $_).LastWriteTime.ToString('HH:mm:ss'), $_ }
(run after the final full run and the build)
13:39:37  src/services/__tests__/phase80hVerificationRecord.test.ts
13:41:43  src/services/__tests__/phase80hVerificationService.test.ts
12:57:50  src/services/templateVerification/defaultRanges.ts
13:39:37  src/services/templateVerification/verificationRecord.ts
13:39:37  src/services/templateVerificationService.ts
12:39:49  src/types/templateVerification.ts
13:15:28  firestore.rules
12:58:03  src/services/roleService.ts
12:58:03  src/types/index.ts
```

These are exactly the nine code files the prompt allows. The tenth, this RESULT, is in docs/. `npm run build` wrote
`dist/`, which git ignores.

---

## 4. Task 1: the gate (passed)

### 4.1 1a: the CoverageReport fields buildSamplePlan reads

Every line of samplePlan.ts that names `report` (`grep -n "\breport\b"`):

| Line | Code | Field read |
|---|---|---|
| 485 | `function placedCandidates(prepared: Prepared, report: CoverageReport)` | (parameter) |
| 487 | `if (report.templateId !== template.id) {` | templateId |
| 488 | the error text `the report is of template ${report.templateId}, ...` | templateId |
| 492 | `for (const { set } of report.sets) {` | sets[].set |
| 521-522 | `candidateSteps(template, report)` -> `placedCandidates(prepare(template), report)` | (passed on) |
| 639, 641 | `runSamplePlan(template, report)` -> `placedCandidates(prepared, report)` | (passed on) |
| 656 | `templateId: report.templateId,` | templateId |
| 657 | `templateVersion: report.templateVersion,` | templateVersion |
| 658 | `seed: report.seed,` | seed |
| 659 | `sets: report.sets.filter(({ set }) => ...).map(({ set }) => set),` | sets[].set |
| 660 | `droppedSetIds: report.sets.filter(({ set }) => ...).map(({ set }) => set.setId),` | sets[].set |
| 671-672 | `buildSamplePlan(template, report)` -> `runSamplePlan(template, report).plan` | (passed on) |

Lines 47 and 130 name it only in comments.

**Result.** buildSamplePlan reads templateId, templateVersion, seed and sets[].set, and nothing else. It never reads
covered, notFound, totalOutcomes or newKeys. So there was no STOP. The test pins these lines: if a later change reads
another field, or copies or spreads the report, the test fails.

### 4.2 1b-1g

| Test | Result |
|---|---|
| 1b | **First run: STOP** (§8.1): the template objects are not JSON-safe. **After the ruling, all pass:** the three range sets are JSON-safe and unchanged by a JSON round trip; the reports are JSON-safe, generated from the template object and from its stored form; the template object is refused, with createdAt and updatedAt (Dates) named, and its stored form passes; a template as documentToTemplate reads it (`description: undefined`) is refused, and its stored form drops the key; every value JSON cannot hold is refused, with its path named: NaN, Infinity, -Infinity, undefined (in an object, in a list, and as the value itself), a function, a Date, a Map, a Set, a class instance, an empty slot of a sparse list, a circular reference, a bigint and a symbol; plain values, nested lists, null and -0 (taken as 0) are accepted. |
| 1c | **Force 103, E2309 77, E2658 60 steps.** For each one, `JSON.stringify(planFromSets(stored snapshot, JSON.parse(setsJson), JSON.parse(generatedReportJson)))` is byte for byte equal to `JSON.stringify(buildSamplePlan(template, generateMockupSets(template, ranges)))`. It is also equal when the template object is passed in, as the prompt writes 1c. Generating from the stored snapshot gives the same report and sets, byte for byte. The acceptance criterion is stored as written. buildDraftContent refuses ranges of another template (the generator's check). The V18 refusal was tested with Force and REV always ticked: it lists M_DT#1:false and M_DT#2:false, "not found after 1000 tries". |
| 1d | A whole record (content, plan, 10 set edits, every other field filled) is under 900,000 bytes for each fixture. §4.3 has the bytes. |
| 1e | Unchanged sets give `[]`. One Force value (S01, T row 0, M_U1 30 -> 30.01) gives exactly `directions.T.rows.0.M_U1`. A blank number cell may be filled and a filled one blanked, and a tick box may change. These are refused: another set list (one left out, two swapped, one renamed) and a changed shape (a key added or removed, a row added, a number turned into text, a list into a value). orderLikeGenerated puts the keys back in generated order, so an unedited save keeps the generated JSON byte for byte. **The edit chosen to remove a branch outcome:** S11, C row 1, M_PT 0.0005 -> 25. planFromSets refuses it, because M_B20#0:true is no longer covered. The S01 edit keeps coverage and gives a full plan: totals items 57, outcomes 104, steps 103. |
| 1f | Every value the prompt lists gives the result the prompt states: <ul><li>agree: step 19 (5.399999999999999 / '5.4'), step 54 (-0.0011114999999999999 / '-0.0011115'), step 31 (0 / '0'), 1 / '1.000000005', and 'N/A' / 'N/A';</li><li>disagree: 0 / '0.000001', 1 / '1.00000002', and 'N/A' / 'n/a';</li><li>a number against '-' disagrees, with the reason 'not a number';</li><li>'1e-3' is taken as a number.</li></ul>An app value that is neither text nor a finite number makes compareHandValue throw. Every plan step of the three fixtures agrees with the text of its own app value. |
| 1g | These all hold: <ul><li>all agree and all conform: allAgree true;</li><li>one step disagrees: it is listed, and allAgree is false;</li><li>a correction replaces the typed value;</li><li>one formula does not conform: it is listed, and the latest confirmation counts;</li><li>a step with no entry, or a formula with no confirmation, is refused;</li><li>stray steps, stray items and duplicate numbers are refused.</li></ul> |

### 4.3 Record bytes (1d, documentBytes of the whole record)

| Fixture | Record | planJson | snapshotJson | generatedReportJson | setsJson |
|---|---|---|---|---|---|
| Force ISO 7500-1 Rev.3 | **255,706** | 83,951 | 25,887 | 20,346 | 16,386 |
| Crosshead E2309 Rev.2 | **201,340** | 59,057 | 14,804 | 12,088 | 8,677 |
| Crosshead E2658 | **178,050** | 42,060 | 14,141 | 7,967 | 6,159 |

These are measured as stored, as JSON text inside the record. Escaping makes the text larger than the plain JSON: the
Force plan is 73,175 bytes as JSON and 83,951 as JSON text.

### 4.4 The gate runs

- **Run 1: 52/54.** Both failures were in the test, not in the module:
  - 1a: my pattern also caught `report` inside the error text at :488. The test now pins the three lines that pass
    the report on.
  - 1f: my expected message text was wrong. It is now the module's real message.
- **Run 2: 54/54.**
- After that, the gate file plus the three role test files gave 4 files / 83 tests passed. That run checked that the
  Task 2 lines broke no role test.

---

## 5. Task 2-3: the API as written, and every refusal

### 5.1 Task 2

**a. The data model.** `src/types/templateVerification.ts` holds the data model with the prompt's names: no name was
changed. `ACCEPTANCE_CRITERION` is
`{ relativeLimit: 1e-8, zeroHandAbsoluteLimit: 1e-8, text: 'identical', calculatorMinDigits: 10 } as const`.

**b and c. The permissions.** See §3.2 and §3.3. The test checks two things:
- ALL_PERMISSIONS has exactly the two entries, with the approved descriptions;
- the admin default has both, and the Standard user default has neither.

**d. The default ranges.** `defaultRanges.ts` is an exact copy of fixture lines 126-163, 170-321, 58-59 and 325-484,
with `export` removed from the copied constants. The copy and the fixture lines were compared and are identical.
The file:
- has one import, `import type` from `./mockupRanges`. There is no `__tests__` import.
- exports only `DEFAULT_TEMPLATE_RANGES`: Force ISO 7500-1 Rev.3, Crosshead Displacement ASTM E2309 Rev.2, and
  Crosshead Speed ASTM E2658.
- leaves out MOCK_FORCE_STANDARD_KEYS (:164-169) and MOCK_DMN_KEY (:322-324), because the ranges do not use them.

The test checks that each set `toStrictEqual`s FORCE_RANGES / E2309_RANGES / E2658_RANGES with the same JSON, and is
not the same object. Their templateIds are the fixtures' ids. The fixture file did not change.

### 5.2 `verificationRecord.ts` (pure: no Firebase, no React, no clock, no Math.random)

| Export | What it does |
|---|---|
| `verificationIdOf(templateId, version, correctionNo)` | `${templateId}_v${version}`, plus `_c${n}` when n >= 2 |
| `entryIdOf(stepNo, n)` / `confirmationIdOf(itemKey, n)` | `s${stepNo}_${n}` / `${itemKey}_${n}` |
| `assertJsonSafe(value, what)` | throws `<what> is not JSON-safe: <paths>.`, or `... <path> changes in a JSON round trip.` |
| `buildDraftContent(template, ranges): DraftContent` | `{ snapshotJson, rangesJson, seed, generatedReportJson, acceptanceCriterionJson, setsJson }`. snapshotJson = JSON.stringify(template); the sets are generated from JSON.parse(snapshotJson) (the ruling); assertJsonSafe on the stored snapshot, the ranges and the report; refuses V18 |
| `diffSets(generated, edited): SetDifference[]` | `{ setId, path, originalJson, valueJson }` per changed leaf |
| `orderLikeGenerated(generated, edited)` | the edited sets with the generated key order |
| `planFromSets(template, sets, generatedReport): SamplePlan` | the report rebuilt as the prompt says (newKeys []), then buildSamplePlan; refuses app values that are neither text nor finite; assertJsonSafe |
| `MAX_HAND_VALUE_LENGTH = 64`, `handValueTextIssue(valueText)` | null, or why the text cannot be stored |
| `HAND_NUMBER_PATTERN`, `compareHandValue(valueText, appValue)` | `{ agree, relativeDifference, reason }` (V46) |
| `latestEntries`, `latestConfirmations`, `conclusionOf(plan, entries, confirmations, inventory)` | the latest n counts; returns VerificationConclusion |

### 5.3 `templateVerificationService.ts`

**How every write works:**
- Each write is one `runTransaction`, with all reads first.
- Every check runs before any write.
- Every write except deleteDraft returns the record (or the entry or confirmation) read back.

**Exports:** TEMPLATE_VERIFICATIONS_COLLECTION, TEMPLATE_VERIFICATION_RANGES_COLLECTION,
VERIFICATION_ENTRIES_SUBCOLLECTION ('entries'), VERIFICATION_CONFIRMATIONS_SUBCOLLECTION ('cpConfirmations'),
MAX_VERIFICATION_TEXT_LENGTH (300), MAX_TRANSACTION_WRITES (500), StoredTemplateRanges, FormulaConfirmationInput, and
`templateVerificationService`.

**Size.** No record is written over MAX_DOSSIER_DOCUMENT_BYTES. That limit and documentBytes are imported from
`./validationDossierBuild`, not copied.

| Function | Checks (beyond §5.4's shared ones) | Writes |
|---|---|---|
| `getRanges(templateId)` | strict read | - |
| `saveRanges(templateId, ranges, uid)` | ranges given; ranges.templateId == templateId; assertJsonSafe; size | `templateVerificationRanges/{templateId}` = `{ templateId, rangesJson, updatedAt: serverTimestamp(), updatedBy }` |
| `createDraft(templateId, version, uid)` | the version is published (recorderTemplateService.getVersion) and is what it says; the record does not exist; ranges stored, readable and of this template; buildDraftContent; size | the record: content, nulls, `setEdits []`, correctionNo 1, supersedes null, createdAt = updatedAt = serverTimestamp() |
| `createCorrection(templateId, version, reason, uid)` | reason trimmed, not blank; no draft or prepared record of the version; an approved one exists; the new id is free; the superseded record is still approved and of this version | as createDraft, with correctionNo = 1 + the highest of the version, supersedes = the newest approved, correctionReason = the reason |
| `saveSets(id, sets, uid)` | draft; not locked; diffSets | setsJson (generated key order), setEdits, updatedAt, updatedBy |
| `lockSets(id, uid)` | draft; not locked; planFromSets | setsLockedAt (serverTimestamp), setsLockedBy, planJson, updatedAt, updatedBy |
| `confirmSample(id, uid)` | draft; locked; not yet confirmed | sampleConfirmedAt (serverTimestamp), sampleConfirmedBy |
| `setCalculator` / `setPlatformValidationReport` / `setCorrectionReason (id, text, uid)` | draft; trimmed, 1-300 characters; the reason only on a correction | the text, trimmed |
| `submitEntry(id, stepNo, valueText, uid)` | draft; locked; sample confirmed; 1 <= stepNo <= steps; `s{k}_1` absent; step k-1 entered (V7); text rule | `entries/s{k}_1`, kind 'entry', enteredAt serverTimestamp |
| `submitCorrection(id, stepNo, valueText, reason, uid)` | as submitEntry, but the step has an entry; reason trimmed, 1-300 | `entries/s{k}_{latest+1}`, kind 'correction', correctsEntryId = the latest |
| `confirmFormula(id, itemKey, input, uid)` | draft or prepared; key in the snapshot's inventory; conforms a boolean; cpClause 1-300; note null or 1-300; description 1-300 for a function, else null; reason null for n = 1, 1-300 from n = 2 | `cpConfirmations/{key}_{n}`, numberFormatJson from the inventory item, confirmedAt serverTimestamp |
| `signPrepared(id, signature, uid)` | draft; sample confirmed; `s{k}_1` exists for every plan step; calculatorUsed and platformValidationReport set; a correction has its reason; the signature (§5.4) | status 'prepared', preparedSignature |
| `approve(id, signature, uid)` | prepared; a preparer signature exists; uid is not the preparer (V49); uid entered no hand value (V43); every inventory item has a confirmation, and every latest one is by uid (V43); conclusionOf; the signature. Every entry and confirmation is read by id inside the transaction | status 'approved', approvedSignature, conclusionJson |
| `deleteDraft(id, uid)` | draft; at most 500 deletions | deletes every entry, every confirmation and the record, in one transaction (V55) |
| `get(id)`, `listForTemplate(templateId)`, `getEntries(id)`, `getConfirmations(id)` | strict reads (§5.4) | - |

**Sort order of the readers:**
- listForTemplate: by version, then correctionNo.
- getEntries: by stepNo, then n.
- getConfirmations: by itemKey, then n.

### 5.4 Every refusal the service makes

**How a refusal reads:**
- Every refusal is one sentence: `<subject> <action>: <why>. Nothing was written.`
- The subject is one of these:
  - `Template verification '<id>'`
  - `The ranges of template '<templateId>'`
  - `A correction of template '<templateId>' version <v>`
- The action names the function: 'was not created', 'were not saved', 'cannot take edited test sets',
  'cannot have its test sets locked', 'cannot have its sample confirmed', 'cannot take the calculator used',
  'cannot take the Platform Validation Report', 'cannot take the reason for the correction',
  'cannot take a hand value for step N', 'cannot take a correction of step N',
  "cannot take a confirmation of formula 'K'", 'cannot be signed by the preparer', 'cannot be approved',
  'cannot be deleted'.

**Shared refusals (all functions):**
- `<the record id / the template id / the formula key> "<value>" is not a document id` (empty, not text, or contains
  `/`).
- `no signed-in user was given`.
- `the version <v> is not a whole number of 1 or more`.
- `it does not exist`.
- The status of the record:
  - `it is approved, and an approved record never changes (start a correction instead)`;
  - `it is prepared (signed by the preparer), and only a draft can be changed or deleted`;
  - `it is a draft; the preparer signs it first`.
- `its test sets were locked at <ISO time> by '<uid>', and locked sets never change`.
- `its test sets are not locked yet, so it has no plan`.
- `its sample (the plan) is not confirmed yet`.
- `its plan has steps 1 to <n>`.
- `the record would be <B> bytes, over the 900000 a record document may hold`.
- Text: `<what> is not text`, `<what> is blank`, or `<what> is <L> characters, over the 300 allowed`.
- A signature:
  - `no signature was given`;
  - `the signature is of user '<x>', not of the user signing ('<uid>')`;
  - `the signature has no drawing`;
  - `the signature has no signer name`;
  - `the signature has no valid date`;
  - `the signer position is not text`.
- A stored document that does not read:
  - `<subject> cannot be read: <field> is missing or not of its type.`;
  - `<subject> cannot be read: <field> is not a date.`.

  An entry or confirmation is also refused when its id does not match its stepNo/n or itemKey/n.

**saveRanges:**
- `no ranges were given`
- `they are the ranges of template '<other>'`
- `The range set is not JSON-safe: ...`
- `the document would be <B> bytes, over the 900000 a document may hold`

**createDraft and createCorrection:**
- `version <v> of template '<t>' is not published`
- `the published version document '<id>' is not version <v> of template '<t>' (it holds template '<x>', version <y>)`
- `it already exists (status '<s>')`
- `no ranges are stored for template '<t>' (templateVerificationRanges/<t>); save the ranges first`
- `The ranges stored for template '<t>' cannot be read: ...`
- `The ranges stored for template '<t>' cannot be used: they are the ranges of template '<other>'.`
- the generator's own refusal (for example `Ranges for force-iso-7500-1-rev3: M_B1 is not a typed column. ...`)
- V18: `Template '<t>': the mock-up sets do not cover every branch outcome, so a verification cannot start (V18). Not covered: <key> (not found after <n> tries), .... Widen the ranges and try again.`
- the stored snapshot not JSON-safe

createCorrection also refuses with:
- `'<id>' (<status>) is not approved yet; one open record per version: approve or delete it first`
- `the version has no approved record to correct`
- `it already exists; reload and try again`
- `the record it corrects, '<id>', no longer exists`
- `the record it corrects, '<id>', is not an approved record of this version`

**saveSets:**
- `the sets are not a list`
- `The edited sets are not the generated ones: they are [...], the generated sets are [...]. Sets are edited, never added, removed or reordered.`
- `Set <id>: <where> <was X, is now Y / has N items instead of M / gained 'k' / lost 'k'>. Only values may be edited; ...`
- `The edited test data is not JSON-safe: ...`

**lockSets:** `no plan can be built from its test sets: <the plan builder's reason, e.g. ... not covered: M_B20#0:true>`.

**confirmSample:** `the sample was confirmed already, at <ISO time> by '<uid>'`.

**setCorrectionReason:**
`it is the first verification of its version, not a correction; only a correction has a reason`.

**submitEntry and submitCorrection:**
- `the step number is not a whole number of 1 or more`
- `the hand value cannot be stored as typed: <it is not text | it is empty | it is 65 characters, over the 64 a hand value may hold | it has spaces before or after it; type the value exactly, without them>`
- `the step has a hand value already ('s<k>_1'), which never changes; enter a correction instead`
- `step <k-1> has no hand value yet; hand values are entered in step order (V7)`
- `the step has no hand value to correct`
- `the reason for the correction is not text / is blank / is <L> characters, over the 300 allowed`

**confirmFormula:**
- `no confirmation was given`
- `whether the formula conforms is not yes or no`
- `the CP clause is ...` (text rule)
- `the note is ...` (text rule)
- `the template's inventory has no formula '<k>'`
- `the description of the function (V51) is not text / is blank / is too long`
- `'<k>' is a column, not a function, so it has no description (give null)` (or `is a summary`)
- `the first confirmation of a formula has no reason (give null)`
- `the reason it replaces confirmation <n-1> is ...` (text rule)

**signPrepared:**
- `these steps have no hand value: <k, ...>`
- `the calculator used is not filled in`
- `the Platform Validation Report it relies on is not filled in (R64)`
- `it is a correction without a reason`

**approve:**
- `it has no signature of its preparer`
- `'<uid>' signed it as its preparer, and the approver is someone else (V49)`
- `'<uid>' entered hand values ('s1_1', ...), and the approver enters none (V43)`
- `these formulas have no confirmation against the CP: <k, ...>`
- `the latest confirmation of these formulas is not the approver's: '<k>_<n>', ...; the approver confirms every formula (V43)`
- conclusionOf's refusals: steps with no hand value, stray steps or items, duplicates

**deleteDraft:**
`that is <W> deletions (<E> hand values, <C> formula confirmations and the record), over the 500 writes one transaction may make`.

**If a document cannot be read back after its write**, the error says so:
`... was written but cannot be read back.` By then the write has happened, so this is not a refusal.

### 5.5 Task 5: what the 32 service tests show

**How the tests are set up:**
- Firebase is faked with the shared `./fakeFirestore`. The phase79aDossierStorage.test.ts:10-50 wrapper is copied,
  not imported. It refuses reads after writes and undefined values.
- Three things are added to the wrapper, each documented in the file header:
  1. All serverTimestamp() values of one transaction resolve to one time from a test clock, as Firestore's
     request.time does. The shared fake's `Timestamp.now()` gives a new Date on every `toDate()` call.
  2. A serverTimestamp() that is not a top-level field is refused.
  3. runTransaction calls are counted.
- The Force fixture is published in the fake as version 1, as phase79aDossierStorage.test.ts:639 publishes one.
- The happy path is built once, in stages. Each test starts from the stage it needs: the store is restored from that
  stage.

**5a. The happy path:**
- The steps run in order:
  1. saveRanges, then createDraft, then saveSets (one edit: S01 T row 0 M_U1 30 -> 30.01).
  2. lockSets (103 steps), then confirmSample.
  3. 103 entries in step order by A, each the text of its app value, plus one correction by A: step 19, '5.4', with a
     reason.
  4. 57 confirmations by B (descriptions for the 6 functions poly, cls, cmc, sig2, f0cls and llv), then the calculator
     and the PVR by A.
  5. signPrepared by A, then approve by B.
- Every stored field reads back as given:
  - the ranges as JSON text;
  - the draft content equal to buildDraftContent of the published snapshot;
  - the SetEdit;
  - the plan equal to planFromSets of the locked sets;
  - the 104 entries and the 57 confirmations, field by field;
  - the frozen fields unchanged from the stage that wrote them;
  - both signatures equal to the ones given. The approver's signedDate is stored as a Timestamp of the signed date.
- The conclusion is `{ stepsTotal: 103, stepsDisagree: [], itemsTotal: 57, itemsNotConforming: [], allAgree: true }`.
- saveSets keeps an unchanged SetEdit (its editedBy and editedAt), adds a new one, and drops one whose value went back
  to the generated value.
- A signature whose signerPosition is `undefined` is stored without the key, and reads back without it. Firestore
  refuses undefined values, and DigitalSignature has signerPosition as optional, so the 80I screen may send one.

**5b. Refusals.** For each refusal the whole store (path, write count, data) is compared before and after, and
nothing changed. One extra test shows that the comparison sees a write whose data reads the same.

All the refusals the prompt lists are tested:
- createDraft: without ranges; twice; with stored ranges of another template; with another template's ranges re-keyed
  to this id (the generator refuses "M_B1 is not a typed column").
- saveSets and lockSets after the lock.
- submitEntry: before confirmSample; out of order (step 3 before 2); twice for a step; with a blank, spaced or
  65-character value.
- submitCorrection without a reason.
- confirmFormula: an unknown key; a blank clause; a function without a description.
- signPrepared: with a missing step; with no calculator.
- approve: by A (the preparer); by someone who entered a value; with a missing confirmation; with a confirmation by
  someone else.
- Twelve different writes to an approved record, each one refused.
- deleteDraft of a prepared record.

Further refusals tested beyond the prompt's list:
- createDraft of a version that is not published, or version 0.
- saveRanges: ranges of another template; a NaN value.
- confirmSample twice, or before the lock.
- saveSets: another set list; a changed shape.
- lockSets of sets that lose M_B20#0:true.
- submitEntry outside the plan (step 104) or step 0.
- submitCorrection: of a step with no entry; before the sample is confirmed.
- confirmFormula: a column with a description; a reason on the first confirmation; none on the second; conforms not
  a boolean.
- signPrepared: with no PVR; with another user's signature; with a signature with no drawing.
- approve of a draft.
- The texts: blank; 301 characters; a reason on a first record. A text of 300 characters with spaces around it is
  stored trimmed.
- A missing record.
- No user given.

**5c. deleteDraft:**
- A draft with 104 entries and 57 confirmations is deleted with all 162 documents, in exactly one runTransaction. The
  version and ranges documents stay.
- A draft with no plan yet, and a stray document under it, is deleted too.
- 500 entries plus the record is 501 deletions, so it is refused and nothing is written.

**5d. One wrong step (V54).**
- Step 31 has app value 0 and hand '0.000001'. Approve stores `stepsDisagree: [31]`, `allAgree: false`.
- A formula confirmed as not conforming is listed, and allAgree is false.

**5e. createCorrection:**
- It is refused:
  - when the version has no approved record;
  - while the record is a draft, and while it is prepared;
  - with a blank reason.
- After approval it gives `force-iso-7500-1-rev3_v1_c2`:
  - supersedes `_v1`, with the trimmed reason;
  - content generated afresh: the generated sets, not `_v1`'s edited ones;
  - no entries or confirmations copied;
  - `_v1` unchanged.
- A second correction is refused while `_c2` is open. setCorrectionReason works on `_c2`.

---

## 6. FR1-FR9: the rules lines

All line numbers are in `firestore.rules` as it is now.

**Shared helpers of the record block:**
- callerRole 472-474, and callerHasPermission 475-481 (fails closed, copied from :62-66);
- canPrepare 482-484 and canApprove 485-487;
- changedKeys 510-512.

The nested blocks use these too.

| FR | Rules lines |
|---|---|
| FR1 record read if signed in | 572 |
| FR2 create | 573-589. The first verification is isFirstVerification 488-493. A correction is isCorrection 494-503, with correctsApprovedRecord 504-509 (a get of `supersedes`: status 'approved', the same templateId and version) and correctionReason a non-empty string (501-502). |
| FR3 update in a draft | 590-596: canPrepare, resource status 'draft', updatedBy == uid. Fields that never change: keepsFrozenFields 513-518 (all 14 the prompt lists). Before the lock: isUnlockedDraftUpdate 519-530 (the seven keys; or the lock, its three fields together, setsLockedAt == request.time, setsLockedBy == uid, planJson a string). Once locked: isLockedDraftUpdate 531-539 (sets, lock and plan absent from hasOnly, so unchanged), confirmsSampleOnce 540-545 (from null, == request.time, == uid), and staysDraft 546-548 or becomesPrepared 549-557 (signedByUid == uid, sampleConfirmedAt not null, calculatorUsed and platformValidationReport non-empty strings). |
| FR4 prepared -> approved | 597, isApproval 558-569: canApprove; 'prepared' -> 'approved'; hasOnly the five keys; approvedSignature.signedByUid == uid; uid != preparedSignature.signedByUid; conclusionJson a string; updatedBy == uid. |
| FR5 no other update | 590-597. The update rule has only these two branches: the first needs resource status 'draft', and the second needs 'prepared' -> 'approved'. So a prepared record cannot change in any other way, and an approved record never changes. |
| FR6 delete | 598-599 |
| FR7 entries | 601-635. Read 607. Create 608-630: canPrepare; isLockedConfirmedDraft 603-606 (getAfter: 'draft', setsLockedAt and sampleConfirmedAt not null); enteredBy == uid; enteredAt == request.time; the id `s{stepNo}_{n}` 615. An entry is 619-624 (n == 1, correctsEntryId and reason null). A correction is 625-630 (n >= 2, a reason, correctsEntryId == `s{stepNo}_{n-1}`, which exists). Update never 631. Delete 632-634 (canPrepare, !existsAfter(record), get(record) status 'draft'). |
| FR8 cpConfirmations | 637-659. Read 639. Create 640-654: canApprove; getAfter(record) status in draft/prepared (641); confirmedBy == uid; confirmedAt == request.time; id == itemKey + '_' + string(n) (646); conforms a bool; cpClause a non-empty string; n == 1 with a null reason, or n >= 2 with a reason and `{itemKey}_{n-1}` existing (650-654). Update never 655. Delete as FR7 656-658. |
| FR9 templateVerificationRanges | 662-687, with its own callerRole 669-671 and callerHasPermission 672-677. Read 679. Create and update 680-685: recorderTemplates.edit; templateId == the document id; updatedBy == uid; updatedAt == request.time. Delete never 686. |

### 6.1 Added beyond FR1-FR9

Each of these is stricter than the prompt, and the service already does each one:
- FR2: version is an int (576). createdAt == updatedAt == request.time (587-588).
- FR3 and FR4: updatedAt == request.time on every update (594, 568).
- FR7: stepNo is an int >= 1 and n is an int (612-614). valueText is a string of 1-64 characters (616-618). The step
  order of V7 for a first entry (623-624): step 1, or `s{stepNo-1}_1` exists.
- FR7 and FR8: the parent is checked with getAfter() (604, 641), so the check sees the record as the transaction
  leaves it.
- FR8: itemKey is a string and n is an int (644-645).
- FR9: request.auth != null and rangesJson is a string (680, 683).

### 6.2 What the rules cannot check: the service checks it before writing

- The plan's steps:
  - that every plan step has an entry before signing;
  - that a stepNo is within the plan;
  - that planJson is the plan of the locked sets.
- The inventory:
  - that itemKey is a formula of the snapshot;
  - numberFormatJson taken from the item;
  - a description for a function, and null otherwise.
- At approval:
  - that the approver entered no hand value, including corrections (V43);
  - that the latest confirmation of every item is the approver's (V43);
  - the content of conclusionJson.
- One open record per version, for createCorrection and for createDraft. Rules cannot run a query: the rules only
  check `supersedes`.
- The content of rangesJson:
  - JSON-safe;
  - valid for the generator (checked at createDraft);
  - its inner templateId equal to the document id.
- A hand value with no spaces before or after it. The rules check only the length, 1-64.
- The 300-character limit of the texts. The descriptions, notes and reasons beyond "non-empty".
- The signature's drawing, signer name and date. The rules check only signedByUid.
- A first record keeps correctionReason null. The rules let a draft change correctionReason, as FR3 lists it.
  setCorrectionReason refuses on a first record.
- The 900,000-byte limit. Firestore's own 1 MiB limit applies anyway.
- deleteDraft's limit of 500 writes. Firestore refuses a larger transaction anyway.

### 6.3 Not verified

- **The rules were not compiled or run:**
  - there is no harness, and the prompt says not to add one;
  - no emulator run was made;
  - no `firebase deploy --dry-run` was made, because it contacts the Firebase project.

  So the first compile will be at the 80I deploy.
- **The rules' access-call limit was not checked:** 10 per document request, and 20 for a transaction or batch. I
  expect each write to stay within it: a create touches users, roles, the record and the earlier entry, about 4
  documents. But it has not been tested. That includes a deleteDraft of a few hundred documents, where every delete
  rule reads the same three or four documents and relies on Firestore caching those calls.
- The service was tested only against the fake, not against Firestore.

---

## 7. Final checks (Task 6)

### 7.1 The full runs (`npx vitest run --reporter=dot`)

| Run (start time) | Code | Result |
|---|---|---|
| 1 (13:26) | before the last changes listed below | 304 files and 5508 tests passed, 0 failed, exit 0 (351 s) |
| 2 | final code | I stopped it after about 2 minutes, to add the signerPosition test. No result |
| 3 (13:42) | final code | 304 files and 5509 tests passed. 1 "Unhandled Error": `[vitest-worker]: Timeout calling "onTaskUpdate"`, with no test named. This is the known flaky failure of 80G2 run 1. Exit 1 (499 s) |
| 4 (13:51) | final code, nothing else running | 1 failed and 5508 passed. The failure is in `src/pages/__tests__/phase77WorkEntryPage.test.tsx`, "summary → Save calls createInstrumentLog once and lands on the instrument page with the message". At :276, `findByRole('button', { name: 'Add work entry' })` ran out of time (Testing Library's 1 s default). Exit 1 (437 s) |
| that file alone | final code | 10/10 passed, exit 0 |
| **5 (14:01), final** | final code, nothing else running | **304 files and 5509 tests passed, 0 failed, 0 errors, exit 0** (347 s) |

**The counts.** 304 files = the 302 of the baseline + the 2 new files. 5509 tests = 5416 + 61 (the record tests) + 32
(the service tests).

**phase77WorkEntryPage.test.tsx** is not on the prompt's list of known flaky tests. It is an untracked Phase 77 file,
and this phase did not touch it. It passed in full runs 1, 3 and 5, and alone. In run 4 it failed only because a
wait ran out of time under the load of the full suite. I did not change it.

**What changed after run 1:**
1. The service test wrapper now counts runTransaction calls, and 5c uses the count.
2. The JSON-safety labels were renamed in verificationRecord.ts and the service, so the sentences read right. 'The
   ranges' became 'The range set', and 'The edited sets' / 'The generated sets' became '... test data'. The two test
   expectations changed with them.
3. The signerPosition test was added.

Runs 3-5, tsc and the build all came after the last of these.

### 7.2 tsc and build

- `npx tsc --noEmit`: **exit 0**, no output. It ran after the last source change.
- The two new test files are excluded by tsconfig.json, which leaves out all tests. So a scratch tsconfig in this
  session's scratchpad (it extends the repo's tsconfig, and its files are the two new test files) type-checked them:
  **exit 0**. `--listFilesOnly` confirmed that both files and fakeFirestore.ts were in that check.
- `npm run build` (`vite build`): **exit 0**, with 1072 modules transformed. The warnings are the existing
  dynamic-import and chunk-size ones.
  - No app code imports the new service yet (80I will). So the bundle holds only roleService's three strings:
    `templateVerification.`, `templateVerification.prepare` and `templateVerification.approve`.
  - tsc, not the build, is what checks the new modules.

---

## 8. Where the prompt was wrong, and choices it did not decide

### 8.1 Wrong (one STOP)

**Gate 1b.** Task 1 had buildDraftContent return its content "after assertJsonSafe on template, ranges, report", and
1b said "assertJsonSafe passes on the three range sets, templates and reports". That cannot pass, for two reasons:
- Each fixture template holds `createdAt` and `updatedAt` as Date objects. A probe found 2 issues per fixture.
- A published snapshot, as `documentToTemplate` reads it, holds `description: undefined` (`description || undefined`).
  Its dates are Date objects too.

So assertJsonSafe on the template object refuses every real template. I stopped and asked.

The owner ruled **"Use stored form"**:
- `snapshotJson = JSON.stringify(snapshot)`;
- every calculation (the generator, the plan, the inventory) runs on `JSON.parse(snapshotJson)`;
- assertJsonSafe stays strict and is applied to that stored form.

1c then holds both ways, byte for byte (tested):
- the plan from the stored record equals the 80G2 plan made from the template object;
- generating from the stored form gives the same report and sets.

Nothing else in the prompt turned out wrong. These stated facts were checked and held:
- 165 status lines;
- HEAD 4cf4cb4;
- the recorderTemplateValidations block closing at :445;
- the helper at :62-66;
- the standardUser exclusion beside :132;
- the 1f values of PHASE_80G2_RESULT §5.5;
- 57 inventory items;
- 103 Force steps;
- the wrapper at phase79aDossierStorage.test.ts:10-50 (a comment at 10-13 and `vi.mock` at 14-49).

### 8.2 Not decided by the prompt: what was chosen

1. **Ruling A of gate 1b:** see 8.1. The record does not store the inventory. Approve and confirmFormula rebuild it
   from snapshotJson. snapshotJson never changes, so the inventory cannot drift.
2. **saveSets keeps an earlier SetEdit** when its setId, path, valueJson and originalJson are unchanged. A value edited
   back to its generated value has no difference, so its SetEdit goes. Edits are stored in set order, then key order.
3. **saveSets stores the sets in the generated key order** (orderLikeGenerated). So an unedited save keeps the
   generated JSON byte for byte.
4. **SetEdit.editedAt is the client's clock** (`Timestamp.fromDate(new Date())`), as the model's comment says.
   Firestore cannot hold serverTimestamp() inside a list. The rules do not check editedAt.
5. **Texts** (calculator, PVR, correction reason, CP clause, note, description, the reasons) are trimmed. They must be
   1-300 characters after trimming, and they are stored trimmed. **Hand values are never trimmed:** a value with
   spaces before or after it is refused, so the record keeps exactly what was typed.
6. **createCorrection:**
   - correctionNo = 1 + the highest correctionNo of the version, over every record;
   - supersedes = the approved record with the highest correctionNo.

   The check for an open record uses a query outside the transaction. The transaction then refuses an id that already
   exists. Two people correcting at once therefore get one `_c{n}`, and the second gets "already exists; reload and
   try again".
7. **setCorrectionReason only on a correction.** signPrepared also refuses a correction without a reason.
8. **confirmFormula does not wait for the lock or the sample.** The prompt says only "draft or prepared", and the
   inventory exists from the snapshot.
9. **approve with disagreements.** Approve goes ahead when steps disagree or formulas do not conform. The conclusion
   records it (V54, as 5d asks).
10. **The approver "entered no hand entry"** includes corrections. A confirmation chain may hold earlier confirmations
    by others, as long as the latest is the approver's.
11. **deleteDraft also deletes stray documents** under the record that no chain id names. It finds them by query
    before the transaction.
12. **Strict reads.** A stored record, entry, confirmation or ranges document with a missing field, or a field of the
    wrong type, is refused ("cannot be read"). It is not repaired.
13. **The signature check** needs signedByUid == uid, a drawing, a signer name and a valid date. signerPosition is
    optional text.
14. **createDraft and createCorrection** refuse a published-version document whose snapshot id or version differs
    from its name.
15. **saveRanges** writes in a write-only transaction. It refuses a NaN or other value that is not JSON-safe, and a
    document over 900,000 bytes.
16. **templateName** = the published snapshot's name.
17. **The default ranges file** has no `export` on the copied constants, so the module's only export is
    DEFAULT_TEMPLATE_RANGES. MOCK_FORCE_STANDARD_KEYS and MOCK_DMN_KEY were left out because the ranges do not use
    them.
18. **The rules additions** of §6.1.
19. **The Task 5 test wrapper additions** of §5.5: the test clock, nested serverTimestamp() refused, and the
    transaction count.
20. **The 1e edit that removes an outcome:** S11 C row 1 M_PT 0.0005 -> 25 (M_B20#0:true). The set edits used in
    the tests (S01 M_U1 30.01, S02 M_U1 12.5) are test inputs only. No set, seed, budget or range was changed to make
    a test pass.

---

## 9. What 80H2, 80I and 80J need from this phase

### 80I (the screen)

**Deploy and roles:**
- Deploy these rules with the screen. They have never been compiled (§6.3), so the first deploy is also the first
  compile.
- Then tick `templateVerification.prepare` and `templateVerification.approve` in Settings -> Roles. The defaults give
  both to admin only, and existing role documents get them only when ticked.

**The template id for the ranges.** The default ranges carry the fixtures' template ids:
- `force-iso-7500-1-rev3` (fixture :272);
- `crosshead-astm-e2309-rev2` (:354);
- `crosshead-astm-e2658` (:444).

A published template may have another id. saveRanges refuses ranges whose templateId differs from its argument, and
createDraft refuses stored ranges of another template. So the screen must:
1. Take the template id from the published version the user picks: `RecorderTemplateVersion.templateId`, the same as
   its `snapshot.id`.
2. Let the user pick which default applies, by its label.
3. Save `{ ...DEFAULT_TEMPLATE_RANGES[i].ranges, templateId: publishedTemplateId }` with saveRanges.
4. Then call createDraft.

A wrong pick fails safely. createDraft runs the generator on the published snapshot, and its range check refuses
ranges that do not fit. A test re-keyed the E2309 ranges to the Force id and got "M_B1 is not a typed column". A
published template whose columns differ from the fixture can also leave outcomes not found. createDraft then refuses
with the V18 list, and the screen needs a way to edit the ranges and save them again.

**Wait times:**
- createDraft takes about 2 s in the test (the generator) and lockSets about 1 s. The screen should show that it is
  working.
- 103 hand values are 103 transactions.

**The screen's flow:**
- Show only the next step to enter (V7), and corrections with their reasons.
- The approver may confirm formulas in draft or prepared. Then approve.
- Pass the signed-in uid as `uid`. A signature needs `signedByUid` equal to it.
- Show the service's refusal sentences as they are: each names the record and the reason.

### 80H2 (evidence files)

The record has no file field. Adding one means changing three places:
1. the TemplateVerification type and the service's strict reader (RECORD_TEXT_FIELDS etc.);
2. the rules: keepsFrozenFields, and the two hasOnly lists of isUnlockedDraftUpdate and isLockedDraftUpdate. A field
   that is not in a hasOnly list cannot be written: the update is refused;
3. Storage rules for the files.

Approved records never change, so evidence must be attached before signPrepared. Otherwise it needs its own collection
with its own rules. The PVR is text only for now.

### 80J (the report)

**What the report reads:**
- `get` and `listForTemplate`, for the correction chain: supersedes, correctionNo and correctionReason.
- `getEntries`, sorted by step then n, with latestEntries for each step's value.
- `getConfirmations`, sorted by item then n, with latestConfirmations.
- `compareHandValue(latest.valueText, step.appValue)`, for each step's agree, relativeDifference and reason. It is
  measured against `acceptanceCriterionJson` as stored.
- `buildCalculationInventory(JSON.parse(snapshotJson))`, for the formula list.
- `planJson`, for the steps.
- `setEdits`, for the audit trail of the test data.
- `conclusionJson`, for the result.
- the two signatures.

**Dates.** The record has no approvedAt. The approval time is updatedAt of the approved record, which never changes
again. approvedSignature.signedDate is the signer's own date, sent by the client.

---

## 10. Files read beyond the prompt's list, and why

- `src/services/__tests__/fakeFirestore.ts`, all of it: to build the Task 5 wrapper on the shared fake. I needed its
  serverTimestamp and Timestamp behaviour, getDocs with a query, the write counter and retries.
- `src/services/__tests__/phase79aDossierStorage.test.ts` at :10-50, :51-135 and :620-675: the wrapper the prompt
  names, plus the publishVersion and storeCopy helpers, copied.
- `src/services/recorderTemplateService.ts`: getVersion (:878) and documentToTemplate, for createDraft. That code is
  where the `description: undefined` of gate 1b comes from.
- `src/types/index.ts`: PermissionAction, DigitalSignature (:192) and RecorderTemplateVersion (:1270).
- `src/services/validationDossierBuild.ts`: the documentBytes and MAX_DOSSIER_DOCUMENT_BYTES exports.
- `src/services/firebase.ts`: its exports, for the service imports.
- `tsconfig.json`: it excludes test files. So a scratch tsconfig outside the repo type-checked the two new test files
  as well: exit 0.
- `src/components/RoleManagementModal.tsx`, grep only: to confirm that the new category shows with no change.
- The 80F/80G/80G2 modules (calculationInventory.ts, mockupGenerator.ts, mockupInputSet.ts, mockupRanges.ts,
  samplePlan.ts), for their types and functions. They were read only and are unchanged.
- `src/services/__tests__/fixtures/templateVerificationRanges.ts`, `forceIso7500Rev3Template.ts`,
  `crosshead*Template.ts`: the fixtures. Unchanged.
- This session's own transcript: the session's context was compacted mid-phase, and §1 quotes the pre-work output
  from it.

Scratch files (probes, the rules copy, the scratch tsconfig and the test logs) are in this session's scratchpad,
outside the repo. Nothing was put in `src/`.
