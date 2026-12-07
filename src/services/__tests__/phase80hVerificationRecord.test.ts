/**
 * phase80hVerificationRecord.test.ts
 *
 * Phase 80H Task 1 (the gate) - the pure logic of a stored template
 * verification (templateVerification/verificationRecord.ts), on the three
 * fixtures with their approved ranges. Owner ruling on gate 1b (2026-11-18,
 * "use the stored form"): a template as the app reads it is not JSON-safe
 * itself (createdAt / updatedAt are Dates), so the record stores
 * JSON.stringify(snapshot) and every calculation runs on JSON.parse of it.
 *
 * Task 2: the default ranges (defaultRanges.ts) and the two permissions.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import type { RecorderTemplate } from '../../types';
import {
  ACCEPTANCE_CRITERION,
  type CpConfirmation,
  type HandEntry,
  type TemplateVerification,
} from '../../types/templateVerification';
import type { FormulaValue } from '../../modules/recorder/formula';
import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
import { ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } from '../roleService';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
import { DEFAULT_SEED, generateMockupSets, type CoverageReport } from '../templateVerification/mockupGenerator';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { TemplateRanges } from '../templateVerification/mockupRanges';
import { buildSamplePlan, type SamplePlan } from '../templateVerification/samplePlan';
import {
  assertJsonSafe,
  buildDraftContent,
  compareHandValue,
  conclusionOf,
  confirmationIdOf,
  diffSets,
  entryIdOf,
  handValueTextIssue,
  latestConfirmations,
  latestEntries,
  orderLikeGenerated,
  planFromSets,
  verificationIdOf,
  type DraftContent,
} from '../templateVerification/verificationRecord';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { E2309_RANGES, E2658_RANGES, FORCE_RANGES } from './fixtures/templateVerificationRanges';

interface Fixture {
  name: 'Force' | 'E2309' | 'E2658';
  template: RecorderTemplate;
  ranges: TemplateRanges;
  /** docs/completed/PHASE_80G2_RESULT.md. */
  steps: number;
  items: number;
}

const FIXTURES: Fixture[] = [
  { name: 'Force', template: FORCE_REV3_TEMPLATE, ranges: FORCE_RANGES, steps: 103, items: 57 },
  { name: 'E2309', template: CROSSHEAD_REV2_TEMPLATE, ranges: E2309_RANGES, steps: 77, items: 46 },
  { name: 'E2658', template: CROSSHEAD_SPEED_CERT_TEMPLATE, ranges: E2658_RANGES, steps: 60, items: 45 },
];

interface Computed {
  /** buildDraftContent(template, ranges): what a new record stores. */
  content: DraftContent;
  /** generateMockupSets(template, ranges) on the template object, as 80G / 80G2 ran it. */
  report: CoverageReport;
  /** buildSamplePlan(template, report): the 80G2 plan. */
  reference: SamplePlan;
  /** planFromSets on the STORED snapshot, sets and report (the ruling's form). */
  storedPlan: SamplePlan;
  /** planFromSets on the template object with the stored sets and report (the prompt's 1c as written). */
  objectPlan: SamplePlan;
  /** buildCalculationInventory of the stored snapshot. */
  inventory: CalculationInventory;
}

const computed = new Map<Fixture['name'], Computed>();
const of = (name: Fixture['name']): Computed => computed.get(name) as Computed;

beforeAll(() => {
  for (const { name, template, ranges } of FIXTURES) {
    const content = buildDraftContent(template, ranges);
    const report = generateMockupSets(template, ranges);
    const reference = buildSamplePlan(template, report);
    const storedTemplate = JSON.parse(content.snapshotJson) as RecorderTemplate;
    const storedSets = JSON.parse(content.setsJson) as MockInputSet[];
    const storedReport = JSON.parse(content.generatedReportJson) as CoverageReport;
    const storedPlan = planFromSets(storedTemplate, storedSets, storedReport);
    const objectPlan = planFromSets(template, JSON.parse(content.setsJson), JSON.parse(content.generatedReportJson));
    computed.set(name, { content, report, reference, storedPlan, objectPlan, inventory: buildCalculationInventory(storedTemplate) });
  }
}, 300_000);

/** The text a user types for an app value: the text itself, or String(number). */
const textOf = (appValue: FormulaValue): string => (typeof appValue === 'string' ? appValue : String(appValue));

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

