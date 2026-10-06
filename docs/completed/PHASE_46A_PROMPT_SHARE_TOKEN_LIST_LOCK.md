# Phase 46A — Stop anyone from listing every customer-signing link

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
This is a one-rule security change. It is small, but a rules mistake either leaks data
or breaks the customer signing page. Rules cannot be executed on this machine (no
emulator/JRE), so the proof is a careful read plus Rules Playground checks that the
owner runs after deploying.

## Context for a fresh session
Jobs-module review, 2026-10-05. The owner approved fixing this first.
Owner decisions are recorded under "Phase 46" in the project notes. This is the
first phase of that series.

Verified facts (read 2026-10-05 from `C:\Users\seela\Desktop\LIMS-New`; locate by
CONTENT, report actual lines):
1. `firestore.rules:830-832` `match /jobShareTokens/{tokenId}` has
   `allow read: if true;`. In Firestore rules, `read` = `get` + `list`, so any
   unauthenticated client can **list the whole collection**. Each token document carries
   a `jobSnapshot` (customer, contact, equipment) built at
   `src/services/jobShareTokenService.ts:97-120`.
2. Unauthenticated access in code is by document id only: `CustomerSignPage.tsx` imports
   `getShareToken`, `getShareTokenRaw`, `signShareToken` (:12-17); `getShareToken` (:136)
   and `getShareTokenRaw` (:164) use `getDoc(doc(db, 'jobShareTokens', tokenId))`.
3. The only query on the collection is `getPendingSignatureForJob`
   (`jobShareTokenService.ts:210-219`, `where('jobId','==',…)`). It is staff-side, and
   no file in `src/` currently calls it.
4. Token ids are random (`crypto.getRandomValues`, `jobShareTokenService.ts:39-42`), so
   allowing `get` by id stays safe.
5. The create, update (unauthenticated signature-only) and delete rules in the same
   block (:835-855) are correct as they are and must not change.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46A_PROMPT_SHARE_TOKEN_LIST_LOCK.md — this file
  - firestore.rules — ONLY the jobShareTokens block (near :824-856)
  - src/services/jobShareTokenService.ts — to confirm facts 2-4

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Uncommitted Phase 45 work is
expected. Do not commit, stash, restore or clean anything.

## Task 1 — Gate: confirm nothing unauthenticated lists the collection
Search src/ for 'jobShareTokens' and for every import of jobShareTokenService. List each
read and say whether it is a get-by-id or a query, and whether it can run without
sign-in. Expected: unauthenticated = get-by-id only (CustomerSignPage). If any
unauthenticated QUERY exists, STOP and report.

## Task 2 — The rule
In the jobShareTokens block, replace
    allow read: if true;
with
    allow get: if true;
    allow list: if request.auth != null;
and update the comment above it so it says why: the sign page opens one token by its
random id, and listing would expose every job snapshot. Change nothing else in the file.

## Task 3 — Baseline unchanged
`npm test` and `npx tsc --noEmit`. Expected 99 files / 2062 tests, clean (rules are not
covered by tests; this only proves nothing else moved).

## Task 4 — Report
docs/PHASE_46A_RESULT.md: pre-work, the Task 1 list, the exact `git diff firestore.rules`,
test counts, and a short **Rules Playground checklist for the owner** (Firebase Console →
Firestore → Rules → Rules Playground), each with the expected answer:
  a. get  /jobShareTokens/anyId   — unauthenticated → ALLOW
  b. list /jobShareTokens         — unauthenticated → DENY
  c. list /jobShareTokens         — authenticated   → ALLOW
  d. update /jobShareTokens/anyId — unauthenticated, only customerSignature+used on an
     unused, unexpired token → ALLOW (unchanged behaviour)
Also say plainly that the change takes effect only after
`firebase deploy --only firestore:rules`, which the owner runs.

## Constraints
  - Touch ONLY firestore.rules (that block) and docs/PHASE_46A_RESULT.md.
  - Do NOT touch the customers rule or any other collection (that is Phase 46B).
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46A_RESULT.md` shows the one-block diff and unchanged tests.
2. After the owner deploys the rules, Rules Playground gives ALLOW / DENY / ALLOW / ALLOW
   for checks a-d, and a real signing link still opens.
