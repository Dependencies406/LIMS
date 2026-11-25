/**
 * phase80i2HandEntryModel.test.ts
 *
 * Phase 80I2 Task 1 - the gate: the pure model of blind step-by-step hand entry
 * (handEntryModel.ts) on the three fixture templates, each drafted with its
 * approved default ranges re-keyed to the fixture's id (as
 * phase80i1VerificationScreenModel.test.ts builds them).
 *
 *   i.    shownValue at 12 significant digits (V73);
 *   ii.   laterStepReads is empty for all three plans;
 *   iii.  nextStepNo;
 *   iv.   stepCard of every step: exactly ten keys, no app value, inputs and functions;
 *   v.    stepCard refuses a step whose earlier steps are not all entered;
 *   vi.   stepResults / resultTotals;
 *   vii.  no card and no earlier result shows the step's own app value.
 */

import { describe, expect, it } from 'vitest';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildDraftContent, compareHandValue, planFromSets } from '../templateVerification/verificationRecord';
import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
import {
  SIGNIFICANT_DIGITS_SHOWN,
  laterStepReads,
  nextStepNo,
  resultTotals,
  shownValue,
  stepCard,
  stepResults,
} from '../templateVerification/handEntryModel';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { SamplePlan, SampleStep } from '../templateVerification/samplePlan';
import type { RecorderTemplate } from '../../types';
import type { HandEntry } from '../../types/templateVerification';

interface Drafted {
  name: string;
  template: RecorderTemplate;
  inventory: CalculationInventory;
  plan: SamplePlan;
}

const FIXTURES: Array<{ name: string; template: RecorderTemplate; rangesIndex: number }> = [
  { name: 'Force ISO 7500-1 Rev.3', template: FORCE_REV3_TEMPLATE, rangesIndex: 0 },
  { name: 'Crosshead E2309 Rev.2', template: CROSSHEAD_REV2_TEMPLATE, rangesIndex: 1 },
  { name: 'Crosshead E2658', template: CROSSHEAD_SPEED_CERT_TEMPLATE, rangesIndex: 2 },
];

const drafted: Drafted[] = FIXTURES.map(({ name, template, rangesIndex }) => {
  const content = buildDraftContent(template, { ...DEFAULT_TEMPLATE_RANGES[rangesIndex].ranges, templateId: template.id });
  const snapshot = JSON.parse(content.snapshotJson) as RecorderTemplate;
  const report = JSON.parse(content.generatedReportJson) as CoverageReport;
  const sets = JSON.parse(content.setsJson) as MockInputSet[];
  return { name, template: snapshot, inventory: buildCalculationInventory(snapshot), plan: planFromSets(snapshot, sets, report) };
});

/** 1g (planner measurement 2026-11-20). */
const EXPECTED: Record<string, { steps: number; later: number; reads: number; aggregates: number }> = {
  'Force ISO 7500-1 Rev.3': { steps: 103, later: 0, reads: 278, aggregates: 2 },
  'Crosshead E2309 Rev.2': { steps: 77, later: 0, reads: 168, aggregates: 6 },
  'Crosshead E2658': { steps: 60, later: 0, reads: 118, aggregates: 2 },
};

const CARD_KEYS = ['aggregates', 'direction', 'functions', 'inputs', 'label', 'numeric', 'readable', 'row', 'setId', 'stepNo'];
const AT = new Date('2026-11-20T03:00:00.000Z');

function stepOf(plan: SamplePlan, stepNo: number): SampleStep {
  return plan.steps.find((step) => step.stepNo === stepNo)!;
}

/** A hand entry as the service stores it; valueText String(appValue) unless given. */
function entry(plan: SamplePlan, stepNo: number, n = 1, valueText?: string): HandEntry {
  return {
    id: `s${stepNo}_${n}`,
    stepNo,
    n,
    kind: n === 1 ? 'entry' : 'correction',
    valueText: valueText ?? String(stepOf(plan, stepNo).appValue),
    correctsEntryId: n === 1 ? null : `s${stepNo}_${n - 1}`,
    reason: n === 1 ? null : 'Typed the wrong digit.',
    enteredBy: 'prep1',
    enteredAt: AT,
    evidence: null,
  };
}

const entriesUpTo = (plan: SamplePlan, last: number): HandEntry[] =>
  plan.steps.filter((step) => step.stepNo <= last).map((step) => entry(plan, step.stepNo));

/** Every string inside a value (keys and values), so a check never depends on JSON escaping. */
function textsOf(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (typeof value === 'number' || typeof value === 'boolean') out.push(String(value));
  else if (Array.isArray(value)) for (const item of value) textsOf(item, out);
  else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      out.push(key);
      textsOf(item, out);
    }
  }
  return out;
}