// -- 1a ---------------------------------------------------------------------------------

describe('Task 1a - the CoverageReport fields buildSamplePlan reads', () => {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'templateVerification', 'samplePlan.ts'), 'utf8');
  // Code only: block comments and line comments removed (samplePlan.ts has no '//' or '/*' inside a string).
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  it('reads report.templateId, report.templateVersion, report.seed and report.sets - nothing else', () => {
    const fields = [...new Set([...code.matchAll(/\breport\.(\w+)/g)].map((m) => m[1]))].sort();
    expect(fields).toEqual(['seed', 'sets', 'templateId', 'templateVersion']);
  });

  it('every use of report.sets takes only `set` from an element (never newKeys)', () => {
    const lines = code.split('\n').filter((line) => /\breport\.sets\b/.test(line));
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toMatch(/\{ set \}/);
      expect(line).not.toMatch(/newKeys/);
    }
    expect(code).not.toMatch(/\.(newKeys|covered|notFound|totalOutcomes)\b/);
  });

  it('the report is handed to no other function than placedCandidates and runSamplePlan, and never copied or spread', () => {
    const passing = code.split('\n').filter((line) => /\breport\s*[,)]/.test(line));
    expect(passing.map((line) => line.trim())).toEqual([
      'return placedCandidates(prepare(template), report);',
      'const candidates = placedCandidates(prepared, report);',
      'return runSamplePlan(template, report).plan;',
    ]);
    expect(code).not.toMatch(/(=|\.\.\.)\s*report\b(?!\.)/);
  });
});

// -- 1b ---------------------------------------------------------------------------------

describe('Task 1b - JSON safety (owner ruling: the template is checked in its stored form)', () => {
  it.each(FIXTURES)('the $name ranges are JSON-safe and come back unchanged from a JSON round trip', ({ ranges }) => {
    expect(() => assertJsonSafe(ranges, 'The ranges')).not.toThrow();
    expect(JSON.parse(JSON.stringify(ranges))).toStrictEqual(ranges);
  });

  it.each(FIXTURES)('the $name report, as generated from the template object and as stored, is JSON-safe', ({ name }) => {
    expect(() => assertJsonSafe(of(name).report, 'The report')).not.toThrow();
    expect(() => assertJsonSafe(JSON.parse(of(name).content.generatedReportJson), 'The stored report')).not.toThrow();
  });

  it.each(FIXTURES)('the $name template object is refused, naming createdAt and updatedAt (Dates); its stored form passes', ({ name, template }) => {
    expect(() => assertJsonSafe(template, 'The template')).toThrow(/'createdAt' is a Date/);
    expect(() => assertJsonSafe(template, 'The template')).toThrow(/'updatedAt' is a Date/);
    const stored = JSON.parse(of(name).content.snapshotJson) as Record<string, unknown>;
    expect(() => assertJsonSafe(stored, 'The stored template')).not.toThrow();
    expect(stored.createdAt).toBe(template.createdAt.toISOString());
    expect(stored.updatedAt).toBe(template.updatedAt.toISOString());
    expect(of(name).content.snapshotJson).toBe(JSON.stringify(template));
  });

  it('a template as documentToTemplate reads it without a description (description: undefined) is refused; its stored form drops the key', () => {
    const asRead = { ...FORCE_REV3_TEMPLATE, description: undefined };
    expect(() => assertJsonSafe(asRead, 'The template')).toThrow(/'description' is undefined/);
    const content = JSON.parse(JSON.stringify(asRead)) as Record<string, unknown>;
    expect('description' in content).toBe(false);
    expect(() => assertJsonSafe(content, 'The stored template')).not.toThrow();
  });

  it('refuses every value JSON text does not hold, naming its path', () => {
    class Reading {
      value = 1;
    }
    const sparse: number[] = [1];
    sparse[2] = 3;
    const circular: Record<string, unknown> = { a: 1 };
    circular.self = circular;
    const cases: Array<[unknown, RegExp]> = [
      [{ a: { b: [1, Number.NaN] } }, /'a\.b\.1' is NaN/],
      [{ x: Number.POSITIVE_INFINITY }, /'x' is Infinity/],
      [{ x: Number.NEGATIVE_INFINITY }, /'x' is -Infinity/],
      [{ x: undefined }, /'x' is undefined/],
      [[undefined], /'0' is undefined/],
      [{ f: () => 1 }, /'f' is a function/],
      [{ d: new Date('2026-11-18T00:00:00.000Z') }, /'d' is a Date/],
      [{ m: new Map() }, /'m' is a Map/],
      [{ s: new Set() }, /'s' is a Set/],
      [{ r: new Reading() }, /'r' is an instance of Reading/],
      [{ list: sparse }, /'list\.1' is an empty slot of a sparse list/],
      [circular, /'self' refers back to a value that contains it/],
      [{ big: BigInt(1) }, /'big' is a bigint/],
      [{ sym: Symbol('s') }, /'sym' is a symbol/],
      [undefined, /the value itself is undefined/],
    ];
    for (const [value, message] of cases) {
      expect(() => assertJsonSafe(value, 'The value')).toThrow(message);
    }
    expect(() => assertJsonSafe({ x: undefined }, 'The test set')).toThrow(/^The test set is not JSON-safe: /);
  });

  it('accepts plain values, nested lists and objects, null, and -0 (taken as 0)', () => {
    expect(() => assertJsonSafe({ a: [1, 'b', true, null, { c: -0 }], d: {} }, 'The value')).not.toThrow();
    expect(() => assertJsonSafe(Object.create(null), 'The value')).not.toThrow();
    expect(() => assertJsonSafe(-0, 'The value')).not.toThrow();
  });
});

