/**
 * Phase 99E — SCS form codes (LAB-FM-QP-...) removed from the Equipment and Staff screens,
 * the two CSV file names and the Builder description of "Training Records Table".
 *
 * Source-text test (node environment, no rendering): it proves what the files say, not how
 * the screens look. The comments that owner ruling E4 keeps are checked in the last test, so
 * that the comment stripping used in (a) is itself proven.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const EQ = 'src/pages/equipment/';
const STAFF_SECTION = 'src/modules/pdf-template-builder/components/sections/StaffSection.tsx';

const read = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../../../${name}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');

/** Text with block comments (also JSX {/* ... *\/}) and whole-line `//` comments removed. */
function withoutComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !/^\s*\/\//.test(line))
    .join('\n');
}

const FILES = [
  EQ + 'CalibrationPlanPage.tsx',
  EQ + 'EquipmentDashboardPage.tsx',
  EQ + 'EquipmentDetailPage.tsx',
  EQ + 'RegistrationWizardPage.tsx',
  EQ + 'RetirementPage.tsx',
  EQ + 'UsageLogHistoryPage.tsx',
  EQ + 'UsageLogNewPage.tsx',
  'src/pages/StaffPage.tsx',
  STAFF_SECTION,
];

describe('Phase 99E (a) — no LAB-FM-QP-<digit> outside comments', () => {
  it.each(FILES)('%s', (file) => {
    expect(withoutComments(read(file))).not.toMatch(/LAB-FM-QP-\d/);
  });
});

// [row, file, old text, new text (null: only check that `absent` is gone)]
const ROWS: Array<[number, string, string, string | null]> = [
  [1, EQ + 'CalibrationPlanPage.tsx', 'Plan Documents (LAB-FM-QP-05-007)', 'Plan Documents'],
  [
    2,
    EQ + 'CalibrationPlanPage.tsx',
    '<p className="text-sm text-gray-500 mt-0.5">LAB-FM-QP-05-007 — reviewed every 4 months</p>',
    null,
  ],
  [
    3,
    EQ + 'EquipmentDashboardPage.tsx',
    '`LAB-FM-QP-05-003_Register_${new Date().toISOString().split(\'T\')[0]}.csv`',
    '`equipment_register_${new Date().toISOString().split(\'T\')[0]}.csv`',
  ],
  [4, EQ + 'EquipmentDashboardPage.tsx', 'LAB-FM-QP-05-003 — Equipment Registry', 'Equipment Registry'],
  [5, EQ + 'EquipmentDetailPage.tsx', "'LAB-FM-QP-05-001 — Verification'", "'Verification'"],
  [6, EQ + 'EquipmentDetailPage.tsx', "'LAB-FM-QP-05-002 — Registration Request'", "'Registration Request'"],
  [7, EQ + 'EquipmentDetailPage.tsx', "'LAB-FM-QP-05-008 — Retirement Request'", "'Retirement Request'"],
  [8, EQ + 'RegistrationWizardPage.tsx', 'LAB-FM-QP-05-001 Verification Form <span', 'Verification Form <span'],
  [
    9,
    EQ + 'RegistrationWizardPage.tsx',
    'This form creates the LAB-FM-QP-05-003 equipment registry record.',
    'This form creates the equipment registry record.',
  ],
  [
    10,
    EQ + 'RegistrationWizardPage.tsx',
    'These names appear on the status label (LAB-FM-QP-05-004).',
    'These names appear on the status label.',
  ],
  [
    11,
    EQ + 'RegistrationWizardPage.tsx',
    'label="LAB-FM-QP-05-002 Registration Request Form (.xlsx)"',
    'label="Registration Request Form (.xlsx)"',
  ],
  [12, EQ + 'RetirementPage.tsx', 'LAB-FM-QP-05-008 Retirement Request Form (.xlsx)', 'Retirement Request Form (.xlsx)'],
  [
    13,
    EQ + 'UsageLogHistoryPage.tsx',
    '`LAB-FM-QP-05-006_${id}_${new Date().toISOString().split(\'T\')[0]}.csv`',
    '`usage_log_${id}_${new Date().toISOString().split(\'T\')[0]}.csv`',
  ],
  [
    14,
    EQ + 'UsageLogHistoryPage.tsx',
    '{equipment?.name} — LAB-FM-QP-05-006 monitoring view',
    '{equipment?.name} — monitoring view',
  ],
  [15, EQ + 'UsageLogNewPage.tsx', 'LAB-FM-QP-05-005 — Pre-use Check', 'Pre-use Check'],
  [16, 'src/pages/StaffPage.tsx', 'LAB-FM-QP-03-005 · บันทึกการอบรมบุคลากร', 'บันทึกการอบรมบุคลากร'],
  [
    17,
    STAFF_SECTION,
    "'Full training history as a table (LAB-FM-QP-03-005). Columns are configurable.'",
    "'Full training history as a table. Columns are configurable.'",
  ],
];

describe('Phase 99E (b) — the 17 edits: old text gone, new text present', () => {
  it.each(ROWS)('row %i (%s)', (_row, file, oldText, newText) => {
    const text = read(file);
    expect(text).not.toContain(oldText);
    if (newText === null) {
      expect(text).not.toContain('reviewed every 4 months');
    } else {
      expect(text).toContain(newText);
    }
  });
});

describe('Phase 99E (c) — the code comments that ruling E4 keeps are still there', () => {
  it('keeps the three comments', () => {
    const wizard = read(EQ + 'RegistrationWizardPage.tsx');
    expect(wizard).toContain('(= LAB-FM-QP-05-003)');
    expect(wizard).toContain('{/* LAB-FM-QP-05-002 */}');
    expect(read('src/pages/StaffPage.tsx')).toContain('per LAB-FM-QP-03-005');
  });
});
