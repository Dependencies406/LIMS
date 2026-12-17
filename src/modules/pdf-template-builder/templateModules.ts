/**
 * The modules that print from PDF templates (Phase 48F).
 * Every template is used by exactly one of them; a template whose scope is not one of
 * these ('global', missing, or a scope nothing prints from) is "not assigned".
 */
import type { PdfTemplate, PdfTemplateScope } from './types';

export type TemplateModuleScope = Extract<
  PdfTemplateScope,
  | 'jobs' | 'staff' | 'documents' | 'calibrationRecords' | 'calibrationDataRecords'
  | 'equipmentRegister' | 'equipmentControlRecord' | 'equipmentUsageLog'
>;

/**
 * The eight modules, in display order (Phase 54B added the data record; Phase 99B the
 * three Equipment forms, last).
 */
export const TEMPLATE_MODULES: ReadonlyArray<{ value: TemplateModuleScope; label: string }> = [
  { value: 'jobs', label: 'Job (Request)' },
  { value: 'staff', label: 'Staff' },
  { value: 'documents', label: 'Document index' },
  { value: 'calibrationRecords', label: 'Calibration certificate (Record)' },
  { value: 'calibrationDataRecords', label: 'Calibration data record (Record)' },
  { value: 'equipmentRegister', label: 'Equipment register' },
  { value: 'equipmentControlRecord', label: 'Equipment control record' },
  { value: 'equipmentUsageLog', label: 'Equipment usage log' },
];

export const NOT_ASSIGNED_LABEL = 'Not assigned';

/** The module's label for a scope, or null when the scope is not one of the modules. */
export function scopeLabel(scope: PdfTemplateScope | string | undefined): string | null {
  return TEMPLATE_MODULES.find((m) => m.value === scope)?.label ?? null;
}

/** True only when the template's scope is one of the modules. */
export function isAssigned(template: Pick<PdfTemplate, 'scope'>): boolean {
  return scopeLabel(template.scope) !== null;
}

/** The module label, or "Not assigned" for 'global', a missing scope, or any other value. */
export function moduleLabel(template: Pick<PdfTemplate, 'scope'>): string {
  return scopeLabel(template.scope) ?? NOT_ASSIGNED_LABEL;
}
