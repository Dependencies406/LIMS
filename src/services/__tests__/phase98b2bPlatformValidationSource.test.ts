/**
 * Phase 98B2b (owner ruling R2) - scripts/platformValidationSource.ts: the
 * Platform Validation Report names the program version with git (main folder)
 * or, in a lab folder made by the LIMS installer (no .git), from the lab's
 * docs/INSTALL_RECORD.md. Temp folders and an injected git only.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  NO_SOURCE_MESSAGE,
  parseInstallRecord,
  readSourceInfo,
  type RunGit,
} from '../../../scripts/platformValidationSource';

const SHA_A = '53b74df8b49ac9da46fb5eb6b2c28d16173e2f76';
const SHA_B = '0123456789abcdef0123456789abcdef01234567';

// The lines render_install_record (installer/installer_core.py) writes.
function installRecord(sha: string, branch: string, uncommitted: number): string {
  return [
    '# Install record - LIMS-testlab',
    '',
    'Written by installer/lims_installer.py (Phase 98B1: folder copy only;',
    'nothing was written to any Firebase project).',
    '',
    '- Date-time: 2026-12-14T11:51:54+07:00',
    '- Lab short name: testlab',
    '- Firebase project id: test-installer-53592',
    '- Copy folder: `C:\\Users\\x\\LIMS-testlab`',
    '- Source folder: `C:\\Users\\x\\LIMS-New`',
    `- Source branch: ${branch}`,
    `- Source HEAD: ${sha}`,
    '- Service-account key file (path only): `C:\\keys\\key.json`',
    '',
    '## Tool versions',
    '',
    '- node: v22.15.0',
    '',
    `## Copied files not committed at the source HEAD (${uncommitted})`,
    '',
    'Modified or untracked in the source folder when the copy was made.',
    '',
    '- `src/a.ts`',
    '',
    '## Paths not copied (0)',
    '',
    '- (none)',
    '',
  ].join('\n');
}

// The section installer_core.render_update_section appends (Task 2).
function updateSection(sha: string, branch: string, uncommitted: number): string {
  return [
    '',
    '## Program update (Phase 98B2b)',
    '',
    '- Date-time: 2026-12-20T09:00:00+07:00',
    '- Source folder: `C:\\Users\\x\\LIMS-New`',
    `- Source branch: ${branch}`,
    `- Source HEAD: ${sha}`,
    '- New files: 1',
    '',
    `## Copied files not committed at the source HEAD (${uncommitted})`,
    '',
    '- `scripts/platformValidationSource.ts`',
    '',
  ].join('\n');
}

const noGit: RunGit = () => {
  throw new Error('fatal: not a git repository');
};

describe('Phase 98B2b - readSourceInfo', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'lims98b2b-src-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  function writeRecord(text: string) {
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'INSTALL_RECORD.md'), text, 'utf-8');
  }

  function fakeGit(status: string): { run: RunGit; calls: string[] } {
    const calls: string[] = [];
    const answers: Record<string, string> = {
      'rev-parse --show-toplevel': root.replace(/\\/g, '/'),
      'rev-parse HEAD': SHA_A,
      'rev-parse --abbrev-ref HEAD': 'feature/trace-ui',
      'status --porcelain': status,
    };
    return {
      calls,
      run: (args) => {
        calls.push(args);
        if (!(args in answers)) throw new Error(`unexpected git ${args}`);
        return answers[args];
      },
    };
  }

  it('git mode: the same three git values as before (HEAD, branch, porcelain = dirty)', () => {
    const clean = fakeGit('');
    expect(readSourceInfo(root, clean.run)).toEqual({
      mode: 'git',
      sha: SHA_A,
      branch: 'feature/trace-ui',
      dirty: false,
    });
    expect(clean.calls).toEqual([
      'rev-parse --show-toplevel',
      'rev-parse HEAD',
      'rev-parse --abbrev-ref HEAD',
      'status --porcelain',
    ]);
    const dirty = fakeGit(' M src/a.ts');
    expect(readSourceInfo(root, dirty.run)).toMatchObject({ mode: 'git', dirty: true });
  });

  it('git mode wins even when an INSTALL_RECORD.md is present', () => {
    writeRecord(installRecord(SHA_B, 'other', 3));
    expect(readSourceInfo(root, fakeGit('').run)).toMatchObject({ mode: 'git', sha: SHA_A });
  });

  it('a folder inside ANOTHER repository does not borrow its HEAD', () => {
    writeRecord(installRecord(SHA_B, 'feature/x', 2));
    const parentRepo: RunGit = (args) => {
      if (args === 'rev-parse --show-toplevel') return path.dirname(root);
      if (args === 'rev-parse HEAD') return SHA_A;
      return 'master';
    };
    expect(readSourceInfo(root, parentRepo)).toMatchObject({ mode: 'lab-copy', sha: SHA_B });
  });

  it('lab copy with one record: sha, branch and N from the record', () => {
    writeRecord(installRecord(SHA_A, 'feature/trace-ui', 110));
    expect(readSourceInfo(root, noGit)).toEqual({
      mode: 'lab-copy',
      sha: SHA_A,
      branch: 'feature/trace-ui',
      uncommittedCount: 110,
      recordPath: path.join(root, 'docs', 'INSTALL_RECORD.md'),
    });
  });

  it('lab copy with a later Program update section: the LAST values win', () => {
    writeRecord(installRecord(SHA_A, 'feature/trace-ui', 110) + updateSection(SHA_B, 'master', 7));
    expect(readSourceInfo(root, noGit)).toMatchObject({
      mode: 'lab-copy',
      sha: SHA_B,
      branch: 'master',
      uncommittedCount: 7,
    });
  });

  it('CRLF line ends are read the same', () => {
    writeRecord(installRecord(SHA_A, 'feature/trace-ui', 4).replace(/\n/g, '\r\n'));
    expect(readSourceInfo(root, noGit)).toMatchObject({
      sha: SHA_A,
      branch: 'feature/trace-ui',
      uncommittedCount: 4,
    });
  });

  it('a bad sha is refused (40 hex characters required), also when only the last one is bad', () => {
    for (const bad of ['53b74df', `${SHA_A}0`, 'g'.repeat(40), '', 'unknown']) {
      writeRecord(installRecord(bad, 'feature/trace-ui', 1));
      expect(() => readSourceInfo(root, noGit)).toThrow(/40-character commit id/);
    }
    writeRecord(installRecord(SHA_A, 'feature/trace-ui', 1) + updateSection('53b74df', 'm', 1));
    expect(() => readSourceInfo(root, noGit)).toThrow(/40-character commit id/);
  });

  it('a record without the uncommitted-files heading or the branch is refused', () => {
    writeRecord(`- Source branch: x\n- Source HEAD: ${SHA_A}\n`);
    expect(() => readSourceInfo(root, noGit)).toThrow(/not committed at the source HEAD/);
    expect(() => parseInstallRecord(`- Source HEAD: ${SHA_A}\n## Copied files not committed at the source HEAD (1)\n`))
      .toThrow(/Source branch/);
    expect(() => parseInstallRecord('# empty\n')).toThrow(/Source HEAD/);
  });

  it('no .git and no record: fails closed with the readable message', () => {
    expect(() => readSourceInfo(root, noGit)).toThrow(NO_SOURCE_MESSAGE);
    expect(NO_SOURCE_MESSAGE).toBe(
      'No .git and no docs/INSTALL_RECORD.md - cannot name the program version.'
    );
  });
});
