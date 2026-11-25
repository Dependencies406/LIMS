/**
 * phase80j1VerificationReport.test.ts
 *
 * Phase 80J1 - the Verification Report: its content
 * (templateVerification/verificationReportContent.ts, Task 1, G1-G8) and the
 * HTML file (templateVerification/verificationReportHtml.ts, Task 2, H1-H5),
 * on records built from the three fixtures as phase80hVerificationRecord.test.ts
 * builds them (buildDraftContent, then planFromSets on the stored snapshot,
 * sets and report). Hand value of a number step = String(app value), of a text
 * step = the text; fixed dates; a fake calculator photo for number steps.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { RecorderTemplate } from '../../types';
import type {
  CpConfirmation,
  HandEntry,
  TemplateVerification,
  VerificationConclusion,
  VerificationSignature,
} from '../../types/templateVerification';
import {
  parseExpression,
  parseFunctionDefinition,
  walk,
  type ExpressionNode,
  type FormulaValue,
} from '../../modules/recorder/formula';
import { customFunctionToSource } from '../recorderTemplateValidation';
import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import { allBranchKeys } from '../templateVerification/probedEvaluation';
import type { SamplePlan } from '../templateVerification/samplePlan';
import { stepResults } from '../templateVerification/handEntryModel';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import { buildDraftContent, conclusionOf, entryIdOf, planFromSets } from '../templateVerification/verificationRecord';
import { editableLeaves } from '../templateVerification/verificationScreenModel';
import {
  buildVerificationReportContent,
  conditionTexts,
  formulaNameLabels,
  readNameOf,
  verificationReportFileName,
  type VerificationReportContent,
  type VerificationReportInput,
} from '../templateVerification/verificationReportContent';
import { buildVerificationReportHtml, relativeDifferenceHtml } from '../templateVerification/verificationReportHtml';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { E2309_RANGES, E2658_RANGES, FORCE_RANGES } from './fixtures/templateVerificationRanges';
import type { TemplateRanges } from '../templateVerification/mockupRanges';

type Name = 'Force' | 'E2309' | 'E2658';

interface Fixture {
  name: Name;
  template: RecorderTemplate;
  ranges: TemplateRanges;
  steps: number;
  items: number;
  /** Planner measurement 2026-11-16: columns + summaries / functions. */
  ternaries: [number, number];
}

const FIXTURES: Fixture[] = [
  { name: 'Force', template: FORCE_REV3_TEMPLATE, ranges: FORCE_RANGES, steps: 103, items: 57, ternaries: [36, 16] },
  { name: 'E2309', template: CROSSHEAD_REV2_TEMPLATE, ranges: E2309_RANGES, steps: 77, items: 46, ternaries: [20, 22] },
  { name: 'E2658', template: CROSSHEAD_SPEED_CERT_TEMPLATE, ranges: E2658_RANGES, steps: 60, items: 45, ternaries: [4, 17] },
];

interface Base {
  /** The record fields every test record shares (draft, nothing signed). */
  record: TemplateVerification;
  template: RecorderTemplate;
  sets: MockInputSet[];
  plan: SamplePlan;
  inventory: CalculationInventory;
}

const bases = new Map<Name, Base>();
const base = (name: Name): Base => bases.get(name) as Base;

const at = (minute: number): Date => new Date(Date.UTC(2026, 10, 23, 2, minute));
const PRINTED = new Date('2026-11-23T06:30:00Z');

const USERS: Record<string, string> = {
  'u-prep': 'Somchai Preparer',
  'u-appr': 'Suda Approver',
  'u-lock': 'Somchai Preparer',
};
const userName = (id: string | null): string => (id === null ? '—' : USERS[id] ?? id);

const textOf = (appValue: FormulaValue): string => (typeof appValue === 'string' ? appValue : String(appValue));

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function signature(uid: string, name: string, minute: number, drawing = PNG): VerificationSignature {
  return { signatureData: drawing, signerName: name, signedDate: at(minute), signerPosition: 'Engineer', signedByUid: uid };
}

