/** @vitest-environment jsdom */
/**
 * Phase 77 Task 1 (gate) — the leave guard under a REAL BrowserRouter in jsdom:
 * beforeunload, browser Back, guarded menu/Sign out actions, and no stray
 * history entry after a clean exit or a save.
 */

import React, { useState } from 'react';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import { LeaveGuardProvider, useGuardedAction, useLeaveGuard } from '../LeaveGuard';

const GUARD_KEY = '__leaveGuard';

const FormPage: React.FC = () => {
  const [text, setText] = useState('');
  const navigate = useNavigate();
  const requestLeave = useLeaveGuard(text !== '');
  return (
    <div>
      <h1>Form page</h1>
      <input aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" onClick={() => requestLeave(() => navigate('/prev'))}>
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          // as the work note page does after a save: not dirty any more, then leave at once
          setText('');
          requestLeave(() => navigate('/other'), { withoutAsking: true });
        }}
      >
        Save
      </button>
    </div>
  );
};

const Menu: React.FC<{ onSignOut: () => void }> = ({ onSignOut }) => {
  const guard = useGuardedAction();
  const navigate = useNavigate();
  return (
    <nav>
      <Link to="/other" onClick={(e) => guard(() => navigate('/other'), e)}>
        Menu link
      </Link>
      <button type="button" onClick={() => guard(onSignOut)}>
        Sign out
      </button>
    </nav>
  );
};

function renderApp(onSignOut: () => void = () => {}) {
  return render(
    <BrowserRouter>
      <LeaveGuardProvider>
        <Menu onSignOut={onSignOut} />
        <Routes>
          <Route
            path="/prev"
            element={
              <div>
                <h1>Prev page</h1>
                <Link to="/form">Open form</Link>
              </div>
            }
          />
          <Route path="/form" element={<FormPage />} />
          <Route path="/other" element={<h1>Other page</h1>} />
        </Routes>
      </LeaveGuardProvider>
    </BrowserRouter>
  );
}

/** Start on /prev, open /form through the app (a normal push). */
async function openForm(onSignOut?: () => void) {
  window.history.replaceState(null, '', '/prev');
  renderApp(onSignOut);
  fireEvent.click(screen.getByText('Open form'));
  await screen.findByText('Form page');
}

function type(value: string) {
  fireEvent.change(screen.getByLabelText('Note'), { target: { value } });
}

function beforeUnloadPrevented(): boolean {
  const ev = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(ev);
  return ev.defaultPrevented;
}

async function back() {
  await act(async () => {
    window.history.back();
  });
}

const onGuardEntry = () => Boolean((window.history.state as Record<string, unknown> | null)?.[GUARD_KEY]);

beforeEach(() => {
  window.history.replaceState(null, '', '/prev');
});

afterEach(async () => {
  cleanup();
  // let any queued jsdom history traversal finish before the next test
  await new Promise((r) => setTimeout(r, 20));
});

