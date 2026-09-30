/**
 * standardResolutionService.ts
 *
 * ADR-014 D1/D3: resolves the composite `standard` cell key back into the live
 * pair it names — the equipment record and the conversion equation for the
 * calibrated range in use.
 *
 * This replaces `referenceStandardService.getStandardsByIds`, which fetched a
 * single retired `ReferenceStandard` document per id. A standard is now two
 * documents at two paths:
 *
 *     equipmentControl/{equipmentId}
 *     equipmentControl/{equipmentId}/conversionEquations/{equationId}
 *
 * Keys that cannot be resolved are simply absent from the returned map. The
 * commit path treats an absent key as a refusal to commit rather than
 * substituting a default — a row naming a standard nobody can fetch must not
 * quietly produce numbers.
 */

import type { ConversionEquation, EquipmentRecord } from '../types';
import { conversionEquationService } from './conversionEquationService';
import { equipmentControlService } from './equipmentControlService';
import { collection, db, getDocs, orderBy, query } from './firebase';
import {
  parseStandardKey,
  toConstantValues,
  type EquipmentConstantValues,
} from './referenceStandardVariables';

export interface ResolvedStandard {
  /**
   * ADR-021: carries the equipment's own constants, so `toStandardSnapshot`
   * can freeze them onto a committed record without the commit path needing
   * to know they exist. They belong to the DEVICE, so this is where they
   * ride — on the equipment, not beside it.
   */
  equipment: EquipmentRecord & { constants: EquipmentConstantValues };
  equation: ConversionEquation;
}

/**
 * One equipment's named constants (`equipmentControl/{id}/constants`), read
 * once (ADR-021).
 *
 * `equipmentConstantService` exposes only a realtime `subscribe()` and no
 * one-shot getter, so the read is done here against that service's own path
 * and ordering. `toConstantValues` applies the same normalisation that
 * service's private `normalizeKey` does at read time, so a legacy `c1`
 * document reaches formulas as `STD_K1` either way.
 *
 * A failed read yields NO constants rather than throwing. This runs inside
 * `commitRecord`'s pre-transaction fetch: making an unreadable constants
 * subcollection abort a commit would be a worse failure than committing a
 * snapshot without them, and the absence is not silent — `STD_K*` on that
 * record then errors visibly instead of quietly producing a number.
 */
export async function loadEquipmentConstants(
  equipmentId: string,
): Promise<EquipmentConstantValues> {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'equipmentControl', equipmentId, 'constants'),
        orderBy('createdAt', 'asc'),
      ),
    );
    return toConstantValues(
      snapshot.docs.map((d) => {
        const data = d.data() as { key?: string; value?: unknown };
        return { key: data.key ?? '', value: Number(data.value) };
      }),
    );
  } catch {
    return {};
  }
}

/**
 * Fetches the (equipment, equation) pair for each composite key.
 *
 * Equipment documents are fetched once each even when several keys share one
 * device — the common case, since a multi-range transducer is one equipment
 * record with several equations.
 */
export async function resolveStandardsByKeys(
  keys: string[],
): Promise<Record<string, ResolvedStandard>> {
  const unique = Array.from(new Set(keys.filter(Boolean)));
  const out: Record<string, ResolvedStandard> = {};

  // equipmentId -> record (or null when it does not exist), fetched at most once.
  const equipmentCache = new Map<string, EquipmentRecord | null>();
  // equipmentId -> its equations, fetched at most once.
  const equationsCache = new Map<string, ConversionEquation[]>();
  // equipmentId -> its constants, fetched at most once (ADR-021). Cached on
  // the same key as the equipment, because constants belong to the DEVICE:
  // every calibrated range of a multi-range transducer shares one set.
  const constantsCache = new Map<string, EquipmentConstantValues>();

  for (const key of unique) {
    const parsed = parseStandardKey(key);
    if (!parsed) continue;
    const { equipmentId, equationId } = parsed;

    if (!equipmentCache.has(equipmentId)) {
      equipmentCache.set(equipmentId, await equipmentControlService.getEquipmentById(equipmentId));
    }
    const equipment = equipmentCache.get(equipmentId);
    if (!equipment) continue;

    if (!equationsCache.has(equipmentId)) {
      equationsCache.set(equipmentId, await conversionEquationService.getAll(equipmentId));
    }
    const equation = equationsCache.get(equipmentId)!.find((e) => e.id === equationId);
    if (!equation) continue;

    if (!constantsCache.has(equipmentId)) {
      constantsCache.set(equipmentId, await loadEquipmentConstants(equipmentId));
    }

    out[key] = { equipment: { ...equipment, constants: constantsCache.get(equipmentId)! }, equation };
  }

  return out;
}
