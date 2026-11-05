/**
 * excelNumberText.ts
 *
 * Phase 54C1. A number written the way Excel's TEXT writes it with a fixed
 * format, for the data-record PDF: "0.000…" (`excelFixedText`) and
 * "0.00E+00" (`excelScientificText`). Halves round away from zero, as Excel
 * ROUND does (owner decision: 2.675 → "2.68"), through numeric.ts, so no
 * binary drift creeps in. Never a thousands comma (owner's standing rule for
 * tables), never "-0.00". Phase 64B adds `excelSignificantText`, 2
 * significant figures.
 *
 * Pure functions only. A value that is not a finite number is written with
 * String() so a bad value prints loudly rather than as a plausible digit.
 */

import { roundHalfAwayFromZero, shiftDecimal } from '../../modules/recorder/formula/numeric';

/** The plain digits of a non-negative finite number, from its shortest exact text. */
function plainDigits(abs: number): { whole: string; fraction: string } {
  const [mantissa, exponentText] = abs.toExponential().split('e');
  const digits = mantissa.replace('.', '');
  const pointAt = 1 + Number(exponentText);
  if (pointAt <= 0) return { whole: '0', fraction: '0'.repeat(-pointAt) + digits };
  if (pointAt >= digits.length) return { whole: digits + '0'.repeat(pointAt - digits.length), fraction: '' };
  return { whole: digits.slice(0, pointAt), fraction: digits.slice(pointAt) };
}

/**
 * Excel TEXT(x, "0.000…") with `decimals` places (an integer ≥ 0): rounded
 * half away from zero, then padded with zeros. A value that rounds to zero
 * prints without a minus sign.
 */
export function excelFixedText(x: number, decimals: number): string {
  if (!Number.isFinite(x)) return String(x);
  const rounded = roundHalfAwayFromZero(x, decimals);
  const negative = rounded < 0;
  const { whole, fraction } = plainDigits(Math.abs(rounded));
  // A number rounded to n decimals has at most n of them in its shortest
  // text, so padding is all that is needed. Kept loud, as textFunctions'
  // fixed() is, so a wrong digit can never print silently.
  const trimmed = fraction.replace(/0+$/, '');
  if (trimmed.length > decimals) {
    throw new Error(`Could not write ${x} with ${decimals} decimals.`);
  }
  const padded = trimmed.padEnd(decimals, '0');
  return `${negative ? '-' : ''}${whole}${decimals > 0 ? `.${padded}` : ''}`;
}

/**
 * Excel TEXT(x, "0.00E+00") with `decimals` mantissa places (an integer ≥ 0):
 * the mantissa is rounded half away from zero, and one that rounds up to 10
 * moves the exponent (9.9996 → "1.00E+01"). The exponent always carries its
 * sign and at least two digits; 0 prints "0.00E+00".
 */
export function excelScientificText(x: number, decimals: number): string {
  if (!Number.isFinite(x)) return String(x);
  const sign = x < 0 ? '-' : '';
  let exponent = 0;
  let mantissa = 0;
  if (x !== 0) {
    const abs = Math.abs(x);
    exponent = Number(abs.toExponential().split('e')[1]);
    mantissa = roundHalfAwayFromZero(shiftDecimal(abs, -exponent), decimals);
    if (mantissa >= 10) {
      mantissa = 1;
      exponent += 1;
    }
  }
  const exponentText = `${exponent < 0 ? '-' : '+'}${String(Math.abs(exponent)).padStart(2, '0')}`;
  return `${sign}${excelFixedText(mantissa, decimals)}E${exponentText}`;
}

/** The decimal exponent of a non-zero finite number (0.04 → -2, 123 → 2). */
function decimalExponent(x: number): number {
  return Number(Math.abs(x).toExponential().split('e')[1]);
}

/**
 * Phase 64B. `x` to 2 significant figures as Excel ROUND(x, 1 − exponent)
 * gives it — half away from zero — written in plain digits with its trailing
 * zeros kept (0.04 → "0.040", 0.008 → "0.0080", 123 → "120"). A carry moves
 * to the next place before the digits are written (0.0995 → "0.10",
 * 9.96 → "10", 99.5 → "100"). 0 and -0 print "0.00" (owner decision).
 */
export function excelSignificantText(x: number): string {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0.00';
  const rounded = roundHalfAwayFromZero(x, 1 - decimalExponent(x));
  return excelFixedText(rounded, Math.max(0, 1 - decimalExponent(rounded)));
}
