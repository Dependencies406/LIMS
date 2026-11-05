/**
 * phase64a2CrossheadRunTemperatures.test.ts
 *
 * Phase 64A2 — Crosshead records the temperature at the start and end of each
 * of its 3 runs per direction, as Force (owner 2026-10-26): 12 rounds, Ascending
 * rounds 1-6, Descending rounds 7-12. No reverse run (no Run 3′, no REV box).
 * The certificate sentence that reads these rounds is proved in
 * phase64aCrossheadCertificateText.test.ts. Written before the template, as the gate.
 *
 *   a. roundCount 12 and the 12 labelled rounds, in order
 *   b. Verify accepts both templates
 *   c. no Run 3′
 */

import { describe, it, expect } from 'vitest';
import { verifyTemplate } from '../recorderTemplateValidation';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_CERT_TEMPLATE } from './fixtures/crossheadE2309CertificateTemplate';

const PRIME = String.fromCharCode(0x2032); // ′

const run = (direction: string, requiredWhen: string) =>
  [1, 2, 3].flatMap((n) => [
    { label: `${direction} Run ${n} start`, requiredWhen: [requiredWhen] },
    { label: `${direction} Run ${n} end`, requiredWhen: [requiredWhen] },
  ]);

/** Round i+1 = entry i. */
const EXPECTED_ROUNDS = [...run('Ascending', 'ASC'), ...run('Descending', 'DES')];

describe('a. the environment rounds', () => {
  it('roundCount is 12', () => {
    expect(CROSSHEAD_TEMPLATE.roundCount).toBe(12);
  });

  it('the 12 rounds are Run 1-3 start/end per direction, Ascending first', () => {
    expect(EXPECTED_ROUNDS).toHaveLength(12);
    expect(CROSSHEAD_TEMPLATE.environmentRounds).toEqual(EXPECTED_ROUNDS);
  });
});

describe('b. Verify', () => {
  it('verifyTemplate(CROSSHEAD_TEMPLATE) is []', () => {
    expect(verifyTemplate(CROSSHEAD_TEMPLATE)).toEqual([]);
  });

  it('verifyTemplate(CROSSHEAD_CERT_TEMPLATE) is []', () => {
    expect(verifyTemplate(CROSSHEAD_CERT_TEMPLATE)).toEqual([]);
  });
});

describe(`c. no Run 3${PRIME}`, () => {
  it(`no round label contains ${PRIME} and no record input is REV`, () => {
    expect(PRIME.codePointAt(0)).toBe(0x2032);
    for (const round of CROSSHEAD_TEMPLATE.environmentRounds ?? []) {
      expect(round.label).not.toContain(PRIME);
    }
    expect((CROSSHEAD_TEMPLATE.recordInputs ?? []).map((field) => field.id)).not.toContain('REV');
  });
});
