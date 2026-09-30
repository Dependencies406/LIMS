# Phase 38 Result — Dead rules function removed; timezone build ready to ship

Date: 2026-09-07
Branch: `feature/trace-ui` (HEAD `1c00307`)
Status: **COMPLETE.** Rules and function deployed 2026-09-08; live check passed.

One dead function deleted from `firestore.rules`, and the Bangkok-timezone code
from Phase 35D shipped to production. A Standard user generated a certificate
number against the new build on 2026-09-08.

---

## 0. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| Branch | `feature/trace-ui`, HEAD `1c00307` |
| Worktrees | Exactly one: `C:/Users/seela/Desktop/LIMS-New` |
| Dev server | **Not running.** No vite process. |
| Anything from `LIMS-New-Backup` | **None.** |

The four node processes are MCP `server-pdf` helpers, unrelated to this repo:

```
27004  npx-cli.js -y @modelcontextprotocol/server-pdf --stdio
21720  ...\@modelcontextprotocol\server-pdf\dist\index.js --stdio
14984  npx-cli.js "-y" "@modelcontextprotocol/server-pdf" "--stdio"
21964  ...\@modelcontextprotocol\server-pdf\dist\index.js --stdio
```

**The working tree started clean.** Phases 35B–37 are committed at `1c00307`; the
only untracked file was this phase's prompt. That is a change from the last
session and is worth noting, because it means this phase's diff is unambiguous.

---

## 1. Task 1 — the dead `getUserRole()`

### 1.1 The grep, and whether it matched the prediction

```
$ grep -n "getUserRole" firestore.rules
9:      function getUserRole() {
31:      allow create, update, delete: if request.auth != null && getUserRole() == 'admin';
37:          getUserRole() == 'admin'
45:          getUserRole() == 'admin'
106:      function getUserRole() {
112:        return request.auth != null && (getUserRole() == 'admin' || getUserRole() == 'staff');
569:      function getUserRole() {
584:        getUserRole() == 'admin'
592:          getUserRole() == 'admin'
629:      function getUserRole() {
644:        getUserRole() == 'admin'
734:      function getUserRole() {
748:        getUserRole() == 'admin'
765:      function getUserRole() {
778:        isOwner() || getUserRole() == 'admin'
789:      function getUserRole() {
```

**Matches the prompt exactly.** Definitions at 9, 106, 569, 629, 734, 765, 789;
calls at 31, 37, 45, 112, 584, 592, 644, 748, 778. **No call appears after line
789.**

### 1.2 Verified by block, not by line order

Line ordering alone is weak evidence — a call at line 778 *looks* like it belongs
to the definition at 765, but only the brace structure proves it. So every
definition was resolved to its enclosing `match` block by tracking brace depth,
and calls counted only within that same block:

| Function | Line | Enclosing `match` block | Calls in that block |
|---|---|---|---|
| `getUserRole` | 9 | `/users/{userId}` | 31, 37, 45 |
| `getUserRole` | 106 | `/documents/{documentId}` | 112 |
| `getUserRole` | 569 | `/templates/{templateId}` | 584, 592 |
| `getUserRole` | 629 | `/spreadsheets/{spreadsheetId}` | 644 |
| `getUserRole` | 734 | `/pdf_templates/{templateId}` | 748 |
| `getUserRole` | 765 | `/spreadsheet_templates/{templateId}` | 778 |
| **`getUserRole`** | **789** | **`/staffLogs/{staffId}/actions/{actionId}`** | **NONE — dead** |
| `isSafeProfileUpdate` | 16 | `/users/{userId}` | 28 |
| `callerRole` | 54 | `/customers/{customerId}` | 63 |
| `callerRole` | 307 | `/records/{recordId}` | 316, 395, 415, 436 |
| `callerRole` | 506 | `/serviceRequests/{requestId}` | 515 |
| `callerRole` | 650 | `/jobs/{jobId}` | 659 |
| `callerRole` | 794 | `/staffLogs/…` | 803, 816 |
| `callerHasPermission` | 62 | `/customers/{customerId}` | 79 |
| `callerHasPermission` | 315 | `/records/{recordId}` | 352, 360, 378, 390, 395, 398 |
| `callerHasPermission` | 514 | `/serviceRequests/{requestId}` | 535, 536, 539 |
| `callerHasPermission` | 658 | `/jobs/{jobId}` | 679 |
| `callerHasPermission` | 802 | `/staffLogs/…` | 817 |
| `isAdminOrStaff` | 111 | `/documents/{documentId}` | 131, 136, 137, 138 |
| `isAssignedUser` | 116 | `/documents/{documentId}` | 132, 137 |
| `restoreTargetStatus` | 333 | `/records/{recordId}` | 426, 435 |
| `isOwner` | 554 | `/templates/{templateId}` | 583 |
| `isOwner` | 615 | `/spreadsheets/{spreadsheetId}` | 643 |
| `isOwner` | 726 | `/pdf_templates/{templateId}` | 747 |
| `isOwner` | 756 | `/spreadsheet_templates/{templateId}` | 778 |

