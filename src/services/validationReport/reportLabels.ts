/**
 * reportLabels.ts
 *
 * Phase 80A - the printed wording of the Template Validation Record's
 * Verification Report and full-results HTML file (ADR-018 D11; owner rulings
 * R42, R43, R47). Every heading, label and table header is printed
 * "ไทย / English" (R42) through `bilingual`; numbers, ids and codes are printed
 * once. The wording is owner-approved and copied character for character from
 * docs/PHASE_80A_PROMPT_REPORT_CONTENT_HTML.md (1a): do not improve it here.
 */

export interface BilingualLabel {
  th: string;
  en: string;
}

/** R47. */
export const REPORT_TITLE: BilingualLabel = {
  th: 'รายงานผลการตรวจสอบความใช้ได้ของเทมเพลต',
  en: 'Template Validation Record — Verification Report',
};

/** R43: the Thai wording of LEGACY_WORKBOOK_STATEMENT (validationDossierBuild.ts), printed after the stored English. */
export const LEGACY_WORKBOOK_STATEMENT_TH =
  'กรณีนี้มาจาก workbook เดิม แสดงเพียงว่าแอปพลิเคชันคำนวณได้ผลตรงกับ workbook นั้น แต่ไม่ได้แสดงว่า workbook นั้นถูกต้อง (ADR-018 D6, ข้อวินิจฉัยของเจ้าของระบบ R6)';