describe('Phase 77 leave guard (BrowserRouter)', () => {
  it('(a) not dirty: no beforeunload, Back and links navigate, no dialog', async () => {
    await openForm();
    expect(beforeUnloadPrevented()).toBe(false);
    expect(onGuardEntry()).toBe(false);

    await back();
    await screen.findByText('Prev page');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByText('Open form'));
    await screen.findByText('Form page');
    fireEvent.click(screen.getByText('Menu link'));
    await screen.findByText('Other page');
    expect(screen.queryByRole('dialog')).toBeNull();

    // Cancel when clean leaves at once
    await back();
    await screen.findByText('Form page');
    fireEvent.click(screen.getByText('Cancel'));
    await screen.findByText('Prev page');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('(b) dirty: beforeunload listener is present', async () => {
    await openForm();
    type('abc');
    expect(beforeUnloadPrevented()).toBe(true);
    type('');
    expect(beforeUnloadPrevented()).toBe(false);
  });

  it('(c) dirty: browser Back shows the dialog; Stay keeps the page; Leave goes back', async () => {
    await openForm();
    type('abc');
    await waitFor(() => expect(onGuardEntry()).toBe(true));

    await back();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText('Leave without saving?')).toBeTruthy();
    expect(screen.getByText("You've written in this work note. If you leave now, it won't be saved.")).toBeTruthy();
    expect(document.activeElement?.textContent).toBe('Stay');
    expect(window.location.pathname).toBe('/form');
    expect((screen.getByLabelText('Note') as HTMLInputElement).value).toBe('abc');

    fireEvent.click(screen.getByText('Stay'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(window.location.pathname).toBe('/form');
    expect(screen.getByText('Form page')).toBeTruthy();
    expect((screen.getByLabelText('Note') as HTMLInputElement).value).toBe('abc');
    expect(onGuardEntry()).toBe(true);

    // Back again still asks (the guard entry was put back)
    await back();
    await screen.findByRole('dialog');
    expect(window.location.pathname).toBe('/form');
    fireEvent.click(screen.getByText('Leave'));
    await screen.findByText('Prev page');
    expect(window.location.pathname).toBe('/prev');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('(d) dirty: a guarded menu link / Sign out / Cancel asks first; Stay does nothing; Leave runs it', async () => {
    const onSignOut = vi.fn();
    await openForm(onSignOut);
    type('abc');
    await waitFor(() => expect(onGuardEntry()).toBe(true));

    fireEvent.click(screen.getByText('Menu link'));
    await screen.findByRole('dialog');
    expect(window.location.pathname).toBe('/form');
    fireEvent.click(screen.getByText('Stay'));
    expect(window.location.pathname).toBe('/form');
    expect((screen.getByLabelText('Note') as HTMLInputElement).value).toBe('abc');

    fireEvent.click(screen.getByText('Sign out'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByText('Stay'));
    expect(onSignOut).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Cancel'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByText('Stay'));
    expect(window.location.pathname).toBe('/form');

    fireEvent.click(screen.getByText('Sign out'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByText('Leave'));
    await waitFor(() => expect(onSignOut).toHaveBeenCalledTimes(1));
  });

  it('(d) Leave on a menu link navigates and leaves no stray history entry', async () => {
    await openForm();
    type('abc');
    await waitFor(() => expect(onGuardEntry()).toBe(true));

    fireEvent.click(screen.getByText('Menu link'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByText('Leave'));
    await screen.findByText('Other page');

    // history is now prev, form, other — one Back reaches the form, two reach prev
    await back();
    await screen.findByText('Form page');
    expect(onGuardEntry()).toBe(false);
    await back();
    await screen.findByText('Prev page');
  });

  it('(e) after dirty goes back to false the guard entry is gone and Back is normal', async () => {
    await openForm();
    type('abc');
    await waitFor(() => expect(onGuardEntry()).toBe(true));
    type('');
    await waitFor(() => expect(onGuardEntry()).toBe(false));
    expect(window.location.pathname).toBe('/form');
    expect(screen.getByText('Form page')).toBeTruthy();

    await back();
    await screen.findByText('Prev page');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('(e) a save (leave without asking) while dirty leaves no stray entry', async () => {
    await openForm();
    type('abc');
    await waitFor(() => expect(onGuardEntry()).toBe(true));

    fireEvent.click(screen.getByText('Save'));
    await screen.findByText('Other page');
    expect(screen.queryByRole('dialog')).toBeNull();

    await back();
    await screen.findByText('Form page');
    expect(onGuardEntry()).toBe(false);
    await back();
    await screen.findByText('Prev page');
  });

  it('a guard entry left behind (e.g. by a refresh) is removed when the page mounts clean', async () => {
    await openForm();
    type('abc');
    await waitFor(() => expect(onGuardEntry()).toBe(true));
    cleanup(); // the page goes away without leaving, as on a reload
    expect(onGuardEntry()).toBe(true);

    renderApp();
    await screen.findByText('Form page');
    await waitFor(() => expect(onGuardEntry()).toBe(false));
    expect(window.location.pathname).toBe('/form');
    await back();
    await screen.findByText('Prev page');
  });

  it('without the provider the hook does nothing and does not crash', async () => {
    window.history.replaceState(null, '', '/form');
    render(
      <BrowserRouter>
        <Routes>
          <Route path="/form" element={<FormPage />} />
          <Route path="/prev" element={<h1>Prev page</h1>} />
        </Routes>
      </BrowserRouter>
    );
    type('abc');
    expect(onGuardEntry()).toBe(false);
    fireEvent.click(screen.getByText('Cancel'));
    await screen.findByText('Prev page');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
