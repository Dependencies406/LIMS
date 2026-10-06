/**
 * Public form equipment type (Phase 47B): the select/"Other" state derived
 * from the stored name.
 */

import { describe, it, expect } from 'vitest';
import { OTHER, typeChoice } from '../equipmentTypeChoice';

const NAMES = ['Force Gauge', 'Pressure Gauge', 'Thermometer'];

describe('typeChoice', () => {
  it('nothing stored: nothing chosen', () => {
    expect(typeChoice('', NAMES)).toEqual({ selected: '', otherText: '' });
  });

  it('a listed name: that name is chosen', () => {
    expect(typeChoice('Pressure Gauge', NAMES)).toEqual({ selected: 'Pressure Gauge', otherText: '' });
  });

  it('a name not in the list: Other, with the name in the text box', () => {
    expect(typeChoice('Torque Wrench', NAMES)).toEqual({ selected: OTHER, otherText: 'Torque Wrench' });
  });

  it('matching is exact apart from surrounding spaces', () => {
    expect(typeChoice('  Thermometer ', NAMES)).toEqual({ selected: 'Thermometer', otherText: '' });
    expect(typeChoice('thermometer', NAMES)).toEqual({ selected: OTHER, otherText: 'thermometer' });
  });

  it('only spaces counts as nothing stored', () => {
    expect(typeChoice('   ', NAMES)).toEqual({ selected: '', otherText: '' });
  });

  it('the Other text keeps what was typed, spaces included', () => {
    expect(typeChoice('Torque ', NAMES)).toEqual({ selected: OTHER, otherText: 'Torque ' });
  });

  it('an empty list puts any name under Other', () => {
    expect(typeChoice('Thermometer', [])).toEqual({ selected: OTHER, otherText: 'Thermometer' });
  });
});