/** One entry per step 1..upTo (all when undefined): String(app value) or the text; a photo for number steps. */
function entriesFor(plan: SamplePlan, upTo?: number): HandEntry[] {
  return plan.steps
    .filter((step) => upTo === undefined || step.stepNo <= upTo)
    .map((step) => ({
      id: entryIdOf(step.stepNo, 1),
      stepNo: step.stepNo,
      n: 1,
      kind: 'entry' as const,
      valueText: textOf(step.appValue),
      correctsEntryId: null,
      reason: null,
      enteredBy: 'u-prep',
      enteredAt: at(10),
      evidence: isNumericStep(step)
        ? {
            path: `templateVerifications/x/evidence/${entryIdOf(step.stepNo, 1)}/${'A'.repeat(64)}`,
            fileName: `${entryIdOf(step.stepNo, 1)}.png`,
            contentType: 'image/png' as const,
            bytes: 100,
            sha256: 'A'.repeat(64),
          }
        : null,
    }));
}

function confirmationsFor(inventory: CalculationInventory): CpConfirmation[] {
  return inventory.items.map((item) => ({
    id: `${item.key}_1`,
    itemKey: item.key,
    n: 1,
    conforms: true,
    cpClause: 'SCS-CP-01 ข้อ 7.2',
    numberFormatJson: JSON.stringify(item.numberFormat),
    description: item.kind === 'function' ? `Calculates ${item.label}` : null,
    note: null,
    reason: null,
    confirmedBy: 'u-appr',
    confirmedAt: at(20),
  }));
}

function inputFor(record: TemplateVerification, entries: HandEntry[], confirmations: CpConfirmation[]): VerificationReportInput {
  return {
    record,
    entries,
    confirmations,
    userName,
    company: { name: 'Test Lab Co., Ltd.', address: '1 Test Road, Bangkok', logoDataUrl: PNG },
    cpCode: 'SCS-CP-01',
    supersededBy: null,
    printedAt: PRINTED,
  };
}

/** The approved record of a fixture with every hand value and confirmation. */
function approved(name: Name): { record: TemplateVerification; entries: HandEntry[]; confirmations: CpConfirmation[] } {
  const { record, plan, inventory } = base(name);
  const entries = entriesFor(plan);
  const confirmations = confirmationsFor(inventory);
  return {
    record: {
      ...record,
      status: 'approved',
      preparedSignature: signature('u-prep', 'Somchai Preparer', 30),
      approvedSignature: signature('u-appr', 'Suda Approver', 40),
      conclusionJson: JSON.stringify(conclusionOf(plan, entries, confirmations, inventory)),
    },
    entries,
    confirmations,
  };
}

beforeAll(() => {
  for (const { name, template, ranges } of FIXTURES) {
    const content = buildDraftContent(template, ranges);
    const stored = JSON.parse(content.snapshotJson) as RecorderTemplate;
    const sets = JSON.parse(content.setsJson) as MockInputSet[];
    const plan = planFromSets(stored, sets, JSON.parse(content.generatedReportJson) as CoverageReport);
    const record: TemplateVerification = {
      id: `${stored.id}_v${stored.version}`,
      templateId: stored.id,
      templateName: stored.name,
      version: stored.version,
      correctionNo: 1,
      supersedes: null,
      correctionReason: null,
      status: 'draft',
      ...content,
      setEdits: [],
      setsLockedAt: at(1),
      setsLockedBy: 'u-lock',
      planJson: JSON.stringify(plan),
      sampleConfirmedAt: at(2),
      sampleConfirmedBy: 'u-prep',
      calculatorUsed: 'Casio fx-991EX',
      platformValidationReport: 'PVR-2026-01, 2026-11-20',
      preparedSignature: null,
      approvedSignature: null,
      conclusionJson: null,
      createdAt: at(0),
      createdBy: 'u-prep',
      updatedAt: at(0),
      updatedBy: 'u-prep',
    };
    bases.set(name, { record, template: stored, sets, plan, inventory: buildCalculationInventory(stored) });
  }
}, 300_000);

const fullContents = new Map<Name, VerificationReportContent>();
function fullContent(name: Name): VerificationReportContent {
  if (!fullContents.has(name)) {
    const { record, entries, confirmations } = approved(name);
    fullContents.set(name, buildVerificationReportContent(inputFor(record, entries, confirmations)));
  }
  return fullContents.get(name) as VerificationReportContent;
}

/** A tree with every position removed. */
const withoutPositions = (node: ExpressionNode): unknown =>
  JSON.parse(JSON.stringify(node, (key, value: unknown) => (key === 'position' || key === 'calleePosition' ? undefined : value)));

// ── Task 1 ───────────────────────────────────────────────────────────────────

