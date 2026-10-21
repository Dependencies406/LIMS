/**
 * Phase 54C3A: the printed name of a reference standard.
 *
 * A record row holds its standard as the composite key
 * `<equipmentId>::<equationId>` (referenceStandardVariables.ts), and the record
 * freezes one ReferenceStandardSnapshot per key it uses. A record table prints
 * a 'standard' cell as `<equipmentCode> - <equation name>`, the Excel's
 * "CAL-FRC-003 - Tensile 2-20 kN" (owner ruling 1A, 2026-10-21). The data
 * record's standards table (renderStandardsTable.ts) reads the same
 * `equationName`, so the two can never name an equation differently.
 */

import type { CalibrationRecord, ReferenceStandardSnapshot } from '../../types';

/** "Tensile 2-20 kN": the displayName without its leading "<equipment name> — ". */
export function equationName(snapshot: ReferenceStandardSnapshot): string {
  const displayName = snapshot.displayName ?? '';
  const prefix = snapshot.equipmentName ? `${snapshot.equipmentName} — ` : '';
  return prefix && displayName.startsWith(prefix) ? displayName.slice(prefix.length) : displayName;
}

/**
 * Each frozen standard's printed name, keyed like `record.standardSnapshots`:
 * `<equipmentCode> - <equation name>`, the equipment id when the code is blank.
 * A record without snapshots gives `{}`, so its cells print the key as before.
 */
export function recordStandardLabels(
  record: Pick<CalibrationRecord, 'standardSnapshots'> | null | undefined,
): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const [key, snapshot] of Object.entries(record?.standardSnapshots ?? {})) {
    if (!snapshot) continue;
    const code = (snapshot.equipmentCode ?? '').trim() || snapshot.equipmentId;
    labels[key] = `${code} - ${equationName(snapshot)}`;
  }
  return labels;
}
