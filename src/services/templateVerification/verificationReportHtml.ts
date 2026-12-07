/**
 * verificationReportHtml.ts
 *
 * Phase 80J1 Task 2 - the Verification Report as ONE self-contained HTML file
 * the user opens in Chrome and prints (owner ruling V105), from the content of
 * verificationReportContent.ts, in the layout of the accepted V4 draft
 * (docs/V4_REPORT_DRAFT_FORCE_REV3.html): inline style, no script, no external
 * URL (the logo and signature drawings only as png / jpeg data URLs), A4 print
 * rules (a step block is not split across pages, table header rows repeat).
 * A draft or prepared record carries a banner at the top and a fixed mark
 * meant to print on every page (V106).
 *
 * Every text from the record, the template or a user is HTML-escaped.
 *
 * Pure: no Firebase, no React, no clock, no Math.random.
 */

import {
  safeDrawing,
  type CpConfirmationView,
  type ReportField,
  type ReportTable,
  type SignatureBlock,
  type StepView,
  type TestSetPart,
  type VerificationReportContent,
} from './verificationReportContent';

/** & < > " ' as entities. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escaped text, new lines as <br>, "× 10^−8" with a raised exponent. */
function text(value: string): string {
  return escapeHtml(value)
    .replace(/\r?\n/g, '<br>')
    .replace(/× 10\^([−-]?\d+)/g, '× 10<sup>$1</sup>');
}

const code = (value: string): string => `<code>${text(value)}</code>`;

function pending(content: VerificationReportContent): string {
  return `<span class="pending">${text(content.pendingText)}</span>`;
}

/** 0 -> "0"; none -> "—"; else two significant digits as `a.b × 10<sup>n</sup>`. */
export function relativeDifferenceHtml(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const [mantissa, exponent] = value.toExponential(1).split('e');
  const n = Number(exponent);
  return `${mantissa} × 10<sup>${n < 0 ? '−' : ''}${Math.abs(n)}</sup>`;
}

function fieldsTable(content: VerificationReportContent, fields: ReportField[]): string {
  const rows = fields
    .map((field) => `<tr><td class="k">${text(field.label)}</td><td>${field.text === null ? pending(content) : text(field.text)}</td></tr>`)
    .join('\n');
  return `<table>\n${rows}</table>`;
}

function dataTable(table: ReportTable, extraClass = ''): string {
  const head = `<thead><tr>${table.headers.map((h) => `<th>${text(h)}</th>`).join('')}</tr></thead>`;
  const body = table.rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell === null ? '' : text(cell)}</td>`).join('')}</tr>`)
    .join('\n');
  return `<table${extraClass ? ` class="${extraClass}"` : ''}>${head}<tbody>\n${body}</tbody></table>`;
}

const STYLE = [
  'body{font-family:Sarabun,"TH Sarabun New",Tahoma,"Segoe UI",sans-serif;font-size:13px;color:#1a1a1a;max-width:1100px;margin:0 auto;padding:16px 24px;line-height:1.45}',
  'h1{font-size:20px;margin:10px 0} h2{font-size:16px;border-bottom:2px solid #333;padding-bottom:3px;margin-top:28px} h3{font-size:14px;margin:18px 0 6px;background:#eef2f6;padding:4px 8px}',
  'table{border-collapse:collapse;width:100%;margin:6px 0} th,td{border:1px solid #999;padding:3px 6px;vertical-align:top;text-align:left} th{background:#f0f0f0;font-weight:600}',
  'code{font-family:Consolas,"Courier New",monospace;font-size:12px;word-break:break-word} .muted{color:#777} .pending{color:#a15c00;font-weight:600}',
  '.hdr{display:flex;gap:16px;align-items:center;border-bottom:1px solid #888;padding:6px 0 8px} .hdr img{max-height:64px;max-width:200px} .co{font-weight:600;font-size:15px}',
  '.step{border:1px solid #888;margin:10px 0;page-break-inside:avoid;break-inside:avoid} .step>.sh{background:#e4e9ef;padding:4px 8px;font-weight:600} .step .sb{padding:4px 8px}',
  '.k{width:200px;background:#fafafa} .note{font-size:12px;color:#444} .wm{position:fixed;top:40%;left:15%;font-size:90px;color:rgba(200,0,0,.07);transform:rotate(-25deg);pointer-events:none;z-index:0}',
  '.banner{border:2px solid #b00000;color:#b00000;font-weight:700;font-size:16px;text-align:center;padding:6px;margin:8px 0} .sup{border:2px solid #7a5200;background:#fff3cd;color:#7a5200;font-weight:600;padding:6px;margin:8px 0}',
  '.bad{color:#b00000;font-weight:600} .good{color:#1d6b2f;font-weight:600} .sig{max-height:56px}',
  '.calc{display:block;max-width:80mm;max-height:60mm;width:auto;height:auto;margin:4px 0 0}',
  '@page{size:A4;margin:12mm}',
  '@media print{body{max-width:none;padding:0} h2,h3{page-break-after:avoid;break-after:avoid} thead{display:table-header-group} tr{page-break-inside:avoid;break-inside:avoid} .wm{position:fixed}}',
].join('\n');