describe('G1 - a full approved record equals what the app computes', () => {
  for (const fixture of FIXTURES) {
    it(`${fixture.name}: ${fixture.steps} steps, ${fixture.items} items, every step equals stepResults`, () => {
      const { plan, inventory } = base(fixture.name);
      const { entries } = approved(fixture.name);
      const content = fullContent(fixture.name);
      expect(content.formulaSteps.steps).toHaveLength(fixture.steps);
      expect(content.cpConfirmation.items).toHaveLength(fixture.items);
      expect(inventory.items).toHaveLength(fixture.items);
      const results = stepResults(plan, entries);
      expect(results).toHaveLength(fixture.steps);
      for (const result of results) {
        const step = content.formulaSteps.steps.find((s) => s.stepNo === result.stepNo);
        expect(step?.result, `step ${result.stepNo}`).not.toBeNull();
        expect(step?.result?.appValue).toBe(result.appShown);
        expect(step?.result?.handValue).toBe(result.latest.valueText);
        expect(step?.result?.relativeDifference).toBe(result.comparison.relativeDifference);
        expect(step?.result?.agree).toBe(result.comparison.agree);
      }
      expect(content.formulaSteps.steps.map((s) => s.stepNo)).toEqual(plan.steps.map((s) => s.stepNo));
      expect(content.cpConfirmation.items.every((item) => item.latest !== null)).toBe(true);
      expect(content.conclusion.text).toBe('ตรงกันทุกขั้น / All steps agree');
      expect(content.mismatches.none).toBe('ไม่มี / None');
      // Section 2: every leaf of every plan set exactly once.
      for (const set of content.testData.sets) {
        const stored = plan.sets.find((s) => s.setId === set.setId) as MockInputSet;
        const printed = set.values.rows.length + set.directions.reduce((n, d) => n + d.table.rows.flat().slice().filter((c, i) => i % (d.table.headers.length) !== 0 && c !== null).length, 0);
        expect(set.leafCount).toBe(editableLeaves(base(fixture.name).template, stored).length);
        expect(printed, `set ${set.setId}`).toBe(set.leafCount);
      }
    });
  }

  it('Force: a wrong value then a correction - section 6 lists it, section 4 shows the corrected value', () => {
    const { record, entries, confirmations } = approved('Force');
    const { plan } = base('Force');
    const step = plan.steps.find((s) => isNumericStep(s)) as SamplePlan['steps'][number];
    const first = entries.find((e) => e.stepNo === step.stepNo) as HandEntry;
    const wrong: HandEntry = { ...first, valueText: '12345' };
    const correction: HandEntry = {
      ...first,
      id: entryIdOf(step.stepNo, 2),
      n: 2,
      kind: 'correction',
      valueText: textOf(step.appValue),
      correctsEntryId: first.id,
      reason: 'กดเครื่องคิดเลขผิด / calculator keyed wrongly',
      enteredAt: at(15),
    };
    const all = [...entries.filter((e) => e !== first), wrong, correction];
    const content = buildVerificationReportContent(inputFor(record, all, confirmations));
    expect(content.mismatches.corrections?.rows).toEqual([
      [String(step.stepNo), '12345', textOf(step.appValue), 'กดเครื่องคิดเลขผิด / calculator keyed wrongly', 'Somchai Preparer · 2026-11-23 09:15'],
    ]);
    const shown = content.formulaSteps.steps.find((s) => s.stepNo === step.stepNo);
    expect(shown?.result?.handValue).toBe(textOf(step.appValue));
    expect(shown?.result?.agree).toBe(true);
    expect(content.mismatches.disagreeText).toBeNull();
    expect(content.mismatches.none).toBeNull();
  });
});

