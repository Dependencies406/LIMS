/**
 * variableDocs.ts
 *
 * Phase 10 Task 6: documentation for the VARIABLE names a formula may
 * reference — the other half of "what can I type here?", alongside
 * builtinDocs.ts's function documentation.
 *
 * Every list below is IMPORTED, never retyped:
 *   - `STANDARD_VARIABLE_NAMES` (services/referenceStandardVariables.ts) is
 *     already the single source of truth the validator checks `STD_*`
 *     against.
 *   - `REPORT_VARIABLES` (validator.ts) for `REPORT_TO_N`.
 *   - `UUC_VARIABLES` (validator.ts) for `UUC_RES` / `UUC_TO_N`.
 *   - `ENV_*` names are generated per round (`ENV_TEMP_R{n}`; Phase 49E retired `ENV_RH_R{n}`),
 *     so there is no fixed list to import — `ENV_PATTERN_DOCS` documents the
 *     PATTERN instead, and is checked against the validator's own
 *     `ENV_PATTERN` regex shape by test rather than a name list.
 *
 * ── A NOTED EXCEPTION, not a silent one ──────────────────────────────────
 *
 * `validator.ts` deliberately DUPLICATES `STANDARD_VARIABLE_NAMES` (as
 * `STANDARD_VARIABLES`) rather than importing it, with an explicit comment:
 * "the formula module is deliberately standalone — it depends on nothing
 * outside itself, so it can be reasoned about and tested in isolation."
 * That principle is about the INTERPRETER's trust boundary (ADR-001's
 * eval-free security argument) — the parser, validator and evaluator must
 * stay auditable with zero external dependencies.
 *
 * This file is documentation, not interpreter logic: it has no evaluation
 * behaviour and no security surface, and Phase 10 Task 6 explicitly requires
 * treating `services/referenceStandardVariables.ts` as the STD_* source of
 * truth rather than retyping it a third time. So this file imports across
 * that boundary deliberately — flagged here, not silently done, per the same
 * standard `validator.ts`'s own comment sets. If that standalone-module
 * principle is meant to be absolute rather than interpreter-scoped, this
 * import is the thing to reconsider.
 *
 * `__tests__/variableDocs.test.ts` makes drift a build failure in both
 * directions, the same guarantee builtinDocs.test.ts gives the function list.
 */

import { STANDARD_VARIABLE_NAMES } from '../../../services/referenceStandardVariables';
import { REPORT_VARIABLES, UUC_VARIABLES } from './validator';
import type { Bilingual } from './builtinDocs';

export type { Bilingual };

export interface VariableDoc {
  summary: Bilingual;
  /** Symbol, not prose — e.g. "%", "N (newtons)". Omitted when the variable has no fixed unit (a coefficient). */
  unit?: string;
  /**
   * Where this variable resolves from — the thing that actually confuses
   * people (Phase 10 background). `row`: from the standard chosen in THIS
   * row (STD_*). `record`: one value broadcast to every row (ENV_*,
   * REPORT_TO_N). `summary-only`: valid only in a summary field (SUMMARY_*,
   * documented separately in FORMULA_REFERENCE.md — it has no fixed name to
   * key a doc entry to, it is per-template).
   */
  scope: 'row' | 'record';
  example?: { formula: string; note?: Bilingual };
  warning?: Bilingual;
}

// ── STD_* — row-scoped, from the standard chosen in THIS row (ADR-013 D4) ───

