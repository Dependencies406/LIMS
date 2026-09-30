/**
 * equipmentConstantValidation.test.ts
 *
 * ADR-021 Task 2 — validation at the RIGHT MOMENT, and Task 3 — what the
 * author is offered.
 *
 * The split this file guards:
 *
 *   editing a template  — can only know the SHAPE of the name, because a
 *                         template says which columns exist, never which
 *                         equipment a technician will pick for a given row.
 *   entering a record   — knows the equipment, so this is where EXISTENCE is
 *                         checked.
 *   replaying a pinned  — validates NOTHING, which is what lets a version
 *   version               published before ADR-021 keep saying STD_UA.
 */

import { describe, it, expect } from 'vitest';
import {
  validateExpression,
  STANDARD_VARIABLES,
  RETIRED_STANDARD_VARIABLES,
} from '../../modules/recorder/formula/validator';
import {
  STANDARD_VARIABLE_NAMES,
  RETIRED_STANDARD_VARIABLE_NAMES,
  checkRequiredConstants,
  collectConsumedConstantIndices,
  toConstantValues,
} from '../referenceStandardVariables';
import { findMissingConstantErrors, type StandardOption } from '../referenceStandardOptions';
import { buildRowFormulaVariables } from '../formulaVariableList';
import { STD_DOCS, STD_CONSTANT_PATTERN_DOC } from '../../modules/recorder/formula/variableDocs';
import { evaluateMockup } from '../recorderTemplateMockup';
import type { RecordRow, RecorderTemplate } from '../../types';

const SHAPE = { columns: ['M_R'], roundCount: 1, summaryFieldIds: [], customFunctions: [] };

function issuesFor(expression: string, context: 'row' | 'summary' | 'block' = 'row') {
  return validateExpression(expression, { context, template: SHAPE }).issues;
}

// ── Task 2a: shape, at template-editing time ────────────────────────────────

describe('the validator accepts STD_K{n} by SHAPE, whatever n is', () => {
  it.each(['STD_K1', 'STD_K2', 'STD_K3', 'STD_K7', 'STD_K9', 'STD_K12', 'STD_K100'])(
    '%s validates cleanly in a column formula',
    (name) => {
      expect(issuesFor(`${name} + 1`)).toEqual([]);
    },
  );

  it('accepts a constant no equipment may actually have — existence is not knowable here', () => {
    // The template cannot know which device a row will select. Rejecting
    // STD_K9 at authoring time would reject it for every equipment because
    // one of them lacks a k9.
    expect(issuesFor('RSS(STD_K1, STD_K2, STD_K9)')).toEqual([]);
  });

  it('accepts the whole migrated expression', () => {
    expect(issuesFor('RSS(STD_K1, STD_K2, STD_K3)')).toEqual([]);
  });
});

describe('the validator rejects a MALFORMED constant name with a clear message', () => {
  it.each(['STD_K0', 'STD_K', 'STD_KX', 'STD_K01', 'STD_K1X'])('%s is rejected', (name) => {
    const issues = issuesFor(`${name} + 1`);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].message).toContain(name);
  });

  it('the message explains the numbering rather than just saying "invalid"', () => {
    const [issue] = issuesFor('STD_K0 + 1');
    expect(issue.message).toContain('STD_K1');
    expect(issue.message.toLowerCase()).toContain('counting from 1');
  });

  it('a non-constant STD_ name still gets the ordinary unknown-name message', () => {
    const [issue] = issuesFor('STD_NONSENSE + 1');
    expect(issue.message).toContain('not a valid reference standard value');
  });
});

// ── Task 2b: the retired names, in a template being EDITED ──────────────────

describe('STD_UA/STD_UB/STD_UC are no longer valid in a template being edited', () => {
  it.each(Object.entries(RETIRED_STANDARD_VARIABLES))(
    '%s is rejected and names %s as the replacement',
    (retired, replacement) => {
      const issues = issuesFor(`${retired} + 1`);
      expect(issues.length).toBe(1);
      expect(issues[0].message).toContain(retired);
      expect(issues[0].message).toContain(replacement);
    },
  );

  it('the message does NOT read as a syntax error or a typo — the author did nothing wrong', () => {
    const [issue] = issuesFor('STD_UA + 1');
    // "Did you mean" would frame a rename that already happened as a spelling
    // mistake, which is both wrong and insulting to the author.
    expect(issue.message).not.toContain('Did you mean');
    expect(issue.message.toLowerCase()).not.toContain('syntax');
    expect(issue.message.toLowerCase()).not.toContain('unknown');
    expect(issue.message).toContain('replaced by');
  });

  it('says plainly that already-issued records are unaffected', () => {
    const [issue] = issuesFor('STD_UA + 1');
    expect(issue.message.toLowerCase()).toContain('unaffected');
  });

  it('reports the position, like every other resolution issue', () => {
    const [issue] = issuesFor('1 + STD_UB');
    expect(issue.line).toBe(1);
    expect(issue.column).toBeGreaterThan(1);
  });

  it('STD_UCAL is NOT caught by the retirement — it survives untouched', () => {
    expect(issuesFor('STD_UCAL * 2')).toEqual([]);
  });
});

