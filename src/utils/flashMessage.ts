/**
 * Phase 77 — a one-time message carried to the next page (e.g. "Work entry saved."
 * after the work note page returns to the instrument page). Module-level: set it,
 * navigate, and the next page takes it once; reading clears it.
 *
 * `forPath` names the page that may take it, so a different page never shows it.
 */

export interface FlashMessage {
  kind: 'ok' | 'error';
  text: string;
}

let pending: { message: FlashMessage; forPath: string } | null = null;

export function setFlash(message: FlashMessage, forPath: string): void {
  pending = { message, forPath };
}

/** The message left for `forPath`, once; null when there is none. */
export function takeFlash(forPath: string): FlashMessage | null {
  if (!pending || pending.forPath !== forPath) return null;
  const { message } = pending;
  pending = null;
  return message;
}
