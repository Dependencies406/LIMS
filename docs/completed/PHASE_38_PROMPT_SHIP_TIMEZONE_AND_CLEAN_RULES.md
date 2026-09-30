# Phase 38 — Ship the timezone fix, and remove the one dead function in the rules

> **RUN THIS AFTER PHASE 37 IS COMPLETE AND COMMITTED.** The tree must be at
> commit `1c00307` (branch `feature/trace-ui`) or later. This phase is small and
> deliberately so: it closes two gaps left open at the end of Phase 37, and
> nothing else.

## Model and effort

**Claude Opus 5 · Effort: Medium**

Neither task is large. Both touch things that cannot be tested by running them on
this machine — a deployed Cloud Function, and `firestore.rules`, which has no
emulator here (no JRE, no `emulators` block in `firebase.json`). So the care goes
into *evidence*, not into volume of change.

**Stop and report, rather than working around, if:**

- The dead-function analysis in Task 1 does not reproduce (i.e. you find a call
  site I missed).
- The rules diff comes out as anything other than the exact lines named.
- Any deploy command fails, or the warning count does not move as predicted.

## Why this phase exists

Two things were left unfinished when Phases 34–37 were committed and pushed.

**1. Production is still running the pre-Bangkok build of the certificate-number
function.** `functions/src/certificateNumberMath.ts:26` sets
`LAB_TIME_ZONE = 'Asia/Bangkok'`, and `allocateCertificateNumber.ts:255-259`
evaluates the year in that zone (ADR-019 D8). That code is in the repository and
in the commit. It has never been deployed. The deployed build evaluates the year
in the host timezone, which on Cloud Functions is **UTC**.

What that costs, in the lab's terms: Bangkok is UTC+7. Between **00:00 and 07:00
Bangkok time on 1 January**, the deployed function still believes it is 31
December of the old year. A certificate allocated in those seven hours would be
numbered into the *previous* year, and the yearly counter reset would be applied
a day late. It is a once-a-year, seven-hour window — which is exactly the kind of
defect that is never found by testing and is found by an assessor reading the
certificate register.

**2. `firestore.rules:789` defines a function nothing calls.** It is the only
one in the file — I checked every definition against every call site before
writing this prompt (see Task 1 for the working). It produces a compiler warning
on every rules deploy, and a file that deploys with warnings trains the eye to
ignore warnings. This file has **no automated test coverage of any kind**, so a
clean compiler output is a meaningful part of what little assurance it has.

---

## Task 1 — Remove the dead `getUserRole()` from the `staffLogs` block

### The finding, and how to confirm it

`firestore.rules:789-792`, inside `match /staffLogs/{staffId}/actions/{actionId}`:

```
      function getUserRole() {
        let userDoc = get(/databases/$(database)/documents/users/$(request.auth.uid));
        return userDoc != null && userDoc.data != null ? userDoc.data.role : null;
      }
```

The block that follows it gates on `callerRole()` (defined at `:794`) and
`callerHasPermission()` (`:802`) — the Phase 36 pattern. `getUserRole()` is a
leftover from the pattern that block used before Phase 36.

**Confirm before deleting.** `getUserRole` is defined seven times in this file,
once per `match` block, and six of those are live. Rules functions are scoped to
their block, so a call elsewhere does not keep this one alive. Reproduce this:

```
grep -n "getUserRole" firestore.rules
```

Expected: definitions at lines 9, 106, 569, 629, 734, 765, 789; calls at lines
31, 37, 45, 112, 584, 592, 644, 748, 778. Every call sits inside the block of the
definition above it. **No call appears after line 789.** If your grep disagrees
with this in any particular, stop and report rather than deleting.

While you are there, satisfy yourself that no *other* function in the file is
unused, so we know what the remaining deploy warnings (if any) are about. The
other definitions are `isSafeProfileUpdate` (`:16`), `callerRole` (`:54`, `:307`,
`:506`, `:650`, `:794`), `callerHasPermission` (`:62`, `:315`, `:514`, `:658`,
`:802`), `isAdminOrStaff` (`:111`), `isAssignedUser` (`:116`), `restoreTargetStatus`
(`:333`), `isOwner` (`:554`, `:615`, `:726`, `:756`). My reading is that all of
these are called. Report if yours differs.

### The change

Delete those four lines and the blank line that follows them. Nothing else in the
file changes.

### Evidence required

- `git diff --stat firestore.rules` → **1 file changed, 0 insertions, 5 deletions**
  (or 4, if the blank line was already shared). Any insertion at all means
  something went wrong.
- `git diff firestore.rules` pasted into the result document in full. It should be
  short enough to read in one glance.

### What this task does NOT do

It does not deploy. The rules deploy is the owner's, in Task 3, so that the
before/after warning output is captured by the person who can see the console.

---

## Task 2 — Confirm the function build is ready to ship, and nothing else moved

