/**
 * Phase 97B — the one click action behind both Staff logs buttons (Staff page >
 * Performance tab "Export Logs (Excel)" and /staff-performance "Export"), so both
 * produce the same Excel file (R2). One staff member per file (R4).
 *
 * Not pure: it reads Firestore through the services and starts the download.
 * - The logs must load: a failure throws, the page shows its error toast, no file.
 * - Jobs (deleted ones included, so old logs still resolve) and users are
 *   lookups: a failure → null, and the file is still made with the stored values
 *   and a title line saying so (R5).
 * - Company name: a failure → '' and the export goes ahead.
 */

import type { Job, User } from '../../types';
import { jobLoggingService } from '../jobLoggingService';
import { jobService } from '../jobService';
import { userService } from '../userService';
import { getCompanyInfo } from '../companyInfoService';
import { buildTitleLines } from './listWorkbook';
import { buildStaffLogsWorkbook, staffLogsFileName, staffLogsNotes } from './staffLogsWorkbook';
import { downloadWorkbook } from './downloadWorkbook';

export const STAFF_LOGS_ORDER_LINE = 'Order: newest first';

export interface ExportStaffLogsInput {
  /** The staff member's uid (staffLogs/{uid}/actions). */
  staffId: string;
  /** Shown in the title and the file name. */
  staffName: string;
  /** The signed-in user's name ('' when not known). */
  exportedBy: string;
}

export async function exportStaffLogs({ staffId, staffName, exportedBy }: ExportStaffLogsInput): Promise<void> {
  const logs = await jobLoggingService.getStaffLogs(staffId);

  const [jobs, users, companyName] = await Promise.all([
    jobService.getAllJobs(true).catch((): Job[] | null => null),
    userService.getAllUsers().catch((): User[] | null => null),
    getCompanyInfo()
      .then((info) => info?.companyName ?? '')
      .catch(() => ''),
  ]);

  const exportedAt = new Date();
  const workbook = buildStaffLogsWorkbook({
    logs,
    jobs,
    users,
    title: [
      ...buildTitleLines({
        companyName,
        listName: `Staff logs — ${staffName}`,
        exportedAt,
        exportedBy,
        filterText: '',
        rowCount: logs.length,
      }),
      STAFF_LOGS_ORDER_LINE,
      ...staffLogsNotes(jobs, users),
    ],
  });

  await downloadWorkbook(workbook, staffLogsFileName(staffName, staffId, exportedAt));
}