// -- i. shownValue ----------------------------------------------------------------------

describe('80I2 1f i - shownValue at 12 significant digits (V73)', () => {
  it('rounds numbers, quotes texts, names booleans and blanks', () => {
    expect(SIGNIFICANT_DIGITS_SHOWN).toBe(12);
    expect(shownValue(5.399999999999999)).toBe('5.4');
    expect(shownValue(-0.0011114999999999999)).toBe('-0.0011115');
    expect(shownValue(0)).toBe('0');
    expect(shownValue(-0)).toBe('0');
    expect(shownValue(123456789012345)).toBe('123456789012000');
    expect(shownValue(1.23456789012345e-9)).toBe('1.23456789012e-9');
    expect(shownValue(2.5)).toBe('2.5');
    expect(shownValue('N/A')).toBe('"N/A"');
    expect(shownValue(true)).toBe('true');
    expect(shownValue(false)).toBe('false');
    expect(shownValue(null)).toBe('(no value)');
    expect(shownValue(undefined)).toBe('(no value)');
    expect(shownValue(Infinity)).toBe('Infinity');
    expect(shownValue(-Infinity)).toBe('-Infinity');
    expect(shownValue(NaN)).toBe('NaN');
  });
});

// -- ii - vii, per template ---------------------------------------------------------------

describe.each(drafted.map((d) => [d.name, d] as const))('80I2 1f - %s', (name, { template, inventory, plan }) => {
  const expected = EXPECTED[name];

  it('ii. the step count, and laterStepReads is empty (the step order keeps every step blind)', () => {
    expect(plan.steps.length).toBe(expected.steps);
    const later = laterStepReads(plan);
    expect(later, JSON.stringify(later)).toEqual([]);
    expect(later.length).toBe(expected.later);
  });

  it('iii. nextStepNo: 1 with none, k+1 after 1..k, null with all; a correction does not move it', () => {
    expect(nextStepNo(plan, [])).toBe(1);
    for (const k of [1, 2, 5, plan.steps.length - 1]) expect(nextStepNo(plan, entriesUpTo(plan, k))).toBe(k + 1);
    expect(nextStepNo(plan, entriesUpTo(plan, plan.steps.length))).toBeNull();
    const withCorrection = [entry(plan, 1), entry(plan, 1, 2, '1')];
    expect(nextStepNo(plan, withCorrection)).toBe(2);
  });

  it('iv. stepCard of every step k (entries 1..k-1): ten keys, no app value, inputs and functions as the step', () => {
    let reads = 0;
    let aggregates = 0;
    for (const step of plan.steps) {
      const card = stepCard(template, inventory, plan, step.stepNo, entriesUpTo(plan, step.stepNo - 1));
      expect(Object.keys(card).sort()).toEqual(CARD_KEYS);
      const json = JSON.stringify(card);
      for (const word of ['appValue', 'outcomes', 'covers']) expect(json).not.toContain(word);
      expect(card.stepNo).toBe(step.stepNo);
      expect(card.setId).toBe(step.setId);
      expect(card.label).toBe(step.label);
      expect(card.readable).toBe(step.readable);
      expect(card.numeric).toBe(isNumericStep(step));
      expect(card.row).toBe(step.rowIndex === null ? 'Direction summary' : `Row ${step.rowIndex + 1}`);
      expect(card.inputs.length).toBe(step.reads.length);
      step.reads.forEach((read, i) => {
        expect(card.inputs[i].name).toBe(read.name);
        expect(card.inputs[i].label).toBe(read.label);
        expect(card.inputs[i].source).toBe(read.source);
        expect(card.inputs[i].shown).toBe(shownValue(read.value));
        expect(card.inputs[i].fromApp).toBe(
          inventory.items.some((item) => (item.kind === 'column' || item.kind === 'summary') && item.key === read.name),
        );
      });
      expect(card.functions.map((f) => f.name)).toEqual(step.functionsCalled);
      for (const f of card.functions) {
        const item = inventory.items.find((candidate) => candidate.kind === 'function' && candidate.key === f.name)!;
        expect(f.params).toEqual(item.params);
        expect(f.body).toBe(item.readable);
      }
      expect(card.aggregates.length).toBe(step.aggregates.length);
      step.aggregates.forEach((aggregate, i) => {
        expect(card.aggregates[i].functionName).toBe(aggregate.functionName);
        expect(card.aggregates[i].column).toBe(aggregate.column);
        expect(card.aggregates[i].shown).toEqual(aggregate.values.map((v) => shownValue(v)));
        expect(Object.keys(card.aggregates[i]).sort()).toEqual(['column', 'functionName', 'label', 'shown']);
      });
      reads += card.inputs.length;
      aggregates += card.aggregates.length;
    }
    expect(reads).toBe(expected.reads);
    expect(aggregates).toBe(expected.aggregates);
  });

  it('v. stepCard refuses a step with an earlier step not entered, and a step not in the plan', () => {
    expect(() => stepCard(template, inventory, plan, 2, [])).toThrow(/^Step 2 cannot be shown yet: step 1 has no hand value/);
    expect(() => stepCard(template, inventory, plan, 5, entriesUpTo(plan, 3))).toThrow(
      /^Step 5 cannot be shown yet: step 4 has no hand value/,
    );
    expect(() => stepCard(template, inventory, plan, plan.steps.length + 1, entriesUpTo(plan, plan.steps.length))).toThrow(
      /is not in the hand-calculation plan\.$/,
    );
    // Step 1 needs nothing; a step already entered may still be shown.
    expect(stepCard(template, inventory, plan, 1, []).stepNo).toBe(1);
    expect(stepCard(template, inventory, plan, 3, entriesUpTo(plan, 5)).stepNo).toBe(3);
  });

  it("vii. no card k and no result of steps 1..k-1 shows step k's own app value (8+ characters)", () => {
    let checked = 0;
    let skippedInput = 0;
    let skippedEarlierCell = 0;
    for (const step of plan.steps) {
      const target = shownValue(step.appValue);
      if (target.length < 8) continue;
      const before = entriesUpTo(plan, step.stepNo - 1);
      const card = stepCard(template, inventory, plan, step.stepNo, before);
      // Occurs in a shown input of its own card (e.g. MAX(ABS(x)) whose x is the answer's negative): a coincidence of two cells.
      if (card.inputs.some((input) => input.shown.includes(target))) {
        skippedInput += 1;
        continue;
      }
      checked += 1;
      for (const text of textsOf(card)) expect(text.includes(target), `step ${step.stepNo} card: ${text}`).toBe(false);
      const results = stepResults(plan, before);
      // A result of an earlier step whose OWN app value shows the same text is a coincidence of two cells.
      if (results.some((result) => result.appShown === target)) {
        skippedEarlierCell += 1;
        continue;
      }
      for (const text of textsOf(results)) expect(text.includes(target), `step ${step.stepNo} results: ${text}`).toBe(false);
    }
    console.log(
      `80I2 1f vii ${name}: ${checked} steps checked; ${skippedInput} skipped (shown as an input of their own card); ` +
        `${skippedEarlierCell} of the checked had an earlier cell with the same shown value (results not checked for them).`,
    );
    expect(checked).toBeGreaterThan(0);
  });
});

