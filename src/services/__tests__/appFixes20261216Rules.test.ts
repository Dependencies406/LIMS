/**
 * App fixes 10, 16, 30 and 45 (2026-12-16, from the user manual's "App fixes found by
 * the manual") — the TEXT of the changed blocks in firestore.rules and storage.rules.
 *
 * Like the other rules tests in this project, this proves only what the files say.
 * There is no Firestore emulator on this machine; the owner's checks after the rules
 * deploy prove the behaviour.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../../${name}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const firestoreRules = read('firestore.rules');
const storageRules = read('storage.rules');

/** The text of `match <header> { … }`, from the header to its matching close brace. */
function block(rules: string, header: string): string {
  const start = rules.indexOf(header);
  if (start < 0) throw new Error(`${header} not found`);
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

describe('fix 10 — customers need customers.create / customers.edit', () => {
  const customers = block(firestoreRules, 'match /customers/{customerId}');
  it('create needs customers.create and still refuses a portal code', () => {
    expect(customers).toMatch(/allow create: if request\.auth != null &&\s+callerHasPermission\('customers\.create'\) &&\s+!\('portalCode' in request\.resource\.data\);/);
  });
  it('update needs customers.edit, and a changed portal code must be valid (ruling 11: or a Recycle Bin move with customers.delete)', () => {
    expect(customers).toMatch(
      /allow update: if request\.auth != null && \(\s+\(callerHasPermission\('customers\.edit'\) &&\s+!touchesBin\(\) &&\s+\(!touchesPortalCode\(\) \|\| portalCodeAbsentOrValid\(\)\)\) \|\|\s+isBinMove\(\)\);/,
    );
  });
  it('delete is unchanged (customers.delete)', () => {
    expect(customers).toContain("allow delete: if request.auth != null && callerHasPermission('customers.delete');");
  });
});

describe('fix 16 — equipmentControl: Admin-only actions are refused to others', () => {
  const eq = block(firestoreRules, 'match /equipmentControl/{equipmentId}');
  it('has no blanket write any more', () => {
    expect(eq).not.toContain('allow read, write: if request.auth != null;');
  });
  it('a new record must start Pending unless an Admin writes it', () => {
    expect(eq).toContain("(request.resource.data.status == 'pending' || isAdminCaller());");
  });
  it('a non-admin update may only move status to Out of Service / Overdue, never from Pending or Retired', () => {
    expect(eq).toContain(".affectedKeys().hasOnly(['status', 'updatedAt'])");
    expect(eq).toContain("request.resource.data.status in ['out_of_service', 'overdue']");
    expect(eq).toContain("!(resource.data.status in ['pending', 'retired'])");
  });
  it('usage logs: create by anyone signed in, edit/delete Admin', () => {
    const logs = block(eq, 'match /usageLogs/{logId}');
    expect(logs).toContain('allow read, create: if request.auth != null;');
    expect(logs).toMatch(/allow update, delete: if request\.auth != null &&\s+get\(.*\)\.data\.role == 'admin';/);
  });
  it('match /calibrationEvents/{eventId} is written by an Admin only (create / update also need a result when dated: ruling 21)', () => {
    const b = block(eq, 'match /calibrationEvents/{eventId}');
    expect(b).toContain('allow read: if request.auth != null;');
    expect(b).toMatch(/allow create, update: if request\.auth != null &&\s+get\(.*\)\.data\.role == 'admin' &&\s+hasResultIfDated\(request\.resource\.data\);/);
    expect(b).toMatch(/allow delete: if request\.auth != null &&\s+get\(.*\)\.data\.role == 'admin';/);
  });
  it.each(['match /conversionEquations/{equationId}', 'match /constants/{constantId}'])(
    '%s is written by an Admin only',
    (header) => {
      const b = block(eq, header);
      expect(b).toContain('allow read: if request.auth != null;');
      expect(b).toMatch(/allow write: if request\.auth != null &&\s+get\(.*\)\.data\.role == 'admin';/);
    }
  );
  it('documents: rename/delete need Admin or equipmentControl.deleteDocuments', () => {
    const d = block(eq, 'match /documents/{docId}');
    expect(d).toContain('allow read, create: if request.auth != null;');
    expect(d).toContain("(isAdminCaller() || callerHasPermission('equipmentControl.deleteDocuments'));");
  });
  it('storage: files are added by anyone signed in, replaced or deleted only by Admin / deleteDocuments', () => {
    const s = block(storageRules, 'match /equipmentControl/{equipmentId}/{allPaths=**}');
    expect(s).toContain('allow create: if request.auth != null;');
    expect(s).toContain("'equipmentControl.deleteDocuments' in");
    expect(s).not.toContain('allow read, write: if request.auth != null;');
  });
});

describe('fix 30 — staff documents and training records', () => {
  it.each(['match /staffDocuments/{docId}', 'match /trainingRecords/{recordId}'])('%s follows the Staff page', (header) => {
    const b = block(firestoreRules, header);
    expect(b).toContain("callerHasPermission('staffPerformance.view')");
    // Ruling 34: staffTraining.view reads training records but no documents.
    if (header.includes('trainingRecords')) expect(b).toContain("callerHasPermission('staffTraining.view')");
    else expect(b).not.toContain("callerHasPermission('staffTraining.view')");
    expect(b).toContain("(resource.data.staffUid == request.auth.uid && callerHasPermission('staffPerformance.viewOwn'))");
    expect(b).toContain('allow create, update, delete: if request.auth != null && canManageStaffRecords();');
    expect(b).toContain("return isAdminCaller() || callerHasPermission('staffTraining.manage');");
  });
  it('storage staff documents: owner or Staff permission to read, Admin / staffTraining.manage to write', () => {
    const s = block(storageRules, 'match /staff/{staffUid}/documents/{allPaths=**}');
    expect(s).toContain("(request.auth.uid == staffUid && callerHasPermission('staffPerformance.viewOwn')) ||");
    expect(s).not.toContain("callerHasPermission('staffTraining.view')");
    expect(s).toMatch(/allow write: if request\.auth != null && \(\s+callerRole\(\) == 'admin' \|\|\s+callerHasPermission\('staffTraining\.manage'\)\);/);
  });
});

describe('fix 45 — moving a job to / from the Recycle Bin needs jobs.delete', () => {
  it('the job update rule checks the deletion fields', () => {
    const jobs = block(firestoreRules, 'match /jobs/{jobId}');
    expect(jobs).toContain(".hasAny(['isDeleted', 'deletedAt', 'deletedBy']) ||\n          callerHasPermission('jobs.delete'));");
  });
});
