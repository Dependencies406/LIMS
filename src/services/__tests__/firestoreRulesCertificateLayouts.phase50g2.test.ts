/**
 * Phase 50G2 — the TEXT of the certificateLayouts and certificateLayoutEvents blocks in firestore.rules.
 *
 * Like the 50G1 test, this proves only what the file says; there is no Firestore emulator on this
 * machine. The records block must be untouched: its SHA-256 below was taken from a copy of
 * firestore.rules made before this phase changed anything (7,135 characters, LF).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
const LAYOUTS_HEADER = 'match /certificateLayouts/{recordId}';
const EVENTS_HEADER = 'match /certificateLayoutEvents/{eventId}';
const RECORDS_BLOCK_SHA256 = '2b809a9f565f3518abab050c011927514abba94acdc33494318712d683d95acc';

const records = block(RECORDS_HEADER);
const layouts = block(LAYOUTS_HEADER);
const events = block(EVENTS_HEADER);

describe('firestore.rules — Phase 50G2 blocks (text only)', () => {
  it('certificateLayouts: read signed-in; create by the printer on an approved/superseded record; update admin only; never delete', () => {
    expect(allowLines(layouts)).toEqual([
      'allow read: if request.auth != null;',
      "allow create: if request.auth != null && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid && get(/databases/$(database)/documents/records/$(recordId)).data.status in ['approved', 'superseded'];",
      "allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid;",
      'allow delete: if false;',
    ]);
  });

  it("certificateLayoutEvents: read signed-in; create as yourself on an approved/superseded record ('changed' admin only); never update or delete", () => {
    expect(allowLines(events)).toEqual([
      'allow read: if request.auth != null;',
      "allow create: if request.auth != null && request.resource.data.byUid == request.auth.uid && get(/databases/$(database)/documents/records/$(request.resource.data.recordId)).data.status in ['approved', 'superseded'] && (request.resource.data.action == 'locked' || (request.resource.data.action == 'changed' && callerRole() == 'admin'));",
      'allow update: if false;',
      'allow delete: if false;',
    ]);
  });

  it('each block defines callerRole() character-for-character as the records block does', () => {
    expect(callerRoleOf(layouts)).toBe(callerRoleOf(records));
    expect(callerRoleOf(events)).toBe(callerRoleOf(records));
    expect(callerRoleOf(records)).toContain('get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role');
  });

  it('both are top-level blocks directly after the records block, not nested in it', () => {
    const recordsEnd = rules.indexOf(RECORDS_HEADER) + records.length;
    const layoutsStart = rules.indexOf(LAYOUTS_HEADER);
    const eventsStart = rules.indexOf(EVENTS_HEADER);
    expect(layoutsStart).toBeGreaterThan(recordsEnd);
    expect(eventsStart).toBeGreaterThan(layoutsStart + layouts.length);
    // Only comments and whitespace between them, and the next block is still Record Number Counters.
    expect(onlyCommentsOrBlank(rules.slice(recordsEnd, layoutsStart))).toBe(true);
    expect(onlyCommentsOrBlank(rules.slice(layoutsStart + layouts.length, eventsStart))).toBe(true);
    const afterEvents = rules.slice(eventsStart + events.length);
    expect(afterEvents.indexOf('match /recordNumberCounters/{templateId}')).toBe(afterEvents.indexOf('match '));
    expect(records).not.toContain('certificateLayout');
    // Same indentation as the records block: a direct child of `match /databases/{database}/documents`.
    expect(rules).toContain(`\n    ${LAYOUTS_HEADER} {`);
    expect(rules).toContain(`\n    ${EVENTS_HEADER} {`);
  });

  it('each collection has exactly one match block', () => {
    expect(rules.split(LAYOUTS_HEADER)).toHaveLength(2);
    expect(rules.split(EVENTS_HEADER)).toHaveLength(2);
    expect(rules.split(RECORDS_HEADER)).toHaveLength(2);
  });

  it('the records block is character-for-character what it was before this phase', () => {
    expect(records.length).toBe(7135);
    expect(createHash('sha256').update(records).digest('hex')).toBe(RECORDS_BLOCK_SHA256);
  });
});