function header(content: VerificationReportContent): string {
  const logo = safeDrawing(content.company.logoDataUrl);
  const name = content.company.name.trim();
  const address = content.company.address.trim();
  if (logo === null && name === '' && address === '') return '';
  return (
    '<div class="hdr">' +
    (logo !== null ? `<img src="${escapeHtml(logo)}" alt="">` : '') +
    '<div>' +
    (name !== '' ? `<div class="co">${text(name)}</div>` : '') +
    (address !== '' ? `<div class="note">${text(address)}</div>` : '') +
    '</div></div>'
  );
}

function testSet(set: TestSetPart): string {
  const parts = [`<h3>${text(set.title)}</h3>`];
  if (set.stepsText !== null) parts.push(`<p class="note">${text(set.stepsText)}</p>`);
  parts.push(dataTable(set.values));
  for (const direction of set.directions) {
    parts.push(`<p><b>${text(direction.title)}</b></p>`, dataTable(direction.table));
  }
  return parts.join('\n');
}

function confirmationRows(content: VerificationReportContent, view: CpConfirmationView): string {
  const labels = content.cpConfirmation.labels;
  const rows: string[] = [
    `<tr><td class="k">${text(labels.conforms)}</td><td><span class="${view.conforms.includes('ไม่') ? 'bad' : 'good'}">${text(view.conforms)}</span></td></tr>`,
    `<tr><td class="k">${text(labels.clause)}</td><td>${text(view.clause)}</td></tr>`,
  ];
  if (view.description !== null) rows.push(`<tr><td class="k">${text(labels.description)}</td><td>${text(view.description)}</td></tr>`);
  if (view.note !== null) rows.push(`<tr><td class="k">${text(labels.note)}</td><td>${text(view.note)}</td></tr>`);
  if (view.reason !== null) rows.push(`<tr><td class="k">${text(labels.reason)}</td><td>${text(view.reason)}</td></tr>`);
  rows.push(`<tr><td class="k">${text(labels.by)}</td><td>${text(view.by)} · ${text(view.at)}</td></tr>`);
  return rows.join('\n');
}

function cpSection(content: VerificationReportContent): string {
  const part = content.cpConfirmation;
  const blocks = part.items.map((item) => {
    const rows = [
      `<tr><td class="k">${text(part.labels.kind)}</td><td>${text(item.kind)}</td></tr>`,
      `<tr><td class="k">${text(part.labels.formula)}</td><td>${code(item.formula)}</td></tr>`,
      `<tr><td class="k">${text(part.labels.decimals)}</td><td>${text(item.decimals)}</td></tr>`,
      item.latest === null
        ? `<tr><td class="k">${text(part.labels.conforms)}</td><td>${pending(content)}</td></tr>`
        : confirmationRows(content, item.latest),
    ];
    if (item.earlier.length > 0) {
      const earlier = item.earlier
        .map((view) => `<p class="note"><b>${text(view.label)}</b></p><table>${confirmationRows(content, view)}</table>`)
        .join('\n');
      rows.push(`<tr><td class="k">${text(part.labels.earlier)}</td><td>${earlier}</td></tr>`);
    }
    return `<div class="step"><div class="sh">${item.no}. ${text(item.name)}</div><div class="sb"><table>\n${rows.join('\n')}</table></div></div>`;
  });
  return `<h2>${text(part.heading)}</h2>\n${blocks.join('\n')}`;
}

