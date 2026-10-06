/**
 * listEquipmentTypeNames Cloud Function (Phase 47B)
 *
 * The public service-request form lets a customer pick the equipment type from
 * the lab's list, so the name matches a certificate-number configuration when
 * the request becomes a job. A signed-out customer cannot read
 * `certificate_number_configs` (firestore.rules), and the rule must stay closed:
 * rules cannot hide fields, and each configuration holds prefixes and running
 * counters. This function returns the active configurations' names and nothing
 * else.
 *
 * PUBLIC BY DESIGN: no auth check and no input. The response is built from the
 * `name` field ONLY — never spread or log a configuration document here.
 *
 * Same list as the staff form's
 * certificateNumberConfigService.subscribeToEquipmentNames (active configs,
 * `name`, sorted with localeCompare), plus trimming and de-duplication.
 *
 * Called from `src/services/equipmentTypeService.ts`.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const CERTIFICATE_NUMBER_CONFIGS_COLLECTION = 'certificate_number_configs';

/** The exact response shape. Twin: src/services/equipmentTypeService.ts. */
export interface ListEquipmentTypeNamesResult {
  names: string[];
}

export const listEquipmentTypeNames = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // Public by design — see the header. No request.auth check.
  },
  async (): Promise<ListEquipmentTypeNamesResult> => {
    if (!getApps().length) initializeApp();
    const db = getFirestore();

    try {
      const snap = await db
        .collection(CERTIFICATE_NUMBER_CONFIGS_COLLECTION)
        .where('isActive', '==', true)
        .get();

      const unique = new Set<string>();
      snap.docs.forEach((d) => {
        const name = d.get('name');
        if (typeof name === 'string' && name.trim() !== '') unique.add(name.trim());
      });
      const names = Array.from(unique).sort((a, b) => a.localeCompare(b));

      logger.info('Equipment type names listed', { count: names.length });
      return { names };
    } catch (error) {
      logger.error('Listing equipment type names failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new HttpsError('internal', 'The equipment types could not be loaded.');
    }
  }
);
