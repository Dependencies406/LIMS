/** @vitest-environment jsdom */
/**
 * phase50eSignOffModalPosition.test.tsx
 *
 * Phase 50E Task 2 — RecordSignOffModal's new `signerPosition`: shown
 * read-only under the name (like the name itself, it is the signed-in
 * account's own, not a field anyone can type into here) and frozen onto the
 * confirmed signature.
 *
 * The prop is OPTIONAL: the record page never opens the modal without a
 * Position (a blank one disables Review and Approve there), so a caller
 * without one must still work and must not write an empty signerPosition.
 *
 * SignatureCanvas is mocked as in RecordSignOffModal.test.tsx — it needs a
 * real canvas 2D context jsdom does not implement.
 */

import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';

vi.mock('../../../../components/SignatureCanvas', () => ({
  SignatureCanvas: ({ onChange, signerName }: any) => (
    <button
      type="button"
      onClick={() => onChange({ signatureData: 'data:image/png;base64,x', signerName, signedDate: new Date(2026, 9, 16) })}
    >
      Simulate draw
    </button>
  ),
}));

import { RecordSignOffModal } from '../RecordSignOffModal';

afterEach(cleanup);

function confirmWith(props: { signerPosition?: string }) {
  const onConfirm = vi.fn();
  render(
    <RecordSignOffModal
      title="Review Record"
      signerName="Rita Reviewer"
      onCancel={vi.fn()}
      onConfirm={onConfirm}
      {...props}
    />,
  );
  fireEvent.click(screen.getByText('Simulate draw'));
  fireEvent.click(screen.getByText(/Confirm/));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  return onConfirm.mock.calls[0][0];
}

describe('RecordSignOffModal — the signer position', () => {
  it('shows the position under the name, as read-only text', () => {
    render(
      <RecordSignOffModal
        title="Review Record"
        signerName="Rita Reviewer"
        signerPosition="Senior Metrologist"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByTestId('signer-position').textContent).toBe('Senior Metrologist');
    // Still no editable field for either the name or the position.
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });

  it('freezes the position onto the confirmed signature, trimmed', () => {
    expect(confirmWith({ signerPosition: '  Senior Metrologist  ' })).toMatchObject({
      signerName: 'Rita Reviewer',
      signerPosition: 'Senior Metrologist',
    });
  });

  it('without the prop: nothing is shown and no signerPosition is written', () => {
    render(
      <RecordSignOffModal title="Review Record" signerName="Rita Reviewer" onCancel={vi.fn()} onConfirm={vi.fn()} />,
    );
    expect(screen.queryByTestId('signer-position')).toBeNull();
    cleanup();

    const signature = confirmWith({});
    expect(signature.signerName).toBe('Rita Reviewer');
    expect('signerPosition' in signature).toBe(false);
  });

  it('a blank position writes no signerPosition key either (never an empty string)', () => {
    const signature = confirmWith({ signerPosition: '   ' });
    expect('signerPosition' in signature).toBe(false);
  });
});