/** STD_C0..STD_C5: coefficient of R^i. Generated so all six read consistently — see the file header. */
function coefficientDoc(i: number): VariableDoc {
  const power = i === 0 ? '' : i === 1 ? '·R' : `·R${['⁰', '¹', '²', '³', '⁴', '⁵'][i] ?? `^${i}`}`;
  return {
    summary: {
      en: i === 0
        ? `The constant term of the standard's calibration polynomial (multiplies R⁰, i.e. it stands alone).`
        : `The coefficient that multiplies R${i === 1 ? '' : `^${i}`} in the standard's calibration polynomial.`,
      th: i === 0
        ? `พจน์คงที่ (constant term) ของสมการพหุนามการสอบเทียบของมาตรฐาน (คูณด้วย R⁰ คือไม่คูณกับ R เลย)`
        : `สัมประสิทธิ์ที่คูณกับ R${i === 1 ? '' : `^${i}`} ในสมการพหุนามการสอบเทียบของมาตรฐาน`,
    },
    example: i === 1 ? {
      formula: 'STD_C1*R + STD_C2*R**2 + STD_C3*R**3',
      note: {
        en: 'The full worked form for a cubic calibration polynomial (R is the standard\'s raw reading). See FORMULA_REFERENCE.md Part 1 for a real worked number.',
        th: 'รูปแบบเต็มของสมการพหุนามกำลังสามสำหรับการสอบเทียบ (R คือค่าที่มาตรฐานอ่านได้ดิบๆ) ดูตัวอย่างตัวเลขจริงได้ใน FORMULA_REFERENCE.md ส่วนที่ 1',
      },
    } : undefined,
    warning: {
      en: 'One deliberate exception to "empty is an error" (ADR-013 D4): a coefficient slot beyond the standard\'s stored polynomial degree resolves to 0, not awaiting-input. A polynomial\'s absent higher terms genuinely ARE zero — a 2nd-degree standard leaves STD_C3, STD_C4, STD_C5 at 0 automatically, so a formula written for the highest degree you might ever use still works for a lower-degree standard without change.',
      th: 'ข้อยกเว้นเดียวที่ตั้งใจไว้จากกฎ "ค่าว่างคือข้อผิดพลาด" (ADR-013 D4): ช่องสัมประสิทธิ์ที่เกินระดับขั้น (degree) ของพหุนามที่มาตรฐานนั้นบันทึกไว้ จะมีค่าเป็น 0 ไม่ใช่ awaiting-input เพราะพจน์ระดับสูงที่ไม่มีอยู่จริงของพหุนามคือศูนย์จริงๆ — มาตรฐานระดับขั้น 2 จะทำให้ STD_C3, STD_C4, STD_C5 เป็น 0 โดยอัตโนมัติ ทำให้สูตรที่เขียนไว้สำหรับระดับขั้นสูงสุดที่อาจใช้ ยังคงใช้ได้กับมาตรฐานระดับขั้นต่ำกว่าโดยไม่ต้องแก้ไข',
    },
    scope: 'row',
  };
}

const STD_C_DOCS: Record<string, VariableDoc> = Object.fromEntries(
  Array.from({ length: 6 }, (_, i) => [`STD_C${i}`, coefficientDoc(i)]),
);

const STD_TO_N_DOC: VariableDoc = {
  summary: {
    en: 'The factor that converts the standard\'s own calibrated output unit to newtons.',
    th: 'ตัวคูณที่แปลงหน่วยผลลัพธ์ที่มาตรฐานถูกสอบเทียบไว้ ให้เป็นหน่วยนิวตัน (newton)',
  },
  unit: 'newtons per unit',
  scope: 'row',
  example: {
    formula: 'polynomial(R) * STD_TO_N / REPORT_TO_N',
    note: {
      en: 'The full ADR-014 D5 conversion pattern. Both factors exist because the standard reads out in ONE unit (whatever it was calibrated in — kN, kgF, …) and the certificate reports in ANOTHER (whatever the record\'s reporting unit is set to) — these are frequently different, and the same transducer may be used on jobs reporting in different units. Converting through newtons in the middle means adding a new unit means adding one row to the newton table, not a combinatorial matrix.',
      th: 'รูปแบบการแปลงหน่วยแบบเต็มตาม ADR-014 D5 มีตัวคูณสองตัวเพราะมาตรฐานให้ผลอ่านเป็นหน่วยหนึ่ง (แล้วแต่ว่าถูกสอบเทียบไว้ในหน่วยใด เช่น kN, kgF ฯลฯ) แต่ใบรับรองรายงานผลเป็นอีกหน่วยหนึ่ง (แล้วแต่หน่วยการรายงานที่ตั้งไว้ในบันทึกนั้น) — สองหน่วยนี้มักไม่เหมือนกัน และทรานสดิวเซอร์ตัวเดียวกันอาจถูกใช้ในงานที่รายงานผลคนละหน่วยกันได้ การแปลงผ่านหน่วยนิวตันตรงกลางทำให้การเพิ่มหน่วยใหม่เป็นเพียงการเพิ่มแถวเดียวในตารางนิวตัน ไม่ใช่การสร้างตารางแปลงหน่วยแบบไขว้ที่ซับซ้อนขึ้นเรื่อยๆ',
    },
  },
};