describe('G2 - a draft with hand values for steps 1..5 only', () => {
  const k = 5;
  for (const fixture of FIXTURES) {
    it(`${fixture.name}: later steps carry nothing the app calculated; coverage shows totals only`, () => {
      const { record, plan, inventory } = base(fixture.name);
      const content = buildVerificationReportContent(inputFor(record, entriesFor(plan, k), confirmationsFor(inventory)));
      for (const step of content.formulaSteps.steps) {
        if (step.stepNo <= k) {
          expect(step.result, `step ${step.stepNo}`).not.toBeNull();
          expect(step.result?.appValue).toBeTypeOf('string');
          expect(step.result?.handValue).toBeTypeOf('string');
          expect(step.result?.enteredBy).toBe('Somchai Preparer');
        } else {
          expect(step.result, `step ${step.stepNo}`).toBeNull();
          expect(Object.keys(step).sort()).toEqual(['direction', 'formula', 'functions', 'name', 'result', 'row', 'setId', 'stepNo']);
        }
      }
      const json = JSON.stringify(content.formulaSteps.steps);
      expect(json.match(/"appValue"/g)).toHaveLength(k);
      expect(json.match(/"inputs"/g)).toHaveLength(k);
      expect(json.match(/"aggregates"/g)).toHaveLength(k);
      expect(json.match(/"branches"/g)).toHaveLength(k);
      expect(content.coverage.complete).toBe(false);
      expect(content.coverage.items).toEqual([]);
      expect(content.coverage.pending).toBe('แสดงเมื่อกรอกครบทุกขั้น / shown once every step has a hand value');
      expect(content.coverage.totals).toContain(`${k} / ${fixture.steps}`);
      expect(content.draftMark).toBe(true);
      expect(content.conclusion.text).toBeNull();
    });
  }
});

describe('G3 - every condition text parses back to the condition', () => {
  for (const fixture of FIXTURES) {
    it(`${fixture.name}: ${fixture.ternaries[0]} + ${fixture.ternaries[1]} conditions`, () => {
      const { template, inventory } = base(fixture.name);
      const labels = formulaNameLabels(template);
      let inFormulas = 0;
      let inFunctions = 0;
      for (const item of inventory.items) {
        const appAst =
          item.kind === 'function'
            ? parseFunctionDefinition(customFunctionToSource(template.customFunctions.find((f) => f.name === item.key)!)).body
            : parseExpression(item.expression);
        const conditions: ExpressionNode[] = [];
        walk(appAst, (node) => {
          if (node.type === 'Ternary') conditions.push(node.condition);
        });
        const texts = conditionTexts(item, labels);
        expect(texts).toHaveLength(conditions.length);
        texts.forEach((text, i) => {
          expect(withoutPositions(parseExpression(text.source)), `${item.key} condition ${i + 1}: ${text.source}`).toEqual(
            withoutPositions(conditions[i]),
          );
        });
        if (item.kind === 'function') inFunctions += texts.length;
        else inFormulas += texts.length;
      }
      expect([inFormulas, inFunctions]).toEqual(fixture.ternaries);
    });
  }
});

describe('G4 - coverage of a full record', () => {
  for (const fixture of FIXTURES) {
    it(`${fixture.name}: every branch outcome once, with exactly the steps that took it`, () => {
      const { template, plan, inventory } = base(fixture.name);
      const content = fullContent(fixture.name);
      expect(content.coverage.complete).toBe(true);
      expect(content.coverage.items).toHaveLength(inventory.items.length);
      const labels = formulaNameLabels(template);
      const seen: string[] = [];
      inventory.items.forEach((item, i) => {
        const printed = content.coverage.items[i];
        expect(printed.name).toBe(item.label);
        expect(printed.steps).toEqual(plan.steps.filter((s) => s.covers.includes(item.key)).map((s) => s.stepNo));
        expect(printed.steps.length).toBeGreaterThan(0);
        const texts = conditionTexts(item, labels);
        expect(printed.conditions.map((c) => c.text)).toEqual(texts.map((t) => t.readable));
        printed.conditions.forEach((condition, index) => {
          for (const [outcome, steps] of [
            ['true', condition.trueSteps],
            ['false', condition.falseSteps],
          ] as const) {
            const key = `${item.key}#${index}:${outcome}`;
            seen.push(key);
            expect(steps, key).toEqual(plan.steps.filter((s) => s.outcomes.includes(key)).map((s) => s.stepNo));
            expect(steps.length, key).toBeGreaterThan(0);
          }
        });
      });
      expect([...seen].sort()).toEqual(allBranchKeys(template));
      expect(new Set(seen).size).toBe(seen.length);
    });
  }
});

