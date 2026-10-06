/** @vitest-environment jsdom */
/**
 * Phase 46G — one shared toast list.
 *
 * Every useToast() call reads and writes the same list, so a toast raised in
 * any component is visible to the one <ToastContainer> in App.tsx. Before this
 * phase each call kept its own list and only App's list was ever drawn.
 */

import React, { useState } from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, renderHook } from '@testing-library/react';
import { useToast } from '../useToast';

const ToastList: React.FC<{ name: string }> = ({ name }) => {
  const { toasts, removeToast } = useToast();
  return (
    <ul data-testid={name}>
      {toasts.map((t) => (
        <li key={t.id}>
          {t.message}
          <button onClick={() => removeToast(t.id)}>{`close ${t.message} in ${name}`}</button>
        </li>
      ))}
    </ul>
  );
};

const Raiser: React.FC<{ message: string; duration?: number; onRaised?: () => void }> = ({
  message,
  duration,
  onRaised,
}) => {
  const { success } = useToast();
  return (
    <button
      onClick={() => {
        success(message, duration);
        onRaised?.();
      }}
    >
      {`raise ${message}`}
    </button>
  );
};

afterEach(() => {
  cleanup();
  // The list is module-level: empty it so tests stay independent.
  const { result, unmount } = renderHook(() => useToast());
  act(() => {
    result.current.toasts.forEach((t) => result.current.removeToast(t.id));
  });
  unmount();
  vi.useRealTimers();
});

describe('useToast — shared list', () => {
  it('a toast raised in one component appears in another component\'s list', () => {
    render(
      <>
        <Raiser message="Saved" />
        <ToastList name="a" />
        <ToastList name="b" />
      </>
    );

    fireEvent.click(screen.getByText('raise Saved'));

    expect(screen.getByTestId('a').textContent).toContain('Saved');
    expect(screen.getByTestId('b').textContent).toContain('Saved');
  });

  it('keeps the return shape and the toast-N ids', () => {
    const { result } = renderHook(() => useToast());
    expect(Object.keys(result.current).sort()).toEqual(
      ['error', 'info', 'removeToast', 'showToast', 'success', 'toasts', 'warning']
    );

    let id = '';
    act(() => {
      id = result.current.error('Failed');
    });
    expect(id).toMatch(/^toast-\d+$/);
    expect(result.current.toasts).toEqual([{ id, message: 'Failed', type: 'error', duration: 3000 }]);
  });

  it('auto-dismisses after its duration (default 3000 ms)', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.info('Short', 1000);
      result.current.warning('Default');
    });
    expect(result.current.toasts.map((t) => t.message)).toEqual(['Short', 'Default']);

    act(() => vi.advanceTimersByTime(999));
    expect(result.current.toasts.map((t) => t.message)).toEqual(['Short', 'Default']);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.toasts.map((t) => t.message)).toEqual(['Default']);

    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.toasts).toEqual([]);
  });

  it('a duration of 0 stays until removed', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Sticky', 'info', 0);
    });
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current.toasts.map((t) => t.message)).toEqual(['Sticky']);
  });

  it('removeToast removes it for every component', () => {
    render(
      <>
        <Raiser message="Saved" duration={0} />
        <ToastList name="a" />
        <ToastList name="b" />
      </>
    );

    fireEvent.click(screen.getByText('raise Saved'));
    expect(screen.getByTestId('b').textContent).toContain('Saved');

    fireEvent.click(screen.getByText('close Saved in a'));

    expect(screen.getByTestId('a').textContent).not.toContain('Saved');
    expect(screen.getByTestId('b').textContent).not.toContain('Saved');
  });

  it('a toast raised just before the raising component unmounts still shows', () => {
    const ClosingModal: React.FC = () => {
      const [open, setOpen] = useState(true);
      return open ? <Raiser message="Request converted" onRaised={() => setOpen(false)} /> : null;
    };

    render(
      <>
        <ClosingModal />
        <ToastList name="container" />
      </>
    );

    fireEvent.click(screen.getByText('raise Request converted'));

    expect(screen.queryByText('raise Request converted')).toBeNull();
    expect(screen.getByTestId('container').textContent).toContain('Request converted');
  });
});
