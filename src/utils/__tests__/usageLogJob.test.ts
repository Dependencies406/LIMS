import { describe, it, expect } from 'vitest';
import { selectableJobs, linkedJobFields, linkedJobLines } from '../usageLogJob';

const job = (id: string, status: string, isDeleted?: boolean) => ({ id, status, isDeleted });

describe('selectableJobs', () => {
  it('drops Void, Superseded and deleted jobs', () => {
    const result = selectableJobs([
      job('void', 'Void'),
      job('superseded', 'Superseded'),
      job('deleted', 'In Progress', true),
      job('ok', 'In Progress'),
    ]);
    expect(result.map((j) => j.id)).toEqual(['ok']);
  });

  it('keeps Completed jobs and every other active status', () => {
    const statuses = ['Pending', 'Proceeding', 'In Progress', 'Completed', 'Halt'];
    const result = selectableJobs(statuses.map((s) => job(s, s)));
    expect(result.map((j) => j.status)).toEqual(statuses);
  });

  it('drops a deleted job even when its status is otherwise selectable (Completed)', () => {
    expect(selectableJobs([job('a', 'Completed', true)])).toEqual([]);
  });

  it('keeps the original order', () => {
    const result = selectableJobs([job('c', 'Pending'), job('x', 'Void'), job('a', 'Completed'), job('b', 'Halt')]);
    expect(result.map((j) => j.id)).toEqual(['c', 'a', 'b']);
  });

  it('returns the same objects, not copies', () => {
    const j = job('a', 'Pending');
    expect(selectableJobs([j])[0]).toBe(j);
  });

  it('handles an empty list', () => {
    expect(selectableJobs([])).toEqual([]);
  });
});

describe('linkedJobFields', () => {
  it('maps the job to the four usage-log fields', () => {
    expect(
      linkedJobFields({ id: 'doc123', jobId: 'J-2026-0042', title: 'Load cell calibration', customerName: 'Acme Labs' })
    ).toEqual({
      linkedJobId: 'doc123',
      linkedJobRef: 'J-2026-0042',
      linkedJobTitle: 'Load cell calibration',
      linkedCustomerName: 'Acme Labs',
    });
  });

  it("uses '' for a missing customer name, never undefined (Firestore rejects undefined)", () => {
    const fields = linkedJobFields({ id: 'doc123', jobId: 'J-1', title: 'T' });
    expect(fields.linkedCustomerName).toBe('');
    expect(Object.values(fields).every((v) => v !== undefined)).toBe(true);
  });

  it('ignores extra properties such as status', () => {
    const fields = linkedJobFields({ id: 'd', jobId: 'J-1', title: 'T', customerName: 'C', status: 'Completed' } as any);
    expect(Object.keys(fields).sort()).toEqual(['linkedCustomerName', 'linkedJobId', 'linkedJobRef', 'linkedJobTitle']);
  });
});

describe('linkedJobLines', () => {
  it('returns [number, title, customer]', () => {
    expect(
      linkedJobLines({ linkedJobId: 'doc123', linkedJobRef: 'J-1', linkedJobTitle: 'Title', linkedCustomerName: 'Cust' })
    ).toEqual(['J-1', 'Title', 'Cust']);
  });

  it('falls back to linkedJobId when there is no job number', () => {
    expect(linkedJobLines({ linkedJobId: 'doc123', linkedJobTitle: 'Title' })).toEqual(['doc123', 'Title']);
  });

  it('drops empty parts', () => {
    expect(linkedJobLines({ linkedJobRef: 'J-1', linkedJobTitle: '', linkedCustomerName: '  ' })).toEqual(['J-1']);
    expect(linkedJobLines({ linkedJobRef: 'J-1', linkedCustomerName: 'Cust' })).toEqual(['J-1', 'Cust']);
  });

  it('returns [] for a log with no job (older logs)', () => {
    expect(linkedJobLines({})).toEqual([]);
    expect(linkedJobLines({ linkedJobId: '', linkedJobRef: '' })).toEqual([]);
  });

  it('returns [] when only a title/customer is present without a job number or id', () => {
    expect(linkedJobLines({ linkedJobTitle: 'Orphan', linkedCustomerName: 'Cust' })).toEqual([]);
  });

  it('round-trips with linkedJobFields', () => {
    const fields = linkedJobFields({ id: 'd', jobId: 'J-9', title: 'Job nine', customerName: 'Acme' });
    expect(linkedJobLines(fields)).toEqual(['J-9', 'Job nine', 'Acme']);
  });
});
