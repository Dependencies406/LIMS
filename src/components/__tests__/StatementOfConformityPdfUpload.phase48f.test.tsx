/** @vitest-environment jsdom */
/**
 * Phase 48F — replacing the SoC reference PDF never leaves the Job pointing at a deleted file.
 * Order: upload the new file → write the Job's reference → only then delete the old file.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { FileAttachment } from '../../types';

const mocks = vi.hoisted(() => ({
  calls: [] as string[],
  upload: vi.fn(),
  deleteAttachment: vi.fn(),
  updateDoc: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('../../services/firebase', () => ({
  db: {},
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  updateDoc: (...args: unknown[]) => mocks.updateDoc(...args),
  serverTimestamp: () => 'SERVER_TS',
  deleteField: () => 'DELETE_FIELD',
}));

vi.mock('../../services/fileUploadService', () => ({
  uploadStatementOfConformityReferencePdf: (...args: unknown[]) => mocks.upload(...args),
  deleteJobAttachment: (...args: unknown[]) => mocks.deleteAttachment(...args),
  formatFileSize: (n: number) => `${n} B`,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1' } }),
}));

vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({ success: mocks.success, error: mocks.error }),
}));

import { StatementOfConformityPdfUpload } from '../StatementOfConformityPdfUpload';

const OLD: FileAttachment = {
  id: 'jobs/j1/service-information/statement-of-conformity/1_old.pdf',
  name: 'old.pdf',
  size: 100,
  type: 'application/pdf',
  url: 'https://example.test/old.pdf',
  uploadedAt: '2026-10-01T00:00:00.000Z',
  uploadedBy: 'u1',
} as FileAttachment;

const NEW: FileAttachment = {
  ...OLD,
  id: 'jobs/j1/service-information/statement-of-conformity/2_new.pdf',
  name: 'new.pdf',
  url: 'https://example.test/new.pdf',
} as FileAttachment;

function pickFile(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['%PDF-1.4'], 'new.pdf', { type: 'application/pdf' });
  fireEvent.change(input, { target: { files: [file] } });
}

/** The reference the Job was last written with (the field value of the last updateDoc). */
const writtenReference = () =>
  mocks.updateDoc.mock.calls.at(-1)?.[1]?.['serviceInformation.statementOfConformityReferencePdf'];

beforeEach(() => {
  mocks.calls.length = 0;
  for (const fn of [mocks.upload, mocks.deleteAttachment, mocks.updateDoc, mocks.success, mocks.error]) fn.mockReset();
  mocks.upload.mockImplementation(async () => { mocks.calls.push('upload'); return NEW; });
  mocks.updateDoc.mockImplementation(async () => { mocks.calls.push('updateDoc'); });
  mocks.deleteAttachment.mockImplementation(async (id: string) => { mocks.calls.push(`delete:${id}`); });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('StatementOfConformityPdfUpload — Phase 48F replace order', () => {
  it('an upload that rejects → no delete, the Job is not updated, the error is shown', async () => {
    mocks.upload.mockRejectedValue(new Error('File size exceeds 15MB limit'));
    const onUpdated = vi.fn();
    const { container } = render(<StatementOfConformityPdfUpload jobId="j1" attachment={OLD} onUpdated={onUpdated} />);
    pickFile(container);

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('File size exceeds 15MB limit'));
    expect(mocks.deleteAttachment).not.toHaveBeenCalled();
    expect(mocks.updateDoc).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it('a success → upload, then the Job update, then delete of the old file', async () => {
    const onUpdated = vi.fn();
    const { container } = render(<StatementOfConformityPdfUpload jobId="j1" attachment={OLD} onUpdated={onUpdated} />);
    pickFile(container);

    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
    expect(mocks.calls).toEqual(['upload', 'updateDoc', `delete:${OLD.id}`]);
    expect(mocks.updateDoc.mock.calls[0][0]).toEqual({ path: 'jobs/j1' });
    expect(writtenReference()).toMatchObject({ id: NEW.id, name: 'new.pdf', url: NEW.url });
    expect(onUpdated).toHaveBeenCalledTimes(1);
  });

  it('a delete that rejects after a successful upload → the Job holds the new file and success is shown', async () => {
    mocks.deleteAttachment.mockImplementation(async (id: string) => {
      mocks.calls.push(`delete:${id}`);
      throw new Error('storage/unauthorized');
    });
    const onUpdated = vi.fn();
    const { container } = render(<StatementOfConformityPdfUpload jobId="j1" attachment={OLD} onUpdated={onUpdated} />);
    pickFile(container);

    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
    expect(mocks.calls).toEqual(['upload', 'updateDoc', `delete:${OLD.id}`]);
    expect(writtenReference()).toMatchObject({ id: NEW.id });
    expect(mocks.error).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalled();
    expect(onUpdated).toHaveBeenCalledTimes(1);
  });

  it('with no previous file → no delete call', async () => {
    const { container } = render(<StatementOfConformityPdfUpload jobId="j1" onUpdated={vi.fn()} />);
    pickFile(container);

    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
    expect(mocks.calls).toEqual(['upload', 'updateDoc']);
    expect(mocks.deleteAttachment).not.toHaveBeenCalled();
  });

  it('a Job update that rejects after a successful upload → the NEW file is deleted, the old one is not', async () => {
    mocks.updateDoc.mockImplementation(async () => {
      mocks.calls.push('updateDoc');
      throw new Error('Missing or insufficient permissions.');
    });
    const onUpdated = vi.fn();
    const { container } = render(<StatementOfConformityPdfUpload jobId="j1" attachment={OLD} onUpdated={onUpdated} />);
    pickFile(container);

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Missing or insufficient permissions.'));
    expect(mocks.calls).toEqual(['upload', 'updateDoc', `delete:${NEW.id}`]);
    expect(mocks.deleteAttachment).not.toHaveBeenCalledWith(OLD.id);
    expect(mocks.success).not.toHaveBeenCalled();
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it('a Job update that rejects and a cleanup delete that rejects → still the update error, old file untouched', async () => {
    mocks.updateDoc.mockRejectedValue(new Error('offline'));
    mocks.deleteAttachment.mockRejectedValue(new Error('also offline'));
    const { container } = render(<StatementOfConformityPdfUpload jobId="j1" attachment={OLD} onUpdated={vi.fn()} />);
    pickFile(container);

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('offline'));
    expect(mocks.deleteAttachment).toHaveBeenCalledTimes(1);
    expect(mocks.deleteAttachment).toHaveBeenCalledWith(NEW.id);
    expect(console.warn).toHaveBeenCalled();
  });
});