**`getUserRole` at `:789` is the only unused function in the entire file.** My
reading agrees with the prompt's on every one of the others.

### 1.3 The diff

```
$ git diff --stat firestore.rules
 firestore.rules | 5 -----
 1 file changed, 5 deletions(-)
```

```diff
diff --git a/firestore.rules b/firestore.rules
index 0fb3253..af53d66 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -786,11 +786,6 @@ service cloud.firestore {

     // Staff logs collection - staff can read their own logs, admins can read all
     match /staffLogs/{staffId}/actions/{actionId} {
-      function getUserRole() {
-        let userDoc = get(/databases/$(database)/documents/users/$(request.auth.uid));
-        return userDoc != null && userDoc.data != null ? userDoc.data.role : null;
-      }
-
       function callerRole() {
         return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
       }
```

**0 insertions, 5 deletions.** Post-change checks: braces balanced (147 open /
147 close), and a re-run of the audit reports **zero** unused functions remaining.

---

## 2. Task 2 — the function build pre-flight

### 2.1 The build command

Read from `functions/package.json`: `"build": "tsc"`. Command run:

```
$ cd functions && npm run build

> build
> tsc
```

Clean — `tsc` printed nothing, which is success, under `"strict": true`.

### 2.2 The compiled output carries the timezone

`functions/tsconfig.json` sets `"outDir": "lib"`, so `functions/lib/` is correct.

```
$ grep -rn "Asia/Bangkok" functions/lib/
functions/lib/allocateCertificateNumber.js:216:  // Year and month are evaluated in Asia/Bangkok, not the host timezone
functions/lib/certificateNumberMath.js:32:exports.LAB_TIME_ZONE = 'Asia/Bangkok';
```

The `:32` hit is the real one — an executable export, not a comment. Supporting
evidence that it is actually wired in, not merely present:

```
functions/lib/certificateNumberMath.js:39:  function labYearMonth(d) {
functions/lib/certificateNumberMath.js:41:      timeZone: exports.LAB_TIME_ZONE,
functions/lib/certificateNumberMath.js:61:      const nowLab = labYearMonth(now);        // inside shouldReset

functions/lib/allocateCertificateNumber.js:60:  const certificateNumberMath_1 = require("./certificateNumberMath");
functions/lib/allocateCertificateNumber.js:188: currentYear: configData.currentYear ?? (0, certificateNumberMath_1.labYearMonth)(new Date()).year,
```

So the deployable artefact requires the math module and calls `labYearMonth`.

### 2.3 The tests, and where they live

```
$ npx vitest run src/services/__tests__/certificateNumberGeneratorService.test.ts
Test Files  1 passed (1)
     Tests  18 passed (18)
```

**They live in `src/services/__tests__/certificateNumberGeneratorService.test.ts`
— in the app's suite, not in `functions/`.** That is deliberate and worth being
precise about: `functions/package.json` has **no `test` script**, no test runner
in its devDependencies (`@types/node`, `typescript` only), and no test files. The
app's vitest suite reaches across the package boundary to import
`functions/src/certificateNumberMath.ts` directly, which is the arrangement Phase
35D introduced precisely so this code would not be untested.

What the 18 actually cover:

| Suite | Tests | Covers |
|---|---|---|
| `labYearMonth — the lab clock governs the register (ADR-019 D8)` | 3 | Asia/Bangkok is the zone; an instant that is 2026 in UTC returns **2027** in Bangkok; four-digit year, zero-based month |
| `shouldReset — yearly` | 3 | resets on a previous year; does not on the current one; **resets across the Bangkok new year while UTC is still in the old year** |
| `shouldReset — monthly` | 3 | previous month resets; same lab month does not; never-set resets |
| `shouldReset — never` | 1 | `'never'` and unrecognised policies never reset |
| `nextNumber and formatting` | 2 | increment from `currentNumber`; restart at 1, two-digit year concatenation |
| `twin agreement` | 2 | client and Cloud Function formatters agree character-for-character over 1024 combinations |
| `previewCertificateNumber` | 4 | preview matches; refuses inactive; **writes nothing** |

### 2.4 Nothing else moved

```
$ git status --short
 M firestore.rules
?? docs/PHASE_38_PROMPT_SHIP_TIMEZONE_AND_CLEAN_RULES.md
```

**Exactly one modified tracked file — `firestore.rules` from Task 1.** The build
dirtied nothing: `functions/lib/` is ignored at `.gitignore:55`, and
`git ls-files functions/lib` returns empty, confirming no compiled output is
tracked. No report needed on that front.