// -- 1c ---------------------------------------------------------------------------------

describe('Task 1c - the plan rebuilt from the stored record is the 80G2 plan, byte for byte', () => {
  it.each(FIXTURES)('$name: planFromSets(stored snapshot, stored sets, stored report) equals buildSamplePlan(template, generateMockupSets(template, ranges)) ($steps steps)', ({ name, steps }) => {
    const { reference, storedPlan } = of(name);
    expect(reference.steps).toHaveLength(steps);
    expect(JSON.stringify(storedPlan)).toBe(JSON.stringify(reference));
  });

  it.each(FIXTURES)('$name: with the template object and the stored sets and report (1c as the prompt writes it), the same bytes', ({ name }) => {
    expect(JSON.stringify(of(name).objectPlan)).toBe(JSON.stringify(of(name).reference));
  });

  it.each(FIXTURES)('$name: generating from the stored snapshot gives the report and sets generated from the template object, byte for byte', ({ name, ranges }) => {
    const { content, report } = of(name);
    expect(content.generatedReportJson).toBe(JSON.stringify(report));
    expect(content.setsJson).toBe(JSON.stringify(report.sets.map(({ set }) => set)));
    expect(content.rangesJson).toBe(JSON.stringify(ranges));
    expect(content.seed).toBe(DEFAULT_SEED);
    expect(content.seed).toBe(8007);
    expect(report.notFound).toEqual([]);
  });

  it('the acceptance criterion is stored as written at creation (V46)', () => {
    const stored = JSON.parse(of('Force').content.acceptanceCriterionJson);
    expect(stored).toEqual({ relativeLimit: 1e-8, zeroHandAbsoluteLimit: 1e-8, text: 'identical', calculatorMinDigits: 10 });
    expect(of('Force').content.acceptanceCriterionJson).toBe(JSON.stringify(ACCEPTANCE_CRITERION));
  });

  it('buildDraftContent refuses ranges of another template (the generator\'s check)', () => {
    expect(() => buildDraftContent(FORCE_REV3_TEMPLATE, E2309_RANGES)).toThrow(
      /the ranges are for 'crosshead-astm-e2309-rev2', the template is 'force-iso-7500-1-rev3'/,
    );
  });

  it('buildDraftContent refuses sets that leave a branch outcome not found (V18), listing each: Force with REV always ticked', () => {
    const revAlwaysTicked: TemplateRanges = { ...FORCE_RANGES, checkboxes: { ...FORCE_RANGES.checkboxes, REV: 'ticked' } };
    let message = '';
    try {
      buildDraftContent(FORCE_REV3_TEMPLATE, revAlwaysTicked);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/do not cover every branch outcome, so a verification cannot start \(V18\)/);
    expect(message).toContain('M_DT#1:false (not found after 1000 tries)');
    expect(message).toContain('M_DT#2:false (not found after 1000 tries)');
  }, 300_000);
});

// -- 1d ---------------------------------------------------------------------------------

