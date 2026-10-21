/**
 * Phase 54B — the TEXT of the dataRecordLayouts and dataRecordLayoutEvents blocks in firestore.rules.
 *
 * Like the 50G2 test, this proves only what the file says; there is no Firestore emulator on this
 * machine. Each block is the certificate block with one change: the data record is final from
 * Reviewed on, so its status list is ['reviewed', 'approved', 'superseded'].
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const rules = readFileSync(fileURLToPath(new URL('../../../firestore.rules', import.meta.url)), 'utf8')
  .replace(/\r\n/g, '\n');

/** The text of `match <header> { … }`, from the header to its matching close brace. */
function block(header: string): string {
  const start = rules.indexOf(header);
  if (start < 0) throw new Error(`${header} not found in firestore.rules`);
  let depth = 0;
  // The header holds its own `{…Id}`: start counting at the block's brace.
  for (let i = rules.indexOf('{', start + header.length); i < rules.length; i++) {
    if (rules[i] === '{') depth++;
    if (rules[i] === '}') {
      depth--;
      if (depth === 0) return rules.slice(start, i + 1);
    }
  }
  throw new Error(`${header} is not closed`);
}

const allowLines = (text: string) => text.match(/allow [^\n]*/g) ?? [];

/** callerRole() exactly as the records block defines it. */
const callerRoleOf = (text: string) => {
  const start = text.indexOf('function callerRole()');
  const end = text.indexOf('\n      }', start);
  if (start < 0 || end < 0) throw new Error('callerRole() not found');
  return text.slice(start, end + '\n      }'.length);
};

const onlyCommentsOrBlank = (text: string) => text.split('\n').every((l) => l.trim() === '' || l.trim().startsWith('//'));

const RECORDS_HEADER = 'match /records/{recordId}';
const COUNTERS_HEADER = 'match /recordNumberCounters/{templateId}';
const CERT_LAYOUTS_HEADER = 'match /certificateLayouts/{recordId}';
const CERT_EVENTS_HEADER = 'match /certificateLayoutEvents/{eventId}';
const LAYOUTS_HEADER = 'match /dataRecordLayouts/{recordId}';
const EVENTS_HEADER = 'match /dataRecordLayoutEvents/{eventId}';

const CERT_STATUSES = "['approved', 'superseded']";
const DATA_RECORD_STATUSES = "['reviewed', 'approved', 'superseded']";

const records = block(RECORDS_HEADER);
const counters = block(COUNTERS_HEADER);
const layouts = block(LAYOUTS_HEADER);
const events = block(EVENTS_HEADER);

describe('firestore.rules — Phase 54B blocks (text only)', () => {
  it('each collection has exactly one match block', () => {
    expect(rules.split(LAYOUTS_HEADER)).toHaveLength(2);
    expect(rules.split(EVENTS_HEADER)).toHaveLength(2);
  });

  it('both are top-level blocks directly after recordNumberCounters, comments only between', () => {
    const countersEnd = rules.indexOf(COUNTERS_HEADER) + counters.length;
    const layoutsStart = rules.indexOf(LAYOUTS_HEADER);
    const eventsStart = rules.indexOf(EVENTS_HEADER);
    expect(layoutsStart).toBeGreaterThan(countersEnd);
    expect(eventsStart).toBeGreaterThan(layoutsStart + layouts.length);
    expect(onlyCommentsOrBlank(rules.slice(countersEnd, layoutsStart))).toBe(true);
    expect(onlyCommentsOrBlank(rules.slice(layoutsStart + layouts.length, eventsStart))).toBe(true);
    expect(counters).not.toContain('dataRecordLayout');
    expect(records).not.toContain('dataRecordLayout');
    // Same indentation as the records block: a direct child of `match /databases/{database}/documents`.
    expect(rules).toContain(`\n    ${LAYOUTS_HEADER} {`);
    expect(rules).toContain(`\n    ${EVENTS_HEADER} {`);
  });

  it('each block defines callerRole() character-for-character as the records block does', () => {
    expect(callerRoleOf(layouts)).toBe(callerRoleOf(records));
    expect(callerRoleOf(events)).toBe(callerRoleOf(records));
  });

  it("every status list in the new blocks is exactly ['reviewed', 'approved', 'superseded']", () => {
    for (const text of [layouts, events]) {
      const lists = text.match(/status in \[[^\]]*\]/g) ?? [];
      expect(lists).toEqual([`status in ${DATA_RECORD_STATUSES}`]);
    }
  });

  it("each allow line equals the certificate block's line with only the status list changed", () => {
    const fromCertificate = (header: string) =>
      allowLines(block(header)).map((line) => line.split(CERT_STATUSES).join(DATA_RECORD_STATUSES));
    expect(allowLines(layouts)).toEqual(fromCertificate(CERT_LAYOUTS_HEADER));
    expect(allowLines(events)).toEqual(fromCertificate(CERT_EVENTS_HEADER));
    // The certificate blocks themselves still say approved/superseded only.
    expect(block(CERT_LAYOUTS_HEADER)).toContain(`status in ${CERT_STATUSES}`);
    expect(block(CERT_EVENTS_HEADER)).toContain(`status in ${CERT_STATUSES}`);
    expect(allowLines(layouts)).toHaveLength(4);
    expect(allowLines(events)).toHaveLength(4);
  });

  it('apart from header, comments and the status list, each block is the certificate block', () => {
    const body = (text: string, header: string) =>
      text
        .slice(header.length)
        .split('\n')
        .filter((l) => !l.trim().startsWith('//'))
        .join('\n');
    expect(body(layouts, LAYOUTS_HEADER)).toBe(
      body(block(CERT_LAYOUTS_HEADER), CERT_LAYOUTS_HEADER).split(CERT_STATUSES).join(DATA_RECORD_STATUSES),
    );
    expect(body(events, EVENTS_HEADER)).toBe(
      body(block(CERT_EVENTS_HEADER), CERT_EVENTS_HEADER).split(CERT_STATUSES).join(DATA_RECORD_STATUSES),
    );
  });
});
