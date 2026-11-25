/**
 * pdfLabels.ts
 *
 * Phase 80B - the wording only the Verification Report PDF prints (owner ruling
 * R55, approved character for character). It lives apart from reportLabels.ts
 * because the 80A test locks the REPORT_LABELS key count (69 in 80B, 82 since
 * Phase 80E). Printed "ไทย / English" through `bilingual` (R42), like every
 * other label. Since Phase 80E the PDF no longer prints fullResultsFile,
 * fullResultsSha256 and checkWithGetFileHash (section 10 prints the R62 text);
 * they are kept unchanged.
 */

import type { BilingualLabel } from './reportLabels';

export const PDF_LABELS = {
  fullResultsFile: { th: 'ไฟล์ผลการเปรียบเทียบฉบับเต็ม', en: 'Full-results file' },
  fullResultsSha256: { th: 'ค่า SHA-256 ของไฟล์ผลการเปรียบเทียบฉบับเต็ม', en: 'SHA-256 of the full-results file' },
  checkWithGetFileHash: {
    th: 'ตรวจไฟล์ได้ด้วย PowerShell: Get-FileHash <ชื่อไฟล์> ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน',
    en: 'Check the file with PowerShell: Get-FileHash <file name>; the value must equal the one above and the one shown in the application.',
  },
  pdfGenerated: { th: 'สร้าง PDF เมื่อ', en: 'PDF generated' },
  // Phase 80E (R57-R64), owner-approved 2026-11-12, copied character for character from
  // docs/PHASE_80E_PROMPT_REPORT_FOR_ASSESSOR.md ("Wording", and Task 3 section 4 for platformNotStated).
  sectionIdentification: { th: 'ข้อมูลระบุ', en: 'Identification' },
  sectionConclusion: { th: 'ผลสรุป', en: 'Conclusion' },
  sectionScope: { th: 'ขอบเขตการตรวจ', en: 'Scope of the check' },
  sectionPlatform: { th: 'รายงาน Platform Validation ที่อ้างอิง', en: 'Platform Validation Report relied on' },
  sectionResultsByPart: { th: 'ผลแยกตามส่วนของงาน', en: 'Results by part of work' },
  sectionFailedItems: { th: 'รายการที่ไม่ผ่าน', en: 'Failed items' },
  sectionAttachedFile: { th: 'ไฟล์แนบ', en: 'Attached file' },
  colPartOfWork: { th: 'ส่วนของงาน', en: 'Part of work' },
  acceptanceCriteria: { th: 'เกณฑ์ยอมรับ', en: 'Acceptance criteria' },
  /** {relative} and {absolute}: the case's tolerance in × 10ⁿ form. */
  acceptanceCriteriaText: {
    th: 'ค่าตัวเลข: ผ่านเมื่อต่างจากค่าอ้างอิงไม่เกิน {relative} ของค่านั้น หรือไม่เกิน {absolute}; ค่าที่ต้องตรงทุกหลัก (เช่น class, CMC): ต้องเท่ากัน; ข้อความที่แสดงในบันทึก: ต้องตรงทุกตัวอักษร',
    en: 'Numbers: pass when the difference from the reference value is not more than {relative} of the value, or not more than {absolute}; values compared exactly (e.g. class, CMC): must be equal; text shown in the record: must match character for character.',
  },
  /** R63. */
  conclusionPass: {
    th: 'ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ ({ผ่าน} จาก {ทั้งหมด} รายการ)',
    en: 'Result: PASS — the application matched the reference values in every item checked ({passed} of {total}).',
  },
  /** R63. */
  conclusionFail: {
    th: 'ผลการตรวจ: ไม่ผ่าน — {n} รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6',
    en: 'Result: FAIL — {n} items did not match the reference values; see section 6.',
  },
  /** R62. */
  attachedFileText: {
    th: 'ไฟล์ {ชื่อไฟล์} เก็บผลการเปรียบเทียบครบทุกรายการ เปิดด้วยเว็บเบราว์เซอร์ได้โดยไม่ต้องเข้าสู่ระบบ ลายนิ้วมือของไฟล์ (SHA-256): {ค่า} ถ้าไฟล์ถูกแก้แม้เพียงตัวอักษรเดียว ลายนิ้วมือจะเปลี่ยน วิธีตรวจ: บน Windows เปิด PowerShell แล้วพิมพ์ Get-FileHash {ชื่อไฟล์} ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน',
    en: 'The file {name} holds every comparison result. It opens in a web browser without signing in. File fingerprint (SHA-256): {value}. If the file is changed by even one character, the fingerprint changes. To check: on Windows, open PowerShell and type Get-FileHash {name}; the value must equal the value above and the value shown in the application.',
  },
  /** The identity line (owner ruling 2026-11-12, 2A). */
  firstIssue: { th: 'ฉบับแรก', en: 'First issue' },
  correctionN: { th: 'แก้ไขครั้งที่ {n}', en: 'Correction {n}' },
  /** Section 4 (R64, R72): signed before the field existed. */
  platformNotStated: { th: 'ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้)', en: 'Not stated (signed before this field existed)' },
  /** Section 4: a draft with no value yet (planner wording). */
  platformNotFilled: { th: 'ยังไม่ได้กรอก', en: 'Not filled in yet' },
} as const satisfies Record<string, BilingualLabel>;

/** R55: the footer of every page. */
export function pdfPageLabel(n: number, total: number): string {
  return `หน้า ${n} / ${total} · Page ${n} of ${total}`;
}
