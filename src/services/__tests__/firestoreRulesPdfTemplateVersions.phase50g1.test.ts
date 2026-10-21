/**
 * Phase 50G1 — the TEXT of the pdfTemplateVersions and pdfTemplateArchive blocks in firestore.rules.
 *
 * Like the 48G test, this proves only what the file says; there is no Firestore emulator on this
 * machine. The unchanged 48G test proves the pdf_templates block itself is untouched.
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

/** The two helper functions, from `function callerRole()` to the end of callerHasPermission. */
function helpers(text: string): string {
  const start = text.indexOf('function callerRole()');
  const fn = text.indexOf('function callerHasPermission(action)', start);
  const end = text.indexOf('\n      }', fn);
  if (start < 0 || fn < 0 || end < 0) throw new Error('helpers not found');
  return text.slice(start, end + '\n      }'.length);
}

const allowLines = (text: string) => text.match(/allow [^\n]*/g) ?? [];

const PDF_HEADER = 'match /pdf_templates/{templateId}';
const VERSIONS_HEADER = 'match /pdfTemplateVersions/{versionId}';
const ARCHIVE_HEADER = 'match /pdfTemplateArchive/{templateId}';

const pdf = block(PDF_HEADER);
const versions = block(VERSIONS_HEADER);
const archive = block(ARCHIVE_HEADER);

describe('firestore.rules — Phase 50G1 blocks (text only)', () => {
  it('pdfTemplateVersions: read signed-in, create needs pdfTemplates.edit, never update or delete', () => {
    expect(allowLines(versions)).toEqual([
      'allow read: if request.auth != null;',
      "allow create: if request.auth != null && callerHasPermission('pdfTemplates.edit');",
      "allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.reset == true && request.resource.data.version == 1 && request.resource.data.templateId == resource.data.templateId && versionId == resource.data.templateId + '_v1' && request.resource.data.savedByUid == request.auth.uid;",
      "allow delete: if request.auth != null && callerRole() == 'admin';",
    ]);
  });

  it('pdfTemplateArchive: read signed-in, create/update need pdfTemplates.delete, never delete', () => {
    expect(allowLines(archive)).toEqual([
      'allow read: if request.auth != null;',
      "allow create, update: if request.auth != null && callerHasPermission('pdfTemplates.delete');",
      'allow delete: if false;',
    ]);
  });

  it('both helpers are character-for-character the pdf_templates block helpers (fail closed)', () => {
    expect(helpers(versions)).toBe(helpers(pdf));
    expect(helpers(archive)).toBe(helpers(pdf));
    expect(helpers(versions)).toContain('exists(/databases/$(database)/documents/roles/$(role)) &&');
  });

  it('both are top-level blocks directly after the pdf_templates block, not nested in it', () => {
    const pdfEnd = rules.indexOf(PDF_HEADER) + pdf.length;
    const versionsStart = rules.indexOf(VERSIONS_HEADER);
    const archiveStart = rules.indexOf(ARCHIVE_HEADER);
    expect(versionsStart).toBeGreaterThan(pdfEnd);
    expect(archiveStart).toBeGreaterThan(versionsStart + versions.length);
    // Only comments and whitespace between them.
    const between = rules.slice(pdfEnd, versionsStart) + rules.slice(versionsStart + versions.length, archiveStart);
    expect(between.split('\n').every((l) => l.trim() === '' || l.trim().startsWith('//'))).toBe(true);
    expect(pdf).not.toContain('pdfTemplateVersions');
    expect(pdf).not.toContain('pdfTemplateArchive');
  });

  it('each collection has exactly one match block', () => {
    expect(rules.split(VERSIONS_HEADER)).toHaveLength(2);
    expect(rules.split(ARCHIVE_HEADER)).toHaveLength(2);
  });
});