describe('G5 - identification', () => {
  it('draft and prepared carry the draft mark, approved does not', () => {
    const { record, plan, inventory } = base('E2658');
    const entries = entriesFor(plan);
    const confirmations = confirmationsFor(inventory);
    const draft = buildVerificationReportContent(inputFor(record, entries, confirmations));
    const prepared = buildVerificationReportContent(
      inputFor({ ...record, status: 'prepared', preparedSignature: signature('u-prep', 'Somchai Preparer', 30) }, entries, confirmations),
    );
    const full = approved('E2658');
    const done = buildVerificationReportContent(inputFor(full.record, full.entries, full.confirmations));
    expect([draft.draftMark, prepared.draftMark, done.draftMark]).toEqual([true, true, false]);
    expect(draft.draftText).toBe('ร่าง — ยังไม่อนุมัติ / Draft — not approved');
    expect(prepared.signatures.blocks[0].signed).toBe(true);
    expect(prepared.signatures.blocks[1].signed).toBe(false);
    expect(done.identification.fields.find((f) => f.label.endsWith('Status'))?.text).toBe('อนุมัติแล้ว / Approved');
    expect(draft.identification.fields.find((f) => f.label.endsWith('Issue'))?.text).toBe('ฉบับแรก / First issue');
  });

  it('correctionNo 3 -> "Correction 2" with its reason and supersedes; supersededBy -> the line', () => {
    const { record } = base('E2658');
    const corrected: TemplateVerification = {
      ...record,
      id: `${record.templateId}_v${record.version}_c3`,
      correctionNo: 3,
      supersedes: `${record.templateId}_v${record.version}_c2`,
      correctionReason: 'Hand value of step 4 was misread',
    };
    const input = { ...inputFor(corrected, [], []), supersededBy: { id: `${record.templateId}_v${record.version}_c4`, correctionNo: 4 } };
    const content = buildVerificationReportContent(input);
    const issue = content.identification.fields.find((f) => f.label.endsWith('Issue'))?.text ?? '';
    expect(issue).toContain('แก้ไขครั้งที่ 2 / Correction 2');
    expect(issue).toContain('Hand value of step 4 was misread');
    expect(issue).toContain(`${record.templateId}_v${record.version}_c2`);
    expect(content.supersededLine).toBe(
      `ถูกแทนที่โดยการแก้ไขครั้งที่ 3 (${record.templateId}_v${record.version}_c4) / Superseded by correction 3 (${record.templateId}_v${record.version}_c4)`,
    );
    expect(buildVerificationReportContent(inputFor(record, [], [])).supersededLine).toBeNull();
    expect(content.identification.fields.find((f) => f.label.startsWith('เลขที่บันทึก'))?.text).toBe(corrected.id);
  });

  it('planJson null -> sections 4 and 5 pending, no throw; the stored sets are shown, marked not locked', () => {
    const { record, sets } = base('Force');
    const content = buildVerificationReportContent(
      inputFor({ ...record, planJson: null, setsLockedAt: null, setsLockedBy: null, sampleConfirmedAt: null, sampleConfirmedBy: null }, [], []),
    );
    expect(content.formulaSteps.pending).toBe('รอกรอก — ข้อมูลทดสอบยังไม่ล็อก / Pending — test data not locked');
    expect(content.formulaSteps.steps).toEqual([]);
    expect(content.coverage.pending).toBe('รอกรอก — ข้อมูลทดสอบยังไม่ล็อก / Pending — test data not locked');
    expect(content.coverage.items).toEqual([]);
    expect(content.testData.notLocked).not.toBeNull();
    expect(content.testData.sets.map((s) => s.setId)).toEqual(sets.map((s) => s.setId));
    expect(content.testData.fields.find((f) => f.label.endsWith('Locked at'))?.text).toBeNull();
    expect(content.cpConfirmation.items.every((item) => item.latest === null)).toBe(true);
    expect(content.identification.fields.find((f) => f.label.endsWith('Calibration procedure for the formulas'))?.text).toBe('SCS-CP-01');
    expect(buildVerificationReportContent({ ...inputFor(record, [], []), cpCode: null }).identification.fields.find((f) => f.label.endsWith('Calibration procedure for the formulas'))?.text).toBeNull();
  });
});

describe('G6 - the stored conclusion is reported, never recomputed', () => {
  it('an approved record whose conclusionJson differs from conclusionOf', () => {
    const { record, entries, confirmations } = approved('E2309');
    const { plan, inventory } = base('E2309');
    const computed = conclusionOf(plan, entries, confirmations, inventory);
    expect(computed.allAgree).toBe(true);
    const stored: VerificationConclusion = { ...computed, stepsDisagree: [7], allAgree: false };
    const content = buildVerificationReportContent(inputFor({ ...record, conclusionJson: JSON.stringify(stored) }, entries, confirmations));
    expect(content.conclusion.text).toBe('ไม่ตรงกัน / Do not agree');
    expect(content.conclusion.details[0]).toContain('ขั้นที่ไม่ตรงกัน: 7');
    expect(content.conclusion.problem).toBeNull();
    const unreadable = buildVerificationReportContent(inputFor({ ...record, conclusionJson: '{"bad":' }, entries, confirmations));
    expect(unreadable.conclusion.text).toBeNull();
    expect(unreadable.conclusion.problem).toMatch(/cannot be read/);
  });
});