const STD_UNCERTAINTY_DOCS: Record<string, VariableDoc> = {
  STD_UCAL: {
    summary: {
      en: 'The standard\'s own calibration uncertainty, as reported on its calibration certificate.',
      th: 'ค่าความไม่แน่นอนจากการสอบเทียบ (calibration uncertainty) ของมาตรฐานเอง ตามที่ระบุไว้ในใบรับรองการสอบเทียบของมาตรฐานนั้น',
    },
    unit: '%',
    scope: 'row',
  },
};

// ── STD_K{n} — the equipment's own constants (ADR-021) ──────────────────────
//
// Documented as a PATTERN, not as named entries, for the same reason ENV_* is:
// there is no fixed list. An equipment has as many constants as the laboratory
// entered for it, so the name list cannot enumerate them and `STD_DOCS` (which
// is checked key-for-key against `STANDARD_VARIABLE_NAMES`) must not try.
//
// STD_UA / STD_UB / STD_UC used to live in `STD_UNCERTAINTY_DOCS` above and
// were removed here by ADR-021. They are still RESOLVED by the evaluator, so
// certificates issued under an older template version reprint unchanged — but
// they are no longer documented, listed or autocompleted, because no author
// should write them again.

export interface VariablePatternDoc {
  /** The name pattern, e.g. "STD_K{n}". English only — it is a variable-name pattern. */
  pattern: string;
  summary: Bilingual;
  scope: 'row' | 'record';
  example?: { formula: string; note?: Bilingual };
  warning?: Bilingual;
}

export const STD_CONSTANT_PATTERN_DOC: VariablePatternDoc = {
  pattern: 'STD_K{n}',
  summary: {
    en: 'Constant k{n} of the equipment behind the standard chosen in THIS row — the same k1, k2, k3 … shown on that equipment\'s Constants tab.',
    th: 'ค่าคงที่ k{n} ของเครื่องมือที่อยู่เบื้องหลังมาตรฐานที่เลือกไว้ในแถวนี้ — คือ k1, k2, k3 … ชุดเดียวกับที่แสดงอยู่ในแท็บ Constants ของเครื่องมือนั้น',
  },
  scope: 'row',
  example: {
    formula: 'RSS(STD_K1, STD_K2, STD_K3)',
    note: {
      en: 'Combining uncertainty contributors with root-sum-square, the standard way to combine independent components. On this laboratory\'s load cells k1, k2 and k3 hold the contributors that used to be typed onto the conversion equation as A, B and C.',
      th: 'รวมองค์ประกอบความไม่แน่นอนด้วยรากที่สองของผลรวมกำลังสอง (root-sum-square) ซึ่งเป็นวิธีมาตรฐานในการรวมองค์ประกอบที่เป็นอิสระต่อกัน สำหรับโหลดเซลล์ของห้องปฏิบัติการนี้ k1, k2 และ k3 คือองค์ประกอบที่เดิมเคยกรอกไว้ในสมการแปลงหน่วยในชื่อ A, B และ C',
    },
  },
  warning: {
    en: 'A constant the selected equipment does not have is an ERROR, never 0 — unlike the STD_C* coefficient slots. An absent uncertainty component that quietly read as zero would understate the uncertainty on an issued certificate. Numbering follows the equipment\'s own keys, gaps included: if it has k1, k2 and k7, then STD_K7 works and STD_K3 does not exist. Because a template cannot know which equipment a row will use, a name like STD_K9 is accepted while you are editing and only reported when a row actually selects an equipment that has no k9.',
    th: 'หากเครื่องมือที่เลือกไว้ไม่มีค่าคงที่ตัวนั้น จะถือเป็นข้อผิดพลาด (error) ไม่ใช่ค่า 0 ซึ่งต่างจากช่องสัมประสิทธิ์ STD_C* เพราะองค์ประกอบความไม่แน่นอนที่หายไปแล้วถูกอ่านเป็นศูนย์เงียบๆ จะทำให้ค่าความไม่แน่นอนในใบรับรองที่ออกไปต่ำกว่าความเป็นจริง การนับเลขจะยึดตามคีย์ของเครื่องมือเอง รวมถึงช่องที่ขาดหายไปด้วย เช่น ถ้าเครื่องมือมี k1, k2 และ k7 แล้ว STD_K7 จะใช้ได้ ส่วน STD_K3 จะไม่มีอยู่จริง และเนื่องจากเทมเพลตไม่อาจรู้ล่วงหน้าว่าแถวหนึ่งๆ จะเลือกเครื่องมือตัวใด ชื่ออย่าง STD_K9 จึงผ่านได้ในขณะแก้ไขเทมเพลต และจะถูกรายงานก็ต่อเมื่อมีแถวที่เลือกเครื่องมือซึ่งไม่มี k9 จริงๆ',
  },
};

