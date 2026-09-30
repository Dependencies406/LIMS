/**
 * equipmentConstantVariables.test.ts
 *
 * ADR-021 Task 1 — THE GATE. Equipment constants reachable from a formula as
 * `STD_K{n}`.
 *
 * The failure mode this file exists for is not a crash. Every wrong mapping
 * here still produces a plausible number on an issued calibration
 * certificate — a different uncertainty, no red text, nothing to notice. So
 * these tests assert IDENTITY against the values actually stored, and assert
 * ABSENCE (never 0) for a constant that does not exist.
 */

import { describe, it, expect } from 'vitest';
import {
  buildStandardVariables,
  constantIndex,
  equationToStandardSource,
  toConstantValues,
  toStandardSnapshot,
  standardConstantName,
  STANDARD_CONSTANT_PATTERN,
  STANDARD_VARIABLE_NAMES,
  RETIRED_STANDARD_VARIABLE_NAMES,
  type StandardVariableSource,
} from '../referenceStandardVariables';
import { evaluateMockup } from '../recorderTemplateMockup';
import type {
  ConversionEquation,
  EquipmentConstant,
  EquipmentRecord,
  RecorderTemplate,
} from '../../types';

// ── Fixtures ────────────────────────────────────────────────────────────────
//
// The three uncertainty contributors are the real thing this phase moves:
// they used to be typed onto the conversion equation as A/B/C and are now the
// equipment's own k1/k2/k3. Distinct, non-round values so a mis-mapping
// (k1 read as k2, say) cannot pass by coincidence.

const K1 = 0.0123;
const K2 = 0.0456;
const K3 = 0.0789;

function constant(key: string, value: number, extra: Partial<EquipmentConstant> = {}): EquipmentConstant {
  return {
    id: `c_${key}`,
    key,
    value,
    rawValue: String(value),
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    ...extra,
  };
}

function equipment(overrides: Partial<EquipmentRecord> = {}): EquipmentRecord {
  return {
    id: 'CAL-FRC-001',
    name: 'Reference load cell',
    isReferenceStandard: true,
    ...overrides,
  } as EquipmentRecord;
}

function equation(overrides: Partial<ConversionEquation> = {}): ConversionEquation {
  return {
    id: 'eq1',
    name: '1-10 N',
    inputUnit: 'mV/V',
    outputUnit: 'N',
    degree: 1,
    coefficients: [
      { value: 25, inputMode: 'decimal' as const, raw: '25' },
      { value: 0, inputMode: 'decimal' as const, raw: '0' },
    ],
    divisor: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    ...overrides,
  };
}

function source(overrides: Partial<StandardVariableSource> = {}): StandardVariableSource {
  return { coefficients: [0, 25], outputUnit: 'N', ...overrides };
}

// ── 1. The constants resolve, under their own numbers ───────────────────────

describe('k1/k2/k3 resolve as STD_K1/STD_K2/STD_K3 with the equipment\'s stored values', () => {
  const constants = toConstantValues([constant('k1', K1), constant('k2', K2), constant('k3', K3)]);

  it('each STD_K{n} is the value stored under that equipment\'s own k{n}', () => {
    const vars = buildStandardVariables(source({ constants }));
    expect(vars.STD_K1).toBe(K1);
    expect(vars.STD_K2).toBe(K2);
    expect(vars.STD_K3).toBe(K3);
  });

  it('does not shift them by one, in either direction', () => {
    const vars = buildStandardVariables(source({ constants }));
    expect(vars.STD_K1).not.toBe(K2);
    expect(vars.STD_K2).not.toBe(K1);
    expect(vars.STD_K2).not.toBe(K3);
    expect(vars.STD_K3).not.toBe(K2);
  });

  it('resolves through the live drafting path too (equationToStandardSource)', () => {
    const vars = buildStandardVariables(equationToStandardSource(equation(), constants));
    expect(vars.STD_K1).toBe(K1);
    expect(vars.STD_K2).toBe(K2);
    expect(vars.STD_K3).toBe(K3);
  });

  it('an equipment with no constants resolves no STD_K* at all — not zeros', () => {
    const vars = buildStandardVariables(source());
    expect('STD_K1' in vars).toBe(false);
    expect(Object.keys(vars).some((name) => STANDARD_CONSTANT_PATTERN.test(name))).toBe(false);
  });
});

