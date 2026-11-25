/**
 * defaultRanges.ts
 *
 * Phase 80H - the approved range data (V22, V25, V29, V30) of the three
 * fixture templates, as DEFAULT_TEMPLATE_RANGES: the ranges a verification
 * can start from when none are stored for the template
 * (templateVerificationRanges/{templateId}). A verification record keeps its
 * own copy of the ranges it used (rangesJson, V50).
 *
 * COPIED, not imported, from src/services/__tests__/fixtures/
 * templateVerificationRanges.ts: section 2 (lines 126-484, with its helpers
 * and comments) and CROSSHEAD_REPORT_UNIT (lines 58-59, which the crosshead
 * ranges read). Unchanged except: `export` removed; MOCK_FORCE_STANDARD_KEYS
 * (:164-168) and MOCK_DMN_KEY (:322-323) left out, since no range reads them.
 * The fixture itself is not changed; phase80hVerificationRecord.test.ts checks
 * that each set here deep-equals the fixture's. The file:line references in
 * the comments point to the fixture's own sources.
 *
 * Each ranges.templateId is the fixture template's id
 * ('force-iso-7500-1-rev3', 'crosshead-astm-e2309-rev2',
 * 'crosshead-astm-e2658'). generateMockupSets refuses ranges of another
 * template, so a published template with another id needs ranges stored under
 * its own id (docs/PHASE_80H_RESULT.md section 9).
 */

import type {
  DeviationRule,
  DirectionInputRule,
  NumberPrecision,
  RecordStandardRule,
  RowInputRule,
  StandardsRule,
  TemplateRanges,
} from './mockupRanges';

// ── 2. Range data (Task 2: V22, V25, V29, V30) ───────────────────────────────
//
// The rules of the 80G prompt (the approved V25 table, with the planner's
// "precision rule"), as corrected by V29 and V30
// (docs/PHASE_80G_CORRECTION_MOCK_STANDARDS.md): every standard coefficient and
// constant is mock data generated per set; no real standard appears here.
// Temperatures: a round is typed only when every box of its requiredWhen is
// ticked. M_U3R / M_S3R: the reverse run's own readings, only with REV ticked
// and M_PT > 0. Fixed: unit texts.

/** [planner] the 1-2-5 sequence 0.001 ... 100, typed as TEXT (V25). */
const RESOLUTION_1_2_5: string[] = [
  '0.001', '0.002', '0.005', // [planner]
  '0.01', '0.02', '0.05', // [planner]; '0.01' is also the data's (forceIso7500Excel.ts:13)
  '0.1', '0.2', '0.5', // [planner]
  '1', '2', '5', // [planner]
  '10', '20', '50', // [planner]
  '100', // [planner]
];

/** [planner] INS1-INS6 always ticked (the templates' mustBeTicked boxes). */
const INSPECTION_TICKED = {
  INS1: 'ticked',
  INS2: 'ticked',
  INS3: 'ticked',
  INS4: 'ticked',
  INS5: 'ticked',
  INS6: 'ticked',
} as const;

/** [planner] V30: the mock standards' equation id, makeStandardKey(<mock equipment id>, 'mock'). */
const MOCK_EQUATION_ID = 'mock';

/** [planner] V30: 2 significant digits for every mock K / k constant. */
const CONSTANT_DIGITS = { significant: 2 }; // [planner]

// ── Force ISO 7500-1 Rev.3 ──

