/**
 * Equipment type names for the public service-request form (Phase 47B).
 *
 * A signed-out customer cannot read `certificate_number_configs`; the
 * `listEquipmentTypeNames` Cloud Function returns the active configurations'
 * names only. The staff form keeps
 * certificateNumberConfigService.subscribeToEquipmentNames.
 */

import { functions, httpsCallable } from './firebase';

// Twin: ListEquipmentTypeNamesResult in functions/src/equipmentTypes.ts.
interface ListEquipmentTypeNamesResult {
  names: string[];
}

/**
 * The lab's equipment type names, sorted. [] on any error (logged) — the
 * public form then falls back to a free-text equipment type.
 */
export async function listPublicEquipmentTypeNames(): Promise<string[]> {
  try {
    const list = httpsCallable<Record<string, never>, ListEquipmentTypeNamesResult>(
      functions,
      'listEquipmentTypeNames'
    );
    const { data } = await list({});
    return Array.isArray(data?.names) ? data.names.filter((n): n is string => typeof n === 'string') : [];
  } catch (error) {
    console.error('Error loading equipment type names:', error);
    return [];
  }
}