describe('Task 1d - a whole verification record is under the 900,000-byte document limit', () => {
  const at = new Date('2026-11-18T05:00:00.000Z');
  const signature = (uid: string) => ({
    // A drawn signature as a PNG data URL: 50,000 characters is a generous size for one.
    signatureData: `data:image/png;base64,${'A'.repeat(50_000)}`,
    signerName: 'Sample Signer',
    signerPosition: 'Laboratory Manager',
    signedDate: at,
    signedByUid: uid,
  });

  it.each(FIXTURES)('$name: documentBytes of the record with content, plan, 10 set edits and every other field filled', ({ name, template }) => {
    const { content, storedPlan } = of(name);
    const conclusion = { stepsTotal: storedPlan.steps.length, stepsDisagree: storedPlan.steps.map((s) => s.stepNo), itemsTotal: 99, itemsNotConforming: of(name).inventory.items.map((i) => i.key), allAgree: false };
    const record: TemplateVerification = {
      id: verificationIdOf(template.id, 12, 3),
      templateId: template.id,
      templateName: template.name,
      version: 12,
      correctionNo: 3,
      supersedes: verificationIdOf(template.id, 12, 2),
      correctionReason: 'R'.repeat(300),
      status: 'approved',
      ...content,
      setEdits: Array.from({ length: 10 }, (_, i) => ({
        setId: `S${String(i + 1).padStart(2, '0')}`,
        path: 'directions.T.rows.0.M_U1',
        originalJson: '30.123456789',
        valueJson: '30.987654321',
        editedBy: 'uid-preparer-with-a-long-id-0123456789',
        editedAt: at,
      })),
      setsLockedAt: at,
      setsLockedBy: 'uid-preparer-with-a-long-id-0123456789',
      planJson: JSON.stringify(storedPlan),
      sampleConfirmedAt: at,
      sampleConfirmedBy: 'uid-preparer-with-a-long-id-0123456789',
      calculatorUsed: 'C'.repeat(300),
      platformValidationReport: 'P'.repeat(300),
      preparedSignature: signature('uid-preparer-with-a-long-id-0123456789'),
      approvedSignature: signature('uid-approver-with-a-long-id-0123456789'),
      conclusionJson: JSON.stringify(conclusion),
      createdAt: at,
      createdBy: 'uid-preparer-with-a-long-id-0123456789',
      updatedAt: at,
      updatedBy: 'uid-approver-with-a-long-id-0123456789',
    };
    const bytes = documentBytes(record);
    console.info(`Phase 80H 1d: ${name} record ${bytes} bytes (planJson ${documentBytes(record.planJson)}, snapshotJson ${documentBytes(record.snapshotJson)}, generatedReportJson ${documentBytes(record.generatedReportJson)}, setsJson ${documentBytes(record.setsJson)})`);
    expect(bytes).toBeLessThan(MAX_DOSSIER_DOCUMENT_BYTES);
  });
});

// -- 1e ---------------------------------------------------------------------------------

