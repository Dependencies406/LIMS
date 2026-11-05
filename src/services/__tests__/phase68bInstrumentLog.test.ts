import { describe, it, expect } from 'vitest';
import {
  ATTACHMENT_MAX_BYTES,
  LOG_KINDS,
  attachmentContentType,
  attachmentStoragePath,
  isAcceptedAttachment,
  kindLabel,
  logChanged,
  logFromDoc,
  mergeHistory,
  missingLogFields,
  revisionOf,
  type LogEntry,
  type LogInput,
} from '../customerInstrumentLog';
import type { CustomerEquipmentRow } from '../customerEquipmentHistory';

/** Phase 68B — manual work entries in the instrument History (pure helpers). */

function input(overrides: Partial<LogInput> = {}): LogInput {
  return {
    date: '2026-11-04',
    kind: 'pm',
    otherLabel: '',
    description: 'Yearly PM',
    performedBy: 'Somchai',
    referenceNo: 'SR-001',
    workStatus: 'done',
    ...overrides,
  };
}

function entry(overrides: Partial<LogEntry> = {}): LogEntry {
  return {
    id: 'log-1',
    instrumentId: 'inst-1',
    customerCode: 'C001',
    ...input(),
    attachments: [],
    revisions: [],
    createdAt: new Date('2026-11-01T08:00:00.000Z'),
    createdBy: 'uid-create',
    updatedAt: null,
    updatedBy: '',
    ...overrides,
  };
}

function row(calibrationDate: string, jobId: string): CustomerEquipmentRow {
  return {
    jobDocId: `doc-${jobId}`,
    jobId,
    customerCode: 'C001',
    customerName: 'Customer',
    jobCustomerContact: '',
    jobCustomerPhone: '',
    jobCustomerEmail: '',
    equipmentName: 'UTM - Force',
    certificateNumber: `CERT-${jobId}`,
    manufacturer: '',
    model: '',
    serialNumber: 'SN1',
    assetTag: '',
    machineLocation: '',
    calibrationDate,
    dueDate: '',
    daysUntilDue: null,
    status: 'no-date',
    isLatest: false,
  };
}

