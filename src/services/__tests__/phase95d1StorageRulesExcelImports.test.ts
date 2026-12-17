/**
 * Phase 95D1 — the TEXT of the records/{recordId}/excelImports/{sha256} block in storage.rules (X4, D4).
 *
 * Like the 50G2 rules test, this proves only what the file says; there is no emulator on this machine
 * (the rule is deployed and checked in 95D2). Everything else must be untouched: storage.rules with the
 * new block and its comment taken out (LF) must have the SHA-256 the file had before this phase.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { undoStorageRulesAppFixes20261216 } from './appFixes20261216StorageRules';

const rules = readFileSync(fileURLToPath(new URL('../../../storage.rules', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');

const HEADER = 'match /records/{recordId}/excelImports/{sha256}';
const DEFAULT_DENY = '// Default: deny everything else';
const SHA256_BEFORE = '8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418';

/** The text of `match <header> { … }`, from the header to its matching close brace. */
function block(header: string): string {
  const start = rules.indexOf(header);
  if (start < 0) throw new Error(`${header} not found in storage.rules`);
  let depth = 0;
  for (let i = rules.indexOf('{', start + header.length); i < rules.length; i++) {
    if (rules[i] === '{') depth++;
    if (rules[i] === '}') {
      depth--;
      if (depth === 0) return rules.slice(start, i + 1);
    }
  }
  throw new Error(`${header} is not closed`);
}

/** Each `allow` statement, from `allow` to its `;`, with its line breaks and indentation folded to one space. */
const allowStatements = (text: string) => (text.match(/allow [^;]*;/g) ?? []).map((s) => s.replace(/\s*\n\s*/g, ' '));

/** The block and the comment lines right above it, with the line before the comment. */
function blockWithComment(): { start: number; end: number } {
  const headerAt = rules.indexOf(`    ${HEADER}`);
  const lines = rules.slice(0, headerAt).split('\n');
  lines.pop(); // the empty text after the last newline (the header's own line start)
  let commentLines = 0;
  while (lines.length > 0 && lines[lines.length - 1].trim().startsWith('//')) {
    lines.pop();
    commentLines++;
  }
  if (commentLines === 0) throw new Error('the new block has no comment above it');
  const start = lines.join('\n').length + 1; // first character of the comment
  const end = rules.indexOf(block(HEADER), headerAt) + block(HEADER).length;
  return { start, end };
}

describe('Phase 95D1 — storage.rules excelImports block (text)', () => {
  it('the block exists exactly once', () => {
    expect(rules.split(HEADER).length - 1).toBe(1);
  });

  it('has exactly these allow statements: read; create with each condition; update, delete false', () => {
    expect(allowStatements(block(HEADER))).toEqual([
      'allow read: if request.auth != null;',
      'allow create: if request.auth != null && ' +
        "firestore.exists(/databases/(default)/documents/records/$(recordId)) && " +
        "firestore.get(/databases/(default)/documents/records/$(recordId)).data.status == 'draft' && " +
        'request.resource.size >= 1 && ' +
        'request.resource.size <= 10 * 1024 * 1024 && ' +
        "request.resource.contentType == 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' && " +
        "sha256.matches('^[0-9A-F]{64}$') && " +
        'request.resource.metadata.sha256 is string && ' +
        'request.resource.metadata.sha256 == sha256;',
      'allow update, delete: if false;',
    ]);
  });

  it('its comment names Phase 95D1, X4 and D4', () => {
    const { start } = blockWithComment();
    const comment = rules.slice(start, rules.indexOf(HEADER));
    expect(comment).toContain('Phase 95D1');
    expect(comment).toContain('X4');
    expect(comment).toContain('D4');
  });

  it('comes before the default deny block', () => {
    expect(rules.indexOf(HEADER)).toBeGreaterThan(0);
    expect(rules.indexOf(HEADER)).toBeLessThan(rules.indexOf(DEFAULT_DENY));
    // Nothing but a blank line between the new block and the default deny comment.
    const end = blockWithComment().end;
    expect(rules.slice(end, rules.indexOf(DEFAULT_DENY)).trim()).toBe('');
  });

  it('nothing else changed: without the new block and its comment, the SHA-256 is the one from before 95D1', () => {
    const { start, end } = blockWithComment();
    // The comment, the block, the end of its last line and the blank line that follows it.
    const after = rules.slice(end);
    expect(after.startsWith('\n\n')).toBe(true);
    // App fixes 16 and 30 (2026-12-16) changed two other blocks on purpose: put them back first.
    const removed = undoStorageRulesAppFixes20261216(rules.slice(0, start) + after.slice(2));
    expect(createHash('sha256').update(removed, 'utf8').digest('hex')).toBe(SHA256_BEFORE);
  });
});
