/**
 * equipmentRegisterCsv.test.ts
 *
 * Guards the LAB-FM-QP-05-003 register export against the defect that
 * prompted it: a constant the laboratory adds (k4) was absent from the file,
 * with no column, no cell and no error.
 *
 * The invariant these tests exist to hold is narrow and total:
 * EVERY constant that goes into the builder comes out of it. There is no
 * key shape a constant must have to appear in the export.
 */

import { describe, it, expect } from 'vitest';
import {
  buildEquipmentRegisterCsv,
  toCsvText,
  MAX_COEFF_DEGREE,
  type EquipmentRegisterEntry,
} from '../equipmentRegisterCsv';
import {
  canonicalConstantKey,
  orderConstantKeys,
  compareConstantKeys,
  BLANK_KEY_LABEL,
} from '../equipmentConstantKeys';
import type {
  ConversionEquation,
  EquipmentConstant,
  EquipmentRecord,
  EquipmentStatus,
} from '../../types';

const statusLabel = (s: EquipmentStatus) => `label:${s}`;

function equipment(over: Partial<EquipmentRecord> = {}): EquipmentRecord {
  return {
    id: 'CAL-FRC-003',
    name: 'Reference Load Cell',
    category: 'FRC',
    manufacturer: 'NIMT',
    model: 'LC-20',
    serialNumber: 'SN-1',
    location: 'Lab A',
    status: 'active' as EquipmentStatus,
    custodian: 'a@b.c',
    authorizedUsers: [],
    requiresCalibration: true,
    externalProvider: false,
    registrationDate: '2026-01-01',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'seed',
    ...over,
  } as EquipmentRecord;
}

function constant(key: string, rawValue: string, over: Partial<EquipmentConstant> = {}): EquipmentConstant {
  return {
    id: `id-${key}`,
    key,
    value: Number(rawValue) || 0,
    rawValue,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'seed',
    ...over,
  };
}

function equation(name: string, coeffs: string[], over: Partial<ConversionEquation> = {}): ConversionEquation {
  return {
    id: `eq-${name}`,
    name,
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    degree: coeffs.length - 1,
    coefficients: coeffs.map((raw) => ({ value: Number(raw), inputMode: 'decimal' as const, raw })),
    divisor: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'seed',
    ...over,
  };
}

function headerIndex(headers: string[], label: string): number {
  const i = headers.indexOf(label);
  expect(i, `expected a "${label}" column in ${JSON.stringify(headers)}`).toBeGreaterThan(-1);
  return i;
}

describe('equipmentConstantKeys', () => {
  it('canonicalises numbered keys case-insensitively, leaves other shapes intact', () => {
    expect(canonicalConstantKey('k4')).toBe('k4');
    expect(canonicalConstantKey('K4')).toBe('k4');
    expect(canonicalConstantKey('  k4  ')).toBe('k4');
    expect(canonicalConstantKey('u_drift')).toBe('u_drift');
  });

  it('does NOT merge a leading-zero key into its unpadded sibling (ADR-021 D1)', () => {
    // k01 is not a valid numbered key; folding it into k1 would move a value
    // from one formula name to another.
    expect(canonicalConstantKey('k01')).toBe('k01');
    expect(orderConstantKeys(['k1', 'k01'])).toHaveLength(2);
  });

  it('gives a blank key a visible label rather than discarding it', () => {
    expect(canonicalConstantKey('')).toBe(BLANK_KEY_LABEL);
    expect(orderConstantKeys([''])).toEqual([BLANK_KEY_LABEL]);
  });

  it('orders numbered keys numerically, not lexically', () => {
    expect(orderConstantKeys(['k10', 'k2', 'k1'])).toEqual(['k1', 'k2', 'k10']);
    expect(compareConstantKeys('k2', 'k10')).toBeLessThan(0);
  });

  it('keeps unnumbered keys, sorted after the numbered ones', () => {
    expect(orderConstantKeys(['zz', 'k2', 'aa'])).toEqual(['k2', 'aa', 'zz']);
  });
});

