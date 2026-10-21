/**
 * Phase 48B — thaiPdfFontService must not cache a failed font load for the
 * whole session: the next call retries.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

function validTtfBuffer(): ArrayBuffer {
  const bytes = new Uint8Array(60_000);
  bytes.set([0x00, 0x01, 0x00, 0x00], 0);
  return bytes.buffer;
}

function makePdfMock() {
  return { addFileToVFS: vi.fn(), addFont: vi.fn() } as any;
}

describe('thaiPdfFontService (Phase 48B)', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('a failed first load is retried on the next call', async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, arrayBuffer: async () => new ArrayBuffer(0) }));
    vi.stubGlobal('fetch', fetchMock);
    const { registerThaiFont, THAI_FONT } = await import('../thaiPdfFontService');

    const pdf1 = makePdfMock();
    expect(await registerThaiFont(pdf1)).toBe('helvetica');
    expect(pdf1.addFont).not.toHaveBeenCalled();
    const callsAfterFirst = fetchMock.mock.calls.length;

    fetchMock.mockImplementation(async () => ({ ok: true, arrayBuffer: async () => validTtfBuffer() }) as any);
    const pdf2 = makePdfMock();
    expect(await registerThaiFont(pdf2)).toBe(THAI_FONT);
    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsAfterFirst);
    expect(pdf2.addFont).toHaveBeenCalledWith('Sarabun-Regular.ttf', 'Sarabun', 'normal');
    expect(pdf2.addFont).toHaveBeenCalledWith('Sarabun-Bold.ttf', 'Sarabun', 'bold');
  });

  it('a successful load is still cached (no second download)', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, arrayBuffer: async () => validTtfBuffer() }));
    vi.stubGlobal('fetch', fetchMock);
    const { registerThaiFont } = await import('../thaiPdfFontService');

    await registerThaiFont(makePdfMock());
    const calls = fetchMock.mock.calls.length;
    await registerThaiFont(makePdfMock());
    expect(fetchMock.mock.calls.length).toBe(calls);
  });

  it('the fallback warning no longer points at the missing download script', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, arrayBuffer: async () => new ArrayBuffer(0) })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { registerThaiFont } = await import('../thaiPdfFontService');
    await registerThaiFont(makePdfMock());
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.some((m) => m.includes('falling back to Helvetica'))).toBe(true);
    expect(messages.some((m) => m.includes('downloadFonts'))).toBe(false);
  });
});
