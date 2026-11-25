/**
 * phase80aReportContentHtml.test.ts
 *
 * Phase 80A - the Verification Report's content and the full-results HTML file
 * (ADR-018 D11; owner rulings R42-R50). Every Phase 80A test is in this file.
 * No test reads or writes a file.
 */

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildDossierEvidence, LEGACY_WORKBOOK_STATEMENT } from '../validationDossierBuild';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import type { ReferenceCaseRun } from '../referenceCaseComparison';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { ValidationDossier } from '../../types/validationDossier';
import {
  bilingual,
  LEGACY_WORKBOOK_STATEMENT_TH,
  REPORT_LABELS,
  REPORT_TITLE,
} from '../validationReport/reportLabels';
import { buildValidationReportContent, formatBangkok } from '../validationReport/reportContent';
import { buildFullResultsFile, buildFullResultsHtml, sha256Hex } from '../validationReport/fullResultsHtml';
import type { ReportLabelKey } from '../validationReport/reportLabels';

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version` (copied from phase79aDossierStorage.test.ts). */
function versionDoc(version: number): RecorderTemplateVersion {
  const snapshot: RecorderTemplate = { ...FORCE_REV3_TEMPLATE, version };
  return {
    id: `${snapshot.id}_v${version}`,
    templateId: snapshot.id,
    version,
    snapshot,
    publishedAt: new Date('2026-11-11T00:00:00.000Z'),
    publishedBy: 'uid-admin',
  };
}

const evidence = buildDossierEvidence(versionDoc(2), [FORCE_ISO_7500_REV3_CASE_1]);

/** The draft record of version 2 of the Rev.3 template, case no. 1, fixed fields. */
function draftRecord(): ValidationDossier {
  return {
    id: 'force-iso-7500-1-rev3_v2',
    templateId: 'force-iso-7500-1-rev3',
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo: 1,
    supersedes: null,
    correctionReason: null,
    status: 'draft',
    snapshotJson: evidence.snapshotJson,
    cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts) })),
    deviations: [],
    createdAt: new Date('2026-11-11T03:00:00.000Z'),
    createdBy: 'uid-admin',
    updatedAt: new Date('2026-11-11T04:15:30.000Z'),
    updatedBy: 'uid-admin',
    signature: null,
  };
}

/** A 1x1 PNG. */
const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function signedRecord(): ValidationDossier {
  return {
    ...draftRecord(),
    status: 'signed',
    updatedAt: new Date('2026-11-12T02:00:00.000Z'),
    signature: {
      signatureData: PNG_DATA_URL,
      signerName: 'Somchai Signer',
      signerPosition: 'Quality Manager',
      signedDate: new Date('2026-11-12T02:00:00.000Z'),
      signedByUid: 'uid-signer',
    },
  };
}

/** The record with its single case's run replaced by `edit(run)`. */
function withRun(edit: (run: ReferenceCaseRun) => void, record: ValidationDossier = draftRecord()): ValidationDossier {
  const run = JSON.parse(record.cases[0].runJson) as ReferenceCaseRun;
  edit(run);
  return { ...record, cases: [{ ...record.cases[0], runJson: JSON.stringify(run), counts: structuredClone(run.counts) }] };
}

describe('Task 1 - report labels', () => {
  it('bilingual prints "ไทย / English"', () => {
    expect(bilingual(REPORT_LABELS.pass)).toBe('ผ่าน / Pass');
    expect(bilingual(REPORT_TITLE)).toBe(
      'รายงานผลการตรวจสอบความใช้ได้ของเทมเพลต / Template Validation Record — Verification Report',
    );
    expect(Object.keys(REPORT_LABELS)).toHaveLength(82);
  });
});

describe('Task 1 - report content (GATE)', () => {
  const content = buildValidationReportContent(draftRecord());
  const c = content.cases[0];

  it('counts per direction match the planner measurement', () => {
    expect(content.cases).toHaveLength(1);
    expect(content.directions).toEqual([
      { id: 'T', label: 'Tension' },
      { id: 'C', label: 'Compression' },
    ]);
    expect(c.perDirection).toEqual([
      { directionId: 'T', label: 'Tension', storedPass: 406, storedFail: 0, reportedPass: 152, reportedFail: 0, total: 558 },
      { directionId: 'C', label: 'Compression', storedPass: 406, storedFail: 0, reportedPass: 152, reportedFail: 0, total: 558 },
    ]);
    expect(c.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(c.lines).toHaveLength(1116);
    expect(c.passed).toBe(true);
    // The planner's per-kind split: column/stored 400, column/reported 120, summary/stored 6, text/reported 32.
    for (const d of ['T', 'C']) {
      const of = (kind: string, check: string) =>
        c.lines.filter((l) => l.direction === d && l.kind === kind && l.check === check).length;
      expect([of('column', 'stored'), of('column', 'reported'), of('summary', 'stored'), of('text', 'reported')]).toEqual([
        400, 120, 6, 32,
      ]);
    }
  });

  it('not checked: 10 entries, column rows 1-based [1..10]', () => {
    expect(c.notChecked).toHaveLength(10);
    const columns = c.notChecked.filter((e) => e.kind === 'column');
    expect(columns.map((e) => `${e.direction}:${e.key}`).sort()).toEqual(
      ['T:M_CLSN', 'T:M_B20', 'T:M_NA', 'T:M_PTNZ', 'C:M_CLSN', 'C:M_B20', 'C:M_NA', 'C:M_PTNZ'].sort(),
    );
    for (const e of columns) expect(e.rows).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const others = c.notChecked.filter((e) => e.kind !== 'column');
    expect(others.map((e) => `${e.direction}:${e.kind}:${e.key}:${String(e.rows)}`).sort()).toEqual([
      'C:summary:CLSN:null',
      'T:summary:CLSN:null',
    ]);
  });

  it('no failed line; worst shown 1-based (the run stores row 8)', () => {
    expect(c.failedLines).toEqual([]);
    expect(c.worst).toEqual({
      value: 8.928331263018902e-11, direction: 'C', row: 9, key: 'M_U', name: 'U expanded (%)', point: '40 kN',
    });
    const run = JSON.parse(draftRecord().cases[0].runJson) as ReferenceCaseRun;
    expect(run.worstRelativeDifference?.row).toBe(8);
  });

  it('every printed row is the stored row + 1', () => {
    const run = JSON.parse(draftRecord().cases[0].runJson) as ReferenceCaseRun;
    run.lines.forEach((line, i) => {
      expect(c.lines[i].row).toBe(line.row === undefined ? null : line.row + 1);
    });
  });

  it('case notes: 16 distinct texts, each in both T and C', () => {
    expect(c.caseNotes).toHaveLength(16);
    expect(c.lines.filter((l) => l.deviation !== null)).toHaveLength(32);
    for (const note of c.caseNotes) {
      const dirs = new Set(note.appliesTo.map((p) => p.direction));
      expect([...dirs].sort()).toEqual(['C', 'T']);
    }
    expect(c.caseNotes.reduce((n, note) => n + note.appliesTo.length, 0)).toBe(32);
  });

  it('the R6 statement: stored English and the approved Thai', () => {
    expect(c.source).toBe('legacy-workbook');
    expect(c.sourceStatement).toBe(LEGACY_WORKBOOK_STATEMENT);
    expect(c.sourceStatementTh).toBe(LEGACY_WORKBOOK_STATEMENT_TH);
    const other = buildValidationReportContent({
      ...draftRecord(),
      cases: [{ ...draftRecord().cases[0], sourceStatement: `${LEGACY_WORKBOOK_STATEMENT} ` }],
    });
    expect(other.cases[0].sourceStatementTh).toBeNull();
  });

  it('a failed stored line is listed; counts not adjusted are refused', () => {
    const fail = (run: ReferenceCaseRun): number => {
      const index = run.lines.findIndex((l) => l.check === 'stored' && l.kind === 'column' && l.direction === 'C');
      run.lines[index] = { ...run.lines[index], outcome: 'fail', defectClass: 'calculation', detail: 'test detail' };
      run.passed = false;
      return index;
    };
    let failedIndex = -1;
    const adjusted = withRun((run) => {
      failedIndex = fail(run);
      run.counts.stored.pass -= 1;
      run.counts.stored.fail += 1;
    });
    const content2 = buildValidationReportContent({ ...adjusted, cases: [{ ...adjusted.cases[0], passed: false }] });
    expect(content2.cases[0].failedLines).toHaveLength(1);
    expect(content2.cases[0].failedLines[0]).toEqual(content2.cases[0].lines[failedIndex]);
    expect(content2.cases[0].failedLines[0]).toMatchObject({ outcome: 'fail', defectClass: 'calculation', detail: 'test detail' });
    expect(content2.cases[0].perDirection[1]).toMatchObject({ directionId: 'C', storedPass: 405, storedFail: 1 });

    const record = draftRecord();
    const run = JSON.parse(record.cases[0].runJson) as ReferenceCaseRun;
    fail(run);
    const unadjusted: ValidationDossier = {
      ...record,
      cases: [{ ...record.cases[0], runJson: JSON.stringify(run), passed: false }],
    };
    expect(() => buildValidationReportContent(unadjusted)).toThrow(
      "Validation record 'force-iso-7500-1-rev3_v2': case 'force-iso-7500-1-rev3-case-1': the run's lines add up to " +
        'stored 811 pass / 1 fail, reported 304 pass / 0 fail, but the run\'s counts say stored 812 pass / 0 fail, ' +
        'reported 304 pass / 0 fail.',
    );
  });

  it('refuses JSON that does not parse and a check that is neither stored nor reported', () => {
    const record = draftRecord();
    expect(() => buildValidationReportContent({ ...record, snapshotJson: '{' })).toThrow(
      /^Validation record 'force-iso-7500-1-rev3_v2': snapshotJson is not valid JSON/,
    );
    expect(() => buildValidationReportContent({ ...record, cases: [{ ...record.cases[0], runJson: 'x' }] })).toThrow(
      /^Validation record 'force-iso-7500-1-rev3_v2': case '.*' runJson is not valid JSON/,
    );
    expect(() =>
      buildValidationReportContent({ ...record, cases: [{ ...record.cases[0], referenceCaseJson: '' }] }),
    ).toThrow(/referenceCaseJson is not valid JSON/);
    const bad = withRun((run) => {
      (run.lines[3] as { check: string }).check = 'exact';
    });
    expect(() => buildValidationReportContent(bad)).toThrow(/line 4 .* has check 'exact', neither 'stored' nor 'reported'/);
  });

  it('formatBangkok: UTC+07:00 from the instant alone', () => {
    expect(formatBangkok(new Date('2026-11-11T17:30:05.000Z'))).toBe('2026-11-12 00:30:05 (UTC+07:00)');
    expect(content.record.createdAt).toBe('2026-11-11 10:00:00 (UTC+07:00)');
    expect(() => formatBangkok(new Date('nope'))).toThrow();
  });

  it('correctionReason undefined -> null; a non-image signatureData -> no image', () => {
    const record = draftRecord();
    delete record.correctionReason;
    expect(buildValidationReportContent(record).record.correctionReason).toBeNull();
    expect(content.signature).toBeNull();

    const signed = buildValidationReportContent(signedRecord());
    expect(signed.signature).toEqual({
      signerName: 'Somchai Signer',
      signerPosition: 'Quality Manager',
      signedDate: '2026-11-12 09:00:00 (UTC+07:00)',
      signedByUid: 'uid-signer',
      signatureImage: PNG_DATA_URL,
    });
    const notImage = signedRecord();
    notImage.signature = { ...notImage.signature!, signatureData: 'data:image/svg+xml;base64,PHN2Zz4=' };
    delete notImage.signature.signerPosition;
    const shown = buildValidationReportContent(notImage).signature!;
    expect(shown.signatureImage).toBeNull();
    expect(shown.signerPosition).toBe('');
  });

  it('the snapshot and the case JSON are carried verbatim', () => {
    expect(content.snapshotJson).toBe(evidence.snapshotJson);
    expect(c.referenceCaseJson).toBe(evidence.cases[0].referenceCaseJson);
    expect(c.sourceNote).toBe(FORCE_ISO_7500_REV3_CASE_1.sourceNote);
    expect(c.tolerance).toEqual(FORCE_ISO_7500_REV3_CASE_1.tolerance);
  });

  it('globalThis.crypto.subtle exists in this test environment', () => {
    const subtle = globalThis.crypto?.subtle;
    console.log(`[phase80a] globalThis.crypto.subtle present: ${subtle !== undefined && typeof subtle.digest === 'function'}`);
    expect(typeof subtle?.digest).toBe('function');
    expect(typeof TextEncoder).toBe('function');
  });
});

/** The HTML escape, written again here so the test does not trust the code under test. */
function escaped(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const labelText = (key: ReportLabelKey): string => escaped(bilingual(REPORT_LABELS[key]));
const occurrences = (haystack: string, needle: string): number => haystack.split(needle).length - 1;
const decode = (bytes: Uint8Array): string => new TextDecoder('utf-8', { fatal: true }).decode(bytes);

/** Labels the draft fixture's layout prints (no correction, no deviation, no signature, no failed line). */
const DRAFT_LAYOUT_LABELS: ReportLabelKey[] = [
  'subtitleFullResults', 'recordId', 'template', 'templateId', 'version', 'correctionNo', 'supersedes', 'status',
  'statusDraft', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy', 'referenceCase', 'source', 'sourceNote',
  'sourceStatement', 'tolerance', 'result', 'pass', 'fail', 'direction', 'storedCheck', 'reportedCheck', 'total',
  'worst', 'failedLines', 'none', 'notChecked', 'calibrationPoints', 'caseNotes', 'appliesTo', 'deviations',
  'signature', 'notSigned', 'draftBanner', 'allLines', 'colKind', 'colPoint', 'colItem', 'colHowCompared',
  'colExpected', 'colActual', 'colRelativeDifference', 'colOutcome', 'colNote', 'kindColumn', 'kindSummary',
  'kindText', 'howNumbers', 'howText', 'groupNotSplit', 'groupSummaryFields', 'groupReportTexts',
  'sourceLegacyWorkbook', 'noTraceInFile', 'fingerprintNote', 'caseInputs', 'snapshot',
];

describe('Task 3 - the full-results HTML file', () => {
  const draftContent = buildValidationReportContent(draftRecord());
  const draftHtml = buildFullResultsHtml(draftContent);
  const signedHtml = buildFullResultsHtml(buildValidationReportContent(signedRecord()));

  it('draft: one complete document, every line, the notes and the statements', () => {
    expect(draftHtml.startsWith('<!DOCTYPE html>\n<html lang="th">\n<head>\n<meta charset="utf-8">\n')).toBe(true);
    expect(draftHtml.endsWith('</body>\n</html>\n')).toBe(true);
    expect(draftHtml).not.toContain('\r');
    expect(occurrences(draftHtml, '<style>')).toBe(1);
    expect(draftHtml).toContain(`<title>${escaped(bilingual(REPORT_TITLE))}</title>`);
    expect(draftHtml).toContain(escaped(bilingual(REPORT_TITLE)));
    expect(occurrences(draftHtml, 'data-line="')).toBe(1116);
    expect(occurrences(draftHtml, 'class="not-checked-row"')).toBe(10);
    expect(draftHtml).toContain('data-line="T|column|M_F1|1|stored"');
    expect(draftHtml).toContain('data-line="C|summary|LLV|-|stored"');
    const notes = draftContent.cases[0].caseNotes;
    expect(notes).toHaveLength(16);
    for (const note of notes) expect(draftHtml).toContain(`<p lang="en">${escaped(note.text)}</p>`);
    expect(draftHtml).toContain(escaped(LEGACY_WORKBOOK_STATEMENT));
    expect(draftHtml).toContain(escaped(LEGACY_WORKBOOK_STATEMENT_TH));
    for (const key of DRAFT_LAYOUT_LABELS) expect(draftHtml, key).toContain(labelText(key));
    expect(draftHtml).toContain(`<p class="banner">${labelText('draftBanner')}</p>`);
    expect(draftHtml).toContain('class="watermark"');
    // The stored JSON texts, verbatim (escaped).
    expect(draftHtml).toContain(`<pre>${escaped(draftRecord().snapshotJson)}</pre>`);
    expect(draftHtml).toContain(`<pre>${escaped(draftRecord().cases[0].referenceCaseJson)}</pre>`);
    // A draft at correction no. 1 prints no reason; no signature prints "not signed".
    expect(draftHtml).not.toContain(labelText('correctionReason'));
    expect(draftHtml).not.toContain('<img');
    // The worst difference at its calibration point (row 9 = 40 kN), the key after its name, in × 10ⁿ form.
    expect(draftHtml).toContain(
      '<td>Compression (C)</td><td class="num">40 kN</td><td>U expanded (%) (M_U)</td><td class="num">8.93 × 10<sup>−11</sup></td>',
    );
  });

  it('signed: no draft banner; the signer, the date and the image', () => {
    expect(signedHtml).not.toContain(labelText('draftBanner'));
    expect(signedHtml).not.toContain('class="watermark"');
    expect(signedHtml).toContain(labelText('statusSigned'));
    expect(signedHtml).toContain('<td>Somchai Signer</td>');
    expect(signedHtml).toContain('<td>Quality Manager</td>');
    expect(signedHtml).toContain('<td>2026-11-12 09:00:00 (UTC+07:00)</td>');
    expect(signedHtml).toContain(`<img class="signature" src="${PNG_DATA_URL}"`);
    expect(signedHtml).not.toContain(labelText('notSigned'));
    const record = signedRecord();
    record.signature = { ...record.signature!, signatureData: 'not an image' };
    const html = buildFullResultsHtml(buildValidationReportContent(record));
    expect(html).not.toContain('<img');
    expect(html).toContain(labelText('signatureNotShown'));
  });

  it('nothing runs and nothing is fetched', () => {
    for (const html of [draftHtml, signedHtml]) {
      expect(html).not.toMatch(/<script/i);
      expect(html).not.toContain('http:');
      expect(html).not.toContain('https:');
      expect(html).not.toMatch(/\son[a-z]+=/i);
      expect(html).not.toContain('@import');
      expect(html).not.toMatch(/<link/i);
      expect(html).not.toMatch(/href=/i);
      expect(html).not.toMatch(/url\(/i);
      for (const m of html.matchAll(/\ssrc="([^"]*)"/g)) expect(m[1].startsWith('data:image/png;base64,')).toBe(true);
    }
  });

  it('stored texts are escaped, never raw', () => {
    const record: ValidationDossier = {
      ...draftRecord(),
      id: 'force-iso-7500-1-rev3_v2_c2',
      correctionNo: 2,
      supersedes: 'force-iso-7500-1-rev3_v2',
      correctionReason: 'value < limit & "quoted"',
      deviations: [
        { id: 'd1', text: '<b>A & "B"</b>', appliesTo: null },
        { id: 'd2', text: "it's T row 3", appliesTo: 'T row 3 M_F1' },
      ],
    };
    const html = buildFullResultsHtml(buildValidationReportContent(record));
    expect(html).toContain('&lt;b&gt;A &amp; &quot;B&quot;&lt;/b&gt;');
    expect(html).not.toContain('<b>A');
    expect(html).toContain('value &lt; limit &amp; &quot;quoted&quot;');
    expect(html).not.toContain('value < limit');
    expect(html).toContain(labelText('correctionReason'));
    expect(html).toContain(labelText('wholeRecord'));
    expect(html).toContain('it&#39;s T row 3');
    expect(html).toContain('T row 3 M_F1');
    // correction no. 2 with no reason stored prints "none".
    const noReason = buildFullResultsHtml(buildValidationReportContent({ ...record, correctionReason: null }));
    expect(noReason).toContain(`<tr><th>${labelText('correctionReason')}</th><td>${labelText('none')}</td></tr>`);
  });

  it('a failed line is printed with its defect class and detail; data-line rows stay 1116', () => {
    const run = JSON.parse(draftRecord().cases[0].runJson) as ReferenceCaseRun;
    const index = run.lines.findIndex((l) => l.kind === 'text' && l.direction === 'T');
    const record = withRun((r) => {
      r.lines[index] = { ...r.lines[index], actual: null, outcome: 'fail', defectClass: 'reported-text', detail: 'got <nothing>' };
      r.counts.reported.pass -= 1;
      r.counts.reported.fail += 1;
      r.passed = false;
    });
    record.cases[0] = { ...record.cases[0], passed: false };
    const html = buildFullResultsHtml(buildValidationReportContent(record));
    expect(occurrences(html, 'data-line="')).toBe(1116);
    expect(html).toContain(`${labelText('defectReportedText')}: got &lt;nothing&gt;`);
    expect(html).toContain(labelText('noValue'));
    expect(occurrences(html, '<tr class="fail">')).toBe(1);
  });

  it('determinism: same bytes and SHA-256 every build, in any time zone; one byte changed changes it', async () => {
    const a = await buildFullResultsFile(draftRecord());
    const b = await buildFullResultsFile(draftRecord());
    expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes))).toBe(true);
    expect(a.sha256).toBe(b.sha256);
    expect(a.sha256).toMatch(/^[0-9A-F]{64}$/);

    const saved = process.env.TZ;
    try {
      const probe = new Date('2026-11-12T00:00:00.000Z');
      process.env.TZ = 'America/New_York';
      expect(probe.getTimezoneOffset()).toBe(300); // the zone really changed
      const ny = await buildFullResultsFile(draftRecord());
      process.env.TZ = 'Asia/Bangkok';
      expect(probe.getTimezoneOffset()).toBe(-420);
      const bkk = await buildFullResultsFile(draftRecord());
      expect(Buffer.from(ny.bytes).equals(Buffer.from(bkk.bytes))).toBe(true);
      expect(Buffer.from(ny.bytes).equals(Buffer.from(a.bytes))).toBe(true);
      expect(ny.sha256).toBe(a.sha256);
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }

    const changed = new Uint8Array(a.bytes);
    changed[1000] ^= 1;
    expect(await sha256Hex(changed)).not.toBe(a.sha256);

    // UTF-8, no BOM, and the bytes are the HTML.
    expect([...a.bytes.slice(0, 3)]).not.toEqual([0xef, 0xbb, 0xbf]);
    expect(decode(a.bytes)).toBe(buildFullResultsHtml(a.content));
    expect(a.fileName).toBe('force-iso-7500-1-rev3_v2_full-results.html');
    console.log(`[phase80a] draft fixture file: ${a.fileName}, ${a.bytes.length} bytes, SHA-256 ${a.sha256}`);
    const signed = await buildFullResultsFile(signedRecord());
    console.log(`[phase80a] signed fixture file: ${signed.bytes.length} bytes, SHA-256 ${signed.sha256}`);
    expect(signed.sha256).not.toBe(a.sha256);
  });

  it('sha256Hex equals node:crypto, uppercase', async () => {
    const { bytes } = await buildFullResultsFile(draftRecord());
    expect(await sha256Hex(bytes)).toBe(createHash('sha256').update(bytes).digest('hex').toUpperCase());
    expect(await sha256Hex(new Uint8Array(0))).toBe(
      'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855',
    );
  });
});