/** V30: the mock load-cell standard of each enabled direction (approved table). */
const FORCE_STANDARDS_RULE: StandardsRule = {
  kind: 'loadCell',
  directions: {
    T: { equipmentId: 'MOCK-FRC-T', sign: -1 }, // [planner] id; sign [data] forceIso7500Excel.ts:40, :68 (tensile C1 -9.98, -125.0)
    C: { equipmentId: 'MOCK-FRC-C', sign: 1 }, // [planner] id; sign [data] forceIso7500Excel.ts:26, :54 (compressive C1 9.98, 125.0)
  },
  equationId: MOCK_EQUATION_ID, // [planner]
  outputUnit: 'kN', // [data] forceIso7500Excel.ts:24
  pointColumn: 'M_PT', // [planner] C1 from the direction's highest M_PT
  sensitivity: {
    min: 0.5, // [planner] mV/V at the highest point
    max: 2.5, // [planner] mV/V at the highest point
  },
  zeroPointC1: {
    min: 5, // [planner]; data 9.98 (forceIso7500Excel.ts:26)
    max: 150, // [planner]; data 125.0 (forceIso7500Excel.ts:54)
  },
  relativeC2: {
    min: -0.001, // [planner]; data C2 / C1 about 1e-5 ... 2e-4 (forceIso7500Excel.ts:26-27, :68-69)
    max: 0.001, // [planner]
  },
  relativeC3: {
    min: -0.001, // [planner]; data C3 / C1 about 1e-4 ... 3e-4 (forceIso7500Excel.ts:26-28, :54-56)
    max: 0.001, // [planner]
  },
  coefficientDigits: { significant: 6 }, // [planner]
  constants: {
    k1: { kind: 'range', min: 0.001, max: 0.05, significant: CONSTANT_DIGITS }, // [planner]; data 0.01 (forceIso7500Excel.ts:29)
    k2: { kind: 'range', min: 0.01, max: 0.5, significant: CONSTANT_DIGITS }, // [planner]; data 0.13 / 0.11 (forceIso7500Excel.ts:30, :58)
    k3: { kind: 'range', min: 0.005, max: 0.1, significant: CONSTANT_DIGITS }, // [planner]; data 0.02 (forceIso7500Excel.ts:31)
    k4: { kind: 'range', min: 0.01, max: 0.5, significant: CONSTANT_DIGITS }, // [planner]; data 0.13 / 0.11 (forceIso7500Excel.ts:32, :60)
  },
};

const FORCE_U_PRECISION: NumberPrecision = {
  decimals: 2, // [data] forceIso7500Excel.ts:170 (U1 5.01)
  minSignificant: 4, // [planner] precision rule
};

const FORCE_S_PRECISION: NumberPrecision = {
  decimals: 5, // [data] forceIso7500Excel.ts:128 (S1 -0.20028)
  minSignificant: 4, // [planner] precision rule
};

/** M_Un = M_PT x (1 + d), d in [-5 %, +5 %]. */
function forceReading(): DeviationRule {
  return {
    kind: 'deviation',
    base: { column: 'M_PT' },
    min: -0.05, // [planner]
    max: 0.05, // [planner]
    precision: FORCE_U_PRECISION,
  };
}

/**
 * M_Sn: the signal whose reference force - the template's own poly with the
 * row's standard (the set's mock standard of the direction), x STD_TO_N /
 * REPORT_TO_N ([formula] M_F1, M_F2, M_F3, and the else side of M_F3R) - is
 * M_PT x (1 + s), s in [-5 %, +5 %].
 */
function forceSignal(column: 'M_S1' | 'M_S2' | 'M_S3' | 'M_S3R'): DeviationRule {
  return {
    kind: 'deviation',
    base: { column: 'M_PT' },
    min: -0.05, // [planner]
    max: 0.05, // [planner]
    precision: FORCE_S_PRECISION,
    expression: `poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, ${column}) * STD_TO_N / REPORT_TO_N`, // [formula] M_F1-M_F3, M_F3R
  };
}

/**
 * V29 b: the reverse run's own reading, typed only when REV is ticked and
 * M_PT > 0 ([formula] M_F3R, M_V: "-" if M_PT == 0 or REC_REV == 0), else
 * blank (null).
 */
function reverseRun(rule: DeviationRule): RowInputRule {
  return {
    kind: 'conditional',
    ticked: ['REV'], // [planner] V29 b
    positive: 'M_PT', // [planner] V29 b
    rule,
  };
}

/** Zn (TEXT) within [-0.4 %, +0.4 %] of the direction's highest point. */
function forceZero(): DirectionInputRule {
  return {
    kind: 'share',
    base: { columnMax: 'M_PT' },
    min: -0.004, // [planner]
    max: 0.004, // [planner]
    precision: {
      decimals: 2, // [data] forceIso7500Excel.ts:512-514 (0.02, 0.02, 0.03)
      minSignificant: 4, // [planner] precision rule
    },
  };
}