// ── Task 2c: scope rules must not be weakened ───────────────────────────────

describe('STD_K* stays ROW-scoped — ADR-017 D4 is not relaxed', () => {
  it('is a validation ERROR in a report block, not a null', () => {
    const issues = issuesFor('STD_K1 + 1', 'block');
    expect(issues.length).toBe(1);
    expect(issues[0].message).toContain('report block row does not have');
  });

  it('is a validation error in a summary field', () => {
    const issues = issuesFor('STD_K1 + 1', 'summary');
    expect(issues.length).toBe(1);
    expect(issues[0].message).toContain('single row');
  });

  it('a malformed constant name in a block is still reported', () => {
    expect(issuesFor('STD_K0 + 1', 'block').length).toBeGreaterThan(0);
  });
});

// ── The two duplicated lists stay in step ───────────────────────────────────

describe('validator.ts and referenceStandardVariables.ts agree, both lists', () => {
  it('STANDARD_VARIABLES equals STANDARD_VARIABLE_NAMES', () => {
    // Already asserted by standardVariablesAgreement.test.ts; repeated here so
    // this file fails loudly too if the ADR-021 edit desynchronised them.
    expect(STANDARD_VARIABLES).toEqual(STANDARD_VARIABLE_NAMES);
  });

  it('the RETIRED map is duplicated across the module boundary without drifting', () => {
    expect(RETIRED_STANDARD_VARIABLES).toEqual(RETIRED_STANDARD_VARIABLE_NAMES);
  });

  it('nothing is in both lists — a name is offerable or retired, never both', () => {
    for (const retired of Object.keys(RETIRED_STANDARD_VARIABLES)) {
      expect(STANDARD_VARIABLES).not.toContain(retired);
    }
  });
});

// ── Replaying a pinned version validates nothing (the whole split) ──────────

describe('a pinned version published before ADR-021 still evaluates STD_UA', () => {
  it('the evaluator resolves it even though the validator now rejects it', () => {
    // This is the load-bearing asymmetry. `evaluateMockup` takes
    // `validateColumnFormulas`'s evaluation ORDER and discards its ISSUES, so
    // replay never sees the rejection above.
    const result = evaluateMockup(
      templateWithFormula('STD_UA * 2'),
      [{ M_STDSEL: 's' }],
      {},
      { s: { coefficients: [0, 25], outputUnit: 'N', uA: 0.5 } },
    );
    expect(result.rows[0].M_X.error).toBeUndefined();
    expect(result.rows[0].M_X.value).toBe(1);

    // ...and the validator does reject the same expression when editing.
    expect(issuesFor('STD_UA * 2').length).toBe(1);
  });
});

// ── Task 2d: existence, at record entry ─────────────────────────────────────

describe('collectConsumedConstantIndices — lexed, never substring-matched', () => {
  it('finds every STD_K{n} a formula consumes', () => {
    expect(collectConsumedConstantIndices(['RSS(STD_K1, STD_K2, STD_K3)'])).toEqual([1, 2, 3]);
  });

  it('does NOT mistake STD_K12 for STD_K1 — the substring trap', () => {
    expect(collectConsumedConstantIndices(['STD_K12 + 1'])).toEqual([12]);
  });

  it('ignores a name inside a quoted string, which is not an identifier', () => {
    expect(collectConsumedConstantIndices(['"STD_K9"'])).toEqual([]);
  });

  it('deduplicates and sorts ascending', () => {
    expect(collectConsumedConstantIndices(['STD_K3 + STD_K1 + STD_K3'])).toEqual([1, 3]);
  });

  it('a formula that does not tokenize contributes nothing rather than throwing', () => {
    expect(collectConsumedConstantIndices(['STD_K1 + @@@', 'STD_K2'])).toEqual([2]);
  });

  it('ignores STD_K0 and other malformed shapes', () => {
    expect(collectConsumedConstantIndices(['STD_K0 + STD_KX + STD_K2'])).toEqual([2]);
  });
});

