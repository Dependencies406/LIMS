/**
 * phase80i1VerificationScreenModel.test.ts
 *
 * Phase 80I1 Task 1 - the gate: the pure model of the Template Verification
 * screen (verificationScreenModel.ts) on the three fixture templates, each
 * drafted with its approved default ranges re-keyed to the fixture's id.
 *
 *   i.   no key of a generated set holds "." (paths would be ambiguous);
 *   ii.  the leaf counts of 1f, per template and for S01;
 *   iii. every editable leaf of S01, edited to another valid value, gives
 *        exactly one diffSets difference, at its path, with the right JSON;
 *   iv.  read-only leaves and bad input are refused, the sets unchanged;
 *   v.   unedited sets (and an edit undone) keep setsJson byte for byte;
 *   vi.  planStepRows: 103 / 77 / 60 rows of exactly seven keys, no app value.
 */

import { describe, expect, it } from 'vitest';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildDraftContent, diffSets, orderLikeGenerated, planFromSets } from '../templateVerification/verificationRecord';
import {
  applyLeafEdit,
  editableLeaves,
  planStepRows,
  type SetLeaf,
} from '../templateVerification/verificationScreenModel';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { SamplePlan } from '../templateVerification/samplePlan';
import type { RecorderTemplate } from '../../types';

interface Drafted {
  name: string;
  template: RecorderTemplate;
  setsJson: string;
  sets: MockInputSet[];
  generated: MockInputSet[];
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
  return {
    name,
    template: snapshot,
    setsJson: content.setsJson,
    sets,
    generated: report.sets.map(({ set }) => set),
    plan: planFromSets(snapshot, sets, report),
  };
});

/** 1f (planner measurement 2026-11-19). */
const EXPECTED: Record<string, { sets: number; total: number; editable: number; readOnly: number; s01Total: number; s01Editable: number; steps: number }> = {
  'Force ISO 7500-1 Rev.3': { sets: 11, total: 866, editable: 661, readOnly: 205, s01Total: 86, s01Editable: 66, steps: 103 },
  'Crosshead E2309 Rev.2': { sets: 8, total: 414, editable: 270, readOnly: 144, s01Total: 54, s01Editable: 35, steps: 77 },
  'Crosshead E2658': { sets: 4, total: 288, editable: 200, readOnly: 88, s01Total: 72, s01Editable: 50, steps: 60 },
};

function allLeaves(d: Drafted): SetLeaf[] {
  return d.sets.flatMap((set) => editableLeaves(d.template, set));
}

/** Another valid input for an editable leaf, and the value it becomes. */
function otherInput(leaf: SetLeaf): { input: string | boolean; value: number | boolean | string } {
  if (leaf.kind === 'boolean') return { input: !leaf.value, value: !leaf.value };
  if (leaf.kind === 'number') {
    const value = leaf.value === null ? 1 : (leaf.value as number) + 1;
    return { input: String(value), value };
  }
  const value = leaf.value === '7' ? '8' : '7';
  return { input: value, value };
}

function keysOf(value: unknown, out: string[]): string[] {
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (!Array.isArray(value)) out.push(key);
      keysOf(item, out);
    }
  }
  return out;
}