const FORCE_RANGES: TemplateRanges = {
  templateId: 'force-iso-7500-1-rev3',
  rows: [
    {
      column: 'M_PT',
      rule: {
        kind: 'list',
        values: [
          0, // [data] forceIso7500Excel.ts:82
          0.0005, // [formula] cmc: 0.5 N, below 1 N
          0.05, // [formula] cmc: 50 N, at most 100 N
          1, // [formula] cmc: 1000 N, at most 2000 N
          2, // [data] forceIso7500Excel.ts:125
          5, // [data] forceIso7500Excel.ts:168
          10, // [data] forceIso7500Excel.ts:211
          15, // [data] forceIso7500Excel.ts:254
          20, // [data] forceIso7500Excel.ts:297
          25, // [data] forceIso7500Excel.ts:340
          30, // [data] forceIso7500Excel.ts:383
          40, // [data] forceIso7500Excel.ts:426
          50, // [data] forceIso7500Excel.ts:469
          250, // [formula] cmc: 250000 N, above 247000 N
        ],
      },
    },
    { column: 'M_STD', rule: { kind: 'standard' } }, // [planner] V30: the direction's mock standard
    { column: 'M_U1', rule: forceReading() },
    { column: 'M_S1', rule: forceSignal('M_S1') },
    { column: 'M_U2', rule: forceReading() },
    { column: 'M_S2', rule: forceSignal('M_S2') },
    { column: 'M_U3', rule: forceReading() },
    { column: 'M_S3', rule: forceSignal('M_S3') },
    { column: 'M_U3R', rule: reverseRun(forceReading()) }, // [planner] V29 b; read by no formula (80F)
    { column: 'M_S3R', rule: reverseRun(forceSignal('M_S3R')) }, // [planner] V29 b
  ],
  directionInputs: { Z1: forceZero(), Z2: forceZero(), Z3: forceZero() },
  temperature: {
    kind: 'range',
    min: 20.0, // [planner]
    max: 30.0, // [planner]
    precision: { decimals: 1 }, // [data] forceIso7500Excel.ts:518-527 (25.1, 25.3, 25.4)
  },
  uucResolution: RESOLUTION_1_2_5,
  uucUnit: 'N', // [data] forceIso7500Excel.ts:14
  reportUnit: 'kN', // [data] forceIso7500Excel.ts:15
  checkboxes: { ...INSPECTION_TICKED, TENS: 'direction', COMP: 'direction', REV: 'either' },
  standards: FORCE_STANDARDS_RULE,
};

// ── Crosshead (E2309 Rev.2 and E2658): the mock displacement standard ──

/** [data] phase65aCrossheadRev2Template.test.ts:125 and phase67fCrossheadSpeedTexts.test.ts:170: no reporting unit (null). */
const CROSSHEAD_REPORT_UNIT: string | null = null;

/** V30: one mock displacement standard per set (approved table). */
const DISPLACEMENT_STANDARDS_RULE: StandardsRule = {
  kind: 'displacement',
  equipmentId: 'MOCK-DMN', // [planner]
  equationId: MOCK_EQUATION_ID, // [planner]
  outputUnit: 'mm', // [data] phase65aCrossheadRev2Template.test.ts:83
  coefficients: [0, 1], // [data] phase65aCrossheadRev2Template.test.ts:83
  constants: {
    k1: { kind: 'range', min: 0.001, max: 0.05, significant: CONSTANT_DIGITS }, // [planner] mm; data 0.0034 (phase65aCrossheadRev2Template.test.ts:83)
    k2: { kind: 'range', min: 0.005, max: 0.5, significant: CONSTANT_DIGITS }, // [planner] %; data 0.01 (:83)
    k3: { kind: 'range', min: 0.005, max: 0.1, significant: CONSTANT_DIGITS }, // [planner] mm; data 0.031 (:83)
    k4: { kind: 'range', min: 0.01, max: 0.5, significant: CONSTANT_DIGITS }, // [planner] %; data 0.062 (:83)
  },
};

// ── Crosshead Displacement ASTM E2309 Rev.2 ──

