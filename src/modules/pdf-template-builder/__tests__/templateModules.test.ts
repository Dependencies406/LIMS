/**
 * Phase 48F — the one list of modules that print from templates.
 */
import { describe, it, expect } from 'vitest';
import { TEMPLATE_MODULES, isAssigned, moduleLabel } from '../templateModules';
import type { PdfTemplateScope } from '../types';

describe('templateModules', () => {
  // Phase 99B (owner approval 2026-12-15): name "four" -> "eight".
  it('lists the eight modules in order with their labels', () => {
    expect(TEMPLATE_MODULES).toEqual([
      { value: 'jobs', label: 'Job (Request)' },
      { value: 'staff', label: 'Staff' },
      { value: 'documents', label: 'Document index' },
      { value: 'calibrationRecords', label: 'Calibration certificate (Record)' },
      // Phase 54B (owner pre-approval 2026-10-20)
      { value: 'calibrationDataRecords', label: 'Calibration data record (Record)' },
      // Phase 99B (owner approval 2026-12-15)
      { value: 'equipmentRegister', label: 'Equipment register' },
      { value: 'equipmentControlRecord', label: 'Equipment control record' },
      { value: 'equipmentUsageLog', label: 'Equipment usage log' },
    ]);
  });

  it.each([
    ['jobs', 'Job (Request)'],
    ['staff', 'Staff'],
    ['documents', 'Document index'],
    ['calibrationRecords', 'Calibration certificate (Record)'],
    // Phase 54B (owner pre-approval 2026-10-20)
    ['calibrationDataRecords', 'Calibration data record (Record)'],
    // Phase 99B (owner approval 2026-12-15)
    ['equipmentRegister', 'Equipment register'],
    ['equipmentControlRecord', 'Equipment control record'],
    ['equipmentUsageLog', 'Equipment usage log'],
  ] as [PdfTemplateScope, string][])('%s is assigned, labelled "%s"', (scope, label) => {
    expect(isAssigned({ scope })).toBe(true);
    expect(moduleLabel({ scope })).toBe(label);
  });

  it.each([
    ['global', 'global' as PdfTemplateScope],
    ['missing', undefined],
    ['customers', 'customers' as PdfTemplateScope],
  ])('%s is not assigned', (_name, scope) => {
    expect(isAssigned({ scope })).toBe(false);
    expect(moduleLabel({ scope })).toBe('Not assigned');
  });
});