describe.each(drafted)('80I1 gate - $name', (d) => {
  const expected = EXPECTED[d.name];

  it('i. no key of any generated set contains "."', () => {
    expect(d.sets).toHaveLength(expected.sets);
    const keys = keysOf(d.sets, []);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.filter((key) => key.includes('.'))).toEqual([]);
    // The stored sets are the generated ones.
    expect(JSON.stringify(d.generated)).toBe(d.setsJson);
  });

  it('ii. the 1f leaf counts, for the template and for S01', () => {
    const leaves = allLeaves(d);
    const s01 = editableLeaves(d.template, d.sets[0]);
    const measured = {
      sets: d.sets.length,
      total: leaves.length,
      editable: leaves.filter((leaf) => leaf.editable).length,
      readOnly: leaves.filter((leaf) => !leaf.editable).length,
      s01Total: s01.length,
      s01Editable: s01.filter((leaf) => leaf.editable).length,
      steps: d.plan.steps.length,
    };
    expect(measured).toEqual(expected);
    expect(d.sets[0].setId).toBe('S01');
    // blankAllowed only on a number of a direction's rows.
    for (const leaf of leaves) {
      const rowNumber = leaf.kind === 'number' && leaf.keys[0] === 'directions' && leaf.keys[2] === 'rows';
      expect(leaf.blankAllowed, leaf.path).toBe(rowNumber && leaf.editable);
      expect(leaf.path).toBe(leaf.keys.join('.'));
    }
  });

  it('iii. every editable leaf of S01: one edit gives exactly one difference, at its path', () => {
    const before = JSON.stringify(d.sets);
    const editable = editableLeaves(d.template, d.sets[0]).filter((leaf) => leaf.editable);
    expect(editable).toHaveLength(expected.s01Editable);
    for (const leaf of editable) {
      const { input, value } = otherInput(leaf);
      const result = applyLeafEdit(d.template, d.sets, 'S01', leaf.keys, input);
      if (!('sets' in result)) throw new Error(`${leaf.path}: ${result.issue}`);
      expect(result.sets).not.toBe(d.sets);
      expect(diffSets(d.generated, result.sets), leaf.path).toEqual([
        { setId: 'S01', path: leaf.path, originalJson: JSON.stringify(leaf.value), valueJson: JSON.stringify(value) },
      ]);
      // The other sets are the same objects; S01 is a new one.
      result.sets.slice(1).forEach((set, i) => expect(set).toBe(d.sets[i + 1]));
      expect(result.sets[0]).not.toBe(d.sets[0]);
    }
    expect(JSON.stringify(d.sets)).toBe(before);
  });

  it('iii. a filled row number may be left blank (null) and filled again', () => {
    const leaf = editableLeaves(d.template, d.sets[0]).find((l) => l.blankAllowed && typeof l.value === 'number')!;
    const blanked = applyLeafEdit(d.template, d.sets, 'S01', leaf.keys, '');
    if (!('sets' in blanked)) throw new Error(blanked.issue);
    expect(diffSets(d.generated, blanked.sets)).toEqual([
      { setId: 'S01', path: leaf.path, originalJson: JSON.stringify(leaf.value), valueJson: 'null' },
    ]);
    const refilled = applyLeafEdit(d.template, blanked.sets, 'S01', leaf.keys, ` ${String(leaf.value)} `);
    if (!('sets' in refilled)) throw new Error(refilled.issue);
    expect(diffSets(d.generated, refilled.sets)).toEqual([]);
  });

  it('iv. every read-only leaf of every set refuses, and the sets stay unchanged', () => {
    const before = JSON.stringify(d.sets);
    const readOnly = allLeaves(d).filter((leaf) => !leaf.editable);
    expect(readOnly).toHaveLength(expected.readOnly);
    for (const leaf of readOnly) {
      for (const input of ['1', 'X', true] as const) {
        const result = applyLeafEdit(d.template, d.sets, leaf.setId, leaf.keys, input);
        expect('issue' in result, `${leaf.setId} ${leaf.path}`).toBe(true);
        if ('issue' in result) expect(result.issue).toContain('cannot be edited');
      }
    }
    expect(JSON.stringify(d.sets)).toBe(before);
  });

  it('iv. bad input refuses: a blank non-row number, "1,0", " ", "abc", "1e400", a wrong kind, an unknown set or path', () => {
    const before = JSON.stringify(d.sets);
    const s01 = editableLeaves(d.template, d.sets[0]);
    const nonRowNumbers = s01.filter((leaf) => leaf.editable && leaf.kind === 'number' && !leaf.blankAllowed);
    const rowNumbers = s01.filter((leaf) => leaf.editable && leaf.blankAllowed);
    expect(nonRowNumbers.length).toBeGreaterThan(0);
    expect(rowNumbers.length).toBeGreaterThan(0);
    const refuses = (leaf: SetLeaf, input: string | boolean, words?: string) => {
      const result = applyLeafEdit(d.template, d.sets, 'S01', leaf.keys, input);
      expect('issue' in result, `${leaf.path} <- ${JSON.stringify(input)}`).toBe(true);
      if ('issue' in result) {
        expect(result.issue).toContain(leaf.where);
        if (words !== undefined) expect(result.issue).toContain(words);
      }
    };
    for (const leaf of nonRowNumbers) refuses(leaf, '', 'cannot be left blank');
    for (const leaf of [...nonRowNumbers, ...rowNumbers]) {
      refuses(leaf, '1,0', "'1,0'");
      refuses(leaf, ' ', "' '");
      refuses(leaf, 'abc', "'abc'");
      refuses(leaf, '1e400', "'1e400'");
      refuses(leaf, true);
    }
    for (const leaf of s01.filter((l) => l.editable && l.kind === 'boolean')) refuses(leaf, 'true');
    for (const leaf of s01.filter((l) => l.editable && l.kind === 'text')) {
      refuses(leaf, '', 'cannot be blank');
      refuses(leaf, '   ', 'cannot be blank');
      refuses(leaf, '1'.repeat(65), 'over the 64 allowed');
      refuses(leaf, false);
    }
    expect(applyLeafEdit(d.template, d.sets, 'S99', ['uucResolution'], '1')).toEqual({ issue: "There is no test set 'S99'." });
    expect(applyLeafEdit(d.template, d.sets, 'S01', ['nothing', 'here'], '1')).toEqual({ issue: "Set S01 has no value at 'nothing.here'." });
    // A group of values is not a leaf.
    expect('issue' in applyLeafEdit(d.template, d.sets, 'S01', ['environment'], '1')).toBe(true);
    expect('issue' in applyLeafEdit(d.template, d.sets, 'S01', ['environment', '0'], '1')).toBe(true);
    expect(JSON.stringify(d.sets)).toBe(before);
  });

  it('iv. a text value is stored as typed; 64 characters are allowed', () => {
    const leaf = editableLeaves(d.template, d.sets[0]).find((l) => l.path === 'uucResolution')!;
    const typed = applyLeafEdit(d.template, d.sets, 'S01', leaf.keys, ' 0.5');
    if (!('sets' in typed)) throw new Error(typed.issue);
    expect(typed.sets[0].uucResolution).toBe(' 0.5');
    expect('sets' in applyLeafEdit(d.template, d.sets, 'S01', leaf.keys, '1'.repeat(64))).toBe(true);
  });

  it('v. unedited sets, and an edit undone, keep setsJson byte for byte through orderLikeGenerated', () => {
    expect(JSON.stringify(orderLikeGenerated(d.generated, JSON.parse(d.setsJson) as MockInputSet[]))).toBe(d.setsJson);
    let sets = d.sets;
    for (const leaf of editableLeaves(d.template, d.sets[0]).filter((l) => l.editable)) {
      const edited = applyLeafEdit(d.template, sets, 'S01', leaf.keys, otherInput(leaf).input);
      if (!('sets' in edited)) throw new Error(edited.issue);
      sets = edited.sets;
    }
    expect(diffSets(d.generated, sets)).toHaveLength(expected.s01Editable);
    for (const leaf of editableLeaves(d.template, d.sets[0]).filter((l) => l.editable)) {
      const back = leaf.kind === 'boolean' ? (leaf.value as boolean) : leaf.value === null ? '' : String(leaf.value);
      const undone = applyLeafEdit(d.template, sets, 'S01', leaf.keys, back);
      if (!('sets' in undone)) throw new Error(undone.issue);
      sets = undone.sets;
    }
    expect(diffSets(d.generated, sets)).toEqual([]);
    expect(JSON.stringify(sets)).toBe(d.setsJson);
    expect(JSON.stringify(orderLikeGenerated(d.generated, sets))).toBe(d.setsJson);
  });

  it('vi. planStepRows: one row per step, exactly the seven keys, no app value', () => {
    const rows = planStepRows(d.template, d.plan);
    expect(rows).toHaveLength(expected.steps);
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual(['direction', 'functionsCalled', 'label', 'readable', 'row', 'setId', 'stepNo']);
    }
    const text = JSON.stringify(rows);
    for (const word of ['appValue', 'reads', 'aggregates', 'outcomes', 'covers']) expect(text).not.toContain(word);
    rows.forEach((row, i) => {
      const step = d.plan.steps[i];
      expect(row.stepNo).toBe(step.stepNo);
      expect(row.setId).toBe(step.setId);
      expect(row.row).toBe(step.rowIndex === null ? 'Direction summary' : `Row ${step.rowIndex + 1}`);
      expect(row.direction).toBe(d.template.directions!.find((dir) => dir.id === step.directionId)!.label);
      expect(row.functionsCalled).toEqual(step.functionsCalled);
      expect(row.functionsCalled).not.toBe(step.functionsCalled);
    });
  });
});