const STD_RESOLUTION_DOC: VariableDoc = {
  summary: {
    en: 'The standard\'s own readout resolution.',
    th: 'ความละเอียดในการอ่านค่า (readout resolution) ของมาตรฐานเอง',
  },
  scope: 'row',
  warning: {
    en: 'Only populated if someone entered a resolution value on the Conversion Equation for this standard (added to the equation form in an earlier phase). If nobody has, STD_RESOLUTION correctly reads awaiting-input — that is expected, not a bug, and the fix is to fill in the field on the equipment\'s Conversion Equation, not to change the formula.',
    th: 'ค่านี้จะมีค่าก็ต่อเมื่อมีผู้กรอกค่าความละเอียดไว้ในสมการแปลงหน่วย (Conversion Equation) ของมาตรฐานนั้น (ช่องนี้ถูกเพิ่มเข้ามาในเฟสก่อนหน้า) หากยังไม่มีผู้กรอก STD_RESOLUTION จะแสดงผลเป็น awaiting-input ซึ่งถูกต้องแล้ว ไม่ใช่ข้อผิดพลาด วิธีแก้คือไปกรอกค่าความละเอียดที่สมการแปลงหน่วยของอุปกรณ์นั้น ไม่ใช่แก้ที่สูตร',
  },
};

/**
 * Keyed to `STANDARD_VARIABLE_NAMES` — the SAME list the validator checks
 * `STD_*` against. `variableDocs.test.ts` asserts every name here is one of
 * those, and every one of those has an entry here.
 */
export const STD_DOCS: Record<string, VariableDoc> = {
  ...STD_C_DOCS,
  STD_TO_N: STD_TO_N_DOC,
  ...STD_UNCERTAINTY_DOCS,
  STD_RESOLUTION: STD_RESOLUTION_DOC,
};

// ── REPORT_* — record-scoped: same value for every row (ADR-014 D5) ─────────

export const REPORT_DOCS: Record<string, VariableDoc> = {
  REPORT_TO_N: {
    summary: {
      en: 'The factor that converts the record\'s reporting unit to newtons — the certificate\'s side of the STD_TO_N / REPORT_TO_N conversion pair.',
      th: 'ตัวคูณที่แปลงหน่วยการรายงานผลของบันทึกนี้ ให้เป็นหน่วยนิวตัน (newton) — เป็นอีกด้านหนึ่งของคู่การแปลงหน่วย STD_TO_N / REPORT_TO_N ในฝั่งของใบรับรอง',
    },
    unit: 'newtons per unit',
    scope: 'record',
    example: {
      formula: 'polynomial(R) * STD_TO_N / REPORT_TO_N',
      note: {
        en: 'Never defaulted to a value — if the record has no reporting unit set yet, REPORT_TO_N is empty and any formula using it reads awaiting-input, exactly like an unfilled input.',
        th: 'จะไม่ถูกตั้งค่าเริ่มต้นให้เองเด็ดขาด — หากบันทึกนี้ยังไม่ได้ตั้งหน่วยการรายงานผล REPORT_TO_N จะเป็นค่าว่าง และสูตรใดที่ใช้ค่านี้จะแสดงผลเป็น awaiting-input เหมือนกับช่องที่ยังไม่ได้กรอกข้อมูล',
      },
    },
  },
};