No code changes. This is a pre-flight check, and its output goes in the result
document so that Task 3's deploy has a baseline to compare against.

1. `cd functions && npm run build` (or the project's build script — read
   `functions/package.json` and use what is there). Report the exact command.
2. Confirm the compiled output carries the timezone:
   `grep -rn "Asia/Bangkok" functions/lib/` — expect at least one hit in
   `certificateNumberMath.js`. If `functions/lib/` is not the output directory,
   read `functions/tsconfig.json` for `outDir` and use that.
3. Run the function-side tests and report the count:
   the `certificateNumberMath` tests must pass. State how many, and where they
   live, so the owner can see which behaviour is actually covered.
4. `git status --short` → confirm the only modified file is `firestore.rules`
   from Task 1. A build that dirties tracked files under `functions/lib/` means
   `lib/` is tracked when it should not be; report that, do not "fix" it here.

### Honest limits of this check

Passing tests prove the *maths module* handles Bangkok correctly. They do not
prove the deployed function calls it — only the deploy in Task 3 does that, and
even then the observable difference between UTC and Bangkok exists for seven
hours a year. So the assurance here is: the code is correct and tested, and the
deploy log names the function as updated. State that plainly in the result
document rather than claiming the timezone was verified in production.

---

## Task 3 — The owner's deploy sequence (do not run these; write them out)

Produce these as a numbered checklist in the result document, ready to paste into
**PowerShell** one at a time. PowerShell notes that have already cost this project
time: `curl` is aliased to `Invoke-WebRequest` and rejects `-H`/`-d`; and
PowerShell does not treat `\"` as an escape, so `curl.exe -d "{\"data\":{}}"`
fails. Use `Invoke-RestMethod` with a single-quoted `-Body` if any HTTP call is
needed.

**Step 1 — rules, capturing warnings.**

```
firebase deploy --only firestore:rules
```

Ask the owner to paste the **full** output. Before Phase 38 this deploy emitted
three warnings. Predict what you expect afterwards, based on your Task 1 analysis,
and say so *before* he runs it — then compare. If exactly one warning disappears,
the other two are about something other than unused functions, and identifying
them is a finding for the result document, not a thing to fix in this phase.

**Step 2 — the function.**

```
firebase deploy --only functions:allocateCertificateNumber
```

**Step 3 — the invoker binding, which has failed before.**

`invoker: 'public'` in the function source **does not survive a redeploy**. This
was established the hard way: after an earlier deploy, `allocatecertificatenumber`
had an empty IAM policy (`etag: ACAB`) while `pingfunctions` still held
`allUsers → roles/run.invoker`, and the browser got 403 on every call. Two
redeploys did not fix it; reading the policy did.

So, immediately after Step 2:

```
gcloud run services get-iam-policy allocatecertificatenumber --region=asia-southeast1 --format=json
```

Expected: a binding of `allUsers` to `roles/run.invoker`. If it is absent, or the
policy is empty:

```
gcloud run services add-iam-policy-binding allocatecertificatenumber --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
```

Then re-run the `get-iam-policy` command and confirm.

State clearly, in the result document, that `allUsers` here means *the Cloud Run
front door is open to unauthenticated HTTP*, and that the entire security boundary
is the `request.auth` check inside the function itself. That is the accepted
design (ADR-019), not an oversight — but it is the kind of thing an assessor will
ask about, and the answer should be written down where it can be found.

**Step 4 — the live check that proves the whole path still works.**

Sign in as the **Standard user** and generate a certificate number on the demo job.
It must succeed, exactly as it did after Phase 35D. This one action exercises the
callable, the invoker binding, the auth check, the permission model and the
ledger write together. If it fails, the deploy broke something and Steps 1–3
should be reported before anything else is attempted.

---

## Result document

Write `docs/PHASE_38_RESULT.md` covering:

1. The dead-function analysis — grep output, whether it matched the prediction,
   the diff.
2. The build check — command, compiled-output grep, test counts, `git status`.
3. The deploy checklist as issued to the owner, and, once he has run it, his
   pasted output against your prediction.
4. **What is now true that was not true before**, in the lab's language, not the
   code's: production allocates certificate numbers on Bangkok dates; the rules
   file compiles without the one warning we could account for.
5. **What remains unverified** — say it plainly. The rules file still has no
   executable test on this machine. The Bangkok/UTC difference is observable in
   production for seven hours a year and was not observed.

## Standing constraints

- CLAUDE.md RULE 2 — do not delete anything not named in this prompt. In
  particular, `EquipmentSpreadsheetModal.tsx` stays until the owner decides.
- Do not touch `roleService.ts`, `allocateCertificateNumber.ts` or
  `certificateNumberMath.ts` in this phase. They are correct; they are only
  unshipped.
- Do not run `git` commands that write (`add`, `commit`, `push`). The owner
  commits.