function stepBlock(content: VerificationReportContent, step: StepView): string {
  const labels = content.formulaSteps.labels;
  const head = `${text(labels.step)} ${step.stepNo} · ${text(step.setId)} · ${text(step.direction)} · ${text(step.row)} · ${text(step.name)}`;
  const rows: string[] = [`<tr><td class="k">${text(labels.formula)}</td><td>${code(step.formula)}</td></tr>`];
  if (step.functions.length > 0) {
    const functions = step.functions
      .map((fn) => `${code(fn.text)}${fn.description !== null ? `<br><span class="note">${text(fn.description)}</span>` : ''}`)
      .join('<br>');
    rows.push(`<tr><td class="k">${text(labels.functions)}</td><td>${functions}</td></tr>`);
  }
  const result = step.result;
  if (result === null) {
    for (const label of [labels.handValue, labels.relativeDifference, labels.result, labels.evidence, labels.enteredBy]) {
      rows.push(`<tr><td class="k">${text(label)}</td><td>${pending(content)}</td></tr>`);
    }
  } else {
    const inputs = [
      ...result.inputs.map(
        (input) => `<tr><td style="width:230px">${text(input.name)}</td><td>${code(input.value)}</td><td class="note">${text(input.source)}</td></tr>`,
      ),
      ...result.aggregates.map(
        (aggregate) =>
          `<tr><td style="width:230px">${text(aggregate.text)}</td><td colspan="2" class="note">${text(labels.fromColumn)}: ${aggregate.values.map((v) => code(v)).join(', ')}</td></tr>`,
      ),
    ];
    if (inputs.length > 0) rows.push(`<tr><td class="k">${text(labels.inputs)}</td><td><table>${inputs.join('')}</table></td></tr>`);
    if (result.branches.length > 0) {
      rows.push(`<tr><td class="k">${text(labels.branches)}</td><td>${result.branches.map((b) => text(b)).join('<br>')}</td></tr>`);
    }
    rows.push(
      `<tr><td class="k">${text(labels.appValue)}</td><td>${code(result.appValue)}</td></tr>`,
      `<tr><td class="k">${text(labels.handValue)}</td><td>${code(result.handValue)}</td></tr>`,
      `<tr><td class="k">${text(labels.relativeDifference)}</td><td>${relativeDifferenceHtml(result.relativeDifference)}</td></tr>`,
      `<tr><td class="k">${text(labels.result)}</td><td><span class="${result.agree ? 'good' : 'bad'}">${text(result.resultText)}</span></td></tr>`,
      `<tr><td class="k">${text(labels.evidence)}</td><td>${text(result.evidence)}${result.photo !== null ? `<img class="calc" src="${escapeHtml(result.photo)}" alt="">` : ''}</td></tr>`,
      `<tr><td class="k">${text(labels.enteredBy)}</td><td>${text(result.enteredBy)} · ${text(result.enteredAt)}</td></tr>`,
    );
  }
  return `<div class="step"><div class="sh">${head}</div><div class="sb"><table>\n${rows.join('\n')}</table></div></div>`;
}

function stepsSection(content: VerificationReportContent): string {
  const part = content.formulaSteps;
  const parts = [`<h2>${text(part.heading)}</h2>`, `<p>${text(part.intro)}</p>`];
  if (part.pending !== null) {
    parts.push(`<p><span class="pending">${text(part.pending)}</span></p>`);
    return parts.join('\n');
  }
  let group = '';
  for (const step of part.steps) {
    const key = `${step.setId}\u0000${step.direction}`;
    if (key !== group) {
      group = key;
      parts.push(`<h3>${text(part.labels.set)} ${text(step.setId)} · ${text(step.direction)}</h3>`);
    }
    parts.push(stepBlock(content, step));
  }
  return parts.join('\n');
}

function coverageSection(content: VerificationReportContent): string {
  const part = content.coverage;
  const parts = [`<h2>${text(part.heading)}</h2>`, `<p>${text(part.totals)}</p>`];
  if (part.pending !== null) {
    parts.push(`<p><span class="pending">${text(part.pending)}</span></p>`);
    return parts.join('\n');
  }
  const steps = (list: number[]): string => text(list.join(', '));
  const rows = part.items.map((item) => {
    const span = Math.max(1, item.conditions.length);
    const lead = `<td rowspan="${span}">${text(item.name)}</td><td rowspan="${span}">${steps(item.steps)}</td>`;
    if (item.conditions.length === 0) return `<tr>${lead}<td class="muted">${text(part.noCondition)}</td><td></td><td></td></tr>`;
    return item.conditions
      .map(
        (condition, i) =>
          `<tr>${i === 0 ? lead : ''}<td>${condition.no}. ${code(condition.text)}</td><td>${steps(condition.trueSteps)}</td><td>${steps(condition.falseSteps)}</td></tr>`,
      )
      .join('\n');
  });
  parts.push(`<table><thead><tr>${part.headers.map((h) => `<th>${text(h)}</th>`).join('')}</tr></thead><tbody>\n${rows.join('\n')}</tbody></table>`);
  return parts.join('\n');
}