/** M_Bn = M_PT x (1 + d), d in [-5 %, +5 %]. */
function displacementReading(): RowInputRule {
  return {
    kind: 'deviation',
    base: { column: 'M_PT' },
    min: -0.05, // [planner]
    max: 0.05, // [planner]
    precision: { decimals: 5 }, // [data] phase65aCrossheadRev2Template.test.ts:88 (25.00232)
  };
}

const E2309_RANGES: TemplateRanges = {
  templateId: 'crosshead-astm-e2309-rev2',
  rows: [
    {
      column: 'M_PT',
      rule: {
        kind: 'list',
        values: [
          2, // [formula] cmcd: at most 2.5 mm
          25, // [data] phase65aCrossheadRev2Template.test.ts:88
          50, // [data] phase65aCrossheadRev2Template.test.ts:89
          75, // [data] phase65aCrossheadRev2Template.test.ts:90
          100, // [data] phase65aCrossheadRev2Template.test.ts:91
          125, // [data] phase65aCrossheadRev2Template.test.ts:92
          150, // [data] phase65aCrossheadRev2Template.test.ts:93
          175, // [data] phase65aCrossheadRev2Template.test.ts:94
          200, // [data] phase65aCrossheadRev2Template.test.ts:95
          225, // [data] phase65aCrossheadRev2Template.test.ts:96
          275, // [data] phase65aCrossheadRev2Template.test.ts:97
          300, // [data] phase65aCrossheadRev2Template.test.ts:98
          1200, // [formula] cmcd: above 1000 mm
        ],
      },
    },
    { column: 'M_STD', rule: { kind: 'standard' } }, // [planner] V30: the set's mock displacement standard
    { column: 'M_B1', rule: displacementReading() },
    { column: 'M_B2', rule: displacementReading() },
    { column: 'M_B3', rule: displacementReading() },
  ],
  directionInputs: {},
  temperature: { kind: 'fixed', value: 26.4 }, // [data] phase65aCrossheadRev2Template.test.ts:110 (no formula reads them)
  uucResolution: RESOLUTION_1_2_5,
  uucUnit: 'mm', // [data] phase65aCrossheadRev2Template.test.ts:126
  reportUnit: CROSSHEAD_REPORT_UNIT, // [data] phase65aCrossheadRev2Template.test.ts:125
  checkboxes: { ...INSPECTION_TICKED, ASC: 'direction', DES: 'direction' },
  standards: DISPLACEMENT_STANDARDS_RULE,
};

// ── Crosshead Speed ASTM E2658 ──

/** M_STn in [2, 81] mm. */
function speedStart(): RowInputRule {
  return {
    kind: 'range',
    min: 2, // [data] phase67fCrossheadSpeedTexts.test.ts:122 (lowest start 2.03499)
    max: 81, // [data] phase67fCrossheadSpeedTexts.test.ts:131 (highest start 80.66004)
    precision: { decimals: 5 }, // [data] phase67fCrossheadSpeedTexts.test.ts:121 (3.01774)
  };
}

/** M_TMn in [5, 300] s. */
function speedTime(): RowInputRule {
  return {
    kind: 'range',
    min: 5, // [planner]
    max: 300, // [planner]
    precision: { decimals: 2 }, // [data] phase67fCrossheadSpeedTexts.test.ts:121 (239.96)
  };
}

/**
 * M_ENn = M_STn + M_S x (1 + e) x M_TMn / 60, e in [-30 %, +30 %]: written as
 * the run's actual speed, (M_ENn - M_STn) x 60 / M_TMn ([formula] M_Dn, M_Vn),
 * being M_S x (1 + e).
 */
function speedEnd(column: 'M_EN1' | 'M_EN2' | 'M_EN3', start: string, time: string): RowInputRule {
  return {
    kind: 'deviation',
    base: { column: 'M_S' },
    min: -0.3, // [planner]
    max: 0.3, // [planner]
    precision: { decimals: 5 }, // [planner]; the data's too (phase67fCrossheadSpeedTexts.test.ts:121, 11.01992)
    expression: `(${column} - ${start}) * 60 / ${time}`, // [formula] M_Dn = M_ENn - M_STn; M_Vn = M_Dn * 60 / M_TMn
  };
}