describe('Task 1e - set edits: diffSets, and planFromSets on edited sets', () => {
  const generated = (): MockInputSet[] => JSON.parse(of('Force').content.setsJson) as MockInputSet[];
  const setOf = (sets: MockInputSet[], setId: string): MockInputSet => sets.find((set) => set.setId === setId) as MockInputSet;

  it('unchanged sets give no difference', () => {
    expect(diffSets(generated(), generated())).toEqual([]);
  });

  it('one Force value changed (S01, T row 0, M_U1 30 -> 30.01) gives exactly that path', () => {
    const edited = generated();
    expect(setOf(edited, 'S01').directions.T.rows[0].M_U1).toBe(30);
    setOf(edited, 'S01').directions.T.rows[0].M_U1 = 30.01;
    expect(diffSets(generated(), edited)).toEqual([{ setId: 'S01', path: 'directions.T.rows.0.M_U1', originalJson: '30', valueJson: '30.01' }]);
  });

  it('a blank number cell may be filled and a filled one blanked; a tick box may change', () => {
    const edited = generated();
    expect(setOf(edited, 'S01').directions.T.rows[0].M_U3R).toBeNull();
    setOf(edited, 'S01').directions.T.rows[0].M_U3R = 30.5;
    setOf(edited, 'S04').directions.T.rows[0].M_U3R = null;
    setOf(edited, 'S01').recordInputs.REV = true;
    expect(diffSets(generated(), edited)).toEqual([
      { setId: 'S01', path: 'recordInputs.REV', originalJson: 'false', valueJson: 'true' },
      { setId: 'S01', path: 'directions.T.rows.0.M_U3R', originalJson: 'null', valueJson: '30.5' },
      { setId: 'S04', path: 'directions.T.rows.0.M_U3R', originalJson: '15.33', valueJson: 'null' },
    ]);
  });

  it('refuses another set list: a set left out, two sets swapped, a set renamed', () => {
    expect(() => diffSets(generated(), generated().slice(1))).toThrow(/The edited sets are not the generated ones/);
    const swapped = generated();
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    expect(() => diffSets(generated(), swapped)).toThrow(/they are \[S02, S01, S03/);
    const renamed = generated();
    renamed[0].setId = 'S99';
    expect(() => diffSets(generated(), renamed)).toThrow(/The edited sets are not the generated ones/);
  });

  it('refuses a changed shape: a key added or removed, a row added, a number turned into text, a list into a value', () => {
    const added = generated();
    (added[0].directions.T.rows[0] as Record<string, unknown>).EXTRA = 1;
    expect(() => diffSets(generated(), added)).toThrow(/Set S01: 'directions\.T\.rows\.0' gained 'EXTRA'/);
    const removed = generated();
    delete (removed[0].directions.T.rows[0] as Record<string, unknown>).M_U2;
    expect(() => diffSets(generated(), removed)).toThrow(/Set S01: 'directions\.T\.rows\.0' lost 'M_U2'/);
    const longer = generated();
    longer[0].directions.T.rows.push({ ...longer[0].directions.T.rows[0] });
    expect(() => diffSets(generated(), longer)).toThrow(/Set S01: 'directions\.T\.rows' has 2 items instead of 1/);
    const text = generated();
    (text[0].directions.T.rows[0] as Record<string, unknown>).M_U1 = '30';
    expect(() => diffSets(generated(), text)).toThrow(/Set S01: 'directions\.T\.rows\.0\.M_U1' was a number, is now text/);
    const flattened = generated();
    (flattened[0] as unknown as Record<string, unknown>).environment = 25;
    expect(() => diffSets(generated(), flattened)).toThrow(/Set S01: 'environment' was a list, is now a number/);
    const notSafe = generated();
    notSafe[0].directions.T.rows[0].M_U1 = Number.NaN;
    expect(() => diffSets(generated(), notSafe)).toThrow(/The edited test data is not JSON-safe: '0\.directions\.T\.rows\.0\.M_U1' is NaN/);
  });

  it('orderLikeGenerated puts every key back in the generated order, so an unedited save keeps the generated JSON byte for byte', () => {
    const reorder = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(reorder);
      if (value !== null && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value as Record<string, unknown>).reverse().map(([k, v]) => [k, reorder(v)]));
      }
      return value;
    };
    const reversed = reorder(generated()) as MockInputSet[];
    expect(JSON.stringify(reversed)).not.toBe(of('Force').content.setsJson);
    expect(diffSets(generated(), reversed)).toEqual([]);
    expect(JSON.stringify(orderLikeGenerated(generated(), reversed))).toBe(of('Force').content.setsJson);
  });

  it('planFromSets refuses an edit that removes a branch outcome: S11 C row 1 M_PT 0.0005 -> 25 leaves M_B20#0:true not covered', () => {
    const edited = generated();
    expect(setOf(edited, 'S11').directions.C.rows[1].M_PT).toBe(0.0005);
    setOf(edited, 'S11').directions.C.rows[1].M_PT = 25;
    expect(diffSets(generated(), edited)).toEqual([{ setId: 'S11', path: 'directions.C.rows.1.M_PT', originalJson: '0.0005', valueJson: '25' }]);
    const template = JSON.parse(of('Force').content.snapshotJson) as RecorderTemplate;
    expect(() => planFromSets(template, edited, JSON.parse(of('Force').content.generatedReportJson))).toThrow(
      /full coverage cannot be reached from the sets; not covered: M_B20#0:true\./,
    );
  }, 120_000);

  it('planFromSets on an edit that keeps coverage (S01 T row 0 M_U1 30 -> 30.01) gives a full plan built from the edited sets', () => {
    const edited = generated();
    setOf(edited, 'S01').directions.T.rows[0].M_U1 = 30.01;
    const template = JSON.parse(of('Force').content.snapshotJson) as RecorderTemplate;
    const plan = planFromSets(template, edited, JSON.parse(of('Force').content.generatedReportJson));
    expect(plan.totals).toEqual({ items: 57, outcomes: 104, steps: 103 });
    expect(setOf(plan.sets, 'S01').directions.T.rows[0].M_U1).toBe(30.01);
    expect(JSON.stringify(plan)).not.toBe(JSON.stringify(of('Force').reference));
  }, 120_000);
});

