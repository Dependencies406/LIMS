# ADR-021: Equipment constants are reachable from formulas as `STD_K{n}`

Date: 2026-09-10
Status: Accepted

## Context

A reference standard's uncertainty contributors reached formulas as three
fixed names — `STD_UA`, `STD_UB`, `STD_UC` — resolved from three fixed fields
on the **ConversionEquation** (`uA`/`uB`/`uC`), labelled `A (%)`, `B (%)`,
`C (%)` on the equation form under "ค่าความไม่แน่นอน (%) — Stage D".

Separately, and already in use, every equipment record carries an open-ended
set of named constants at `equipmentControl/{equipmentId}/constants`, edited on
the Equipment Constants tab. They are already filled in for this laboratory's
reference load cells.

Those two facts had never been connected. `buildStandardVariables` did not read
constants at all — no occurrence of the word in
`src/services/referenceStandardVariables.ts` before this ADR. So the numbers a
metrologist maintains on the equipment were unreachable from the formulas that
needed them, and the same values had to be re-typed onto each equation.

The gap is the whole of this decision: the constants exist, and formulas could
not reach them.

### Why three fixed names was the wrong shape

Three is not a property of metrology. It was a property of the form. An
uncertainty budget can have any number of contributors, and which contributors
a given transducer has is a fact about that transducer. Fixing the count at
three meant a fourth had nowhere to live and a device with two carried a
meaningless third.

Constants also belong to the **device**, not to one of its calibrated ranges. A
multi-range transducer is one equipment record with one equation per range
(ADR-014 D1); its repeatability does not change because a different range is in
use. Storing them per-equation duplicated one fact across every range.

### Verified state of the code (2026-09-10)

Read directly, not inferred:

| Fact | Where |
|---|---|
| `EquipmentConstant` stores `key`, `value`, `rawValue`, `unit?`, `description?`, `notes?` | `src/types/index.ts:1487` |
| `nextKey()` returns `k{max+1}`, so deleting k2 leaves a gap and k3 stays k3 | `src/services/equipmentConstantService.ts:119-126` |
| `normalizeKey()` maps a legacy `c1`/`C1` to `k1`, and is **not exported** | `equipmentConstantService.ts:38-41` |
| `equipmentConstantService` exposes only a realtime `subscribe()` — no one-shot getter | `equipmentConstantService.ts:71-127` |
| `buildStandardVariables` never read constants | `src/services/referenceStandardVariables.ts:161` |
| The evaluator raises `invalid-computation` for a `STD_*` name its map has no key for, and `awaiting-input` for a key whose value is empty | `src/modules/recorder/formula/evaluator.ts:410-421` |
| `validator.ts` keeps a deliberate duplicate of the `STD_*` list, for module isolation | `validator.ts:97-102` |
| `recorderTemplateMockup` and `recordCalculationTrace` take `validateColumnFormulas`' evaluation ORDER and discard its ISSUES | `recorderTemplateMockup.ts:206`, `recordCalculationTrace.ts:513` |
| A committed record replays from `ReferenceStandardSnapshot`, which stored no constants | `src/types/index.ts:783` |
| A third `STD_*` list exists as a regex, outside the two the prompt named | `src/services/recordingGridDocument.ts:132` |

## Decisions

### D1 — Constants belong to the equipment, and reach formulas as `STD_K{n}`

`STD_K7` resolves to the value stored under that equipment's own `k7`. The
digit is the number in the constant's own key, not a position in a list.

This matches where the data already lives and where the laboratory already
maintains it. No constant is copied onto an equation, and a multi-range
transducer's ranges all see one set.

`n` counts from 1 with no leading zero, matching `nextKey`, which returns
`k{max+1}` and never pads. `k0` and `k01` are therefore not constant keys at
all; admitting `k01` would make it collide with `k1`.

A gap stays a gap. An equipment with `k1`, `k2` and `k7` resolves `STD_K7` and
has no `STD_K3` — because that is exactly what the stored data says, and
renumbering it would silently move a value from one name to another.

### D2 — Open-ended, so validated by SHAPE when authoring and by EXISTENCE at entry

There is no list of valid `STD_K*` names to check against, and there cannot be
one: an equipment has as many constants as the laboratory entered.