### 2.5 Honest limits of this check

Passing tests prove **the maths module handles Bangkok correctly**. They do not
prove the deployed function calls it — §2.2 shows the compiled artefact requires
and calls `labYearMonth`, which is stronger than the tests alone, but it is still
a statement about a file on this disk, not about what is running in
`asia-southeast1`.

Only the deploy in Task 3 changes that, and even then the observable difference
between UTC and Bangkok exists for **seven hours a year** (1 Jan 00:00–07:00
Bangkok). So the assurance available here is exactly this: *the code is correct
and tested, and after Step 2 the deploy log will name the function as updated.*
The timezone behaviour itself will not have been verified in production, and this
document does not claim it has.

---

## 3. Task 3 — the deploy, as run by the owner (2026-09-08)

All four steps completed. Output pasted verbatim below, then compared against the
prediction made in §3 before it was run.

### Step 1 — rules

```
PS C:\Users\seela\Desktop\LIMS-New> firebase deploy --only firestore:rules

=== Deploying to 'scs-lims'...

i  deploying firestore
i  firestore: ensuring required API firestore.googleapis.com is enabled...
i  firestore: reading indexes from firestore.indexes.json...
i  cloud.firestore: checking firestore.rules for compilation errors...
+  cloud.firestore: rules file firestore.rules compiled successfully
i  firestore: uploading rules firestore.rules...
+  firestore: released rules firestore.rules to cloud.firestore

+  Deploy complete!
```

#### My prediction was WRONG

I predicted: *one warning disappears, two remain, and the two remaining are about
something other than unused functions.*

What actually happened: **all three warnings are gone.** The output contains no
`[W]` line at all — the rules now compile clean.

The part of the analysis that held up is the part that was actually checked: the
brace-scoped audit found exactly one unused function, deleting it left zero, and
the file now compiles without warnings. Those facts are consistent.

The part that failed was an inference layered on top of a premise I could not
verify — "three warnings before" came from the phase prompt, and I reasoned from
it as though the count were established. It was not. I never saw that output.
Three warnings attributable to one function is entirely ordinary (a compiler
reporting a multi-line construct, or the same finding surfaced per line), and had
I noticed the count was hearsay I would have predicted a range rather than a
number.

**Lesson worth keeping: a prediction is only as good as its weakest input, and
the weakest input here was the one I did not gather myself.** The outcome is
better than predicted, which is luck, not vindication.

No finding remains to chase: there are no leftover warnings to identify.

### Step 2 — the function

First attempt failed at source discovery — the same flaky step seen in Phase 35C:

```
i  functions: Loading and analyzing source code for codebase default to determine what to deploy
Serving at port 8394

Error: User code failed to load. Cannot determine backend specification. Timeout after 10000.
```

Second attempt, unchanged code, succeeded:

```
i  functions: packaged C:\Users\seela\Desktop\LIMS-New\functions (71.24 KB) for uploading
+  functions: functions source uploaded successfully
i  functions: updating Node.js 22 (2nd Gen) function allocateCertificateNumber(asia-southeast1)...
+  functions[allocateCertificateNumber(asia-southeast1)] Successful update operation.

+  Deploy complete!
```

This confirms again that the 10-second discovery timeout is **flaky, not
deterministic** — identical source, two different outcomes, one minute apart. It
is a Windows CLI issue, not a fault in this codebase. If it recurs, run the
command again before investigating anything.

**Verified independently of the CLI's own success message:**

| | Before | After |
|---|---|---|
| `updateTime` | `2026-09-06T12:44:23Z` | **`2026-09-08T07:50:51Z`** |
| `firebase-functions-hash` | `b71786b8d771bc68072a04c5c2ce5e9dac139e30` | **`850d411075887c4121d1ea17a8cc21ec5f7e9330`** |
| `state` | ACTIVE | ACTIVE |

The hash is derived from the source, so a changed hash is positive evidence that
**different code is running** — not merely that a deploy command exited zero.

For the record, this is how it was established before the deploy that the
timezone was *not* live: `certificateNumberMath.ts` was written at
2026-09-06 20:15:34 +07 (**13:15:34 UTC**), while the deployed revision dated from
**12:44:23 UTC** the same day — 31 minutes earlier. Code written after a build
cannot be in it.

### Step 3 — the invoker binding

```
PS C:\Users\seela\Desktop\LIMS-New> gcloud run services get-iam-policy allocatecertificatenumber --region=asia-southeast1 --format=json

{
  "bindings": [
    {
      "members": [
        "allUsers"
      ],
      "role": "roles/run.invoker"
    }
  ],
  "etag": "BwZa0BAVV3I=",
  "version": 1
}
```

