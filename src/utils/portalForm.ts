/**
 * Public service-request form + company code (Phase 46B-2) — pure helpers.
 *
 * A customer types their company code on the public form; the lookup
 * (customerPortalService.lookupCustomerByPortalCode) returns their customer
 * record and their instruments. These helpers apply that result to the form.
 * No Firebase, no React.
 */

import type { ServiceRequestEquipment, ServiceRequestInput } from '../types';
import type { CustomerEquipmentRow } from '../services/customerEquipmentHistory';
import type { PortalCustomer } from '../services/customerPortalService';

const hasText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

/**
 * Fill the form from the customer record.
 *
 * Company name and address come from the record (the form then locks them).
 * A blank value on the record keeps what was typed instead — CustomerModal
 * does not require an address, and locking an empty required field would
 * leave the form impossible to submit. Contact, phone and email take the
 * record's value only when it has one, like picking a customer from the staff
 * autocomplete (ServiceRequestModal handleSelectCustomer).
 */
export function applyPortalCustomer(form: ServiceRequestInput, customer: PortalCustomer): ServiceRequestInput {
  return {
    ...form,
    customerCompanyName: hasText(customer.name) ? customer.name : form.customerCompanyName,
    address: hasText(customer.address) ? customer.address : form.address,
    customerCode: customer.customerCode,
    contactName: hasText(customer.contact) ? customer.contact.trim() : form.contactName,
    phoneNumber: hasText(customer.phone) ? customer.phone.trim() : form.phoneNumber,
    email: hasText(customer.email) ? customer.email.trim() : form.email,
  };
}

/**
 * An instrument from the lookup as a request line: name, manufacturer, model
 * and serial number from the row; every other field '' — the same shape as
 * the form's default row (ServiceRequestModal.tsx, initial `equipment`).
 */
export function equipmentFromPortalRow(row: CustomerEquipmentRow): ServiceRequestEquipment {
  return {
    name: row.equipmentName,
    manufacturer: row.manufacturer,
    model: row.model,
    capacity: '',
    serialNumber: row.serialNumber,
    calibrationPoint: '',
    calibrationMethods: '',
    unit: '',
    resolution: '',
    assetTag: '',
    note: '',
    accessories: '',
    machineLocation: '',
    calibrationDate: '',
    certificateNumber: '',
  };
}

/** True when every field of the line is missing or blank — the untouched default row. */
function isEmptyEquipment(eq: ServiceRequestEquipment): boolean {
  return Object.values(eq).every((v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === ''));
}

const sameText = (a: string | undefined, b: string | undefined): boolean =>
  (a ?? '').trim().toUpperCase() === (b ?? '').trim().toUpperCase();

/**
 * Add an instrument from the lookup to the request.
 * - A list that is exactly one untouched row is replaced, not appended to.
 * - The same instrument is never added twice: same serial number and same
 *   name (case-insensitive, trimmed), when the serial number is not blank.
 *   One unit calibrated as two types (e.g. a UTM's Force and Extensometer)
 *   shares a serial number but has two names, so both can be added.
 * Returns the list unchanged when the instrument is already on it.
 */
export function addPortalRow(
  equipmentList: ServiceRequestEquipment[],
  row: CustomerEquipmentRow
): ServiceRequestEquipment[] {
  const item = equipmentFromPortalRow(row);

  if (item.serialNumber.trim() !== '') {
    const alreadyListed = equipmentList.some(
      (eq) => sameText(eq.serialNumber, item.serialNumber) && sameText(eq.name, item.name)
    );
    if (alreadyListed) return equipmentList;
  }

  if (equipmentList.length === 1 && isEmptyEquipment(equipmentList[0])) return [item];
  return [...equipmentList, item];
}
