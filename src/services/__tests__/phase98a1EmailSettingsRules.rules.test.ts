/**
 * Phase 98A1 — the TEXT of the system/* blocks in firestore.rules.
 *
 * Like the 50G2 test, this proves only what the file says; there is no Firestore emulator on this
 * machine. Firestore allows a request if ANY matching rule allows it, so the new
 * `match /system/emailSettings { allow write: if false; }` only works because the wildcard
 * `match /system/{document}` also excludes emailSettings.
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
  if (rules.indexOf(header, start + 1) >= 0) throw new Error(`${header} appears more than once`);
  let depth = 0;
  // The header may hold its own `{…}`: start counting at the block's brace.
  for (let i = rules.indexOf('{', start + header.length); i < rules.length; i++) {
    if (rules[i] === '{') depth++;
    if (rules[i] === '}') {
      depth--;
      if (depth === 0) return rules.slice(start, i + 1);
    }
  }
  throw new Error(`${header} is not closed`);
}

/** Each `allow …;` statement, joined onto one line. */
const allowStatements = (text: string) =>
  (text.match(/allow [^;]*;/g) ?? []).map((s) => s.replace(/\s+/g, ' '));

/** The system/companyInfo block exactly as it was before Phase 98A1 (read 2026-12-13). */
const COMPANY_INFO_BEFORE = [
  'match /system/companyInfo {',
  '      allow read: if true;',
  '      allow write: if request.auth != null &&',
  "        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';",
  '    }',
].join('\n');

describe('match /system/emailSettings', () => {
  const text = block('match /system/emailSettings ');

  it('lets any signed-in user read and no client write', () => {
    expect(allowStatements(text)).toEqual(['allow read: if request.auth != null;', 'allow write: if false;']);
  });

  it('says why no client may write it', () => {
    const before = rules.slice(0, rules.indexOf('match /system/emailSettings '));
    const comment = before.trimEnd().split('\n').pop() ?? '';
    expect(comment).toMatch(/^\s*\/\/ .*updateEmailSettings.*seed script.*admin SDK/);
  });

  it('comes after the system/{document} block', () => {
    expect(rules.indexOf('match /system/emailSettings ')).toBeGreaterThan(rules.indexOf('match /system/{document}'));
  });
});

describe('match /system/{document}', () => {
  const statements = allowStatements(block('match /system/{document}'));

  it('still lets a signed-in user read', () => {
    expect(statements[0]).toBe('allow read: if request.auth != null;');
  });

  it('lets an admin write any system document except emailSettings', () => {
    expect(statements).toHaveLength(2);
    expect(statements[1]).toContain("document != 'emailSettings'");
    expect(statements[1]).toBe(
      "allow write: if request.auth != null && document != 'emailSettings' && " +
        "get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';"
    );
  });
});

describe('match /system/companyInfo', () => {
  it('is byte-identical to before Phase 98A1', () => {
    expect(block('match /system/companyInfo')).toBe(COMPANY_INFO_BEFORE);
  });
});