describe('G7 - every read name without a label has a table name', () => {
  it('the three full plans', () => {
    const listed: string[] = [];
    for (const fixture of FIXTURES) {
      const { template, plan } = base(fixture.name);
      const names = [...new Set(plan.steps.flatMap((s) => s.reads.filter((r) => r.label === null).map((r) => r.name)))];
      for (const name of names) {
        const short = readNameOf(name, template);
        expect(short, `${fixture.name} ${name}`).not.toBeNull();
        expect(short).toMatch(/ \/ /);
        listed.push(`${fixture.name}\t${name}\t${short}`);
      }
    }
    console.log(`G7 read names:\n${listed.join('\n')}`);
    expect(listed.length).toBeGreaterThan(0);
  });
});

describe('G8 - deterministic, no developer words', () => {
  const BANNED = [/MOCK-/, /seed/i, /fixture/i, /\b(V|R)\d{1,3}\b|ADR-/, /itemKey/, /\buid\b/];
  for (const fixture of FIXTURES) {
    it(`${fixture.name}: same input twice -> deep-equal content; JSON round trip; no banned word`, () => {
      const { record, entries, confirmations } = approved(fixture.name);
      const a = buildVerificationReportContent(inputFor(record, entries, confirmations));
      const b = buildVerificationReportContent(inputFor(record, entries, confirmations));
      expect(a).toEqual(b);
      expect(JSON.parse(JSON.stringify(a))).toEqual(a);
      const json = JSON.stringify(a);
      for (const pattern of BANNED) {
        const match = json.match(pattern);
        expect(match, `${pattern} found near: ${match ? json.slice(Math.max(0, (match.index ?? 0) - 80), (match.index ?? 0) + 40) : ''}`).toBeNull();
      }
      const draft = buildVerificationReportContent(inputFor(base(fixture.name).record, entriesFor(base(fixture.name).plan, 5), []));
      for (const pattern of BANNED) expect(JSON.stringify(draft).match(pattern), String(pattern)).toBeNull();
    });
  }

  it('the file name', () => {
    expect(verificationReportFileName(base('Force').record)).toBe(`${base('Force').record.id}_verification-report.html`);
  });
});

// ── Task 2 ───────────────────────────────────────────────────────────────────

const HEADINGS = [
  '1. ข้อมูลระบุ / Identification',
  '2. ข้อมูลทดสอบ / Test data',
  '3. การยืนยันสูตรเทียบกับ CP / Formula confirmation against the CP',
  '4. ผลการคำนวณทีละสูตร / Formula-by-formula results',
  '5. ความครอบคลุม / Coverage',
  '6. ความไม่ตรงกันและการแก้ไข / Mismatches and corrections',
  '7. สิ่งที่การทวนสอบนี้ไม่ครอบคลุม / Not covered by this verification',
  '8. สรุปผล / Conclusion',
  '9. ลงนาม / Signatures',
];