// ── 2. A gap stays a gap ────────────────────────────────────────────────────

describe('a gap in the numbering is a genuine absence, NOT a zero and NOT a renumbering', () => {
  // `equipmentConstantService.nextKey` returns `k{max+1}`, so deleting k3..k6
  // leaves k7 as k7. The numbering is stable and gaps are real.
  const gapped = toConstantValues([constant('k1', K1), constant('k2', K2), constant('k7', 7.5)]);

  it('STD_K7 resolves to k7\'s value — the high number is not renumbered down to K3', () => {
    const vars = buildStandardVariables(source({ constants: gapped }));
    expect(vars.STD_K7).toBe(7.5);
    expect(vars.STD_K3).toBeUndefined();
  });

  it('STD_K3 is ABSENT — the key does not exist, and specifically is NOT 0', () => {
    const vars = buildStandardVariables(source({ constants: gapped }));
    expect(Object.prototype.hasOwnProperty.call(vars, 'STD_K3')).toBe(false);
    expect(vars.STD_K3).not.toBe(0);
    // Not null either: null would mean "exists, awaiting a value", which is a
    // different and equally wrong claim about an equipment that has no k3.
    expect(vars.STD_K3).not.toBeNull();
  });

  it('the missing slot ERRORS in a real formula rather than computing with 0', () => {
    const result = evaluateMockup(
      templateWithFormula('STD_K3 + 1'),
      [{ M_STDSEL: 'std1' }],
      {},
      { std1: source({ constants: gapped }) },
    );
    expect(result.rows[0].M_X.error).toBeDefined();
    expect(result.rows[0].M_X.value).toBeNull();
    // If STD_K3 had defaulted to 0, this cell would read 1 and nobody would
    // ever learn that a constant was missing.
    expect(result.rows[0].M_X.value).not.toBe(1);
  });

  it('the STD_C* zero-fill exception does NOT extend here — both on one row', () => {
    const result = evaluateMockup(
      templateWithTwoFormulas('STD_C4 + 1', 'STD_K3 + 1'),
      [{ M_STDSEL: 'std1' }],
      {},
      { std1: source({ constants: gapped }) },
    );
    // An absent higher polynomial term genuinely IS zero (ADR-013 D4).
    expect(result.rows[0].M_A.error).toBeUndefined();
    expect(result.rows[0].M_A.value).toBe(1);
    // An absent uncertainty component is genuinely missing data.
    expect(result.rows[0].M_B.error).toBeDefined();
  });
});

// ── 3. Legacy key spellings ─────────────────────────────────────────────────

describe('legacy c/C keys normalise to the same STD_K{n}', () => {
  it('a legacy c1 key resolves as STD_K1', () => {
    const vars = buildStandardVariables(source({ constants: toConstantValues([constant('c1', K1)]) }));
    expect(vars.STD_K1).toBe(K1);
  });

  it.each([
    ['c1', 1],
    ['C1', 1],
    ['k1', 1],
    ['K1', 1],
    ['c7', 7],
    ['k12', 12],
  ])('%s is constant number %i', (key, expected) => {
    expect(constantIndex(key)).toBe(expected);
  });

  it.each(['k0', 'c0', 'k01', 'k', 'kx', 'x1', '', '1', 'k1x'])(
    '%s is not a constant key at all',
    (key) => {
      expect(constantIndex(key)).toBeNull();
    },
  );

  it('a raw legacy map reaching buildStandardVariables directly is still normalised', () => {
    // Belt and braces: whichever path built the map, the STD_K spelling is
    // applied at one place only.
    const vars = buildStandardVariables(source({ constants: { c2: K2 } }));
    expect(vars.STD_K2).toBe(K2);
  });

  it('drops entries that are not usable rather than defaulting them', () => {
    const values = toConstantValues([
      constant('k1', K1),
      constant('k0', 99),
      constant('bogus', 99),
      constant('k4', Number.NaN),
      constant('k5', Number.POSITIVE_INFINITY),
    ]);
    expect(values).toEqual({ k1: K1 });
  });
});