/** V30: the mock stopwatch, one per set (approved table). */
const E2658_RECORD_STANDARD_RULES: RecordStandardRule[] = [
  {
    id: 'SW', // [data] crossheadE2658Template.ts:116
    label: 'Stopwatch', // [data] crossheadE2658Template.ts:116
    equipmentId: 'MOCK-ELC', // [planner]
    constants: {
      k1: { kind: 'range', min: 0.000001, max: 0.01, significant: CONSTANT_DIGITS }, // [planner]; data 0.0000018 (phase67fCrossheadSpeedTexts.test.ts:114)
      k2: { kind: 'range', min: 0.0001, max: 0.01, significant: CONSTANT_DIGITS }, // [planner]; data 0.00336 (:114)
      k3: { kind: 'list', values: [0.001, 0.01, 0.1] }, // [planner] s; data 0.01 (:114)
    },
  },
];

const E2658_RANGES: TemplateRanges = {
  templateId: 'crosshead-astm-e2658',
  rows: [
    {
      column: 'M_S',
      rule: {
        kind: 'list',
        values: [
          2, // [data] phase67fCrossheadSpeedTexts.test.ts:121
          5, // [data] phase67fCrossheadSpeedTexts.test.ts:122
          10, // [data] phase67fCrossheadSpeedTexts.test.ts:123
          20, // [data] phase67fCrossheadSpeedTexts.test.ts:124
          30, // [data] phase67fCrossheadSpeedTexts.test.ts:125
          40, // [data] phase67fCrossheadSpeedTexts.test.ts:126
          60, // [data] phase67fCrossheadSpeedTexts.test.ts:127
          100, // [data] phase67fCrossheadSpeedTexts.test.ts:128
          150, // [data] phase67fCrossheadSpeedTexts.test.ts:129
          200, // [data] phase67fCrossheadSpeedTexts.test.ts:130
          250, // [data] phase67fCrossheadSpeedTexts.test.ts:131
        ],
      },
    },
    { column: 'M_STD', rule: { kind: 'standard' } }, // [planner] V30: the set's mock displacement standard
    { column: 'M_ST1', rule: speedStart() },
    { column: 'M_TM1', rule: speedTime() },
    { column: 'M_EN1', rule: speedEnd('M_EN1', 'M_ST1', 'M_TM1') },
    { column: 'M_ST2', rule: speedStart() },
    { column: 'M_TM2', rule: speedTime() },
    { column: 'M_EN2', rule: speedEnd('M_EN2', 'M_ST2', 'M_TM2') },
    { column: 'M_ST3', rule: speedStart() },
    { column: 'M_TM3', rule: speedTime() },
    { column: 'M_EN3', rule: speedEnd('M_EN3', 'M_ST3', 'M_TM3') },
  ],
  directionInputs: {},
  temperature: { kind: 'fixed', value: 26.4 }, // [data] phase67fCrossheadSpeedTexts.test.ts:155 (no formula reads them)
  uucResolution: RESOLUTION_1_2_5,
  uucUnit: 'mm/min', // [data] phase67fCrossheadSpeedTexts.test.ts:171
  reportUnit: CROSSHEAD_REPORT_UNIT, // [data] phase67fCrossheadSpeedTexts.test.ts:170
  checkboxes: { ...INSPECTION_TICKED, ASC: 'direction', DES: 'direction' },
  standards: DISPLACEMENT_STANDARDS_RULE,
  recordStandards: E2658_RECORD_STANDARD_RULES,
};

// -- The default ranges (Phase 80H) --

/** The approved ranges of the three fixture templates (labels as the verification screen shows them). */
export const DEFAULT_TEMPLATE_RANGES: ReadonlyArray<{ label: string; ranges: TemplateRanges }> = [
  { label: 'Force ISO 7500-1 Rev.3', ranges: FORCE_RANGES },
  { label: 'Crosshead Displacement ASTM E2309 Rev.2', ranges: E2309_RANGES },
  { label: 'Crosshead Speed ASTM E2658', ranges: E2658_RANGES },
];