- **Editing a template** checks the shape only: `STD_K` followed by a positive
  integer. A malformed name (`STD_K0`, `STD_K`, `STD_KX`) is rejected with a
  message that explains the numbering.
- **Entering a record** checks existence, because that is the first moment the
  equipment is known.

A template cannot do better. It is bound to an equipment TYPE, while the
reference standard is chosen per ROW, and two rows of one record routinely use
different devices. Rejecting `STD_K9` at authoring time would mean rejecting it
for every equipment because one of them lacks a `k9`.

The entry-time error names the equipment and the highest constant it actually
has, because "'STD_K9' is not a known reference standard value" — which the
cell already shows — does not tell the technician whether they picked the wrong
device or the template is wrong.

### D3 — A missing constant is ABSENT, never 0

A constant that does not exist produces no key in the `STD_*` map, so the
evaluator raises `invalid-computation` and the cell shows an error.

This is the one decision that would be invisible if it were wrong. `STD_C0`..
`STD_C5` beyond the stored polynomial degree DO resolve to 0 (ADR-013 D4), and
that exception is correct: a polynomial's absent higher terms genuinely are
zero. It does not extend here. An absent uncertainty component that quietly
read as zero would **understate the uncertainty on an issued certificate** —
no crash, no red text, just a smaller number than the truth. That is precisely
the defect class ADR-013 D4 exists to prevent, and the reason the zero-fill was
confined to the coefficient loop in the first place.

A constant that exists but whose stored value is not a finite number is treated
as not existing, identically on the live and the snapshot path, so the two can
never disagree — and because Firestore cannot store `NaN` or `Infinity`, that
also keeps the snapshot writable.

### D4 — `STD_UA`/`STD_UB`/`STD_UC` are resolvable but not offerable

The three names retire as an OFFER, not as a resolution.

- **Still resolved** by `buildStandardVariables`, from the stored `uA`/`uB`/`uC`.
- **Gone** from `STANDARD_VARIABLE_NAMES`, from the validator's list, from
  `STD_DOCS`, from the "Variables you can use" disclosure, from autocomplete,
  and from the standard column's info panel.
- **Rejected** by the validator in a template being edited, with a message that
  names the replacement and says records already issued are unaffected.

The split exists because a `RecorderTemplateVersion` published before this ADR
still says `STD_UA`, and ADR-005 pins an issued record to the version it was
issued under. Deleting the resolution would break every certificate reprinted
from an older version. Keeping the offer would mean authors writing a name that
is being removed.

The split is **structural, not conditional**. Nothing validates on the replay
path: `recorderTemplateMockup` and `recordCalculationTrace` call
`validateColumnFormulas` for its evaluation ORDER and discard its ISSUES. So
the validator's rejection is unreachable from replay without any flag,
version check, or "am I editing?" test that a later change could get wrong.

The mapping is `STD_UA`→`STD_K1`, `STD_UB`→`STD_K2`, `STD_UC`→`STD_K3`, the
same on every equipment — the owner's decision of 2026-09-10, recorded here
because nothing in the data enforces it.

The `u_cal / A / B / C` fields **stay on the equation form**. They still feed
the Stage D uncertainty budget. Only the three formula names retire.
`STD_UCAL` is unaffected in every respect.

### D5 — Published snapshots and issued records are deliberately left alone

The migration rewrites `recorderTemplates` — the editable documents — and
nothing else. `recorderTemplateVersions` and `calibrationRecords` are not
touched by any part of this ADR.

Rewriting a published version would retroactively alter an issued certificate,
which is the exact thing ADR-005's version pinning exists to make impossible.
D4 is what makes leaving them alone safe: they keep computing with the names
they were issued under.

A consequence worth stating: a template whose draft still says `STD_UA` cannot
be **published** until it is migrated, because publishing runs `verifyTemplate`
(`recorderTemplateService.ts:391`). That is the intended reading of "rejected
in a template being edited" — publishing is the end of editing, not the start
of replay.

### D6 — Constants are frozen onto a committed record, like coefficients

`ReferenceStandardSnapshot` gains `constants`, captured at commit, for the same
reason it already freezes the coefficients (ADR-013 D6, ADR-014 D6): editing a
constant on the equipment must never alter an already-issued certificate.

