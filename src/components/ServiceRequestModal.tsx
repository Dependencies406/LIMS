import React, { useState, useEffect, useRef } from 'react';
import type { ServiceRequestInput, ServiceRequestEquipment, Customer, ServiceInformation } from '../types';
import { DuplicateIcon } from './common';
import { serviceRequestService } from '../services/serviceRequestService';
import { customerService } from '../services/customerService';
import { equipmentService } from '../services/equipmentService';
import { getManufacturerNames } from '../services/manufacturerListService';
import { getModelNames } from '../services/modelListService';
import { certificateNumberConfigService } from '../services/certificateNumberConfigService';
import { getCalibrationMethodNames } from '../services/calibrationMethodListService';
import { lookupCustomerByPortalCode, type PortalCustomer } from '../services/customerPortalService';
import { formatDateDMY, type CustomerEquipmentRow } from '../services/customerEquipmentHistory';
import { applyPortalCustomer, addPortalRow } from '../utils/portalForm';
import { formatPortalCode } from '../utils/portalCode';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../contexts/AuthContext';

/** Same as Job modal: allowed types plus current value if not in manager list. */
function equipmentTypeSelectOptions(allowed: string[], currentName: string): string[] {
  const cur = currentName.trim();
  const set = new Set(allowed);
  if (cur && !set.has(cur)) set.add(cur);
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function filterMasterListByQuery(names: string[], query: string, max = 25): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return names.filter((n) => n.toLowerCase().includes(q)).slice(0, max);
}

/** Public URL: only strip the certificate number — all other fields are filled by the customer */
function stripStaffOnlyEquipmentFields(eq: ServiceRequestEquipment): ServiceRequestEquipment {
  return {
    ...eq,
    certificateNumber: '',
  };
}

interface ServiceRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  hideCloseButton?: boolean; // For public standalone form
  standalone?: boolean; // Render without modal overlay for public page
}

