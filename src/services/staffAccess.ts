/**
 * staffAccess.ts
 *
 * App fix 34 (owner ruling, 2026-12-16): three levels of access to the Staff page.
 *   - staffPerformance.viewOwn: only one's own record — training, documents and performance.
 *   - staffTraining.view: everyone's training records, no documents (and no performance).
 *   - staffPerformance.view: everything (also Admin, and staffTraining.manage, which
 *     adds / edits / uploads and so must see what it manages).
 * The levels add up: viewOwn + staffTraining.view = everyone's training and all of one's own.
 * firestore.rules and storage.rules (staffDocuments, trainingRecords, staff/{uid}/documents)
 * enforce the same table. Pure: no Firebase, no React.
 */

export interface StaffPermissions {
  isAdmin: boolean;
  viewAll: boolean; // staffPerformance.view
  viewOwn: boolean; // staffPerformance.viewOwn
  viewTraining: boolean; // staffTraining.view
  manageTraining: boolean; // staffTraining.manage
}

export interface StaffTabAccess {
  training: boolean;
  documents: boolean;
  performance: boolean;
}

const full = (p: StaffPermissions): boolean => p.isAdmin || p.viewAll || p.manageTraining;

/** Whether the Staff page opens at all. */
export function canOpenStaffPage(p: StaffPermissions): boolean {
  return full(p) || p.viewTraining || p.viewOwn;
}

/** Whether the list shows every staff member (else only oneself). */
export function seesWholeStaffList(p: StaffPermissions): boolean {
  return full(p) || p.viewTraining;
}

/** The tabs of one staff member's record the caller may open. */
export function staffTabAccess(p: StaffPermissions, staffUid: string, myUid: string): StaffTabAccess {
  const own = p.viewOwn && staffUid === myUid;
  return {
    training: full(p) || p.viewTraining || own,
    documents: full(p) || own,
    performance: full(p) || own,
  };
}