export const REPORT_LABELS = {
  subtitleFullResults: { th: 'ผลการเปรียบเทียบฉบับเต็ม', en: 'Full comparison results' },
  recordId: { th: 'เลขที่บันทึก', en: 'Record id' },
  template: { th: 'เทมเพลต', en: 'Template' },
  templateId: { th: 'รหัสเทมเพลต', en: 'Template id' },
  version: { th: 'เวอร์ชัน', en: 'Version' },
  correctionNo: { th: 'ครั้งที่แก้ไข', en: 'Correction no.' },
  supersedes: { th: 'แทนที่ฉบับ', en: 'Supersedes' },
  correctionReason: { th: 'เหตุผลการแก้ไข', en: 'Reason for correction' },
  status: { th: 'สถานะ', en: 'Status' },
  statusDraft: { th: 'ร่าง', en: 'Draft' },
  statusSigned: { th: 'ลงนามแล้ว', en: 'Signed' },
  createdAt: { th: 'สร้างเมื่อ', en: 'Created' },
  createdBy: { th: 'สร้างโดย (uid)', en: 'Created by (uid)' },
  updatedAt: { th: 'แก้ไขล่าสุดเมื่อ', en: 'Last updated' },
  updatedBy: { th: 'แก้ไขล่าสุดโดย (uid)', en: 'Last updated by (uid)' },
  referenceCase: { th: 'กรณีอ้างอิง', en: 'Reference case' },
  source: { th: 'แหล่งที่มา', en: 'Source' },
  sourceNote: { th: 'หมายเหตุแหล่งที่มา', en: 'Source note' },
  sourceStatement: { th: 'ข้อจำกัดของหลักฐาน', en: 'What this case shows' },
  tolerance: { th: 'เกณฑ์ยอมรับ (สัมพัทธ์ / สัมบูรณ์)', en: 'Tolerance (relative / absolute)' },
  result: { th: 'ผล', en: 'Result' },
  pass: { th: 'ผ่าน', en: 'Pass' },
  fail: { th: 'ไม่ผ่าน', en: 'Fail' },
  direction: { th: 'ทิศทาง', en: 'Direction' },
  storedCheck: { th: 'ค่าที่เก็บ (เทียบด้วยเกณฑ์ยอมรับ)', en: 'Stored values (within tolerance)' },
  reportedCheck: { th: 'ข้อความที่พิมพ์ (เทียบตรงทุกตัวอักษร)', en: 'Printed text (character for character)' },
  total: { th: 'รวม', en: 'Total' },
  worst: { th: 'ผลต่างสัมพัทธ์มากที่สุด', en: 'Largest relative difference' },
  failedLines: { th: 'บรรทัดที่ไม่ผ่าน', en: 'Failed lines' },
  none: { th: 'ไม่มี', en: 'None' },
  notChecked: { th: 'รายการที่ไม่ได้ตรวจ', en: 'Not checked' },
  rows: { th: 'แถว', en: 'Rows' },
  caseNotes: { th: 'จุดที่ LIMS ต่างจากแหล่งที่มาโดยเจตนา', en: 'Where LIMS deliberately differs from the source' },
  appliesTo: { th: 'ใช้กับ', en: 'Applies to' },
  wholeRecord: { th: 'ทั้งบันทึก', en: 'Whole record' },
  deviations: { th: 'ข้อเบี่ยงเบน', en: 'Deviations' },
  signature: { th: 'การลงนาม', en: 'Signature' },
  signerName: { th: 'ผู้ลงนาม', en: 'Signed by' },
  signerPosition: { th: 'ตำแหน่ง', en: 'Position' },
  signedDate: { th: 'วันที่ลงนาม', en: 'Date signed' },
  notSigned: { th: 'ยังไม่ได้ลงนาม', en: 'Not signed' },
  draftBanner: { th: 'ร่าง — ยังไม่ได้ลงนาม', en: 'DRAFT — Not signed' },
  signatureNotShown: {
    th: 'ไม่แสดงภาพลายเซ็น (รูปแบบข้อมูลไม่ใช่ภาพ PNG/JPEG)',
    en: 'Signature image not shown (data is not a PNG/JPEG image)',
  },
  allLines: { th: 'ผลการเปรียบเทียบทุกบรรทัด', en: 'All comparison lines' },
  colKind: { th: 'ชนิด', en: 'Kind' },
  colRow: { th: 'แถว', en: 'Row' },
  colKey: { th: 'รายการ', en: 'Key' },
  colCheck: { th: 'การตรวจ', en: 'Check' },
  colExpected: { th: 'ค่าที่คาดหมาย', en: 'Expected' },
  colActual: { th: 'ค่าจากแอปพลิเคชัน', en: 'Application' },
  colOutcome: { th: 'ผล', en: 'Outcome' },
  colNote: { th: 'หมายเหตุ', en: 'Note' },
  kindColumn: { th: 'คอลัมน์', en: 'Column' },
  kindSummary: { th: 'สรุป', en: 'Summary' },
  kindText: { th: 'ข้อความรายงาน', en: 'Report text' },
  checkStored: { th: 'ค่าที่เก็บ', en: 'Stored' },
  checkReported: { th: 'ข้อความที่พิมพ์', en: 'Printed' },
  defectCalculation: { th: 'การคำนวณ', en: 'Calculation' },
  defectReportedText: { th: 'ข้อความที่พิมพ์', en: 'Printed text' },
  noValue: { th: 'ไม่มีค่า', en: 'No value' },
  sourceLegacyWorkbook: { th: 'workbook เดิม', en: 'Legacy workbook' },
  sourceHandCalc: { th: 'คำนวณด้วยมือ', en: 'Hand calculation' },
  sourcePublished: { th: 'ตัวอย่างที่เผยแพร่', en: 'Published example' },
  sourcePtIlc: { th: 'PT/ILC', en: 'PT/ILC' },
  whereEvidence: {
    th: 'ผลทุกบรรทัดและ Calculation Trace เก็บอยู่ในแอปพลิเคชัน ภายใต้เลขที่บันทึกข้างต้น',
    en: 'Every line and the Calculation Traces are held in the application under the record id above.',
  },
  noTraceInFile: {
    th: 'ไฟล์นี้ไม่มี Calculation Trace ซึ่งดูได้ในแอปพลิเคชัน',
    en: 'This file does not contain the Calculation Traces; they are in the application.',
  },
  fingerprintNote: {
    th: 'ค่า SHA-256 ของไฟล์นี้พิมพ์อยู่ใน Verification Report PDF และแสดงในแอปพลิเคชัน ไฟล์ที่ถูกแก้ไขจะได้ค่าไม่ตรงกัน ตรวจได้ด้วย PowerShell: Get-FileHash <ชื่อไฟล์>',
    en: 'The SHA-256 of this file is printed in the Verification Report PDF and shown in the application; an edited file gives a different value. Check with PowerShell: Get-FileHash <file name>',
  },
  caseInputs: {
    th: 'ข้อมูลนำเข้าและค่าที่คาดหมายของกรณี (JSON ตามที่เก็บ)',
    en: 'Case inputs and expected values (JSON as stored)',
  },
  snapshot: { th: 'เทมเพลตเวอร์ชันที่ถูกตรวจ (JSON ตามที่เก็บ)', en: 'Template version validated (JSON as stored)' },
  // Phase 80E (R57-R65), owner-approved 2026-11-12, copied character for character from
  // docs/PHASE_80E_PROMPT_REPORT_FOR_ASSESSOR.md "Wording". Printed by both the PDF and the HTML file.
  colItem: { th: 'รายการ', en: 'Item' },
  colPoint: { th: 'จุดสอบเทียบ', en: 'Calibration point' },
  colRelativeDifference: { th: 'ผลต่างสัมพัทธ์', en: 'Relative difference' },
  colHowCompared: { th: 'วิธีเทียบ', en: 'How compared' },
  howNumbers: { th: 'ค่าตัวเลข (ตามเกณฑ์ยอมรับ)', en: 'Numbers (within the acceptance criteria)' },
  howText: { th: 'ข้อความที่แสดงในบันทึก (ตรงทุกตัวอักษร)', en: 'Text shown in the record (character for character)' },
  groupCalibrationResults: { th: 'ผลการสอบเทียบ', en: 'Calibration results' },
  /** One language only in the approved wording: printed once (bilingualOnce). */
  groupUncertaintyBudget: { th: 'Uncertainty budget', en: 'Uncertainty budget' },
  groupHelperValues: { th: 'ค่าช่วยคำนวณ', en: 'Helper values' },
  groupNotSplit: { th: 'ยังไม่แบ่งส่วน', en: 'Not split into parts' },
  groupSummaryFields: { th: 'ค่าสรุป', en: 'Summary fields' },
  groupReportTexts: { th: 'ข้อความรายงาน', en: 'Report texts' },
  calibrationPoints: { th: 'จุดสอบเทียบ', en: 'Calibration points' },
} as const satisfies Record<string, BilingualLabel>;

export type ReportLabelKey = keyof typeof REPORT_LABELS;

/** R42: "ไทย / English". */
export function bilingual(label: BilingualLabel): string {
  return `${label.th} / ${label.en}`;
}

/** "ไทย / English", or the text once when both languages are the same text (Phase 80E: "Uncertainty budget"). */
export function bilingualOnce(label: BilingualLabel): string {
  return label.th === label.en ? label.th : bilingual(label);
}

/**
 * `text` with every `{name}` of `values` replaced by its value. Throws when a
 * name is not in the text, so a mistyped placeholder cannot print silently.
 */
export function fillPlaceholders(text: string, values: Record<string, string | number>): string {
  let out = text;
  for (const [name, value] of Object.entries(values)) {
    const placeholder = `{${name}}`;
    if (!out.includes(placeholder)) throw new Error(`Report wording: '${placeholder}' is not in "${text}".`);
    out = out.split(placeholder).join(String(value));
  }
  return out;
}