// -- 1f ---------------------------------------------------------------------------------

describe('Task 1f - compareHandValue (V46)', () => {
  it('the Force plan values of docs/completed/PHASE_80G2_RESULT.md section 5.5', () => {
    const steps = of('Force').storedPlan.steps;
    expect(steps[18]).toMatchObject({ stepNo: 19, appValue: 5.399999999999999 });
    expect(steps[53]).toMatchObject({ stepNo: 54, appValue: -0.0011114999999999999 });
    expect(steps[30]).toMatchObject({ stepNo: 31, appValue: 0 });
    expect(compareHandValue('5.4', steps[18].appValue).agree).toBe(true);
    expect(compareHandValue('-0.0011115', steps[53].appValue).agree).toBe(true);
    expect(compareHandValue('0', steps[30].appValue)).toEqual({ agree: true, relativeDifference: null, reason: null });
  });

  it('numbers: the relative limit 1e-8, and the absolute limit 1e-8 when the hand value is 0', () => {
    expect(compareHandValue('0.000001', 0)).toMatchObject({ agree: false, relativeDifference: 1 });
    expect(compareHandValue('1.000000005', 1).agree).toBe(true);
    const outside = compareHandValue('1.00000002', 1);
    expect(outside.agree).toBe(false);
    expect(outside.relativeDifference).toBeGreaterThan(1e-8);
    expect(outside.reason).toBe('the relative difference is over 1e-8');
    expect(compareHandValue('0', 1e-8).agree).toBe(true);
    expect(compareHandValue('0', -1e-8).agree).toBe(true);
    expect(compareHandValue('0', 2e-8)).toEqual({ agree: false, relativeDifference: null, reason: 'the hand value is 0 and |app value| is over 1e-8' });
    expect(compareHandValue('-0', 0).agree).toBe(true);
  });

  it('text: identical only', () => {
    expect(compareHandValue('N/A', 'N/A')).toEqual({ agree: true, relativeDifference: null, reason: null });
    expect(compareHandValue('n/a', 'N/A')).toEqual({ agree: false, relativeDifference: null, reason: 'the text is not identical' });
    expect(compareHandValue('N/A ', 'N/A').agree).toBe(false);
  });

  it('a hand value that is not a number as typed disagrees with a number, reason "not a number"; 1e-3 is a number', () => {
    for (const text of ['-', 'N/A', '1,5', '1 000', '', ' 1', '0x10', '1e', '.', '+']) {
      expect(compareHandValue(text, 1)).toEqual({ agree: false, relativeDifference: null, reason: 'not a number' });
    }
    expect(compareHandValue('1e-3', 0.001).agree).toBe(true);
    expect(compareHandValue('+.5', 0.5).agree).toBe(true);
    expect(compareHandValue('5.', 5).agree).toBe(true);
    expect(compareHandValue('1e999', 1)).toEqual({ agree: false, relativeDifference: null, reason: 'not a finite number' });
  });

  it('refuses an app value that is neither text nor a finite number', () => {
    expect(() => compareHandValue('1', true as unknown as FormulaValue)).toThrow(
      'A hand value can be compared only with an app value that is text or a finite number; this one is true (boolean).',
    );
    expect(() => compareHandValue('1', Number.NaN)).toThrow(/; this one is NaN \(number\)\.$/);
    expect(() => compareHandValue('1', Number.POSITIVE_INFINITY)).toThrow(/; this one is Infinity \(number\)\.$/);
  });

  it.each(FIXTURES)('$name: every plan step agrees with the text of its own app value (the text itself, or String(number))', ({ name }) => {
    const disagree = of(name).storedPlan.steps.filter((step) => !compareHandValue(textOf(step.appValue), step.appValue).agree);
    expect(disagree.map((step) => step.stepNo)).toEqual([]);
    expect(of(name).storedPlan.steps.every((step) => handValueTextIssue(textOf(step.appValue)) === null)).toBe(true);
  });
});