// ── UUC_* — record-scoped: the unit under calibration, from the Job item ────
//
// Phase 49B. Keyed to `UUC_VARIABLES`; `phase49bBuiltinsAndUuc.test.ts` checks
// the two agree in both directions, as variableDocs.test.ts does for REPORT_*.

export const UUC_DOCS: Record<string, VariableDoc> = {
  UUC_RES: {
    summary: {
      en: 'The resolution of the unit under calibration, as a number in its own unit — read from the item\'s Resolution field on the Job.',
      th: 'ความละเอียด (resolution) ของเครื่องที่สอบเทียบ เป็นตัวเลขในหน่วยของเครื่องนั้นเอง — อ่านจากช่อง Resolution ของรายการเครื่องในงาน (Job)',
    },
    unit: 'the item\'s own unit',
    scope: 'record',
    example: {
      formula: 'UUC_RES * UUC_TO_N',
      note: {
        en: 'Never defaulted — if the Job item\'s resolution is blank, or not a number greater than 0 (e.g. "0.01N" with a unit typed in), UUC_RES is empty and any formula using it reads awaiting-input. The value used is frozen into the record at commit.',
        th: 'จะไม่ถูกตั้งค่าเริ่มต้นให้เองเด็ดขาด — หากช่อง resolution ของรายการเครื่องในงานว่าง หรือไม่ใช่ตัวเลขที่มากกว่า 0 (เช่น "0.01N" ที่พิมพ์หน่วยติดมาด้วย) UUC_RES จะเป็นค่าว่าง และสูตรใดที่ใช้ค่านี้จะแสดงผลเป็น awaiting-input ค่าที่ใช้จะถูกบันทึกตายตัวไว้ในบันทึกเมื่อ commit',
      },
    },
  },
  UUC_TO_N: {
    summary: {
      en: 'The factor that converts the unit under calibration\'s unit (the item\'s Unit field on the Job) to newtons — the UUC\'s side of the STD_TO_N conversion pair.',
      th: 'ตัวคูณที่แปลงหน่วยของเครื่องที่สอบเทียบ (ช่อง Unit ของรายการเครื่องในงาน) ให้เป็นหน่วยนิวตัน (newton) — เป็นอีกด้านหนึ่งของคู่การแปลงหน่วย STD_TO_N ในฝั่งของเครื่องที่สอบเทียบ',
    },
    unit: 'newtons per unit',
    scope: 'record',
    example: {
      formula: 'UUC_RES * UUC_TO_N',
      note: {
        en: 'Only N, kN, kgF and gF are known, spelled exactly so — "kgf" with a lower-case f is not. An unknown or blank unit leaves UUC_TO_N empty, so any formula using it reads awaiting-input; it is never defaulted to 1.',
        th: 'รู้จักเฉพาะหน่วย N, kN, kgF และ gF โดยต้องสะกดตรงตามนี้เท่านั้น — "kgf" ที่ใช้ f ตัวเล็กจะไม่ถูกรู้จัก หน่วยที่ไม่รู้จักหรือว่างจะทำให้ UUC_TO_N เป็นค่าว่าง และสูตรใดที่ใช้ค่านี้จะแสดงผลเป็น awaiting-input จะไม่ถูกตั้งเป็น 1 ให้เอง',
      },
    },
  },
};

// ── ENV_* — record-scoped, generated per round (ADR-009) ────────────────────

export interface EnvPatternDoc {
  /** The generated name pattern, e.g. "ENV_TEMP_R{n}". English only — it is a variable-name pattern. */
  pattern: string;
  summary: Bilingual;
  unit?: string;
}

