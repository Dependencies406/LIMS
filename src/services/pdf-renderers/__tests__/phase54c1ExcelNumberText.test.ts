/**
 * phase54c1ExcelNumberText.test.ts
 *
 * Phase 54C1 Task 5.1 — the data record writes numbers the way the Excel's
 * cell formats do: "0.00000" (excelFixedText) and "0.00E+00"
 * (excelScientificText). Halves round away from zero (owner decision:
 * 2.675 → "2.68"), there is never a thousands comma and never "-0.00".
 * The expected texts are the prompt's, taken from the Force workbook.
 */

import { describe, it, expect } from 'vitest';
import { excelFixedText, excelScientificText } from '../excelNumberText';

describe('excelFixedText — TEXT(x, "0.000…")', () => {
  it.each([
    [1.9996178243273723, 5, '1.99962'],
    [0.019112435785383936, 3, '0.019'],
    [2.675, 2, '2.68'],
    [-2.675, 2, '-2.68'],
    [0.0005, 3, '0.001'],
    [-0.0001, 2, '0.00'],
  ])('%s with %i decimals → %s', (x, decimals, expected) => {
    expect(excelFixedText(x, decimals)).toBe(expected);
  });

  it('pads with zeros and prints no thousands comma', () => {
    expect(excelFixedText(11619.888433, 5)).toBe('11619.88843');
    expect(excelFixedText(1234567.5, 0)).toBe('1234568');
    expect(excelFixedText(2, 3)).toBe('2.000');
    expect(excelFixedText(0, 2)).toBe('0.00');
  });

  it('never prints "-0": a negative zero or a value rounding to zero has no sign', () => {
    expect(excelFixedText(-0, 3)).toBe('0.000');
    expect(excelFixedText(-0.4, 0)).toBe('0');
  });

  it('a value that is not a finite number prints loudly, as String()', () => {
    expect(excelFixedText(Number.NaN, 2)).toBe('NaN');
    expect(excelFixedText(Number.POSITIVE_INFINITY, 2)).toBe('Infinity');
  });
});

describe('excelScientificText — TEXT(x, "0.00E+00")', () => {
  it.each([
    [11619.888433, 2, '1.16E+04'],
    [1000000, 2, '1.00E+06'],
    [9.9996, 2, '1.00E+01'],
    [-9.9843932910607, 3, '-9.984E+00'],
    [-0.0016699665217, 3, '-1.670E-03'],
    [0, 3, '0.000E+00'],
    [0.0138082758396, 3, '1.381E-02'],
  ])('%s with %i decimals → %s', (x, decimals, expected) => {
    expect(excelScientificText(x, decimals)).toBe(expected);
  });

  it('the golden coefficients the data record prints (Force workbook RefStd)', () => {
    expect([0, -9.9843932910607, -0.0016699665217, -0.001309719197].map((c) => excelScientificText(c, 3)))
      .toEqual(['0.000E+00', '-9.984E+00', '-1.670E-03', '-1.310E-03']);
    expect([0, -125.01507375942, -0.0013649195817, 0.0138082758396].map((c) => excelScientificText(c, 3)))
      .toEqual(['0.000E+00', '-1.250E+02', '-1.365E-03', '1.381E-02']);
  });

  it('a halfway mantissa rounds away from zero; a three-digit exponent keeps all its digits', () => {
    expect(excelScientificText(1.125e-7, 2)).toBe('1.13E-07');
    expect(excelScientificText(-1.125e-7, 2)).toBe('-1.13E-07');
    expect(excelScientificText(2.5e123, 0)).toBe('3E+123');
  });
});
