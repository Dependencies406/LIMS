/**
 * Phase 98B2b (owner ruling R2): which program version a Platform Validation
 * Report describes, with or without a .git folder.
 *
 *   - git mode: the folder is a git work tree (its own top level) - exactly
 *     the values writePlatformValidationReport.ts always used: rev-parse HEAD,
 *     rev-parse --abbrev-ref HEAD, status --porcelain non-empty = dirty.
 *   - lab-copy mode: no git, but docs/INSTALL_RECORD.md written by the LIMS
 *     installer (installer/installer_core.py render_install_record, and the
 *     "## Program update (Phase 98B2b)" sections appended later). The LAST
 *     "- Source HEAD: " / "- Source branch: " lines and the LAST
 *     "## Copied files not committed at the source HEAD (N)" heading win, so a
 *     later program update names the version that is in the folder now.
 *   - neither: throws (fail closed - no report, so the hosting predeploy stops).
 *
 * Pure: no side effects at import; git is reached only through `runGit`.
 */

import fs from 'node:fs';
import path from 'node:path';

export type SourceInfo =
  | { mode: 'git'; sha: string; branch: string; dirty: boolean }
  | {
      mode: 'lab-copy';
      sha: string;
      branch: string;
      uncommittedCount: number;
      recordPath: string;
    };

/** Runs `git <args>` in the folder and returns trimmed stdout; throws on failure. */
export type RunGit = (args: string) => string;

export const INSTALL_RECORD_REL = path.join('docs', 'INSTALL_RECORD.md');
export const NO_SOURCE_MESSAGE =
  'No .git and no docs/INSTALL_RECORD.md - cannot name the program version.';

const SHA_LINE = '- Source HEAD: ';
const BRANCH_LINE = '- Source branch: ';
const UNCOMMITTED_RE = /^## Copied files not committed at the source HEAD \((\d+)\)\s*$/;
const SHA_RE = /^[0-9a-fA-F]{40}$/;

function samePath(a: string, b: string): boolean {
  const norm = (p: string) => {
    let full = path.resolve(p);
    try {
      full = fs.realpathSync.native(full);
    } catch {
      // keep the resolved path when it cannot be read
    }
    return process.platform === 'win32' ? full.toLowerCase() : full;
  };
  return norm(a) === norm(b);
}

/** git mode values, or null when the folder is not its own git work tree. */
function readGit(root: string, runGit: RunGit): SourceInfo | null {
  try {
    // A folder inside SOME OTHER repository must not borrow that repository's HEAD.
    const top = runGit('rev-parse --show-toplevel');
    if (!samePath(top, root)) return null;
    const sha = runGit('rev-parse HEAD');
    const branch = runGit('rev-parse --abbrev-ref HEAD');
    const dirty = runGit('status --porcelain').length > 0;
    return { mode: 'git', sha, branch, dirty };
  } catch {
    return null;
  }
}

/** The version named by an INSTALL_RECORD.md text (exported for the tests). */
export function parseInstallRecord(text: string): {
  sha: string;
  branch: string;
  uncommittedCount: number;
} {
  let sha: string | null = null;
  let branch: string | null = null;
  let uncommittedCount: number | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (line.startsWith(SHA_LINE)) sha = line.slice(SHA_LINE.length).trim();
    else if (line.startsWith(BRANCH_LINE)) branch = line.slice(BRANCH_LINE.length).trim();
    else {
      const m = UNCOMMITTED_RE.exec(line);
      if (m) uncommittedCount = Number(m[1]);
    }
  }
  if (sha === null) throw new Error(`${INSTALL_RECORD_REL} has no "${SHA_LINE.trim()}" line.`);
  if (!SHA_RE.test(sha)) {
    throw new Error(
      `${INSTALL_RECORD_REL}: the last "${SHA_LINE.trim()}" value is not a 40-character commit id: "${sha}".`
    );
  }
  if (branch === null || branch === '') {
    throw new Error(`${INSTALL_RECORD_REL} has no "${BRANCH_LINE.trim()}" value.`);
  }
  if (uncommittedCount === null) {
    throw new Error(
      `${INSTALL_RECORD_REL} has no "## Copied files not committed at the source HEAD (N)" heading.`
    );
  }
  return { sha, branch, uncommittedCount };
}

export function readSourceInfo(root: string, runGit: RunGit): SourceInfo {
  const fromGit = readGit(root, runGit);
  if (fromGit) return fromGit;
  const recordPath = path.join(root, INSTALL_RECORD_REL);
  if (!fs.existsSync(recordPath)) throw new Error(NO_SOURCE_MESSAGE);
  let text: string;
  try {
    text = fs.readFileSync(recordPath, 'utf-8');
  } catch (err) {
    throw new Error(`${INSTALL_RECORD_REL} is not readable: ${(err as Error).message}`);
  }
  const { sha, branch, uncommittedCount } = parseInstallRecord(text);
  return { mode: 'lab-copy', sha, branch, uncommittedCount, recordPath };
}