// -- 1g ---------------------------------------------------------------------------------

describe('Task 1g - the conclusion (V54)', () => {
  const at = new Date('2026-11-18T05:00:00.000Z');
  const entry = (stepNo: number, valueText: string, n = 1): HandEntry => ({
    id: entryIdOf(stepNo, n),
    stepNo,
    n,
    kind: n === 1 ? 'entry' : 'correction',
    valueText,
    correctsEntryId: n === 1 ? null : entryIdOf(stepNo, n - 1),
    reason: n === 1 ? null : 'Typing error.',
    enteredBy: 'uid-a',
    enteredAt: at,
  });
  const confirmation = (itemKey: string, conforms = true, n = 1): CpConfirmation => ({
    id: confirmationIdOf(itemKey, n),
    itemKey,
    n,
    conforms,
    cpClause: 'SCS-CP-01 7.2',
    numberFormatJson: 'null',
    description: null,
    note: null,
    reason: n === 1 ? null : 'Checked again.',
    confirmedBy: 'uid-b',
    confirmedAt: at,
  });
  const plan = (): SamplePlan => of('Force').storedPlan;
  const inventory = (): CalculationInventory => of('Force').inventory;
  const allEntries = (): HandEntry[] => plan().steps.map((step) => entry(step.stepNo, textOf(step.appValue)));
  const allConfirmations = (): CpConfirmation[] => inventory().items.map((item) => confirmation(item.key));

  it('every step agrees and every formula conforms: allAgree true', () => {
    expect(conclusionOf(plan(), allEntries(), allConfirmations(), inventory())).toEqual({
      stepsTotal: 103,
      stepsDisagree: [],
      itemsTotal: 57,
      itemsNotConforming: [],
      allAgree: true,
    });
  });

  it('one step disagrees: it is listed and allAgree is false', () => {
    const entries = allEntries().map((e) => (e.stepNo === 19 ? entry(19, '5.41') : e));
    expect(conclusionOf(plan(), entries, allConfirmations(), inventory())).toMatchObject({ stepsDisagree: [19], allAgree: false });
  });

  it('the latest entry of a step is its value (a correction replaces the typed value, both ways)', () => {
    const corrected = [...allEntries().map((e) => (e.stepNo === 19 ? entry(19, '5.41') : e)), entry(19, '5.4', 2)];
    expect(conclusionOf(plan(), corrected, allConfirmations(), inventory()).stepsDisagree).toEqual([]);
    const spoiled = [...allEntries(), entry(54, '-0.00112', 2)];
    expect(conclusionOf(plan(), spoiled, allConfirmations(), inventory()).stepsDisagree).toEqual([54]);
  });

  it('one formula does not conform: it is listed and allAgree is false; the latest confirmation counts', () => {
    const confirmations = allConfirmations().map((c) => (c.itemKey === 'M_B20' ? confirmation('M_B20', false) : c));
    expect(conclusionOf(plan(), allEntries(), confirmations, inventory())).toMatchObject({ itemsNotConforming: ['M_B20'], allAgree: false });
    expect(conclusionOf(plan(), allEntries(), [...confirmations, confirmation('M_B20', true, 2)], inventory()).allAgree).toBe(true);
  });

  it('a step with no entry, or a formula with no confirmation, is refused', () => {
    expect(() => conclusionOf(plan(), allEntries().filter((e) => e.stepNo !== 7), allConfirmations(), inventory())).toThrow(
      'These steps have no hand value: 7.',
    );
    expect(() => conclusionOf(plan(), allEntries(), allConfirmations().filter((c) => c.itemKey !== 'poly'), inventory())).toThrow(
      'These formulas have no confirmation against the CP: poly.',
    );
  });

  it('entries or confirmations the plan or inventory does not have, and duplicates, are refused', () => {
    expect(() => conclusionOf(plan(), [...allEntries(), entry(104, '1')], allConfirmations(), inventory())).toThrow(
      'Hand values were entered for steps the plan does not have: 104.',
    );
    expect(() => conclusionOf(plan(), allEntries(), [...allConfirmations(), confirmation('NOT_AN_ITEM')], inventory())).toThrow(
      'Formulas were confirmed that the inventory does not have: NOT_AN_ITEM.',
    );
    expect(() => latestEntries([entry(1, '1'), entry(1, '2')])).toThrow('Hand values: step 1 has two entries numbered 1.');
    expect(() => latestConfirmations([confirmation('poly'), confirmation('poly')])).toThrow(
      'Formula confirmations: poly has two confirmations numbered 1.',
    );
  });
});

