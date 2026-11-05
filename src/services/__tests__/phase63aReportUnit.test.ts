/**
 * phase63aReportUnit.test.ts
 *
 * Phase 63A Task 4a and 4d:
 *   a. templateUsesReportUnit — every Force fixture uses the reporting unit,
 *      Crosshead (mm only) does not, and {DIR_UNIT} in a report text block is
 *      enough on its own. templateReferencesReportUnit is unchanged.
 *   d. Hiding the box changes no number: Crosshead recalculated with no
 *      reporting unit, with kN and with N gives identical rows, summary and
 *      warnings, in both directions (the golden case-b inputs of Phase 63).
 */

import { describe, it, expect } from 'vitest';
import type { RecordRow, RecorderTemplate, ReportBlock, RoundEnvironment } from '../../types';
import { recalculateRecord } from '../recordRecalculation';
import { templateReferencesReportUnit, templateUsesReportUnit } from '../recordingGridDocument';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds } from '../recorderTemplateValidation';
import type { StandardsById } from '../recorderTemplateMockup';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { FORCE_CERT_TEMPLATE } from './fixtures/forceIso7500CertificateTemplate';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';

/** One section, one plain formula, nothing else that could read the reporting unit. */
const PLAIN: RecorderTemplate = {
  ...CROSSHEAD_TEMPLATE,
  id: 'plain',
  directions: [],
  sections: [
    {
      id: 'M', label: 'Measurements', order: 0,
      columns: [
        { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
        { id: 'R', label: 'Reading', order: 1, type: 'number' },
        { id: 'E', label: 'Error', order: 2, type: 'formula', expression: 'M_R - M_NOM' },
      ],
    },
  ],
  summaryFields: [{ id: 'N', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' }],
  customFunctions: [],
  reportBlocks: [],
};

const textBlock = (text: string): ReportBlock => ({
  id: 'TXT', label: 'Text', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text,
});

describe('a. templateUsesReportUnit', () => {
  it.each([
    ['FORCE_TEMPLATE', FORCE_TEMPLATE],
    ['FORCE_CERT_TEMPLATE', FORCE_CERT_TEMPLATE],
    ['FORCE_REV3_TEMPLATE', FORCE_REV3_TEMPLATE],
  ] as const)('%s → true', (_name, template) => {
    expect(templateUsesReportUnit(template)).toBe(true);
  });

  it('CROSSHEAD_TEMPLATE → false', () => {
    expect(templateUsesReportUnit(CROSSHEAD_TEMPLATE)).toBe(false);
  });

  it('a template with nothing that reads it → false', () => {
    expect(templateUsesReportUnit(PLAIN)).toBe(false);
  });

  it('{DIR_UNIT} in a report text block only → true; templateReferencesReportUnit stays false', () => {
    const template = { ...PLAIN, reportBlocks: [textBlock('{FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}')] };
    expect(templateUsesReportUnit(template)).toBe(true);
    expect(templateReferencesReportUnit(template)).toBe(false);
  });

  it('REPORT_TO_N in a report-block formula column only → true', () => {
    const block: ReportBlock = {
      id: 'BUD', label: 'Budget', order: 0, kind: 'table', defaultRowCount: 1,
      columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: '1 / REPORT_TO_N' }],
    };
    expect(templateUsesReportUnit({ ...PLAIN, reportBlocks: [block] })).toBe(true);
  });

  it('REPORT_TO_N in a summary-field warning only → true', () => {
    const template = {
      ...PLAIN,
      summaryFields: [{ ...PLAIN.summaryFields[0], warning: 'factor {NUMTEXT(REPORT_TO_N)}' }],
    };
    expect(templateUsesReportUnit(template)).toBe(true);
  });

  it('REPORT_TO_N in a section formula or a summary field → true (as templateReferencesReportUnit)', () => {
    const inFormula = {
      ...PLAIN,
      sections: [{ ...PLAIN.sections[0], columns: [...PLAIN.sections[0].columns, { id: 'F', label: 'F', order: 3, type: 'formula' as const, expression: 'M_R * REPORT_TO_N' }] }],
    };
    const inSummary = { ...PLAIN, summaryFields: [{ id: 'S', label: 'S', type: 'number' as const, expression: 'REPORT_TO_N' }] };
    expect(templateUsesReportUnit(inFormula)).toBe(true);
    expect(templateUsesReportUnit(inSummary)).toBe(true);
  });

  it('a table block without columns does not throw', () => {
    const block = { id: 'B', label: 'B', order: 0, kind: 'table', defaultRowCount: 1 } as unknown as ReportBlock;
    expect(templateUsesReportUnit({ ...PLAIN, reportBlocks: [block] })).toBe(false);
  });
});

// ── d. Crosshead: the reporting unit changes no number ──────────────────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};

/** Phase 63 case b inputs (spec §9), A: B1, B2, B3. */
const SPEC_INPUTS: Array<[number, number, number, number]> = [
  [25, 25.0018, 25.0022, 25.00232],
  [50, 49.99736, 49.99778, 49.99784],
  [75, 74.96082, 74.96098, 74.9612],
  [100, 99.92809, 99.92852, 99.92866],
  [125, 124.91779, 124.91833, 124.91866],
  [150, 149.93011, 149.93142, 149.93154],
  [175, 174.94715, 174.974749, 174.94786],
  [200, 199.9436, 199.94444, 199.94462],
  [225, 224.91574, 224.9159, 224.91608],
  [275, 274.86736, 274.86789, 274.8678],
  [300, 299.88228, 299.88244, 299.88326],
];
const ROWS: RecordRow[] = SPEC_INPUTS.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: DMN_001, M_B1: B1, M_B2: B2, M_B3: B3 }));
const ENVIRONMENT: RoundEnvironment[] = [1, 2, 3, 4].map((roundIndex) => ({ roundIndex, temperatureC: 26.4 }));

function recalc(reportUnit: string | null, current: 'AS' | 'DS') {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(CROSSHEAD_TEMPLATE)) values[id] = true;
  return recalculateRecord(
    CROSSHEAD_TEMPLATE,
    ROWS,
    ENVIRONMENT,
    STANDARDS,
    reportUnit,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(CROSSHEAD_TEMPLATE), values },
    { directionIds: directionIds(CROSSHEAD_TEMPLATE), current },
  );
}

describe('d. Crosshead recalculation is identical with and without a reporting unit', () => {
  it.each(['AS', 'DS'] as const)('%s: no unit, kN and N give the same rows, summary and warnings', (current) => {
    const none = recalc(null, current);
    // The comparison means something only if the golden case computes: class A, LL 4.
    expect(none.summary.CLS).toEqual({ value: 'A' });
    expect(none.summary.LL.value).toBe(4);
    for (const unit of ['kN', 'N']) {
      const withUnit = recalc(unit, current);
      expect(withUnit.rowResults).toEqual(none.rowResults);
      expect(withUnit.summary).toEqual(none.summary);
      expect(withUnit.warnings ?? {}).toEqual(none.warnings ?? {});
    }
  });
});