// ── 4. The two paths agree ──────────────────────────────────────────────────

describe('a snapshot captured by this phase replays the same numbers as the live path', () => {
  const constants = toConstantValues([constant('k1', K1), constant('k2', K2), constant('k3', K3)]);

  it('toStandardSnapshot carries the constants across', () => {
    const snapshot = toStandardSnapshot({ ...equipment(), constants }, equation());
    expect(snapshot.constants).toEqual({ k1: K1, k2: K2, k3: K3 });
  });

  it('the snapshot and the live source build an IDENTICAL STD_* map', () => {
    const live = equationToStandardSource(equation(), constants);
    const snapshot = toStandardSnapshot({ ...equipment(), constants }, equation());
    expect(buildStandardVariables(snapshot)).toEqual(buildStandardVariables(live));
  });

  it('the same formula computes the same number, digit for digit, on both paths', () => {
    const live = equationToStandardSource(equation(), constants);
    const snapshot = toStandardSnapshot({ ...equipment(), constants }, equation());
    const formula = 'RSS(STD_K1, STD_K2, STD_K3)';

    const fromLive = evaluateMockup(templateWithFormula(formula), [{ M_STDSEL: 's' }], {}, { s: live });
    const fromSnapshot = evaluateMockup(templateWithFormula(formula), [{ M_STDSEL: 's' }], {}, { s: snapshot });

    expect(fromLive.rows[0].M_X.error).toBeUndefined();
    expect(fromSnapshot.rows[0].M_X.value).toBe(fromLive.rows[0].M_X.value);
  });

  it('an equipment with NO constants produces a snapshot with no constants field at all', () => {
    const snapshot = toStandardSnapshot(equipment(), equation());
    expect('constants' in snapshot).toBe(false);
  });
});

// ── 5. The migration must not change a single digit ─────────────────────────

describe('STD_K1/K2/K3 compute exactly what STD_UA/UB/UC computed (the owner\'s mapping)', () => {
  it('RSS(STD_K1, STD_K2, STD_K3) equals RSS(STD_UA, STD_UB, STD_UC), digit for digit', () => {
    // The SAME three numbers, reached the old way (equation fields) and the
    // new way (equipment constants). This is what makes the Task 4 rewrite a
    // rename rather than a change of value.
    const oldWay = source({ uA: K1, uB: K2, uC: K3 });
    const newWay = source({ constants: toConstantValues([constant('k1', K1), constant('k2', K2), constant('k3', K3)]) });

    const before = evaluateMockup(
      templateWithFormula('RSS(STD_UA, STD_UB, STD_UC)'),
      [{ M_STDSEL: 's' }],
      {},
      { s: oldWay },
    );
    const after = evaluateMockup(
      templateWithFormula('RSS(STD_K1, STD_K2, STD_K3)'),
      [{ M_STDSEL: 's' }],
      {},
      { s: newWay },
    );

    expect(before.rows[0].M_X.error).toBeUndefined();
    expect(after.rows[0].M_X.error).toBeUndefined();
    expect(after.rows[0].M_X.value).toBe(before.rows[0].M_X.value);
    expect(Object.is(after.rows[0].M_X.value, before.rows[0].M_X.value)).toBe(true);
  });

  it('the retirement mapping is exactly the owner\'s: UA→K1, UB→K2, UC→K3', () => {
    expect(RETIRED_STANDARD_VARIABLE_NAMES).toEqual({
      STD_UA: 'STD_K1',
      STD_UB: 'STD_K2',
      STD_UC: 'STD_K3',
    });
  });
});

// ── 6. Nothing that already worked stops working ────────────────────────────