describe('H1 - headings, banner, superseded line', () => {
  it('headings 1-9 in order; banner only for draft / prepared; superseded line only when given', () => {
    const full = approved('E2658');
    const approvedHtml = buildVerificationReportHtml(fullContent('E2658'));
    const positions = HEADINGS.map((heading) => approvedHtml.indexOf(`<h2>${heading}</h2>`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(approvedHtml).not.toContain('class="banner"');
    expect(approvedHtml).not.toContain('class="wm"');
    expect(approvedHtml).not.toContain('class="sup"');

    const { record, plan, inventory } = base('E2658');
    for (const status of ['draft', 'prepared'] as const) {
      const html = buildVerificationReportHtml(
        buildVerificationReportContent(inputFor({ ...record, status }, entriesFor(plan, 5), confirmationsFor(inventory))),
      );
      expect(html).toContain('<div class="banner">ร่าง — ยังไม่อนุมัติ / Draft — not approved</div>');
      expect(html).toContain('<div class="wm">');
    }
    const superseded = buildVerificationReportHtml(
      buildVerificationReportContent({ ...inputFor(full.record, full.entries, full.confirmations), supersededBy: { id: 'next_c2', correctionNo: 2 } }),
    );
    expect(superseded).toContain('<div class="sup">ถูกแทนที่โดยการแก้ไขครั้งที่ 1 (next_c2) / Superseded by correction 1 (next_c2)</div>');
    expect(superseded.indexOf('class="sup"')).toBeLessThan(superseded.indexOf(`<h2>${HEADINGS[0]}</h2>`));
    expect(approvedHtml.startsWith('<!DOCTYPE html>\n<html lang="th"><head><meta charset="utf-8">')).toBe(true);
    expect(approvedHtml).toContain('@page{size:A4');
  });
});

describe('H2 - text from the record, the template and users is escaped', () => {
  it('a label, a hand value, a reason and a user name holding < > & " \'', () => {
    const NASTY = `<b>&"'x`;
    const { record, plan, inventory, template } = base('E2658');
    const edited = JSON.parse(record.snapshotJson) as RecorderTemplate;
    const column = edited.sections.flatMap((s) => s.columns).find((c) => c.type !== 'formula') as RecorderTemplate['sections'][number]['columns'][number];
    column.label = `Label ${NASTY}`;
    const textStep = plan.steps.find((s) => !isNumericStep(s)) as SamplePlan['steps'][number];
    const entries = entriesFor(plan).map((entry) =>
      entry.stepNo === textStep.stepNo ? { ...entry, valueText: `Hand ${NASTY}` } : entry,
    );
    const correction: HandEntry = {
      ...entries[0],
      id: entryIdOf(entries[0].stepNo, 2),
      n: 2,
      kind: 'correction',
      correctsEntryId: entries[0].id,
      reason: `Reason ${NASTY}`,
    };
    const html = buildVerificationReportHtml(
      buildVerificationReportContent({
        ...inputFor({ ...record, snapshotJson: JSON.stringify(edited) }, [...entries, correction], confirmationsFor(inventory)),
        userName: () => `User ${NASTY}<script>alert(1)</script>`,
      }),
    );
    const escaped = '&lt;b&gt;&amp;&quot;&#39;x';
    for (const what of ['Label', 'Hand', 'Reason', 'User']) expect(html, what).toContain(`${what} ${escaped}`);
    expect(html).not.toContain(NASTY);
    expect(html.toLowerCase()).not.toContain('<script');
    expect(template.sections.length).toBeGreaterThan(0);
  });
});

describe('H3 - only png / jpeg drawings', () => {
  it('javascript: and data:text/html drawings are dropped; a png one is an <img>', () => {
    const { record, entries, confirmations } = approved('E2309');
    const bad = {
      ...record,
      preparedSignature: signature('u-prep', 'Somchai Preparer', 30, 'javascript:alert(1)'),
      approvedSignature: signature('u-appr', 'Suda Approver', 40, 'data:text/html,<script>alert(1)</script>'),
    };
    const html = buildVerificationReportHtml(buildVerificationReportContent(inputFor(bad, entries, confirmations)));
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:text/html');
    const good = buildVerificationReportHtml(fullContent('E2309'));
    expect(good).toContain(`<img class="sig" src="${PNG}" alt="">`);
  });
});

describe('H4 - deterministic, self-contained', () => {
  it('the same content twice -> the same string; no http(s) URL, no script', () => {
    const content = fullContent('Force');
    const html = buildVerificationReportHtml(content);
    expect(buildVerificationReportHtml(JSON.parse(JSON.stringify(content)) as VerificationReportContent)).toBe(html);
    expect(html).not.toContain('http://');
    expect(html).not.toContain('https://');
    expect(html.toLowerCase()).not.toContain('<script');
    expect(html).not.toMatch(/MOCK-/);
  });

  it('relative difference: 0, none, two significant digits', () => {
    expect(relativeDifferenceHtml(0)).toBe('0');
    expect(relativeDifferenceHtml(null)).toBe('—');
    expect(relativeDifferenceHtml(1.234e-9)).toBe('1.2 × 10<sup>−9</sup>');
    expect(relativeDifferenceHtml(0.05)).toBe('5.0 × 10<sup>−2</sup>');
  });
});

describe('H5 - dates in Thai time', () => {
  it('2026-11-23T06:30:00Z prints "2026-11-23 13:30"', () => {
    const html = buildVerificationReportHtml(fullContent('E2658'));
    expect(html).toContain('2026-11-23 13:30');
  });
});