export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  hideCloseButton = false,
  standalone = false,
}) => {
  // Auth is optional - will be null for public access
  const { currentUser } = useAuth();
  const { success } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const defaultServiceInformation = (): ServiceInformation => ({
    serviceRequested: 'Calibration',
    statementOfConformity: 'Not required',
    statementOfConformityRequirements: '',
  });

  const [form, setForm] = useState<ServiceRequestInput>({
    customerCompanyName: '',
    address: '',
    contactName: '',
    email: '',
    phoneNumber: '',
    fax: '',
    customerReference: '',
    requestedCalibrationDate: '',
    generalRemarks: '',
    serviceInformation: defaultServiceInformation(),
    equipment: [{
      name: '',
      manufacturer: '',
      model: '',
      capacity: '',
      serialNumber: '',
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
    }],
  });

  const patchServiceInformation = (patch: Partial<ServiceInformation>) => {
    setForm((prev) => ({
      ...prev,
      serviceInformation: {
        ...defaultServiceInformation(),
        ...prev.serviceInformation,
        ...patch,
      },
    }));
  };

  // Auto-complete states
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSuggestions, setCustomerSuggestions] = useState<Customer[]>([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [certificateEquipmentTypeNames, setCertificateEquipmentTypeNames] = useState<string[]>([]);
  const [manufacturers, setManufacturers] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [equipmentSuggestions, setEquipmentSuggestions] = useState<{
    manufacturer: string[];
    model: string[];
  }>({ manufacturer: [], model: [] });
  const [showEquipmentSuggestions, setShowEquipmentSuggestions] = useState<{
    manufacturer: boolean;
    model: boolean;
  }>({ manufacturer: false, model: false });
  const [calibrationMethodNames, setCalibrationMethodNames] = useState<string[]>([]);
  const [calibrationMethodSuggestRow, setCalibrationMethodSuggestRow] = useState<number | null>(null);

  // Company code — public form only (Phase 46B-2). The public form cannot read
  // the customer list; a customer types the code the laboratory gave them and
  // lookupCustomerByPortalCode returns their record and instruments.
  const [portalCodeInput, setPortalCodeInput] = useState('');
  const [portalLookingUp, setPortalLookingUp] = useState(false);
  const [portalMessage, setPortalMessage] = useState('');
  const [portalCustomer, setPortalCustomer] = useState<PortalCustomer | null>(null);
  const [portalRows, setPortalRows] = useState<CustomerEquipmentRow[]>([]);
  const [addedPortalRows, setAddedPortalRows] = useState<Set<number>>(() => new Set());
  // Locked only when the record actually has a value (see applyPortalCustomer).
  const lockCompanyName = !!portalCustomer?.name.trim();
  const lockAddress = !!portalCustomer?.address.trim();

  const customerInputRef = useRef<HTMLInputElement>(null);

  // Single effect: stable deps [isOpen, standalone] (same length every render) for HMR / Fast Refresh.
  // Subscribes to certificate equipment types + loads customers / master lists when the form is open.
  useEffect(() => {
    if (!isOpen) return;

    const unsubscribeEquipmentNames =
      certificateNumberConfigService.subscribeToEquipmentNames(setCertificateEquipmentTypeNames);

    const loadData = async () => {
      // Staff form only. `customers` is readable only when signed in (Phase
      // 46B-2); the public form looks a customer up by company code instead.
      if (!standalone) {
        try {
          const customersData = await customerService.getAllCustomers();
          setCustomers(customersData);
        } catch (err) {
          console.error('Error loading customers:', err);
        }
      }

      // Master lists load on their own, each independent of the others, so a
      // failure in one (or in the customer list above) cannot blank the rest.
      const [manufacturersResult, modelsResult, calibrationMethodsResult] = await Promise.allSettled([
        getManufacturerNames(),
        getModelNames(),
        getCalibrationMethodNames(),
      ]);
      if (manufacturersResult.status === 'fulfilled') setManufacturers(manufacturersResult.value);
      else console.error('Error loading manufacturers:', manufacturersResult.reason);
      if (modelsResult.status === 'fulfilled') setModels(modelsResult.value);
      else console.error('Error loading models:', modelsResult.reason);
      if (calibrationMethodsResult.status === 'fulfilled') setCalibrationMethodNames(calibrationMethodsResult.value);
      else console.error('Error loading calibration methods:', calibrationMethodsResult.reason);
    };

    void loadData();

    return () => {
      unsubscribeEquipmentNames();
    };
  }, [isOpen, standalone]);

  // Handle customer company name input with auto-complete
  const handleCustomerCompanyNameChange = (value: string) => {
    if (standalone) {
      // Public form: no customer list to suggest from, and the company code —
      // not the typed name — is what links the customer.
      setForm((prev) => ({ ...prev, customerCompanyName: value }));
      return;
    }

    setForm((prev) => {
      let nextCode = prev.customerCode || '';
      if (nextCode) {
        const linked = customers.find((x) => x.customerCode === nextCode);
        if (!linked || linked.name.trim() !== value.trim()) {
          nextCode = '';
        }
      }
      return { ...prev, customerCompanyName: value, ...(nextCode ? { customerCode: nextCode } : { customerCode: undefined }) };
    });

    if (value.trim().length > 0) {
      const filtered = customers.filter(customer =>
        customer.name.toLowerCase().includes(value.toLowerCase())
      );
      setCustomerSuggestions(filtered);
      setShowCustomerSuggestions(filtered.length > 0);
    } else {
      setCustomerSuggestions([]);
      setShowCustomerSuggestions(false);
    }
  };

  // Select customer from suggestions
  const handleSelectCustomer = (customer: Customer) => {
    setForm((prev) => ({
      ...prev,
      customerCompanyName: customer.name,
      customerCode: customer.customerCode,
      address: customer.address || prev.address,
      contactName: customer.contact?.trim() ? customer.contact.trim() : prev.contactName,
      email: customer.email?.trim() ? customer.email.trim() : prev.email,
      phoneNumber: customer.phone?.trim() ? customer.phone.trim() : prev.phoneNumber,
    }));
    setShowCustomerSuggestions(false);
    setCustomerSuggestions([]);
  };

  // Company code lookup (public form). A miss changes nothing on the form.
  const handlePortalLookup = async () => {
    const code = portalCodeInput.trim();
    if (!code || portalLookingUp) return;
    setPortalLookingUp(true);
    setPortalMessage('');
    try {
      const { customer, rows } = await lookupCustomerByPortalCode(code);
      setForm((prev) => applyPortalCustomer(prev, customer));
      setPortalCustomer(customer);
      // Newest calibration first, as on the staff customer page.
      setPortalRows([...rows].sort((a, b) => b.calibrationDate.localeCompare(a.calibrationDate)));
      setAddedPortalRows(new Set());
    } catch (err) {
      if ((err as { code?: string } | null)?.code === 'functions/not-found') {
        setPortalMessage('Company code not recognised. Check the code, or fill in your details below.');
      } else {
        console.error('Error looking up company code:', err);
        setPortalMessage('The company code could not be checked just now. Please try again, or fill in your details below.');
      }
    } finally {
      setPortalLookingUp(false);
    }
  };

  // Unlock name and address and drop the customer link; everything typed stays.
  const handleUseDifferentCode = () => {
    setPortalCustomer(null);
    setPortalRows([]);
    setAddedPortalRows(new Set());
    setPortalCodeInput('');
    setPortalMessage('');
    setForm((prev) => ({ ...prev, customerCode: undefined }));
  };

  const handleAddPortalRow = (rowIndex: number) => {
    const row = portalRows[rowIndex];
    if (!row) return;
    setForm((prev) => ({ ...prev, equipment: addPortalRow(prev.equipment, row) }));
    setAddedPortalRows((prev) => new Set(prev).add(rowIndex));
  };

  // Handle equipment field changes with auto-complete
  const handleEquipmentChange = (
    index: number,
    field: keyof ServiceRequestEquipment,
    value: string
  ) => {
    setForm(prev => {
      const newEquipment = [...prev.equipment];
      newEquipment[index] = { ...newEquipment[index], [field]: value };
      return { ...prev, equipment: newEquipment };
    });

    // Auto-complete for manufacturer
    if (field === 'manufacturer' && value.trim().length > 0) {
      const filtered = manufacturers.filter(m =>
        m.toLowerCase().includes(value.toLowerCase())
      );
      setEquipmentSuggestions(prev => ({ ...prev, manufacturer: filtered }));
      setShowEquipmentSuggestions(prev => ({ ...prev, manufacturer: filtered.length > 0 }));
    }

    // Auto-complete for model
    if (field === 'model' && value.trim().length > 0) {
      const filtered = models.filter(m =>
        m.toLowerCase().includes(value.toLowerCase())
      );
      setEquipmentSuggestions(prev => ({ ...prev, model: filtered }));
      setShowEquipmentSuggestions(prev => ({ ...prev, model: filtered.length > 0 }));
    }

    // Check equipment by serial number
    if (field === 'serialNumber' && value.trim().length > 0) {
      checkEquipmentBySerialNumber(index, value.trim());
    }
  };

  // Check equipment by serial number
  const checkEquipmentBySerialNumber = async (index: number, serialNumber: string) => {
    try {
      const equipment = await equipmentService.getEquipmentBySerialNumber(serialNumber);
      if (equipment) {
        setForm((prev) => {
          const newEquipment = [...prev.equipment];
          const base = {
            ...newEquipment[index],
            name: equipment.name,
            manufacturer: equipment.manufacturer,
            model: equipment.model,
            capacity: equipment.capacity || '',
            calibrationPoint: (equipment as any).calibrationPoint || '',
            serialNumber: equipment.serialNumber,
          };
          newEquipment[index] = standalone
            ? { ...base, note: '' }
            : { ...base, note: equipment.notes || '' };
          return { ...prev, equipment: newEquipment };
        });
        // Public form: the fields visibly fill in, and the wording is for staff (Phase 46H).
        if (!standalone) success('Equipment information loaded from database');
      }
    } catch (err) {
      // Equipment not found, continue with manual entry
      console.log('Equipment not found by serial number');
    }
  };

  // Select suggestion
  const handleSelectSuggestion = (
    index: number,
    field: 'manufacturer' | 'model',
    value: string
  ) => {
    setForm(prev => {
      const newEquipment = [...prev.equipment];
      newEquipment[index] = { ...newEquipment[index], [field]: value };
      return { ...prev, equipment: newEquipment };
    });
    setShowEquipmentSuggestions(prev => ({ ...prev, [field]: false }));
    setEquipmentSuggestions(prev => ({ ...prev, [field]: [] }));
  };

  const applyCalibrationMethodsFromMaster = (index: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.equipment];
      next[index] = { ...next[index], calibrationMethods: value };
      return { ...prev, equipment: next };
    });
    setCalibrationMethodSuggestRow(null);
  };

  const handleCalibrationMethodsFieldChange = (index: number, value: string) => {
    handleEquipmentChange(index, 'calibrationMethods', value);
    if (value.trim().length > 0) setCalibrationMethodSuggestRow(index);
    else setCalibrationMethodSuggestRow(null);
  };

  // Add equipment row
  const handleAddEquipment = () => {
    setForm(prev => ({
      ...prev,
      equipment: [
        ...prev.equipment,
        {
          name: '',
          manufacturer: '',
          model: '',
          capacity: '',
          serialNumber: '',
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
        },
      ],
    }));
  };

  // Remove equipment row
  const handleRemoveEquipment = (index: number) => {
    if (form.equipment.length > 1) {
      setForm(prev => ({
        ...prev,
        equipment: prev.equipment.filter((_, i) => i !== index),
      }));
    }
  };

  // Duplicate equipment row (all fields except certificateNumber)
  const handleDuplicateEquipment = (index: number) => {
    setForm(prev => {
      const source = prev.equipment[index];
      const duplicate: ServiceRequestEquipment = {
        name: source.name,
        manufacturer: source.manufacturer,
        model: source.model,
        capacity: source.capacity,
        serialNumber: source.serialNumber,
        calibrationPoint: source.calibrationPoint,
        note: source.note,
        calibrationMethods: source.calibrationMethods,
        unit: source.unit,
        resolution: source.resolution,
        assetTag: source.assetTag,
        accessories: source.accessories,
        machineLocation: source.machineLocation,
        calibrationDate: source.calibrationDate,
        // certificateNumber intentionally omitted
      };
      const newEquipment = [...prev.equipment];
      newEquipment.splice(index + 1, 0, duplicate);
      return { ...prev, equipment: newEquipment };
    });
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!form.customerCompanyName || !form.address || !form.contactName || !form.email || !form.phoneNumber) {
      setError('Please fill in all required fields');
      return;
    }

    if (!form.equipment || form.equipment.length === 0) {
      setError('At least one equipment entry is required');
      return;
    }

    // Validate equipment
    const hasInvalidEquipment = form.equipment.some(
      eq => !eq.name || !eq.manufacturer || !eq.model || !eq.serialNumber
    );
    if (hasInvalidEquipment) {
      setError('Please fill in all required equipment fields (Name, Manufacturer, Model, Serial Number)');
      return;
    }

    setLoading(true);

    try {
      // ── Customer lookup / auto-create ─────────────────────────────────────
      // Public form (Phase 46B-2): the ONLY link is an applied company code.
      // No name match (there is no customer list) and no auto-create: creating
      // a customer reads `customers` first (customerService.createCustomer),
      // which a public visitor cannot do, and a signed-in user on this page,
      // with no list to match against, would create a duplicate customer every
      // time. Without a code the request carries no customer code, and staff
      // link it on conversion (PendingJobsPage name fallback), as for any
      // public request.
      // Trim both sides before comparing so trailing spaces never cause a miss.
      const formName = form.customerCompanyName.trim().toLowerCase();
      const existingCustomer = standalone
        ? undefined
        : customers.find(c => c.name.trim().toLowerCase() === formName);

      // resolvedCustomerCode: the code we'll attach to the service request.
      // Start from whatever the user selected in the dropdown (may be empty for new customers).
      let resolvedCustomerCode: string | undefined = standalone
        ? portalCustomer?.customerCode || undefined
        : existingCustomer?.customerCode || form.customerCode || undefined;

      if (!standalone && !existingCustomer) {
        // New customer — generate an ID and create the record.
        // Errors are logged but do NOT abort the service request; the SR will
        // still be saved with the resolved code so conversion can link it later.
        try {
          const { getNextCustomerId, incrementCustomerIdSequence } = await import('../services/customerIdService');
          const customerId = await getNextCustomerId();
          await customerService.createCustomer({
            customerCode: customerId,
            name: form.customerCompanyName.trim(),
            contact: form.contactName || '',
            address: form.address || '',
            email: form.email || '',
            phone: form.phoneNumber || '',
          });
          // Only increment after the record is safely written
          await incrementCustomerIdSequence();
          resolvedCustomerCode = customerId;
          success('New customer created automatically');
        } catch (err) {
          console.error('Error creating customer:', err);
          // resolvedCustomerCode remains undefined; conversion falls back to name search
        }
      }

      const equipmentForWrite = standalone
        ? form.equipment.map(stripStaffOnlyEquipmentFields)
        : form.equipment;

      // Store equipment by serial number
      for (const eq of equipmentForWrite) {
        if (eq.serialNumber) {
          try {
            await equipmentService.createOrUpdateEquipment({
              serialNumber: eq.serialNumber,
              name: eq.name,
              manufacturer: eq.manufacturer,
              model: eq.model,
              capacity: eq.capacity,
              notes: eq.note,
            });
          } catch (err) {
            console.error('Error storing equipment:', err);
            // Continue even if equipment storage fails
          }
        }
      }

      // Build payload — always include resolvedCustomerCode so the converting
      // staff member never has to fall back to a fragile name search.
      const requestPayload: ServiceRequestInput = standalone
        ? {
            ...form,
            customerCode: resolvedCustomerCode,
            equipment: equipmentForWrite,
            serviceInformation: {
              ...defaultServiceInformation(),
              ...form.serviceInformation,
              statementOfConformityRequirements: '',
            },
          }
        : { ...form, customerCode: resolvedCustomerCode };

      // Create service request (allow without authentication for public access)
      await serviceRequestService.createServiceRequest(requestPayload, currentUser?.uid || undefined);

      // Public form: the page shows its own "Request Submitted!" view (Phase 46H).
      if (!standalone) success('Service request created successfully!');
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 1000);
    } catch (err: any) {
      console.error('Error creating service request:', err);
      setError(err.message || 'Failed to create service request. Please try again.');
      setLoading(false);
    }
  };

  // Reset form on close
  const handleClose = () => {
    setForm({
      customerCompanyName: '',
      address: '',
      contactName: '',
      email: '',
      phoneNumber: '',
      fax: '',
      customerReference: '',
      requestedCalibrationDate: '',
      generalRemarks: '',
      serviceInformation: defaultServiceInformation(),
      equipment: [{
        name: '',
        manufacturer: '',
        model: '',
        capacity: '',
        serialNumber: '',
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
      }],
    });
    setError('');
    setShowCustomerSuggestions(false);
    setShowEquipmentSuggestions({ manufacturer: false, model: false });
    setCalibrationMethodSuggestRow(null);
    setPortalCodeInput('');
    setPortalMessage('');
    setPortalCustomer(null);
    setPortalRows([]);
    setAddedPortalRows(new Set());
    onClose();
  };

  if (!isOpen) return null;

  // Render form content (shared between modal and standalone modes)
  const renderFormContent = () => (
    <>
      {!standalone && (
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Customer Service Request</h2>
          {!hideCloseButton && (
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Customer Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Customer Information</h3>

            {standalone && (
              <div>
                {portalCustomer ? (
                  <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Company code{' '}
                        <span className="font-mono font-medium">{formatPortalCode(portalCodeInput.trim())}</span>{' '}
                        applied. Your company details are filled in from our records.
                      </span>
                      <button
                        type="button"
                        onClick={handleUseDifferentCode}
                        className="text-sm font-medium text-primary-600 hover:underline"
                      >
                        Use a different code
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-green-700">
                      Your instruments are listed under Equipment Information below.
                    </p>
                  </div>
                ) : (
                  <>
                    <label htmlFor="sr-company-code" className="block text-sm font-medium text-gray-700 mb-1">
                      Company code (if you have one)
                    </label>
                    <p className="text-xs text-gray-500 mb-1">Your company code is provided by the laboratory.</p>
                    <div className="flex gap-2">
                      <input
                        id="sr-company-code"
                        type="text"
                        value={portalCodeInput}
                        onChange={(e) => setPortalCodeInput(e.target.value)}
                        onKeyDown={(e) => {
                          // Enter looks the code up instead of submitting the whole form.
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handlePortalLookup();
                          }
                        }}
                        className="input w-full font-mono uppercase"
                        placeholder="XXXXX-XXXXX"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button
                        type="button"
                        onClick={() => void handlePortalLookup()}
                        className="btn btn-secondary whitespace-nowrap"
                        disabled={portalLookingUp}
                      >
                        {portalLookingUp ? 'Looking up…' : 'Look up'}
                      </button>
                    </div>
                    {portalMessage && <p className="mt-1 text-sm text-red-600">{portalMessage}</p>}
                  </>
                )}
              </div>
            )}

            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company / organization name <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-500 mb-1">
                {standalone
                  ? (lockCompanyName ? 'Filled in from your company code.' : 'Enter your company or organization name.')
                  : 'Type to search your customer directory (same field as the job form). Choosing a row links the customer code for conversion to a job.'}
              </p>
              <input
                ref={customerInputRef}
                type="text"
                value={form.customerCompanyName || ''}
                onChange={(e) => handleCustomerCompanyNameChange(e.target.value)}
                onBlur={() => setTimeout(() => setShowCustomerSuggestions(false), 200)}
                onFocus={() => {
                  if (form.customerCompanyName && customerSuggestions.length > 0) {
                    setShowCustomerSuggestions(true);
                  }
                }}
                readOnly={lockCompanyName}
                className={lockCompanyName ? 'input w-full bg-gray-100 text-gray-700 cursor-not-allowed' : 'input w-full'}
                required
                placeholder={standalone ? 'Company or organization name' : 'Type to search existing customers...'}
              />
              {form.customerCode ? (
                <p className="mt-1 text-xs text-gray-600">
                  Linked to customer code <span className="font-mono font-medium">{form.customerCode}</span>
                </p>
              ) : null}
              {!standalone && showCustomerSuggestions && customerSuggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {customerSuggestions.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault(); // Prevent input blur
                        handleSelectCustomer(customer);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium text-gray-900">{customer.name}</div>
                      <div className="text-sm text-gray-500">{customer.address}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.address || ''}
                onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                readOnly={lockAddress}
                className={lockAddress ? 'input w-full bg-gray-100 text-gray-700 cursor-not-allowed' : 'input w-full'}
                rows={3}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contact Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.contactName || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, contactName: e.target.value }))}
                  className="input w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={form.email || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  className="input w-full"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={form.phoneNumber || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, phoneNumber: e.target.value }))}
                  className="input w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fax</label>
                <input
                  type="tel"
                  value={form.fax || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, fax: e.target.value }))}
                  className="input w-full"
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>

          {/* Request reference & dates */}
          <div className="space-y-4 border border-gray-200 rounded-lg p-4 bg-gray-50/80">
            <h3 className="text-lg font-semibold text-gray-900">Request details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer PO / reference
                </label>
                <p className="text-xs text-gray-500 mb-1">
                  {standalone ? 'Your internal purchase order or reference number (optional).' : 'Maps to the job purchase order / reference field when converted'}
                </p>
                <input
                  type="text"
                  value={form.customerReference || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, customerReference: e.target.value }))}
                  className="input w-full"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Request calibration date
                </label>
                <p className="text-xs text-gray-500 mb-1">
                  {standalone ? 'Your preferred date for calibration service.' : 'Preferred date for calibration. When this request is converted to a job, it becomes the job schedule date.'}
                </p>
                <input
                  type="date"
                  value={form.requestedCalibrationDate || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, requestedCalibrationDate: e.target.value }))}
                  className="input w-full"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">General remarks / special instructions</label>
              <textarea
                value={form.generalRemarks || ''}
                onChange={(e) => setForm(prev => ({ ...prev, generalRemarks: e.target.value }))}
                className="input w-full"
                rows={3}
                placeholder="Optional — site access, handling, turnaround, etc."
              />
            </div>
          </div>

          {/* Service information (aligned with job module Service tab) */}
          <div className="space-y-4 border border-gray-200 rounded-lg p-4 bg-white">
            <h3 className="text-lg font-semibold text-gray-900">Service Information</h3>
            <p className="text-sm text-gray-600">Important information for both laboratory and customer (same options as when creating a job)</p>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Service Requested</label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="sr_serviceRequested"
                  checked={form.serviceInformation?.serviceRequested === 'Calibration'}
                  onChange={() => patchServiceInformation({ serviceRequested: 'Calibration' })}
                  className="w-4 h-4 text-primary-600"
                />
                <span className="text-sm text-gray-700">Calibration</span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Statement of Conformity</label>
              <div className="space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="sr_soc"
                    checked={form.serviceInformation?.statementOfConformity === 'Required'}
                    onChange={() => patchServiceInformation({ statementOfConformity: 'Required' })}
                    className="w-4 h-4 text-primary-600"
                  />
                  <span className="text-sm text-gray-700">Required</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="sr_soc"
                    checked={form.serviceInformation?.statementOfConformity === 'Not required'}
                    onChange={() => patchServiceInformation({ statementOfConformity: 'Not required' })}
                    className="w-4 h-4 text-primary-600"
                  />
                  <span className="text-sm text-gray-700">Not required</span>
                </label>
              </div>
              {form.serviceInformation?.statementOfConformity === 'Required' && standalone ? (
                <p className="mt-3 text-sm text-gray-600 rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
                  Requirements and specifications for the statement of conformity will be recorded with laboratory staff after this request is converted to a job. Reference PDFs can be attached on the job record.
                </p>
              ) : null}
              {form.serviceInformation?.statementOfConformity === 'Required' && !standalone ? (
                <div className="mt-3 space-y-1">
                  <label className="text-xs text-gray-600 font-medium block">
                    Please specify requirements/specifications:
                  </label>
                  <textarea
                    value={form.serviceInformation?.statementOfConformityRequirements || ''}
                    onChange={(e) => patchServiceInformation({ statementOfConformityRequirements: e.target.value })}
                    className="input w-full h-20 resize-none"
                    placeholder="Enter specific requirements or specifications for the statement of conformity"
                  />
                  <p className="text-xs text-gray-500">
                    Reference PDFs can be attached after this request is converted to a job (in the job record).
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Equipment Information */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Equipment Information</h3>
              <button
                type="button"
                onClick={handleAddEquipment}
                className="btn btn-secondary text-sm"
              >
                + Add Equipment
              </button>
            </div>

            {standalone && portalCustomer && (
              <div className="rounded-lg border border-gray-200 bg-gray-50/80 p-4">
                <h4 className="font-medium text-gray-900">Your instruments in our system</h4>
                {portalRows.length === 0 ? (
                  <p className="mt-1 text-sm text-gray-500">No instruments are on record for your company yet.</p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          <th className="py-2 pr-4">Instrument</th>
                          <th className="py-2 pr-4">Model</th>
                          <th className="py-2 pr-4">S/N</th>
                          <th className="py-2 pr-4 whitespace-nowrap">Last calibration</th>
                          <th className="py-2 pr-4 whitespace-nowrap">Due date</th>
                          <th className="py-2"><span className="sr-only">Add</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {portalRows.map((r, rowIndex) => {
                          const added = addedPortalRows.has(rowIndex);
                          return (
                            <tr key={`${r.jobDocId}-${r.serialNumber}-${r.equipmentName}-${rowIndex}`}>
                              <td className="py-2 pr-4 text-gray-900">{r.equipmentName || '—'}</td>
                              <td className="py-2 pr-4 text-gray-600">{r.model || '—'}</td>
                              <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">{r.serialNumber || '—'}</td>
                              <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">{formatDateDMY(r.calibrationDate)}</td>
                              <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">{formatDateDMY(r.dueDate)}</td>
                              <td className="py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleAddPortalRow(rowIndex)}
                                  className="btn btn-secondary btn-sm whitespace-nowrap"
                                  disabled={added}
                                >
                                  {added ? 'Added' : 'Add to request'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {form.equipment.map((eq, index) => {
              const calibrationMethodMatches = filterMasterListByQuery(
                calibrationMethodNames,
                eq.calibrationMethods || ''
              );
              return (
              <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-700">Equipment #{index + 1}</h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDuplicateEquipment(index)}
                      title="Duplicate this item"
                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                    >
                      <DuplicateIcon className="w-4 h-4" />
                    </button>
                    {form.equipment.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveEquipment(index)}
                        title="Remove this item"
                        className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Equipment type (name) <span className="text-red-500">*</span>
                    </label>
                    <p className="text-xs text-gray-500 mb-1">
                      {certificateEquipmentTypeNames.length > 0
                        ? (standalone ? 'Select the type of equipment to be calibrated.' : 'Same types as Certificate Number Manager (matches the job form).')
                        : (standalone ? 'Enter the name of your equipment type.' : 'No types in Certificate Number Manager yet—enter a name, or add types under Settings.')}
                    </p>
                    {certificateEquipmentTypeNames.length > 0 ? (
                      <select
                        value={eq.name || ''}
                        onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
                        className="input w-full"
                        required
                      >
                        <option value="">Select equipment type…</option>
                        {equipmentTypeSelectOptions(certificateEquipmentTypeNames, eq.name).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                            {certificateEquipmentTypeNames.includes(opt) ? '' : ' (not in manager)'}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={eq.name || ''}
                        onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
                        className="input w-full"
                        required
                        placeholder="Equipment name or type"
                      />
                    )}
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manufacturer <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={eq.manufacturer || ''}
                      onChange={(e) => handleEquipmentChange(index, 'manufacturer', e.target.value)}
                      onBlur={() => setTimeout(() => setShowEquipmentSuggestions(prev => ({ ...prev, manufacturer: false })), 200)}
                      onFocus={() => {
                        if (eq.manufacturer && equipmentSuggestions.manufacturer.length > 0) {
                          setShowEquipmentSuggestions(prev => ({ ...prev, manufacturer: true }));
                        }
                      }}
                      className="input w-full"
                      required
                      placeholder="Type to search..."
                    />
                    {showEquipmentSuggestions.manufacturer && equipmentSuggestions.manufacturer.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                        {equipmentSuggestions.manufacturer.map((m, i) => (
                          <button
                            key={i}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault(); // Prevent input blur
                              handleSelectSuggestion(index, 'manufacturer', m);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Model <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={eq.model || ''}
                      onChange={(e) => handleEquipmentChange(index, 'model', e.target.value)}
                      onBlur={() => setTimeout(() => setShowEquipmentSuggestions(prev => ({ ...prev, model: false })), 200)}
                      onFocus={() => {
                        if (eq.model && equipmentSuggestions.model.length > 0) {
                          setShowEquipmentSuggestions(prev => ({ ...prev, model: true }));
                        }
                      }}
                      className="input w-full"
                      required
                      placeholder="Type to search..."
                    />
                    {showEquipmentSuggestions.model && equipmentSuggestions.model.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                        {equipmentSuggestions.model.map((m, i) => (
                          <button
                            key={i}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault(); // Prevent input blur
                              handleSelectSuggestion(index, 'model', m);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Capacity
                    </label>
                    <input
                      type="text"
                      value={eq.capacity || ''}
                      onChange={(e) => handleEquipmentChange(index, 'capacity', e.target.value)}
                      className="input w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Serial number <span className="text-red-500">*</span>
                    </label>
                    <p className="text-xs text-gray-500 mb-1">
                      {standalone ? 'Unique identifier on the equipment nameplate or label.' : 'Serial or ID number (same as job form)'}
                    </p>
                    <input
                      type="text"
                      value={eq.serialNumber || ''}
                      onChange={(e) => handleEquipmentChange(index, 'serialNumber', e.target.value)}
                      className="input w-full"
                      required
                      placeholder="Enter serial number to auto-load equipment info"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Accessories</label>
                    <p className="text-xs text-gray-500 mb-1">
                      {standalone ? 'List any accessories, cables, or adapters included with the equipment.' : 'Included accessories or parts (maps to job equipment)'}
                    </p>
                    <textarea
                      value={eq.accessories || ''}
                      onChange={(e) => handleEquipmentChange(index, 'accessories', e.target.value)}
                      className="input w-full resize-y"
                      rows={2}
                      placeholder="Optional"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Calibration point
                    </label>
                    <input
                      type="text"
                      value={eq.calibrationPoint || ''}
                      onChange={(e) => handleEquipmentChange(index, 'calibrationPoint', e.target.value)}
                      className="input w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                    <p className="text-xs text-gray-500 mb-1">e.g. V, °C, bar</p>
                    <input
                      type="text"
                      value={eq.unit || ''}
                      onChange={(e) => handleEquipmentChange(index, 'unit', e.target.value)}
                      className="input w-full"
                      placeholder="Optional"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {standalone ? 'Preferred calibration method' : 'Calibration methods'}
                    </label>
                    <p className="text-xs text-gray-500 mb-1">
                      {standalone
                        ? 'If you have a preferred calibration method or standard, enter it here.'
                        : 'Type to match the calibration method list in Settings, or enter any text (same behavior as the job form).'}
                    </p>
                    <div className="relative">
                      <input
                        type="text"
                        value={eq.calibrationMethods || ''}
                        onChange={(e) => handleCalibrationMethodsFieldChange(index, e.target.value)}
                        onFocus={() => {
                          if ((eq.calibrationMethods || '').trim().length > 0) {
                            setCalibrationMethodSuggestRow(index);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => {
                            setCalibrationMethodSuggestRow((cur) => (cur === index ? null : cur));
                          }, 200);
                        }}
                        autoComplete="off"
                        className="input w-full"
                        placeholder={standalone ? 'e.g. ISO/IEC 17025, direct comparison (optional)' : 'Calibration methods'}
                      />
                      {calibrationMethodSuggestRow === index &&
                      calibrationMethodMatches.length > 0 &&
                      (eq.calibrationMethods || '').trim().length > 0 ? (
                        <ul
                          className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
                          role="listbox"
                        >
                          {calibrationMethodMatches.map((m) => (
                            <li key={`calm-${index}-${m}`} role="option">
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  applyCalibrationMethodsFromMaster(index, m);
                                }}
                              >
                                {m}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {standalone ? 'Equipment location / site' : 'Location'}
                    </label>
                    <p className="text-xs text-gray-500 mb-1">
                      {standalone ? 'Where is this equipment located or used?' : 'Machine or site location'}
                    </p>
                    <input
                      type="text"
                      value={eq.machineLocation || ''}
                      onChange={(e) => handleEquipmentChange(index, 'machineLocation', e.target.value)}
                      className="input w-full"
                      placeholder="Optional"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {standalone ? 'Previous calibration date' : 'Calibration date'}
                    </label>
                    <p className="text-xs text-gray-500 mb-1">
                      {standalone ? 'Date of last calibration, if known.' : 'If known (optional)'}
                    </p>
                    <input
                      type="date"
                      value={eq.calibrationDate || ''}
                      onChange={(e) => handleEquipmentChange(index, 'calibrationDate', e.target.value)}
                      className="input w-full"
                    />
                  </div>

                  {!standalone && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Certificate number</label>
                      <p className="text-xs text-gray-500 mb-1">Optional; lab may assign on the job</p>
                      <input
                        type="text"
                        value={eq.certificateNumber || ''}
                        onChange={(e) => handleEquipmentChange(index, 'certificateNumber', e.target.value)}
                        className="input w-full font-mono"
                        placeholder="Optional"
                        autoComplete="off"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Resolution</label>
                    <input
                      type="text"
                      value={eq.resolution || ''}
                      onChange={(e) => handleEquipmentChange(index, 'resolution', e.target.value)}
                      className="input w-full"
                      placeholder="Optional"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Asset / ID tag no.
                    </label>
                    <input
                      type="text"
                      value={eq.assetTag || ''}
                      onChange={(e) => handleEquipmentChange(index, 'assetTag', e.target.value)}
                      className="input w-full"
                      placeholder="Optional"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {standalone ? 'Special instructions / remarks' : 'Note'}
                    </label>
                    {standalone && (
                      <p className="text-xs text-gray-500 mb-1">
                        Any special handling requirements, known issues, or additional details for this item.
                      </p>
                    )}
                    <textarea
                      value={eq.note || ''}
                      onChange={(e) => handleEquipmentChange(index, 'note', e.target.value)}
                      className="input w-full"
                      rows={2}
                      placeholder={standalone ? 'Optional' : ''}
                    />
                  </div>
                </div>
              </div>
            );
            })}
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-4 pt-4 border-t border-gray-200">
            {!standalone && (
              <button
                type="button"
                onClick={handleClose}
                className="btn btn-secondary"
                disabled={loading}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className={standalone ? 'btn btn-primary px-10 py-3 text-base' : 'btn btn-primary'}
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting…
                </span>
              ) : (standalone ? 'Submit Service Request' : 'Submit Request')}
            </button>
          </div>
        </form>
    </>
  );

  // Standalone mode (for public page) — no overlay, no wrapper (page controls styling)
  if (standalone) {
    return <>{renderFormContent()}</>;
  }

  // Modal mode (default) - with overlay
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto m-4">
        {renderFormContent()}
      </div>
    </div>
  );
};