The field is **absent**, not empty, on a snapshot written before this ADR and
on one whose equipment has no constants. That absence is load-bearing — it is
what makes an older record replay byte-identically, resolving `STD_UA`/`UB`/`UC`
from its stored `uA`/`uB`/`uC` and no `STD_K*` at all.

Keys are stored in the `k1` form rather than `1` or `STD_K1`, so someone
reading a committed record sees the same label the Equipment Constants tab
shows them. The `STD_K` spelling is a formula-language concern and is applied
at one place only, in `buildStandardVariables`.

### D7 — One reader of the constants subcollection, shared by both paths

`loadEquipmentConstants` in `standardResolutionService.ts` is the only code
that reads `equipmentControl/{id}/constants` for formula purposes. Both the
picker (`loadStandardOptions`) and the commit path (`resolveStandardsByKeys`)
go through it, so what a technician sees offered and what a committed record
freezes can never disagree about an equipment's constants.

It lives there rather than on `equipmentConstantService` because that service
exposes only a realtime `subscribe()`, and adding a one-shot getter was outside
this phase's remit.

Cost: one Firestore read per reference-standard equipment, cached per
equipment, on two paths that each run ONCE — a record load and a commit. It is
not on any per-row path. A failed read yields no constants rather than
throwing: an unreadable constants subcollection must not make the standard
picker unusable or abort a commit, and the consequence is visible rather than
silent, because `STD_K*` then errors in the cell.

## Consequences

- The laboratory maintains uncertainty contributors in ONE place, on the
  equipment, and formulas read them there.
- An uncertainty budget is no longer capped at three contributors.
- A formula can ask for a constant that a particular equipment does not have.
  That is a real new failure mode, and D2/D3 are the answer to it: it errors
  loudly at the row, naming the equipment, rather than computing.
- Migrating a template is a rename, not a change of value:
  `RSS(STD_K1, STD_K2, STD_K3)` computes what `RSS(STD_UA, STD_UB, STD_UC)`
  computed, digit for digit, provided `k1`/`k2`/`k3` hold what `uA`/`uB`/`uC`
  held. **That proviso is data, not code**, and nothing in this ADR verifies it
  per equipment.
- Two `STD_*` lists are kept in step by test
  (`standardVariablesAgreement.test.ts`, and the retired map by
  `equipmentConstantValidation.test.ts`). A **third** exists as a regex in
  `recordingGridDocument.ts:132` and was deliberately left alone — see
  Rejected alternatives.
- Three existing tests were amended, each narrowly, because each asserted the
  "offerable == resolvable" equality that D4 abolishes on purpose. Recorded in
  `docs/PHASE_40_RESULT.md`.

## Rejected alternatives

**Extend the equation form to `A`..`E` (or more fixed fields).** Rejected: it
keeps the count arbitrary, keeps the data on the wrong entity, and duplicates
one device-level fact across every calibrated range.

**Let `STD_K*` resolve to 0 when the constant is missing, like `STD_C*`.**
Rejected as the single most dangerous option available. See D3.

**Delete `STD_UA`/`STD_UB`/`STD_UC` from the evaluator too.** Rejected: it
breaks every certificate reprinted from a version published before this ADR.

**Rewrite published versions and records so every formula says `STD_K*`.**
Rejected: it retroactively edits issued documents. D5.

**Validate `STD_K*` existence at template-editing time.** Rejected as not
knowable: the template does not determine the equipment. D2.

**Update `STD_VARIABLE_PATTERN` in `recordingGridDocument.ts` to match
`STD_K*`.** Deliberately deferred, not overlooked. That regex drives two
advisory warnings — the range check's force-column list and the column-unit
mismatch check. After migration, a column consuming ONLY the retired names
drops out of it. Both consumers are warning-only, neither changes a computed
number, and both are about FORCE columns, so an uncertainty-only column being
in that list was already a false positive — the file's own comment at line 250
notes the uncertainty variables are dimensionless and excludes them from its
narrower sibling pattern. Changing it was outside this phase's remit and is
worth a deliberate decision rather than a drive-by edit.
