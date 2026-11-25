/**
 * pdfThai.ts
 *
 * Phase 80E (owner ruling R68) - a Thai tone mark after an upper vowel drawn
 * ABOVE the vowel in the Verification Report PDF, not on top of it ("ที่", "ทั้ง").
 *
 * jsPDF applies no OpenType substitution (GSUB / GPOS): it maps a character to a
 * glyph only through the parsed font's cmap (font.metadata.cmap.unicode.codeMap,
 * TTFFont.characterToGlyph). Sarabun holds a raised copy of every tone mark
 * (uni0E48.small ... uni0E4C.small) that its own `ccmp` feature picks after an
 * upper vowel; jsPDF never picks it.
 *
 * For ONE pdf only, `installRaisedToneMarks` adds five private-use code points to
 * that pdf's parsed Sarabun normal and bold cmap, each pointing at a raised glyph,
 * and gives back the text function every string of the report goes through as
 * its last step (after wrapping): a tone mark that directly follows an upper
 * vowel is written as its private-use code point. The raised glyphs have the
 * same advance width as the plain marks (0), so no width changes. The font
 * files, thaiPdfFontService.ts and every other PDF of the app are not touched:
 * each pdf parses its own copy of the font when the font is added to it.
 *
 * `restoreUnicode`, called just before the pdf is written, maps the raised
 * glyphs back to the real tone marks in the PDF's ToUnicode table, so copying or
 * searching the PDF's text gives "ที่", not a private-use character.
 */

import type jsPDF from 'jspdf';

export interface RaisedToneMark {
  /** The tone mark, U+0E48..U+0E4C. */
  mark: number;
  /** The private-use code point it is written as after an upper vowel. */
  privateUse: number;
  /** Sarabun's raised glyph (the same id in Sarabun-Regular.ttf and Sarabun-Bold.ttf). */
  glyph: number;
  glyphName: string;
}

/** R68: mai ek, mai tho, mai tri, mai chattawa, thanthakhat. */
export const RAISED_TONE_MARKS: readonly RaisedToneMark[] = [
  { mark: 0x0e48, privateUse: 0xf70a, glyph: 736, glyphName: 'uni0E48.small' },
  { mark: 0x0e49, privateUse: 0xf70b, glyph: 739, glyphName: 'uni0E49.small' },
  { mark: 0x0e4a, privateUse: 0xf70c, glyph: 742, glyphName: 'uni0E4A.small' },
  { mark: 0x0e4b, privateUse: 0xf70d, glyph: 745, glyphName: 'uni0E4B.small' },
  { mark: 0x0e4c, privateUse: 0xf70e, glyph: 747, glyphName: 'uni0E4C.small' },
];

/** Mai han-akat, sara i, sara ii, sara ue, sara uee. */
export const UPPER_VOWELS: readonly number[] = [0x0e31, 0x0e34, 0x0e35, 0x0e36, 0x0e37];

const UPPER_VOWEL_SET = new Set(UPPER_VOWELS);
const RAISED_BY_MARK = new Map(RAISED_TONE_MARKS.map((m) => [m.mark, m.privateUse]));

/** U+0E48..U+0E4C directly after U+0E31, U+0E34..U+0E37 becomes U+F70A..U+F70E; nothing else changes. */
export function raiseToneMarks(text: string): string {
  let out = '';
  let previous = -1;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    const raised = UPPER_VOWEL_SET.has(previous) ? RAISED_BY_MARK.get(code) : undefined;
    out += raised === undefined ? text[i] : String.fromCharCode(raised);
    previous = code;
  }
  return out;
}

export interface RaisedToneMarks {
  /** True when this pdf's normal and bold font now map the five private-use code points. */
  installed: boolean;
  /** raiseToneMarks when installed; otherwise the text unchanged (the helvetica fallback, or a font this file cannot read). */
  text: (text: string) => string;
  /** Before the pdf is written: the raised glyphs' ToUnicode entries back to the real tone marks. Nothing when not installed. */
  restoreUnicode: () => void;
}

/** The parts of jsPDF's parsed TrueType font (TTFFont) read or written here. */
interface ParsedFont {
  cmap?: { unicode?: { codeMap?: Record<number, number> } };
  post?: { glyphNameIndex?: number[]; names?: string[] };
  toUnicode?: Record<number, number>;
}

interface FontEntry {
  fontName?: string;
  fontStyle?: string;
  metadata?: ParsedFont;
}

/** Glyph names 0-257 are the standard Macintosh set; a font's own names follow (post table format 2). */
const STANDARD_MAC_NAMES = 258;

function glyphName(font: ParsedFont, glyph: number): string | null {
  const index = font.post?.glyphNameIndex?.[glyph];
  if (index === undefined || index < STANDARD_MAC_NAMES) return null;
  return font.post?.names?.[index - STANDARD_MAC_NAMES] ?? null;
}

const NOT_INSTALLED: RaisedToneMarks = { installed: false, text: (text) => text, restoreUnicode: () => {} };

/**
 * After registerThaiFont: adds U+F70A..U+F70E to THIS pdf's `font` normal and bold
 * cmap. Installs nothing (and returns the text unchanged) unless both weights
 * are parsed TrueType fonts whose glyphs 736, 739, 742, 745 and 747 carry the
 * names uni0E48.small ... uni0E4C.small - so the helvetica fallback, or a
 * different font file, prints the marks as before.
 */
export function installRaisedToneMarks(pdf: jsPDF, font: string): RaisedToneMarks {
  const getFont = (pdf as unknown as { getFont?: (name: string, style: string) => FontEntry | undefined }).getFont;
  if (typeof getFont !== 'function') return NOT_INSTALLED;
  const parsed: ParsedFont[] = [];
  for (const style of ['normal', 'bold']) {
    let entry: FontEntry | undefined;
    try {
      entry = getFont.call(pdf, font, style);
    } catch {
      return NOT_INSTALLED;
    }
    // jsPDF answers an unknown font with times: only this font's own entry counts.
    if (!entry || entry.fontName !== font || entry.fontStyle !== style) return NOT_INSTALLED;
    const metadata = entry.metadata;
    const codeMap = metadata?.cmap?.unicode?.codeMap;
    if (!metadata || !codeMap) return NOT_INSTALLED;
    for (const m of RAISED_TONE_MARKS) {
      if (glyphName(metadata, m.glyph) !== m.glyphName) return NOT_INSTALLED;
      const existing = codeMap[m.privateUse];
      if (existing !== undefined && existing !== m.glyph) return NOT_INSTALLED;
    }
    parsed.push(metadata);
  }
  for (const metadata of parsed) {
    const codeMap = metadata.cmap!.unicode!.codeMap!;
    for (const m of RAISED_TONE_MARKS) codeMap[m.privateUse] = m.glyph;
  }
  return {
    installed: true,
    text: raiseToneMarks,
    restoreUnicode: () => {
      for (const metadata of parsed) {
        const toUnicode = metadata.toUnicode;
        if (!toUnicode) continue;
        for (const m of RAISED_TONE_MARKS) if (toUnicode[m.glyph] !== undefined) toUnicode[m.glyph] = m.mark;
      }
    },
  };
}