describe('an OLD snapshot, written before this phase, replays exactly as it did', () => {
  // The shape a record committed before ADR-021 holds: uA/uB/uC present, no
  // constants field at all.
  const old = source({ uCal: 0.047, uA: K1, uB: K2, uC: K3, resolution: 0.001 });

  it('STD_UA/UB/UC still resolve from the stored uA/uB/uC', () => {
    const vars = buildStandardVariables(old);
    expect(vars.STD_UA).toBe(K1);
    expect(vars.STD_UB).toBe(K2);
    expect(vars.STD_UC).toBe(K3);
  });

  it('a formula written under the old version still evaluates', () => {
    const result = evaluateMockup(
      templateWithFormula('RSS(STD_UA, STD_UB, STD_UC)'),
      [{ M_STDSEL: 's' }],
      {},
      { s: old },
    );
    expect(result.rows[0].M_X.error).toBeUndefined();
    expect(typeof result.rows[0].M_X.value).toBe('number');
  });

  it('carries no STD_K* — absent, not zero', () => {
    const vars = buildStandardVariables(old);
    expect(Object.keys(vars).filter((n) => STANDARD_CONSTANT_PATTERN.test(n))).toEqual([]);
  });

  it('leaves STD_UCAL, STD_RESOLUTION, STD_C* and STD_TO_N untouched by this phase', () => {
    const vars = buildStandardVariables(old);
    expect(vars.STD_UCAL).toBe(0.047);
    expect(vars.STD_RESOLUTION).toBe(0.001);
    expect(vars.STD_C1).toBe(25);
    expect(vars.STD_C4).toBe(0);
    expect(vars.STD_TO_N).toBe(1);
  });
});

describe('the retired names are RESOLVABLE but NOT OFFERABLE', () => {
  it('they resolve — or every reprint of a pre-ADR-021 certificate breaks', () => {
    const vars = buildStandardVariables(source({ uA: K1 }));
    expect(Object.prototype.hasOwnProperty.call(vars, 'STD_UA')).toBe(true);
  });

  it('they are gone from the offerable name list', () => {
    for (const retired of Object.keys(RETIRED_STANDARD_VARIABLE_NAMES)) {
      expect(STANDARD_VARIABLE_NAMES).not.toContain(retired);
    }
  });

  it('STD_UCAL was NOT retired — only the three contributors were', () => {
    expect(STANDARD_VARIABLE_NAMES).toContain('STD_UCAL');
    expect(RETIRED_STANDARD_VARIABLE_NAMES.STD_UCAL).toBeUndefined();
  });
});

describe('the STD_K name shape', () => {
  it.each([1, 2, 3, 7, 12])('standardConstantName(%i) round-trips through the pattern', (index) => {
    const name = standardConstantName(index);
    expect(name).toBe(`STD_K${index}`);
    expect(Number(STANDARD_CONSTANT_PATTERN.exec(name)![1])).toBe(index);
  });

  it.each(['STD_K0', 'STD_K', 'STD_KX', 'STD_K01', 'STD_K1X', 'STD_KA1'])(
    '%s is not a constant name',
    (name) => {
      expect(STANDARD_CONSTANT_PATTERN.test(name)).toBe(false);
    },
  );
});

// ── Template fixtures ───────────────────────────────────────────────────────

function templateWithFormula(expression: string): RecorderTemplate {
  return baseTemplate([
    { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
    { id: 'X', label: 'X', order: 1, type: 'formula', expression },
  ]);
}

function templateWithTwoFormulas(a: string, b: string): RecorderTemplate {
  return baseTemplate([
    { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
    { id: 'A', label: 'A', order: 1, type: 'formula', expression: a },
    { id: 'B', label: 'B', order: 2, type: 'formula', expression: b },
  ]);
}

function baseTemplate(columns: unknown[]): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'T',
    equipmentTypeId: 'eq1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['T'], separator: '-', includeYear: false,
      yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [{ id: 'M', label: 'M', order: 0, columns }],
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
  } as unknown as RecorderTemplate;
}
