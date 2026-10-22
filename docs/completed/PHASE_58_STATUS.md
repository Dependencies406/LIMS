# Phase 58 — Status

| Phase | Scope | Status |
|-------|-------|--------|
| 58A | Recording grid: on-screen keyboard on tablets (`RecordingGrid.tsx`) | **CLOSED 2026-10-22**: RESULT verified by planner (229/3961 → 230/3969 tests, tsc + build pass, mutation check done, only the named files changed). Owner device check passed on iPad and Android: keyboard appears, `-0.5` typed and kept after Save Draft, no keyboard on grey/blue cells, no "one tap behind". Uncommitted (owner commits). |
| 58B | Group the Record inputs checkboxes (`RecordInputsBlock.tsx`) | Run, awaiting owner check. 230/3969 → 231/3976 tests, tsc + build pass, only `RecordInputsBlock.tsx` + new test changed. Prompt error: fixture has INS1–INS6 (not INS1–INS4) and no note text field. See `docs/PHASE_58B_RESULT.md`. |

## Owner decisions (2026-10-22)
- 58A: keyboard only (no bigger touch targets, entry bar or form view). Readings can be negative. Lab uses iPad and Android.
- 58A ruling during the run: `number` cells → numeric keyboard; `text`/`selection` input cells → full keyboard; formula, standard, header, Summary → no keyboard.
- 58B: three automatic groups (Machine condition / Calibration runs / Note), no template change.

## Deploy
Hosting only. No firestore.rules change.
