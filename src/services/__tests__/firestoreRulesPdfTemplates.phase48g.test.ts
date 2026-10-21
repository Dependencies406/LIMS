/**
 * Phase 48G — the TEXT of the pdf_templates block in firestore.rules.
 *
 * This proves only what the file says. It does not execute the rules: there is no
 * Firestore emulator on this machine. The owner checks after the rules deploy are
 * what prove the behaviour.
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
  // The header holds its own `{templateId}`: start counting at the block's brace.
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

const pdf = block('match /pdf_templates/{templateId}');

describe('firestore.rules — pdf_templates block (Phase 48G, text only)', () => {
  it('read is unchanged: any signed-in user (P1)', () => {
    expect(pdf).toContain('allow read: if request.auth != null;');
  });

  // P5: a duplicate is a create, so pdfTemplates.duplicate alone grants nothing in the rules.
  it('create needs pdfTemplates.create only', () => {
    expect(pdf).toContain("allow create: if request.auth != null && callerHasPermission('pdfTemplates.create');");
    expect(pdf).not.toContain("callerHasPermission('pdfTemplates.duplicate')");
  });

  it('update needs pdfTemplates.edit', () => {
    expect(pdf).toContain("allow update: if request.auth != null && callerHasPermission('pdfTemplates.edit');");
  });

  it('delete needs pdfTemplates.delete', () => {
    expect(pdf).toContain("allow delete: if request.auth != null && callerHasPermission('pdfTemplates.delete');");
  });

  it('has exactly those four allow lines', () => {
    expect(pdf.match(/allow /g)).toHaveLength(4);
  });

  it('gives the author and the admin role no extra rights (P2)', () => {
    expect(pdf).not.toMatch(/isOwner/);
    expect(pdf).not.toMatch(/getUserRole/);
    expect(pdf).not.toMatch(/==\s*'admin'/);
    // No rule reads the template's author field (resource.data.author / metadata.author).
    expect(pdf).not.toMatch(/\.author\b/);
  });

  it('its helpers are character-for-character the customers block helpers (fail closed)', () => {
    const customers = block('match /customers/{customerId}');
    expect(helpers(pdf)).toBe(helpers(customers));
    expect(helpers(pdf)).toContain('exists(/databases/$(database)/documents/roles/$(role)) &&');
  });
});