describe('checkRequiredConstants — the owner\'s example: formula says K9, equipment has K7', () => {
  const upToK7 = toConstantValues(
    [1, 2, 3, 4, 5, 6, 7].map((n) => ({ key: `k${n}`, value: n / 100 })),
  );

  it('names the equipment and says K7 is the highest it has', () => {
    const warning = checkRequiredConstants(
      { displayName: 'CAL-FRC-001 — 1-10 N', constants: upToK7 },
      [1, 9],
    );
    expect(warning).not.toBeNull();
    expect(warning!.kind).toBe('missing-constant');
    expect(warning!.message).toContain('CAL-FRC-001 — 1-10 N');
    expect(warning!.message).toContain('STD_K9');
    expect(warning!.message).toContain('STD_K7');
  });

  it('is silent when every consumed constant exists', () => {
    expect(checkRequiredConstants({ displayName: 'X', constants: upToK7 }, [1, 2, 3])).toBeNull();
  });

  it('reports a GAP, not just an over-run — highest is not the same as complete', () => {
    const gapped = toConstantValues([
      { key: 'k1', value: 1 },
      { key: 'k2', value: 2 },
      { key: 'k7', value: 7 },
    ]);
    const warning = checkRequiredConstants({ displayName: 'X', constants: gapped }, [3]);
    expect(warning!.message).toContain('STD_K3');
    expect(warning!.message).toContain('STD_K7');
  });

  it('lists every missing constant, not only the first', () => {
    const warning = checkRequiredConstants({ displayName: 'X', constants: upToK7 }, [8, 9]);
    expect(warning!.message).toContain('STD_K8');
    expect(warning!.message).toContain('STD_K9');
  });

  it('stays silent for an equipment with NO constants at all — nothing useful to say', () => {
    expect(checkRequiredConstants({ displayName: 'X', constants: {} }, [1])).toBeNull();
    expect(checkRequiredConstants({ displayName: 'X' }, [1])).toBeNull();
  });
});

describe('findMissingConstantErrors — per row, from the picker\'s own options', () => {
  const template = templateWithFormula('RSS(STD_K1, STD_K2, STD_K9)');

  function option(key: string, label: string, keys: string[]): StandardOption {
    return {
      key,
      label,
      equipment: { id: label } as StandardOption['equipment'],
      equation: { id: 'eq' } as StandardOption['equation'],
      constants: toConstantValues(keys.map((k, i) => ({ key: k, value: i + 1 }))),
    };
  }

  const options = [
    option('rich', 'CAL-FRC-RICH', ['k1', 'k2', 'k3', 'k9']),
    option('poor', 'CAL-FRC-POOR', ['k1', 'k2', 'k3']),
  ];

  it('flags only the row whose equipment lacks the constant', () => {
    const rows: RecordRow[] = [{ M_STDSEL: 'rich' }, { M_STDSEL: 'poor' }];
    const errors = findMissingConstantErrors(template, rows, options);
    expect(errors.map((e) => e.rowIndex)).toEqual([1]);
    expect(errors[0].warning.message).toContain('CAL-FRC-POOR');
    expect(errors[0].warning.message).toContain('STD_K9');
  });

  it('is silent for a row with no standard selected — most rows, most of the time', () => {
    expect(findMissingConstantErrors(template, [{ M_STDSEL: null }], options)).toEqual([]);
  });

  it('is silent when the template consumes no constants at all', () => {
    const plain = templateWithFormula('STD_C1 * M_R');
    expect(findMissingConstantErrors(plain, [{ M_STDSEL: 'poor' }], options)).toEqual([]);
  });

  it('is silent for a committed record, which loads no live options', () => {
    expect(findMissingConstantErrors(template, [{ M_STDSEL: 'poor' }], [])).toEqual([]);
  });

  it('the same equipment on several rows is reported on each of them', () => {
    const rows: RecordRow[] = [{ M_STDSEL: 'poor' }, { M_STDSEL: 'poor' }];
    expect(findMissingConstantErrors(template, rows, options).map((e) => e.rowIndex)).toEqual([0, 1]);
  });
});

// ── Task 3: what the author sees ────────────────────────────────────────────

