import { describe, it, expect } from 'vitest';
import {
  applySerialFixes,
  checkSerial,
  planSerialBracketFix,
  type SerialJobLike,
} from '../serialBracketFix';

/** Owner request 2026-11-04: remove "(...)" after a job item's Serial No. */

describe('checkSerial', () => {
  it('removes a bracket group at the end, with or without a space', () => {
    expect(checkSerial('12345 (Force)')).toEqual({ kind: 'fix', after: '12345' });
    expect(checkSerial('12345(Force)')).toEqual({ kind: 'fix', after: '12345' });
    expect(checkSerial('  12345 (Force)  ')).toEqual({ kind: 'fix', after: '12345' });
  });

  it('removes several bracket groups at the end', () => {
    expect(checkSerial('12345 (A) (B)')).toEqual({ kind: 'fix', after: '12345' });
  });

  it('leaves a serial without brackets alone', () => {
    expect(checkSerial('12345')).toEqual({ kind: 'ok' });
    expect(checkSerial('')).toEqual({ kind: 'ok' });
  });

  it('does not guess when the brackets are not a clean group at the end', () => {
    expect(checkSerial('123(4)56').kind).toBe('manual');
    expect(checkSerial('12345 (Force').kind).toBe('manual');
    expect(checkSerial('12345) x').kind).toBe('manual');
    expect(checkSerial('12345 (A(B))').kind).toBe('manual');
  });

  it('never empties a serial', () => {
    expect(checkSerial('(Force)').kind).toBe('manual');
    expect(checkSerial(' ( ) ').kind).toBe('manual');
  });
});

function jobs(): SerialJobLike[] {
  return [
    {
      id: 'job-a',
      jobId: 'J-001',
      equipment: [
        { id: 'i1', name: 'Force', serialNumber: 'UTM-1 (Force)', model: 'M1' },
        { id: 'i2', name: 'Crosshead', serialNumber: 'UTM-1' },
        { id: 'i3', name: 'Odd', serialNumber: '12(3)4' },
      ],
    },
    { id: 'job-b', jobId: 'J-002', equipment: [{ name: 'No serial' }, { name: 'Num', serialNumber: 123 }] },
    { id: 'job-c', equipment: [{ id: 'i9', name: 'Speed', serialNumber: 'SN9 (Speed)' }] },
  ];
}

describe('planSerialBracketFix', () => {
  it('lists the fixes and the serials a person must look at', () => {
    const plan = planSerialBracketFix(jobs());
    expect(plan.totalJobs).toBe(3);
    expect(plan.totalItems).toBe(6);
    expect(plan.fixes).toEqual([
      { jobDocId: 'job-a', jobId: 'J-001', index: 0, itemId: 'i1', itemName: 'Force', before: 'UTM-1 (Force)', after: 'UTM-1' },
      { jobDocId: 'job-c', jobId: '', index: 0, itemId: 'i9', itemName: 'Speed', before: 'SN9 (Speed)', after: 'SN9' },
    ]);
    expect(plan.manual.map((m) => [m.jobDocId, m.index, m.before])).toEqual([['job-a', 2, '12(3)4']]);
  });

  it('does not change its input', () => {
    const input = jobs();
    const copy = JSON.parse(JSON.stringify(input));
    planSerialBracketFix(input);
    expect(input).toEqual(copy);
  });
});

describe('applySerialFixes', () => {
  it('changes only serialNumber of the planned items', () => {
    const job = jobs()[0];
    const plan = planSerialBracketFix([job]);
    const next = applySerialFixes(job.equipment, plan.fixes);
    expect(next[0]).toEqual({ id: 'i1', name: 'Force', serialNumber: 'UTM-1', model: 'M1' });
    expect(next[1]).toBe(job.equipment[1]);
    expect(next[2]).toBe(job.equipment[2]);
    expect(job.equipment[0].serialNumber).toBe('UTM-1 (Force)');
  });

  it('refuses when the item changed since the list was made', () => {
    const job = jobs()[0];
    const plan = planSerialBracketFix([job]);
    const changed = job.equipment.map((e, i) => (i === 0 ? { ...e, serialNumber: 'UTM-2 (Force)' } : e));
    expect(() => applySerialFixes(changed, plan.fixes)).toThrow(/changed/);
  });
});
