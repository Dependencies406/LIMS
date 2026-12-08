# Phase 92 series status — opened 2026-12-07

Series: make the flaky 89A / 89B / 80I tests stable (they failed 7 of 6199 in the Phase 91 run and can fail the hosting
predeploy `npm test`).
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**

| Phase | Work | State |
|---|---|---|
| 92 | Panel: no transient "No records" frame before the first item is chosen; 10 s wait in 89A/89B clickPreview; 90 s test timeout in 4 heavy 80I page files | CLOSED 2026-12-07 — `docs/completed/PHASE_92_PROMPT_FLAKY_TESTS.md`, `docs/completed/PHASE_92_RESULT.md` |

2026-12-07 (92 INTERROGATE, planner chat): read-only diagnosis from test-results/vitest-report.json (Phase 91 AFTER run):
two causes — (1) 89A:407, 89B:538, 89B:554 fail in 0.15-0.32 s: PdfTemplateBuilderPreviewPanel records effect
(:260-262) shows "No records to preview with yet." while itemId is still '' (Fill with still existing), before the real
records request and the automatic Sample; (2) waits too short: 89A clickPreview 1 s default (1.64 s fail), 80I1 3e /
80I2B 4e / 80I3C a hit the 30 s test timeout (30.4 / 30.6 / 40.1 s; 80I3B a passed at 27.4 s).
Owner rulings: fix the panel (not the three test lines); longer timeout only in the 4 80I page files (not vite.config.ts);
89A and 89B clickPreview wait may change (authorised); proof = 6 files × 10 solo runs + full suite × 3.
The planner could not run tests (node_modules are Windows builds).
Repository moved during this chat: commits e1034e1 (15:36 +07) and f158219 (15:38 +07) on feature/trace-ui, HEAD f158219;
the 7 target files are committed there and unchanged (md5 same as before the commits). Prompt updated to expect f158219.
2026-12-07 (92 VERIFY, planner chat): PASSED. Done-when 1: RESULT section 10 (round 2, owner-approved section 8 fix):
60/60 solo runs, 3/3 full suites 337 files / 6199 tests 0 failed, tsc 0, build 0. Planner re-checked on disk: HEAD
f158219, the 7 files' md5 equal RESULT 10.1/4, git diff = 25+/3-, no assertion changed. Planner error owned: the prompt's
Cause 1 was incomplete (the empty frame already existed before any job loaded) and anchors :293/:461 were wrong
(:291/:466); Claude Code's equipment[0]?.id condition accepted (item effect :251-253). 'idle' with no job is never
shown (records part renders only when job is set, :476).
Done-when 2 (planner Chrome check, dev server, read-only, tab closed): Force ISO 7500-1 Certificate -> Preview PDF:
"Loading jobs..." then Fill with switched by itself to "Sample data [placeholders]" with "No records to preview with yet."
(default job SCS-CAL-26054, Item 1 Extensometer, no record). Fill with -> Existing: Job / Item shown with "No records to
preview with yet.". Job -> SCS-CAL-26053: "Loading records..." then Record list (draft 25/11/2026). No console errors.
Still open (not a gate): the 90 s vi.setConfig limit was never reached in any run (slowest 80I test 18.8 s).
Nothing committed or deployed (no rules change; hosting deploy batched per agreement 5).
Next step: Phase 92 CLOSED 2026-12-07. Owner commits the 7 files when he chooses.
