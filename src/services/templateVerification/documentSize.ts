/**
 * documentSize.ts
 *
 * The R16 size measure used by the Template Verification record: the UTF-8 bytes
 * of a document's JSON and the most a stored document may hold. Moved here in
 * Phase 80K1 from the old Template Validation Record code, when that feature was
 * removed (V126).
 */

/**
 * R16: no dossier document may be larger than this, measured as the UTF-8
 * bytes of its JSON (`documentBytes`). Firestore's own limit is 1 MiB
 * (1,048,576 bytes); JSON writes every key and text in quotes and escapes the
 * quotes inside the stored JSON texts, so for these documents it counts more
 * bytes than Firestore does.
 */
export const MAX_DOSSIER_DOCUMENT_BYTES = 900_000;

/** UTF-8 bytes of the JSON of `value`: the measure R16's limit applies to. */
export function documentBytes(value: unknown): number {
  return utf8Bytes(JSON.stringify(value));
}

/** UTF-8 length of a JS string: a surrogate pair is 4 bytes, a lone surrogate 3 (as TextEncoder writes U+FFFD). */
function utf8Bytes(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}