// -- vi. stepResults (Force) -------------------------------------------------------------

describe('80I2 1f vi - stepResults and resultTotals (Force)', () => {
  const { plan } = drafted[0];
  it('10 results for steps 1..10; the latest of a corrected step is n = 2; a wrong value does not agree', () => {
    const wrongStep = plan.steps.find((step) => step.stepNo <= 10 && step.stepNo !== 3 && isNumericStep(step))!;
    const step3 = stepOf(plan, 3);
    const entries = plan.steps
      .filter((step) => step.stepNo <= 10)
      .flatMap((step) => {
        if (step.stepNo === 3) return [entry(plan, 3, 1, isNumericStep(step3) ? '999999' : 'wrong'), entry(plan, 3, 2)];
        if (step.stepNo === wrongStep.stepNo) return [entry(plan, step.stepNo, 1, String((step.appValue as number) * 2 + 1))];
        return [entry(plan, step.stepNo)];
      });
    const results = stepResults(plan, entries);
    expect(results.map((r) => r.stepNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const r3 = results.find((r) => r.stepNo === 3)!;
    expect(r3.chain.map((e) => e.n)).toEqual([1, 2]);
    expect(r3.latest.n).toBe(2);
    expect(r3.comparison.agree).toBe(true);
    for (const result of results) {
      const step = stepOf(plan, result.stepNo);
      expect(result.appShown).toBe(shownValue(step.appValue));
      expect(result.comparison).toEqual(compareHandValue(result.latest.valueText, step.appValue));
    }
    expect(results.find((r) => r.stepNo === wrongStep.stepNo)!.comparison.agree).toBe(false);
    expect(resultTotals(results, plan)).toEqual({ entered: 10, total: 103, disagree: [wrongStep.stepNo] });
    // Steps 11..103 have no entry and are not returned.
    expect(stepResults(plan, [])).toEqual([]);
  });
});