describe('the variable list offers constants and never the retired names', () => {
  const template = {
    roundCount: 1,
    sections: [
      { id: 'M', label: 'M', order: 0, columns: [{ id: 'R', label: 'R', order: 0, type: 'number' as const }] },
    ],
  } as unknown as Pick<RecorderTemplate, 'sections' | 'roundCount'>;

  function standardEntries(constants?: Array<{ key: string; description?: string; unit?: string }>) {
    const groups = buildRowFormulaVariables(template, 'M', 'X', true, constants);
    return groups.find((g) => g.label === 'Reference standard')!.entries;
  }

  it('lists the REAL constants, with each one\'s own description and unit as hover text', () => {
    const entries = standardEntries([
      { key: 'k1', description: 'Repeatability contribution', unit: '%' },
      { key: 'k2', description: 'Reproducibility contribution', unit: '%' },
    ]);
    const k1 = entries.find((e) => e.name === 'STD_K1')!;
    expect(k1.title).toContain('Repeatability contribution');
    expect(k1.title).toContain('%');
    expect(entries.find((e) => e.name === 'STD_K2')!.title).toContain('Reproducibility');
  });

  it('keeps a gap as a gap — an equipment with k1, k2, k7 offers no STD_K3', () => {
    const names = standardEntries([{ key: 'k1' }, { key: 'k2' }, { key: 'k7' }]).map((e) => e.name);
    expect(names).toContain('STD_K7');
    expect(names).not.toContain('STD_K3');
  });

  it('normalises a legacy c1 key into STD_K1', () => {
    expect(standardEntries([{ key: 'c1' }]).map((e) => e.name)).toContain('STD_K1');
  });

  it('orders constants numerically, not lexically — STD_K2 before STD_K10', () => {
    const names = standardEntries([{ key: 'k10' }, { key: 'k2' }])
      .map((e) => e.name)
      .filter((n) => n.startsWith('STD_K'));
    expect(names).toEqual(['STD_K2', 'STD_K10']);
  });

  it('falls back to generic names WITH a note when no equipment is determined', () => {
    const entries = standardEntries();
    const constants = entries.filter((e) => e.name.startsWith('STD_K'));
    expect(constants.length).toBeGreaterThan(0);
    for (const entry of constants) {
      expect(entry.title).toContain('depends on that equipment');
      // No value is ever shown — this list says what may be typed, not what
      // it will evaluate to.
      expect(entry.title).not.toMatch(/\d+\.\d+/);
    }
  });

  it('offers nothing named STD_UA/STD_UB/STD_UC, in either mode', () => {
    for (const entries of [standardEntries(), standardEntries([{ key: 'k1' }])]) {
      const names = entries.map((e) => e.name);
      expect(names).not.toContain('STD_UA');
      expect(names).not.toContain('STD_UB');
      expect(names).not.toContain('STD_UC');
    }
  });
});

describe('the docs retired the three names and documented the pattern', () => {
  it.each(['STD_UA', 'STD_UB', 'STD_UC'])('%s has no doc entry any more', (name) => {
    expect(STD_DOCS[name]).toBeUndefined();
  });

  it('STD_UCAL still does — only the three contributors retired', () => {
    expect(STD_DOCS.STD_UCAL).toBeDefined();
  });

  it('STD_K{n} is documented as a pattern, in both languages', () => {
    expect(STD_CONSTANT_PATTERN_DOC.pattern).toBe('STD_K{n}');
    expect(STD_CONSTANT_PATTERN_DOC.summary.en.trim().length).toBeGreaterThan(0);
    expect(STD_CONSTANT_PATTERN_DOC.summary.th.trim().length).toBeGreaterThan(0);
    expect(STD_CONSTANT_PATTERN_DOC.scope).toBe('row');
  });

  it('its warning states the absent-not-zero rule, which is the dangerous part', () => {
    const warning = STD_CONSTANT_PATTERN_DOC.warning!;
    expect(warning.en.toLowerCase()).toContain('never 0');
    expect(warning.th.trim().length).toBeGreaterThan(0);
  });

  it('its example is the migrated form of the RSS the old STD_UC doc showed', () => {
    expect(STD_CONSTANT_PATTERN_DOC.example!.formula).toBe('RSS(STD_K1, STD_K2, STD_K3)');
  });

  it('no doc entry mentions a retired name as something to write', () => {
    for (const doc of Object.values(STD_DOCS)) {
      expect(doc.example?.formula ?? '').not.toContain('STD_UA');
    }
  });
});

// ── Fixture ─────────────────────────────────────────────────────────────────

function templateWithFormula(expression: string): RecorderTemplate {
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
    sections: [
      {
        id: 'M', label: 'M', order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'R', label: 'R', order: 1, type: 'number' },
          { id: 'X', label: 'X', order: 2, type: 'formula', expression },
        ],
      },
    ],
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
