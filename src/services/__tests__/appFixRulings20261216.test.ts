/**
 * The owner's rulings on the 12 open items of the 2026-12-16 app-fix run (docs/APP_FIXES_2026-12-16_STATUS.md,
 * "Owner rulings on the 12 open items" and "Rulings run"): the pure helpers, and the TEXT of the changed
 * rules blocks. Like the other rules tests in this project, the rules part proves only what the files say
 * (no Firestore emulator); the owner's checks after the rules deploy prove the behaviour.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  chosenContextValues,
  contextDifferences,
  unchosenDifferences,
} from '../commitContextDiff';
import { canOpenStaffPage, seesWholeStaffList, staffTabAccess, type StaffPermissions } from '../staffAccess';
import { RETIRED_OPTION_SUFFIX, withoutRetiredOptions, type StandardOption } from '../referenceStandardOptions';
import { buildInstrumentList, type CustomerInstrument } from '../customerInstrumentList';
import type { CustomerEquipmentRow } from '../customerEquipmentHistory';
import type { Job } from '../../types';

const read = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../../${name}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const firestoreRules = read('firestore.rules');
const storageRules = read('storage.rules');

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

// -- 8 ------------------------------------------------------------------------------------

describe('ruling 8 — Draft vs Job customer / item data at Commit', () => {
  const snapshot = {
    job: { customerName: 'Acme Co', customerAddress: '1 Road', customerContact: 'A', customerEmail: '', customerPhone: '' },
    item: { name: 'UTM', manufacturer: 'Zwick', model: 'Z100', machineLocation: 'Lab 1' },
  } as never;
  const job = { customerName: 'Acme Co.', customerAddress: '1 Road ', customerContact: 'A', customerEmail: '', customerPhone: '02' } as unknown as Job;
  const item = { name: 'UTM', manufacturer: 'Zwick', model: 'Z250', machineLocation: 'Lab 1' } as never;

  it('lists only the fields that differ (spaces at the ends ignored), with both values', () => {
    const d = contextDifferences(snapshot, job, item);
    expect(d.map((x) => x.id)).toEqual(['job.customerName', 'job.customerPhone', 'item.model']);
    expect(d[2]).toMatchObject({ draftValue: 'Z100', jobValue: 'Z250', label: 'Model' });
  });
  it('a difference without a choice is unchosen; chosen values go to their group', () => {
    const d = contextDifferences(snapshot, job, item);
    expect(unchosenDifferences(d, { 'job.customerName': 'job' }).map((x) => x.id)).toEqual(['job.customerPhone', 'item.model']);
    expect(chosenContextValues(d, { 'job.customerName': 'job', 'job.customerPhone': 'draft', 'item.model': 'job' })).toEqual({
      job: { customerName: 'Acme Co.', customerPhone: '' },
      item: { model: 'Z250' },
    });
  });
});

// -- 34 -----------------------------------------------------------------------------------

describe('ruling 34 — three levels of Staff access', () => {
  const none: StaffPermissions = { isAdmin: false, viewAll: false, viewOwn: false, viewTraining: false, manageTraining: false };
  it('viewOwn: only oneself, all three tabs of one\'s own record', () => {
    const p = { ...none, viewOwn: true };
    expect(canOpenStaffPage(p)).toBe(true);
    expect(seesWholeStaffList(p)).toBe(false);
    expect(staffTabAccess(p, 'me', 'me')).toEqual({ training: true, documents: true, performance: true });
    expect(staffTabAccess(p, 'other', 'me')).toEqual({ training: false, documents: false, performance: false });
  });
  it('staffTraining.view: everyone\'s training, no documents', () => {
    const p = { ...none, viewTraining: true };
    expect(seesWholeStaffList(p)).toBe(true);
    expect(staffTabAccess(p, 'other', 'me')).toEqual({ training: true, documents: false, performance: false });
    expect(staffTabAccess(p, 'me', 'me')).toEqual({ training: true, documents: false, performance: false });
  });
  it('staffPerformance.view (and Admin, staffTraining.manage): everything', () => {
    for (const p of [{ ...none, viewAll: true }, { ...none, isAdmin: true }, { ...none, manageTraining: true }]) {
      expect(staffTabAccess(p, 'other', 'me')).toEqual({ training: true, documents: true, performance: true });
    }
  });
  it('no Staff permission: the page does not open', () => {
    expect(canOpenStaffPage(none)).toBe(false);
  });
  it('rules: documents need view / manage or own + viewOwn; training also staffTraining.view', () => {
    const docs = block(firestoreRules, 'match /staffDocuments/{docId}');
    const training = block(firestoreRules, 'match /trainingRecords/{recordId}');
    expect(docs).not.toContain("callerHasPermission('staffTraining.view')");
    expect(training).toContain("callerHasPermission('staffTraining.view')");
    for (const b of [docs, training]) {
      expect(b).toContain("(resource.data.staffUid == request.auth.uid && callerHasPermission('staffPerformance.viewOwn'))");
    }
    const s = block(storageRules, 'match /staff/{staffUid}/documents/{allPaths=**}');
    expect(s).toContain("(request.auth.uid == staffUid && callerHasPermission('staffPerformance.viewOwn')) ||");
  });
});

// -- 26 -----------------------------------------------------------------------------------

describe('ruling 26 — a Retired standard cannot be picked', () => {
  const option = (key: string, status: string): StandardOption =>
    ({ key, label: key, equipment: { status } as never, equation: {} as never, constants: {} }) as StandardOption;
  it('drops Retired options, keeping one a row already holds, marked', () => {
    const out = withoutRetiredOptions([option('a', 'active'), option('b', 'retired'), option('c', 'retired'), option('d', 'overdue')], new Set(['c']));
    expect(out.map((o) => o.label)).toEqual(['a', `c${RETIRED_OPTION_SUFFIX}`, 'd']);
  });
  it('rules: statusChanges (Return to service / Undo retirement) are created by an Admin with a reason, never changed', () => {
    const b = block(firestoreRules, 'match /statusChanges/{changeId}');
    expect(b).toContain("request.resource.data.action in ['return_to_service', 'undo_retirement']");
    expect(b).toContain('request.resource.data.reason.size() > 0');
    expect(b).toContain('allow update, delete: if false;');
  });
});

// -- 21 -----------------------------------------------------------------------------------

describe('ruling 21 — a dated calibration event needs a result (rules)', () => {
  it('hasResultIfDated on create / update', () => {
    const b = block(firestoreRules, 'match /calibrationEvents/{eventId}');
    expect(b).toContain("d.get('result', '') in ['pass', 'fail']");
    expect(b).toContain('hasResultIfDated(request.resource.data);');
  });
});

// -- 42 -----------------------------------------------------------------------------------

describe('ruling 42 — Template Verification: NOT all agree is not approved; Return to draft', () => {
  const tv = block(firestoreRules, 'match /templateVerifications/{verificationId}');
  it('approval needs an all-agree conclusion', () => {
    expect(tv).toContain(`request.resource.data.conclusionJson.matches('.*"allAgree":true.')`);
  });
  it('prepared -> draft with a reason, the signature removed, one entry added', () => {
    expect(tv).toContain('function isReturnToDraft()');
    expect(tv).toContain('request.resource.data.preparedSignature == null');
    expect(tv).toContain('after[0:before.size()] == before');
    expect(tv).toContain('isReturnToDraft() ||');
  });
});

// -- 13 -----------------------------------------------------------------------------------

describe('ruling 13 — customer instrument Serial No. change and delete', () => {
  const row = (jobId: string, serial: string, date: string): CustomerEquipmentRow =>
    ({ jobDocId: jobId, jobId, customerCode: 'CM-1', serialNumber: serial, calibrationDate: date, isLatest: true, status: 'valid', dueDate: '', equipmentName: 'Force' }) as unknown as CustomerEquipmentRow;
  const instrument = {
    id: 'i1', customerCode: 'CM-1', serialNumber: 'NEW-1', serialKey: 'NEW-1', previousSerialKeys: ['OLD-1'],
    name: 'UTM', dossierNo: 'D1', dossierKey: 'D1', assetTag: '', manufacturer: 'Z', model: 'M', type: '', location: 'L',
    softwareName: '', softwareVersion: '',
  } as unknown as CustomerInstrument;
  it('job rows under the old serial stay in the instrument\'s history', () => {
    const { items } = buildInstrumentList('CM-1', [row('J1', 'old-1', '2026-01-01'), row('J2', 'NEW-1', '2026-06-01')], [instrument]);
    expect(items).toHaveLength(1);
    expect(items[0].serialKey).toBe('NEW-1');
    expect(items[0].historyRows.map((r) => r.jobId)).toEqual(['J2', 'J1']);
  });
  it('rules: only an Admin changes the serial (logged) or deletes', () => {
    const b = block(firestoreRules, 'match /customerInstruments/{instrumentId}');
    expect(b).toContain('function isSerialChange()');
    expect(b).toContain('after[before.size()].oldSerialKey == resource.data.serialKey');
    expect(b).toContain('allow delete: if request.auth != null && isAdminCaller();');
  });
});

// -- 11 -----------------------------------------------------------------------------------

describe('ruling 11 — customers go to the Recycle Bin (rules)', () => {
  it('a bin move needs customers.delete and changes only the bin fields', () => {
    const b = block(firestoreRules, 'match /customers/{customerId}');
    expect(b).toContain("callerHasPermission('customers.delete') &&");
    expect(b).toContain(".hasOnly(binKeys().concat(['updatedAt']))");
  });
});
