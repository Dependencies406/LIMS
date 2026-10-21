import jsPDF from 'jspdf';

const THAI_REGEX = /[\u0E00-\u0E7F]/;
const DEBUG_PDF_FONT_MANAGER = false;
const debugLog = DEBUG_PDF_FONT_MANAGER ? (...a: unknown[]) => console.log('[PdfFontManager]', ...a) : () => {};

type FontStyle = 'normal' | 'bold' | 'italic' | 'bolditalic';
type FontBinaryMap = Record<FontStyle, string>;

const SARABUN_FILES: Record<FontStyle, string> = {
  normal: 'Sarabun-Regular.ttf',
  bold: 'Sarabun-Bold.ttf',
  italic: 'Sarabun-Italic.ttf',
  bolditalic: 'Sarabun-BoldItalic.ttf',
};

const SARABUN_URLS: Record<FontStyle, string> = {
  normal: 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Regular.ttf',
  bold: 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Bold.ttf',
  italic: 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Italic.ttf',
  bolditalic: 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-BoldItalic.ttf',
};

/** Self-hosted copies (public/fonts/), tried before the GitHub URLs. */
const SARABUN_LOCAL_URLS: Record<FontStyle, string> = {
  normal: `/fonts/${SARABUN_FILES.normal}`,
  bold: `/fonts/${SARABUN_FILES.bold}`,
  italic: `/fonts/${SARABUN_FILES.italic}`,
  bolditalic: `/fonts/${SARABUN_FILES.bolditalic}`,
};

export const THAI_FONT_UNAVAILABLE_MESSAGE =
  'Thai font could not be loaded. Check the internet connection and try again.';

/** Phase 50H2A: an element asked for Sarabun by name and it is not registered for this PDF. */
export const CERTIFICATE_FONT_UNAVAILABLE_MESSAGE =
  'The certificate font (Sarabun) could not be loaded. Check the internet connection and try again.';

export interface ApplyFontParams {
  textSample: string;
  requestedFamily?: string;
  requestedStyle?: FontStyle;
  fontSize: number;
}

export interface AppliedFontInfo {
  family: string;
  style: FontStyle;
  usedThaiFont: boolean;
  containsThai: boolean;
  registeredForCurrentPdf: boolean;
}

export class PdfFontManager {
  private fontBinaryPromise: Promise<FontBinaryMap> | null = null;
  private registeredPdfInstances = new WeakSet<object>();

  private async loadTtfBinary(url: string): Promise<string> {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed font download: ${url}`);
    }
    // An SPA fallback serves index.html (200) for a missing /fonts/ file.
    const contentType = res.headers?.get?.('content-type') ?? '';
    if (contentType.includes('text/html')) {
      throw new Error(`Font URL returned HTML: ${url}`);
    }
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return binary;
  }

  /** Self-hosted file first, GitHub second; the first success wins. */
  private async loadStyleBinary(style: FontStyle): Promise<string> {
    try {
      return await this.loadTtfBinary(SARABUN_LOCAL_URLS[style]);
    } catch (error) {
      debugLog('local font failed, trying GitHub', style, error);
      return this.loadTtfBinary(SARABUN_URLS[style]);
    }
  }

  private async ensureUnicodeFontDataLoaded(): Promise<FontBinaryMap> {
    if (!this.fontBinaryPromise) {
      const attempt = (async () => {
        const [normal, bold, italic, bolditalic] = await Promise.all([
          this.loadStyleBinary('normal'),
          this.loadStyleBinary('bold'),
          this.loadStyleBinary('italic'),
          this.loadStyleBinary('bolditalic'),
        ]);
        return { normal, bold, italic, bolditalic };
      })();
      // A failed load must not stick for the whole session: clear the cache
      // so the NEXT PDF tries again.
      attempt.catch(() => {
        if (this.fontBinaryPromise === attempt) this.fontBinaryPromise = null;
      });
      this.fontBinaryPromise = attempt;
    }
    return this.fontBinaryPromise;
  }

  async ensureFontsReadyForPdf(pdf: jsPDF): Promise<boolean> {
    const pdfKey = pdf as unknown as object;
    if (this.registeredPdfInstances.has(pdfKey)) {
      return true;
    }

    try {
      const binaries = await this.ensureUnicodeFontDataLoaded();
      const writablePdf = pdf as any;
      (['normal', 'bold', 'italic', 'bolditalic'] as FontStyle[]).forEach((style) => {
        writablePdf.addFileToVFS(SARABUN_FILES[style], binaries[style]);
        writablePdf.addFont(SARABUN_FILES[style], 'Sarabun', style);
      });
      this.registeredPdfInstances.add(pdfKey);
      debugLog('registered Sarabun for pdf instance');
      return true;
    } catch (error) {
      debugLog('font registration failed', error);
      return false;
    }
  }

  private normalizeStyle(style?: string): FontStyle {
    if (style === 'bold' || style === 'italic' || style === 'bolditalic') return style;
    return 'normal';
  }

  applyFont(pdf: jsPDF, params: ApplyFontParams): AppliedFontInfo {
    const containsThai = THAI_REGEX.test(params.textSample || '');
    const requestedFamily = (params.requestedFamily || 'helvetica').toLowerCase();
    const style = this.normalizeStyle(params.requestedStyle);
    let family = requestedFamily;
    const registeredForCurrentPdf = this.registeredPdfInstances.has(pdf as unknown as object);

    if (requestedFamily === 'sarabun') {
      // Phase 50H2A: a certificate asks for Sarabun by name. Without it the
      // PDF would silently fall back to Helvetica — fail loudly instead.
      if (!registeredForCurrentPdf) {
        throw new Error(CERTIFICATE_FONT_UNAVAILABLE_MESSAGE);
      }
      family = 'Sarabun';
    } else if (containsThai) {
      if (!registeredForCurrentPdf) {
        // Helvetica cannot draw Thai — it prints garbage. Fail loudly instead.
        throw new Error(THAI_FONT_UNAVAILABLE_MESSAGE);
      }
      family = 'Sarabun';
    }

    pdf.setFont(family, style);
    pdf.setFontSize(params.fontSize);
    debugLog('applyFont', { family, style, containsThai, registeredForCurrentPdf });

    return {
      family,
      style,
      usedThaiFont: containsThai && family === 'Sarabun',
      containsThai,
      registeredForCurrentPdf,
    };
  }
}

export const pdfFontManager = new PdfFontManager();