**Present. No repair needed.** `allUsers → roles/run.invoker` survived this
redeploy, where in Phase 35C it did not (empty policy, `etag: ACAB`, 403 on every
call, two redeploys failing to fix it).

That is worth stating carefully: **one redeploy preserving the binding does not
mean the binding is now reliable.** The 35C failure remains unexplained, and the
cost of checking is one command. Keep checking after every function deploy.

Confirmed independently: the endpoint returns HTTP 401 — the function's own
`unauthenticated` error, so the front door is open and the auth guard is running.

#### What `allUsers` means here, for the record

`allUsers → roles/run.invoker` means **the Cloud Run front door is open to
unauthenticated HTTP.** Anyone on the internet can reach the endpoint.

**The entire security boundary is the `request.auth` check inside the function**
(the first guard in `allocateCertificateNumber.ts`), which throws
`unauthenticated` before touching any data — as the 401 above demonstrates.

This is the accepted design under ADR-019, not an oversight. Firebase callable
functions need the browser's CORS preflight to reach the container, and preflight
carries no auth header; IAM-gated invocation cannot be used by a browser client
signed in with Firebase Auth. Written down here because an assessor will ask.

### Step 4 — the live check

> **Owner, 2026-09-08:** "as standard user I can generate the certificate number."

The whole path works end to end under the role that started this series: the
callable, the invoker binding, the `request.auth` check, the permission model,
and the ledger write. This is the same action that failed with
`Missing or insufficient permissions.` before Phase 35, and it now succeeds for a
technician.

---

## 4. What is now true that was not true before

In the lab's terms.

- ✅ **Production allocates certificate numbers on Bangkok dates.** The deployed
  function now computes the numbering year and month in `Asia/Bangkok`, not UTC.
  The seven-hour window each New Year — 1 Jan 00:00–07:00 Bangkok — in which the
  server would have continued the previous year's series and printed the previous
  two-digit year, while the preview on screen showed the new one, is closed. The
  number issued and the number previewed now agree on every date.
- ✅ **The rules file compiles with no warnings at all.** Not one fewer than
  before, as predicted — none. The one unused function is gone and there was
  never another.
- ✅ **A Standard user can take a certificate number**, confirmed live today.

---

## 5. What remains unverified

Plainly, because a reader would otherwise assume these were covered.

1. **`firestore.rules` still has no executable test on this machine.** Testing
   rules needs the Firebase emulator, which needs a JRE this machine does not
   have (ADR-019, rejected alternatives). Every rule in that file — Phase 36's
   four permission gates and this phase's deletion — is **reviewed, not
   executed.** The deletion is about as safe as a rules change gets: it removed a
   function with no callers, proven by brace-scoped analysis, and touched no
   `allow` clause. The clean compile and the successful Step 4 are corroborating,
   not conclusive. "Safe by inspection" is still not "tested".

2. **The Bangkok/UTC difference was not observed in production, and cannot be
   until 1 January.** It is observable for seven hours a year. What the deploy
   demonstrates is that *new code is running* (changed hash, §3 Step 2); what the
   18 tests demonstrate is that *the maths is right*. Nobody has watched a
   certificate number roll over a New Year boundary in this system.

3. **Step 4 proves the path, not the timezone.** Generating a number exercises
   everything except the one behaviour this phase shipped — because on any
   ordinary day Bangkok and UTC agree on the year.

4. **The invoker binding's reliability is still unexplained.** It held this time
   and did not in 35C. One success is not a pattern. Check it after every
   function deploy.

---

## 6. Still outstanding for the owner

Not part of this phase, but open:

- **Commit** `firestore.rules` and the two Phase 38 documents.
- **Phase 36 §6 — untick five boxes** on *Standard user* (Delete customers,
  Delete jobs, Cancel service requests, Convert service requests to jobs, View
  staff performance dashboard). The card should then read **34 permissions**, not
  39. The deployed rules and the UI already enforce this; the role document is
  simply out of step until changed by hand.
- **Phase 37's three new boxes** — Equipment Control ▸ Delete documents, Staff
  Training ▸ View, Staff Training ▸ Manage. No role holds them, so Administrator
  reads 59 rather than 62. Nothing is broken: those three controls stay disabled,
  exactly as they behaved before. Tick them on Administrator if an admin should
  be able to delete equipment documents and manage training records.

---

## 7. Constraints honoured

- `roleService.ts`, `allocateCertificateNumber.ts`, `certificateNumberMath.ts` —
  **not touched.** They were already correct, only unshipped.
- `EquipmentSpreadsheetModal.tsx` — **not deleted.** Still the owner's decision.
- Nothing deleted that this prompt did not name.
- No `git add`, `commit` or `push`. The owner commits.
- **Nothing deployed by this session.** Every command in §3 was run by the owner.