function mismatchSection(content: VerificationReportContent): string {
  const part = content.mismatches;
  const parts = [`<h2>${text(part.heading)}</h2>`, `<p>${text(part.intro)}</p>`];
  if (part.corrections !== null) parts.push(dataTable(part.corrections));
  if (part.disagreeText !== null) parts.push(`<p class="bad">${text(part.disagreeText)}</p>`);
  if (part.none !== null) parts.push(`<p>${text(part.none)}</p>`);
  return parts.join('\n');
}

function conclusionSection(content: VerificationReportContent): string {
  const part = content.conclusion;
  const parts = [`<h2>${text(part.heading)}</h2>`];
  parts.push(part.text === null ? `<p>${pending(content)}</p>` : `<p><b>${text(part.text)}</b></p>`);
  for (const detail of part.details) parts.push(`<p>${text(detail)}</p>`);
  if (part.problem !== null) parts.push(`<p class="bad">${text(part.problem)}</p>`);
  return parts.join('\n');
}

function signatureTable(content: VerificationReportContent, block: SignatureBlock): string {
  const value = (v: string | null): string => (block.signed && v !== null ? text(v) : pending(content));
  const drawing = safeDrawing(block.drawing);
  const signature = !block.signed ? pending(content) : drawing !== null ? `<img class="sig" src="${escapeHtml(drawing)}" alt="">` : '—';
  return (
    `<table><tr><th colspan="2">${text(block.title)}</th></tr>` +
    `<tr><td class="k">${text(block.labels.signature)}</td><td style="height:56px">${signature}</td></tr>` +
    `<tr><td class="k">${text(block.labels.name)}</td><td>${value(block.name)}</td></tr>` +
    `<tr><td class="k">${text(block.labels.position)}</td><td>${value(block.position)}</td></tr>` +
    `<tr><td class="k">${text(block.labels.date)}</td><td>${value(block.date)}</td></tr></table>`
  );
}

export function buildVerificationReportHtml(content: VerificationReportContent): string {
  const test = content.testData;
  const body: string[] = [];
  if (content.draftMark) body.push(`<div class="wm">${text(content.watermark)}</div>`, `<div class="banner">${text(content.draftText)}</div>`);
  body.push(header(content));
  body.push(`<h1>${text(content.title)}</h1>`);
  body.push(`<p class="note">${text(content.printed.label)}: ${content.printed.text === null ? '—' : text(content.printed.text)}</p>`);
  if (content.supersededLine !== null) body.push(`<div class="sup">${text(content.supersededLine)}</div>`);

  body.push(`<h2>${text(content.identification.heading)}</h2>`, fieldsTable(content, content.identification.fields));

  body.push(`<h2>${text(test.heading)}</h2>`, `<p>${text(test.statement)}</p>`);
  if (test.notLocked !== null) body.push(`<p><span class="pending">${text(test.notLocked)}</span></p>`);
  body.push(fieldsTable(content, test.fields));
  body.push(`<p><b>${text(test.editsHeading)}</b></p>`);
  body.push(test.edits === null ? `<p>${text(test.editsNone)}</p>` : dataTable(test.edits));
  for (const set of test.sets) body.push(testSet(set));

  body.push(cpSection(content));
  body.push(stepsSection(content));
  body.push(coverageSection(content));
  body.push(mismatchSection(content));
  body.push(`<h2>${text(content.notCovered.heading)}</h2><ul>\n${content.notCovered.items.map((item) => `<li>${text(item)}</li>`).join('\n')}</ul>`);
  body.push(conclusionSection(content));
  body.push(`<h2>${text(content.signatures.heading)}</h2>`, ...content.signatures.blocks.map((block) => signatureTable(content, block)));

  return (
    '<!DOCTYPE html>\n<html lang="th"><head><meta charset="utf-8">' +
    `<title>${text(content.recordId)} — ${text(content.title)}</title>` +
    `<style>\n${STYLE}\n</style></head><body>\n${body.filter((part) => part !== '').join('\n')}\n</body></html>\n`
  );
}