describe('80I1 gate - where (Force S01)', () => {
  const d = drafted[0];
  const whereOf = (path: string) => editableLeaves(d.template, d.sets[0]).find((leaf) => leaf.path === path)!.where;

  it('names each place from the template', () => {
    expect(whereOf('directions.T.rows.0.M_U1')).toBe('Tension, row 1, UUC Run 1 (M_U1)');
    expect(whereOf('directions.C.rows.0.M_S3R')).toBe('Compression, row 1, Std Run 3′ (mV/V) (M_S3R)');
    expect(whereOf('directions.T.inputs.Z1')).toBe('Tension, Zero after Run 1');
    expect(whereOf('directions.T.reportUnit')).toBe('Tension, report unit');
    expect(whereOf('recordInputs.REV')).toBe('Customer requested reverse run 3′ (REV)');
    expect(whereOf('environment.0.temperatureC')).toBe('Tension Run 1 start, temperature (°C)');
    // Round 9 is the 7th environment entry of S01 (rounds 7 and 8 are not generated without REV).
    expect(d.sets[0].environment[6].roundIndex).toBe(9);
    expect(whereOf('environment.6.temperatureC')).toBe('Compression Run 1 start, temperature (°C)');
    expect(whereOf('uucResolution')).toBe('UUC resolution');
    expect(whereOf('standards.MOCK-FRC-T::mock.coefficients.1')).toBe('Standard MOCK-FRC-T::mock, coefficients.1');
  });

  it('falls back to the path when a label is missing, and never throws for one', () => {
    const bare = { ...d.template, directions: undefined, sections: [], recordInputs: undefined, environmentRounds: undefined, directionInputs: undefined } as unknown as RecorderTemplate;
    const leaves = editableLeaves(bare, d.sets[0]);
    const at = (path: string) => leaves.find((leaf) => leaf.path === path)!.where;
    expect(at('directions.T.rows.0.M_U1')).toBe('directions.T.rows.0.M_U1');
    expect(at('directions.T.inputs.Z1')).toBe('directions.T.inputs.Z1');
    expect(at('recordInputs.REV')).toBe('recordInputs.REV');
    expect(at('environment.0.temperatureC')).toBe('Round 1, temperature (°C)');
    expect(leaves).toHaveLength(EXPECTED[d.name].s01Total);
  });

  it('throws, naming the path, for a leaf no rule fits', () => {
    const odd = { ...d.sets[0], uucUnit: null } as unknown as MockInputSet;
    expect(() => editableLeaves(d.template, odd)).toThrow("Set S01: the value at 'uucUnit' (null) fits no rule");
    const odd2 = { ...d.sets[0], extra: 'text' } as unknown as MockInputSet;
    expect(() => editableLeaves(d.template, odd2)).toThrow("'extra' (string)");
  });
});