/**
 * Documents the env pattern — there is no fixed name list to key to
 * (`ENV_TEMP_R1`, `ENV_TEMP_R2`, … depend on the template's roundCount), so
 * this documents the pattern itself. `variableDocs.test.ts` checks these
 * pattern strings against the validator's own `ENV_PATTERN` regex shape
 * (`/^ENV_(TEMP)_R(\d+)$/`) so a new env kind added there cannot silently
 * go undocumented here either.
 *
 * Phase 49E: `ENV_RH_R{n}` was removed. Relative humidity is no longer
 * recorded (owner decision E1), and the validator now rejects the name.
 */
export const ENV_PATTERN_DOCS: EnvPatternDoc[] = [
  {
    pattern: 'ENV_TEMP_R{n}',
    summary: {
      en: 'The recorded temperature for round {n} (1 ≤ n ≤ the template\'s round count) — one value broadcast to every row of that round.',
      th: 'อุณหภูมิที่บันทึกไว้สำหรับรอบที่ {n} (1 ≤ n ≤ จำนวนรอบของเทมเพลตนี้) — เป็นค่าเดียวที่ใช้ร่วมกันทุกแถวในรอบนั้น',
    },
    unit: '°C',
  },
];

// ── REC_* — record-scoped: a record-input checkbox (Phase 49D) ──────────────

/**
 * One generic entry: like ENV_*, there is no fixed name list — the template
 * author chooses each checkbox's id — so this documents the pattern itself.
 */
export const REC_PATTERN_DOC: EnvPatternDoc = {
  pattern: 'REC_{ID}',
  summary: {
    en: 'A record-input checkbox the template defines (Settings → Record inputs), read as 1 when the technician ticked it and 0 when not — one value for the whole record. Only checkboxes are formula values; a text field is not. Example: "-" if REC_REV == 0 else 1.',
    th: 'ช่องทำเครื่องหมาย (checkbox) ของข้อมูลประจำใบบันทึกที่เทมเพลตกำหนดไว้ (Settings → Record inputs) มีค่า 1 เมื่อผู้ปฏิบัติงานทำเครื่องหมาย และ 0 เมื่อไม่ได้ทำ — เป็นค่าเดียวสำหรับทั้งใบบันทึก ใช้ในสูตรได้เฉพาะ checkbox เท่านั้น ช่องข้อความใช้ไม่ได้ ตัวอย่าง: "-" if REC_REV == 0 else 1',
  },
};

// ── DIR_IS_* — which direction is being evaluated (Phase 49F) ───────────────

/**
 * One generic entry, like REC_*: the template author chooses each direction's
 * id, so there is no fixed name list to key to.
 */
export const DIR_PATTERN_DOC: EnvPatternDoc = {
  pattern: 'DIR_IS_{ID}',
  summary: {
    en: 'For a template with directions (e.g. Tension and Compression): 1 while direction {ID} is being calculated, 0 for every other direction. The same formulas run once per direction, against that direction\'s own points, reporting unit and resolution, so a formula can use this to choose a direction\'s own value. Example: 0.26 if DIR_IS_T == 1 else 0.21.',
    th: 'สำหรับเทมเพลตที่มีหลายทิศทาง (เช่น แรงดึงและแรงกด): มีค่า 1 ขณะที่กำลังคำนวณทิศทาง {ID} และ 0 สำหรับทิศทางอื่นทั้งหมด สูตรชุดเดียวกันจะถูกคำนวณแยกทีละทิศทาง โดยใช้จุดสอบเทียบ หน่วยรายงานผล และค่าความละเอียดของทิศทางนั้นเอง จึงใช้ค่านี้ในสูตรเพื่อเลือกค่าเฉพาะของแต่ละทิศทางได้ ตัวอย่าง: 0.26 if DIR_IS_T == 1 else 0.21',
  },
};

// Re-exported so a consumer of this module never needs a second import of
// the same source-of-truth lists purely to cross-check doc coverage.
export { STANDARD_VARIABLE_NAMES, REPORT_VARIABLES, UUC_VARIABLES };