// -- Hand value text and ids -----------------------------------------------------------

describe('Task 1 - the hand value text rule and the document ids', () => {
  it('a hand value is stored exactly as typed: 1-64 characters, no spaces before or after', () => {
    expect(handValueTextIssue('5.4')).toBeNull();
    expect(handValueTextIssue('N/A')).toBeNull();
    expect(handValueTextIssue('x'.repeat(64))).toBeNull();
    expect(handValueTextIssue('')).toBe('it is empty');
    expect(handValueTextIssue('   ')).toMatch(/spaces before or after/);
    expect(handValueTextIssue(' 5.4')).toMatch(/spaces before or after/);
    expect(handValueTextIssue('5.4\t')).toMatch(/spaces before or after/);
    expect(handValueTextIssue('x'.repeat(65))).toBe('it is 65 characters, over the 64 a hand value may hold');
    expect(handValueTextIssue(5.4)).toBe('it is not text');
  });

  it('ids: the record, an entry, a confirmation', () => {
    expect(verificationIdOf('force-iso-7500-1-rev3', 4, 1)).toBe('force-iso-7500-1-rev3_v4');
    expect(verificationIdOf('force-iso-7500-1-rev3', 4, 2)).toBe('force-iso-7500-1-rev3_v4_c2');
    expect(entryIdOf(12, 3)).toBe('s12_3');
    expect(confirmationIdOf('SUMMARY_FN', 2)).toBe('SUMMARY_FN_2');
  });
});

// -- Task 2 -----------------------------------------------------------------------------

describe('Task 2d - the default ranges are the fixture ranges, copied', () => {
  it('three sets, labelled, in the fixture order', () => {
    expect(DEFAULT_TEMPLATE_RANGES.map(({ label }) => label)).toEqual([
      'Force ISO 7500-1 Rev.3',
      'Crosshead Displacement ASTM E2309 Rev.2',
      'Crosshead Speed ASTM E2658',
    ]);
  });

  it.each([
    [0, 'Force', FORCE_RANGES],
    [1, 'E2309', E2309_RANGES],
    [2, 'E2658', E2658_RANGES],
  ] as const)('set %i deep-equals the %s fixture set, with the same JSON, as its own copy', (index, _name, fixture) => {
    const { ranges } = DEFAULT_TEMPLATE_RANGES[index];
    expect(ranges).toStrictEqual(fixture);
    expect(JSON.stringify(ranges)).toBe(JSON.stringify(fixture));
    expect(ranges).not.toBe(fixture);
  });

  it('each set is for its fixture template (the generator refuses ranges of another template id)', () => {
    expect(DEFAULT_TEMPLATE_RANGES.map(({ ranges }) => ranges.templateId)).toEqual([
      FORCE_REV3_TEMPLATE.id,
      CROSSHEAD_REV2_TEMPLATE.id,
      CROSSHEAD_SPEED_CERT_TEMPLATE.id,
    ]);
    expect(DEFAULT_TEMPLATE_RANGES.map(({ ranges }) => ranges.templateId)).toEqual([
      'force-iso-7500-1-rev3',
      'crosshead-astm-e2309-rev2',
      'crosshead-astm-e2658',
    ]);
  });
});

describe('Task 2b/2c - the two permissions', () => {
  it('two entries in the Template Verification category, with the approved descriptions', () => {
    expect(ALL_PERMISSIONS.filter(({ action }) => action.startsWith('templateVerification.'))).toEqual([
      {
        action: 'templateVerification.prepare',
        category: 'Template Verification',
        description: 'Prepare a template verification: lock test data, enter hand calculations, sign as preparer',
      },
      {
        action: 'templateVerification.approve',
        category: 'Template Verification',
        description: 'Confirm formulas against the calibration procedure and approve a template verification',
      },
    ]);
  });

  it('the admin default has both; the Standard user default has neither', () => {
    expect(DEFAULT_ROLE_PERMISSIONS.admin).toEqual(expect.arrayContaining(['templateVerification.prepare', 'templateVerification.approve']));
    expect(DEFAULT_ROLE_PERMISSIONS.standardUser.filter((action) => action.startsWith('templateVerification.'))).toEqual([]);
  });
});
