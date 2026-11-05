/**
 * Removes "(...)" after a Job item's Serial No. (owner request 2026-11-04):
 * "UTM-1 (Force)" → "UTM-1". Changes ONLY `jobs/{id}.equipment[i].serialNumber`.
 *
 * Default mode is REPORT ONLY: it lists every item it would change, every
 * Serial No. with brackets it will NOT change (for a person to look at), and,
 * for information only, the calibration records and register instruments
 * that hold a bracketed Serial No. of their own. Nothing is written.
 *
 * With --apply it first saves a backup file (every changed item, old and new
 * Serial No.) in the current folder, then changes each job in a transaction.
 * A job whose item changed since the list was made is skipped, not guessed.
 * Safe to re-run: a second run finds nothing left to change.
 *
 * Usage (PowerShell):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
 *   npm.cmd run fix:serial-brackets                 # report only (default)
 *   npm.cmd run fix:serial-brackets -- --apply      # actually writes
 *
 * Requires a Firebase service-account key referenced via
 * GOOGLE_APPLICATION_CREDENTIALS, kept OUTSIDE the project folder. Never paste
 * that key's contents into chat, a commit, or anywhere else.
 */

import { writeFileSync } from 'fs';
import { resolve } from 'path';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import {
  applySerialFixes,
  checkSerial,
  planSerialBracketFix,
  type SerialFix,
  type SerialJobLike,
} from '../src/utils/serialBracketFix';

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function itemLabel(f: { jobId: string; jobDocId: string; index: number; itemName: string }): string {
  return `Job ${f.jobId || `(doc ${f.jobDocId})`}, item ${f.index + 1} "${f.itemName}"`;
}

async function main() {
  const apply = process.argv.includes('--apply');
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('GOOGLE_APPLICATION_CREDENTIALS is not set. Point it at the service-account key file first.');
    process.exit(1);
  }
  console.log(apply
    ? 'Running in APPLY mode — Serial Nos. WILL be changed in Firestore.'
    : 'Report-only mode (add --apply to write).');

  if (!getApps().length) {
    initializeApp({ credential: applicationDefault() });
  }
  const db = getFirestore();

  // 1. Job items: the only thing this script changes.
  const jobsSnap = await db.collection('jobs').get();
  const jobs: SerialJobLike[] = jobsSnap.docs.map((doc) => ({
    id: doc.id,
    jobId: doc.data().jobId,
    equipment: Array.isArray(doc.data().equipment) ? doc.data().equipment : [],
  }));
  const plan = planSerialBracketFix(jobs);

  console.log('');
  console.log(`Scanned ${plan.totalJobs} job(s), ${plan.totalItems} item(s).`);
  console.log('');
  console.log(`WILL CHANGE (${plan.fixes.length}):`);
  for (const f of plan.fixes) console.log(`  ${itemLabel(f)}:  "${f.before}"  →  "${f.after}"`);
  console.log('');
  console.log(`NOT CHANGED — please look at these yourself (${plan.manual.length}):`);
  for (const m of plan.manual) console.log(`  ${itemLabel(m)}:  "${m.before}"  (${m.reason})`);

  // 2. Information only: other stored copies of a Serial No. This script does not change them.
  const recordsSnap = await db.collection('records').get();
  const records = recordsSnap.docs.filter((doc) => {
    const serial = str(doc.data().contextSnapshot?.item?.serialNumber);
    return checkSerial(serial).kind !== 'ok';
  });
  console.log('');
  console.log(`For information — calibration records with brackets in their frozen Serial No. (NOT changed) (${records.length}):`);
  for (const doc of records) {
    const d = doc.data();
    console.log(`  record ${doc.id} (${str(d.status) || 'no status'}):  "${str(d.contextSnapshot?.item?.serialNumber)}"`);
  }

  const instrumentsSnap = await db.collection('customerInstruments').get();
  const instruments = instrumentsSnap.docs.filter((doc) => checkSerial(str(doc.data().serialNumber)).kind !== 'ok');
  console.log('');
  console.log(`For information — saved register instruments with brackets in their Serial No. (NOT changed) (${instruments.length}):`);
  for (const doc of instruments) {
    const d = doc.data();
    console.log(`  instrument ${doc.id} (customer ${str(d.customerCode)}):  "${str(d.serialNumber)}"`);
  }
  console.log('');

  if (!apply) {
    console.log('No changes written (report-only mode). Re-run with --apply to write.');
    return;
  }
  if (plan.fixes.length === 0) {
    console.log('Nothing to change.');
    return;
  }

  // 3. Backup first, then one transaction per job.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = resolve(`serial-bracket-fix-backup-${stamp}.json`);
  writeFileSync(backupPath, JSON.stringify({ madeAt: new Date().toISOString(), fixes: plan.fixes }, null, 2), 'utf8');
  console.log(`Backup of every planned change saved to ${backupPath}`);

  const byJob = new Map<string, SerialFix[]>();
  for (const f of plan.fixes) byJob.set(f.jobDocId, [...(byJob.get(f.jobDocId) ?? []), f]);

  let changedItems = 0;
  const skipped: string[] = [];
  for (const [jobDocId, fixes] of byJob) {
    const ref = db.collection('jobs').doc(jobDocId);
    try {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const equipment = snap.exists && Array.isArray(snap.data()?.equipment) ? snap.data()!.equipment : [];
        // Throws if an item changed since the list was made: the job is skipped.
        tx.update(ref, { equipment: applySerialFixes(equipment, fixes) });
      });
      changedItems += fixes.length;
      console.log(`Updated job ${fixes[0].jobId || jobDocId}: ${fixes.length} Serial No.(s).`);
    } catch (err) {
      skipped.push(`job ${fixes[0].jobId || jobDocId}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  console.log('');
  console.log(`Done — changed ${changedItems} Serial No.(s) in ${byJob.size - skipped.length} job(s).`);
  if (skipped.length > 0) {
    console.log(`SKIPPED ${skipped.length} job(s) (nothing written to them):`);
    for (const s of skipped) console.log(`  ${s}`);
    console.log('Run the report again to see them as they are now.');
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Serial bracket fix failed:', err);
    process.exit(1);
  });
