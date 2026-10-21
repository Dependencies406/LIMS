/**
 * Phase 48B — Sarabun is self-hosted first, a failed load is retried on the
 * next PDF, and Thai text never silently falls back to Helvetica.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PdfFontManager, THAI_FONT_UNAVAILABLE_MESSAGE } from '../pdfFontManager';

function makePdfMock() {
  return {
    addFileToVFS: vi.fn(),
    addFont: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
  } as any;
}

const okResponse = () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
const failResponse = () => ({ ok: false, arrayBuffer: async () => new ArrayBuffer(0) });

describe('PdfFontManager (Phase 48B)', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('a failed load followed by a good one: the second PDF gets Sarabun', async () => {
    const fetchMock = vi.fn(async () => failResponse());
    vi.stubGlobal('fetch', fetchMock);
    const manager = new PdfFontManager();

    const pdf1 = makePdfMock();
    expect(await manager.ensureFontsReadyForPdf(pdf1)).toBe(false);
    expect(pdf1.addFont).not.toHaveBeenCalled();

    fetchMock.mockImplementation(async () => okResponse());
    const pdf2 = makePdfMock();
    expect(await manager.ensureFontsReadyForPdf(pdf2)).toBe(true);
    expect(pdf2.addFont).toHaveBeenCalledTimes(4);

    const applied = manager.applyFont(pdf2, { textSample: 'ภาษาไทย', fontSize: 10 });
    expect(applied.usedThaiFont).toBe(true);
    expect(pdf2.setFont).toHaveBeenCalledWith('Sarabun', 'normal');
  });

  it('tries /fonts/ before GitHub for every style', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      urls.push(url);
      return url.startsWith('/fonts/') ? failResponse() : okResponse();
    }));
    const manager = new PdfFontManager();
    expect(await manager.ensureFontsReadyForPdf(makePdfMock())).toBe(true);

    for (const file of ['Sarabun-Regular.ttf', 'Sarabun-Bold.ttf', 'Sarabun-Italic.ttf', 'Sarabun-BoldItalic.ttf']) {
      const local = urls.indexOf(`/fonts/${file}`);
      const remote = urls.findIndex((u) => u.startsWith('https://raw.githubusercontent.com/') && u.endsWith(`/${file}`));
      expect(local).toBeGreaterThanOrEqual(0);
      expect(remote).toBeGreaterThan(local);
    }
  });

  it('a self-hosted font that loads means GitHub is never asked', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      urls.push(url);
      return okResponse();
    }));
    const manager = new PdfFontManager();
    await manager.ensureFontsReadyForPdf(makePdfMock());
    expect(urls).toHaveLength(4);
    expect(urls.every((u) => u.startsWith('/fonts/'))).toBe(true);
  });

  it('an HTML page served for a missing /fonts/ file is not taken as the font', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      urls.push(url);
      if (url.startsWith('/fonts/')) {
        return {
          ok: true,
          headers: { get: () => 'text/html; charset=utf-8' },
          arrayBuffer: async () => new ArrayBuffer(8),
        };
      }
      return okResponse();
    }));
    const manager = new PdfFontManager();
    expect(await manager.ensureFontsReadyForPdf(makePdfMock())).toBe(true);
    expect(urls.filter((u) => u.startsWith('https://'))).toHaveLength(4);
  });

  it('Thai text with no Sarabun registered throws the exact message', () => {
    const manager = new PdfFontManager();
    const pdf = makePdfMock();
    expect(() => manager.applyFont(pdf, { textSample: 'ทดสอบ', fontSize: 9 })).toThrow(
      new Error('Thai font could not be loaded. Check the internet connection and try again.'),
    );
    expect(THAI_FONT_UNAVAILABLE_MESSAGE).toBe(
      'Thai font could not be loaded. Check the internet connection and try again.',
    );
    expect(pdf.setFont).not.toHaveBeenCalled();
  });

  it('non-Thai text with no Sarabun registered still draws in the requested font', () => {
    const manager = new PdfFontManager();
    const pdf = makePdfMock();
    const applied = manager.applyFont(pdf, {
      textSample: 'Hello 123',
      requestedFamily: 'Helvetica',
      requestedStyle: 'bold',
      fontSize: 9,
    });
    expect(applied.usedThaiFont).toBe(false);
    expect(pdf.setFont).toHaveBeenCalledWith('helvetica', 'bold');
    expect(pdf.setFontSize).toHaveBeenCalledWith(9);
  });
});