describe('buildEquipmentRegisterCsv — constants are never silently dropped', () => {
  it('REGRESSION: a newly added k4 gets its own column and its value', () => {
    const entries: EquipmentRegisterEntry[] = [{
      equipment: equipment(),
      equations: [equation('2-20 kN', ['0.5', '0.01'])],
      constants: [
        constant('k1', '1.1'), constant('k2', '2.2'),
        constant('k3', '3.3'), constant('k4', '4.4'),
      ],
    }];

    const { headers, rows } = buildEquipmentRegisterCsv(entries, statusLabel);

    expect(headers).toContain('k4 Value');
    expect(rows[0][headerIndex(headers, 'k4 Value')]).toBe('4.4');
  });

  it('exports every constant for every key shape, including gaps and non-numbered keys', () => {
    const entries: EquipmentRegisterEntry[] = [{
      equipment: equipment(),
      equations: [],
      // A gap stays a gap (ADR-021 D1); an unnumbered key is still a constant.
      constants: [constant('k1', '1'), constant('k7', '7'), constant('u_drift', '0.02')],
    }];

    const { headers, rows } = buildEquipmentRegisterCsv(entries, statusLabel);

    expect(rows[0][headerIndex(headers, 'k1 Value')]).toBe('1');
    expect(rows[0][headerIndex(headers, 'k7 Value')]).toBe('7');
    expect(rows[0][headerIndex(headers, 'u_drift Value')]).toBe('0.02');
  });

  it('INVARIANT: every constant key in the input appears as a column', () => {
    const entries: EquipmentRegisterEntry[] = [
      {
        equipment: equipment({ id: 'CAL-FRC-001' }),
        equations: [],
        constants: [constant('k1', '1'), constant('K9', '9')],
      },
      {
        equipment: equipment({ id: 'CAL-TMP-002' }),
        equations: [equation('range', ['1', '0'])],
        constants: [constant('k4', '4'), constant('odd key', '0.5'), constant('', 'blank')],
      },
    ];

    const { headers } = buildEquipmentRegisterCsv(entries, statusLabel);

    for (const entry of entries) {
      for (const c of entry.constants) {
        expect(headers).toContain(`${canonicalConstantKey(c.key)} Value`);
      }
    }
  });

  it('a constant with no createdAt is still exported', () => {
    // Nothing in the builder reads createdAt. This is the client-side half of
    // the fix that removed orderBy('createdAt') from the Firestore read.
    const orphan = constant('k4', '4.4');
    delete (orphan as Partial<EquipmentConstant>).createdAt;

    const { headers, rows } = buildEquipmentRegisterCsv(
      [{ equipment: equipment(), equations: [], constants: [orphan] }],
      statusLabel,
    );

    expect(rows[0][headerIndex(headers, 'k4 Value')]).toBe('4.4');
  });

  it('repeats the device constants on every equation row of a multi-range transducer', () => {
    const { headers, rows } = buildEquipmentRegisterCsv([{
      equipment: equipment(),
      equations: [equation('2-20 kN', ['1', '0']), equation('20-200 kN', ['2', '0'])],
      constants: [constant('k4', '4.4')],
    }], statusLabel);

    const k4 = headerIndex(headers, 'k4 Value');
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r[k4])).toEqual(['4.4', '4.4']);
    expect(rows.map((r) => r[0])).toEqual(['CAL-FRC-003 - 2-20 kN', 'CAL-FRC-003 - 20-200 kN']);
  });

  it('equipment with no equation is one row, plain id, dashed coefficients, constants kept', () => {
    const { headers, rows } = buildEquipmentRegisterCsv([{
      equipment: equipment(),
      equations: [],
      constants: [constant('k4', '4.4')],
    }], statusLabel);

    expect(rows).toHaveLength(1);
    expect(rows[0][0]).toBe('CAL-FRC-003');
    expect(rows[0][headerIndex(headers, 'Equation Name')]).toBe('-');
    expect(rows[0][headerIndex(headers, 'Constant')]).toBe('-');
    expect(rows[0][headerIndex(headers, 'Coeff x^1')]).toBe('-');
    expect(rows[0][headerIndex(headers, 'k4 Value')]).toBe('4.4');
  });

  it('every row has exactly as many cells as there are headers', () => {
    const { headers, rows } = buildEquipmentRegisterCsv([
      { equipment: equipment({ id: 'A' }), equations: [], constants: [constant('k1', '1')] },
      {
        equipment: equipment({ id: 'B' }),
        equations: [equation('r', ['1', '2', '3'])],
        constants: [constant('k4', '4'), constant('k9', '9')],
      },
    ], statusLabel);

    for (const row of rows) expect(row).toHaveLength(headers.length);
  });
});

describe('buildEquipmentRegisterCsv — coefficient placement', () => {
  it('puts the constant term in "Constant" and each term under its own power, whatever the degree', () => {
    // degree 3: coefficients[0]=x^3 … coefficients[3]=constant (ADR-014 D6).
    const { headers, rows } = buildEquipmentRegisterCsv([{
      equipment: equipment(),
      equations: [equation('cubic', ['3', '2', '1', '0.5'])],
      constants: [],
    }], statusLabel);

    expect(rows[0][headerIndex(headers, 'Constant')]).toBe('0.5');
    expect(rows[0][headerIndex(headers, 'Coeff x^1')]).toBe('1');
    expect(rows[0][headerIndex(headers, 'Coeff x^2')]).toBe('2');
    expect(rows[0][headerIndex(headers, 'Coeff x^3')]).toBe('3');
    expect(rows[0][headerIndex(headers, 'Coeff x^4')]).toBe('-');
    expect(rows[0][headerIndex(headers, `Coeff x^${MAX_COEFF_DEGREE}`)]).toBe('-');
  });

  it('preserves the raw typed form, so scientific notation survives the round trip', () => {
    const { headers, rows } = buildEquipmentRegisterCsv([{
      equipment: equipment(),
      equations: [equation('lin', ['2.12230E+01', '0'])],
      constants: [constant('k1', '1.23456E-03')],
    }], statusLabel);

    expect(rows[0][headerIndex(headers, 'Coeff x^1')]).toBe('2.12230E+01');
    expect(rows[0][headerIndex(headers, 'k1 Value')]).toBe('1.23456E-03');
  });
});

describe('toCsvText', () => {
  it('quotes every cell and doubles embedded quotes', () => {
    const text = toCsvText({ headers: ['A', 'B'], rows: [['pl"ain', 'x,y']] });
    expect(text).toBe('"A","B"\n"pl""ain","x,y"');
  });
});
