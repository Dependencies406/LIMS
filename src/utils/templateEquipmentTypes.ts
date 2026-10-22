/**
 * Every equipment type a recorder template serves, de-duplicated, primary
 * first. A template written before multi-type support has only
 * `equipmentTypeId`, which becomes a one-item list, so no stored data needs
 * migrating.
 */
export function getTemplateEquipmentTypeIds(template: {
  equipmentTypeId?: string;
  equipmentTypeIds?: string[];
}): string[] {
  const listed = Array.isArray(template.equipmentTypeIds) ? template.equipmentTypeIds : [];
  const all = listed.length > 0 ? listed : [template.equipmentTypeId ?? ''];
  return [...new Set(all.filter((id) => typeof id === 'string' && id !== ''))];
}