describe('Phase 68B instrument work entries', () => {
  it('1 missingLogFields names the required fields that are empty', () => {
    const empty = input({ date: '', kind: '', description: '  ' });
    expect(missingLogFields(empty)).toEqual(['Date', 'Type', 'Description']);
    expect(missingLogFields(input({ kind: 'other', otherLabel: ' ' }))).toEqual(['Other type name']);
    expect(missingLogFields(input({ kind: 'other', otherLabel: 'Relocation' }))).toEqual([]);
    expect(missingLogFields(input())).toEqual([]);
  });

  it('2 kindLabel uses the R13 labels and the typed name for Other', () => {
    expect(LOG_KINDS.map((k) => k.label)).toEqual(['Repair', 'PM', 'Installation', 'User Training', 'Retrofit', 'Other']);
    expect(kindLabel({ kind: 'pm', otherLabel: '' })).toBe('PM');
    expect(kindLabel({ kind: 'other', otherLabel: ' Relocation ' })).toBe('Relocation');
    expect(kindLabel({ kind: 'other', otherLabel: '' })).toBe('Other');
  });

  it('3 isAcceptedAttachment takes PDF, photos, Word and Excel up to 20 MB, by type or extension', () => {
    expect(isAcceptedAttachment({ name: 'report.pdf', type: 'application/pdf', size: 1000 })).toBe(true);
    expect(isAcceptedAttachment({ name: 'quote.xlsx', type: '', size: 1000 })).toBe(true);
    expect(isAcceptedAttachment({ name: 'photo', type: 'image/png', size: 1000 })).toBe(true);
    expect(isAcceptedAttachment({ name: 'setup.exe', type: 'application/x-msdownload', size: 1000 })).toBe(false);
    expect(isAcceptedAttachment({ name: 'files.zip', type: 'application/zip', size: 1000 })).toBe(false);
    expect(isAcceptedAttachment({ name: 'big.pdf', type: 'application/pdf', size: 21 * 1024 * 1024 })).toBe(false);
    expect(isAcceptedAttachment({ name: 'max.pdf', type: 'application/pdf', size: ATTACHMENT_MAX_BYTES })).toBe(true);
  });

  it('3c photos are JPG, PNG or HEIC only (no SVG, GIF, ...)', () => {
    expect(isAcceptedAttachment({ name: 'a.jpg', type: 'image/jpeg', size: 1000 })).toBe(true);
    expect(isAcceptedAttachment({ name: 'IMG_0001.HEIC', type: '', size: 1000 })).toBe(true);
    expect(attachmentContentType({ name: 'IMG_0001.HEIC', type: '' })).toBe('image/heic');
    expect(attachmentContentType({ name: 'scan.png', type: '' })).toBe('image/png');
    expect(isAcceptedAttachment({ name: 'logo.svg', type: 'image/svg+xml', size: 1000 })).toBe(false);
    expect(isAcceptedAttachment({ name: 'anim.gif', type: 'image/gif', size: 1000 })).toBe(false);
    expect(isAcceptedAttachment({ name: 'pic.webp', type: 'image/webp', size: 1000 })).toBe(false);
  });

  it('3b attachmentContentType gives the type Storage checks, also when the browser sends none', () => {
    expect(attachmentContentType({ name: 'quote.xlsx', type: '' })).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    expect(attachmentContentType({ name: 'old.DOC', type: 'application/octet-stream' })).toBe('application/msword');
    expect(attachmentContentType({ name: 'photo', type: 'image/png' })).toBe('image/png');
    expect(attachmentContentType({ name: 'files.zip', type: 'application/zip' })).toBe('');
  });

  it('4 attachmentStoragePath replaces unsafe characters under customerInstrumentLogs/<id>/', () => {
    expect(attachmentStoragePath('log-1', 'Service report #3 (final).pdf', 1700000000000)).toBe(
      'customerInstrumentLogs/log-1/1700000000000_Service_report__3__final_.pdf'
    );
    expect(attachmentStoragePath('log-1', 'ok-name_1.v2.PDF', 5)).toBe('customerInstrumentLogs/log-1/5_ok-name_1.v2.PDF');
  });

  it('5 logChanged ignores spaces and sees a real change', () => {
    expect(logChanged(input(), input({ description: '  Yearly PM  ', referenceNo: 'SR-001 ' }))).toBe(false);
    expect(logChanged(input(), input({ description: 'Yearly PM, belts replaced' }))).toBe(true);
    expect(logChanged(input(), input({ workStatus: 'pending' }))).toBe(true);
  });

  it('6 revisionOf copies the 7 fields with who saved them and when', () => {
    const first = entry();
    expect(revisionOf(first)).toEqual({
      ...input(),
      savedAt: '2026-11-01T08:00:00.000Z',
      savedBy: 'uid-create',
    });
    const edited = entry({ updatedAt: new Date('2026-11-03T09:30:00.000Z'), updatedBy: 'uid-edit' });
    expect(revisionOf(edited)).toMatchObject({ savedAt: '2026-11-03T09:30:00.000Z', savedBy: 'uid-edit' });
  });

  it('7 mergeHistory: newest first, undated last, calibration before manual entry on the same date', () => {
    const rows = [row('2026-10-01', 'J2'), row('2026-05-01', 'J1'), row('', 'J0')];
    const logs = [
      entry({ id: 'a', date: '2026-10-01' }),
      entry({ id: 'b', date: '2026-11-04' }),
      entry({ id: 'c', date: '2026-01-15' }),
    ];
    const merged = mergeHistory(rows, logs).map((h) => (h.source === 'calibration' ? h.row.jobId : h.entry.id));
    expect(merged).toEqual(['b', 'J2', 'a', 'J1', 'c', 'J0']);
  });

  it('8 logFromDoc tolerates missing fields; an unknown kind is kept but labelled Other', () => {
    const log = logFromDoc('x', { instrumentId: 'inst-1', kind: 'calibration-check' });
    expect(log.attachments).toEqual([]);
    expect(log.revisions).toEqual([]);
    expect(log.description).toBe('');
    expect(log.createdAt).toBeNull();
    expect(log.kind).toBe('calibration-check');
    expect(kindLabel(log)).toBe('Other');
  });
});
