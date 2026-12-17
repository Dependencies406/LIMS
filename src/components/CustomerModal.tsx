import React, { useState, useEffect } from 'react';
import type { Customer } from '../types';
import { db, doc, updateDoc, serverTimestamp } from '../services/firebase';
import { customerService } from '../services/customerService';
import { getNextCustomerId, incrementCustomerIdSequence } from '../services/customerIdService';
import { usePermission } from '../hooks/usePermission';
import { useAuth } from '../contexts/AuthContext';
import { deleteCustomer } from '../services/firestoreDeletionService';

/**
 * Shown on the Delete control when the signed-in user's role does not carry
 * `customers.delete` (Phase 36).
 *
 * Disabled with an explanation rather than hidden, so the user can tell the
 * difference between "not allowed" and "not there".
 */
export const CUSTOMER_DELETE_NOT_PERMITTED_TITLE =
  'Your role cannot delete customers. Ask an administrator to grant "Delete customers".';

interface CustomerModalProps {
  customer: Customer | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({ customer, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { currentUser } = useAuth();
  // Phase 36: deleting a customer is destructive, and firestore.rules now
  // refuses it without this permission. Gate the control so the app never
  // offers an action the database will reject.
  const { hasPermission: canDeleteCustomer } = usePermission('customers.delete');

  const [form, setForm] = useState({
    customerCode: '',
    name: '',
    contact: '',
    address: '',
    email: '',
    phone: '',
    officePhone: '',
    taxId: ''
  });

  useEffect(() => {
    if (customer) {
      setForm({
        customerCode: customer.customerCode,
        name: customer.name,
        contact: customer.contact,
        address: customer.address,
        email: customer.email || '',
        phone: customer.phone || '',
        officePhone: customer.officePhone || '',
        taxId: customer.taxId || ''
      });
    } else {
      // Offer the next number from the Settings counter (system/customerIdSettings),
      // the same one the Job form uses.
      generateCustomerCode();
    }
  }, [customer]);

  const generateCustomerCode = async () => {
    const customerCode = await getNextCustomerId();
    setForm(prev => ({ ...prev, customerCode }));
  };

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!form.customerCode || !form.name) {
      setError('Please fill in all required fields');
      return;
    }

    // Tax ID is optional, but when given it must be exactly 13 digits.
    // Spaces and dashes are allowed while typing and are not saved.
    const cleanedTaxId = form.taxId.replace(/[\s-]/g, '');
    if (cleanedTaxId !== '' && !/^\d{13}$/.test(cleanedTaxId)) {
      setError('Tax ID must be 13 digits');
      return;
    }

    // App fix 12 (2026-12-16): warn before creating a second customer with the same name
    // (case, and repeated spaces, ignored).
    if (!customer) {
      const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
      try {
        const all = await customerService.getAllCustomers();
        const same = all.find((c) => norm(c.name || '') === norm(form.name));
        if (same && !window.confirm(
          `A customer named "${same.name}" already exists (${same.customerCode}).\n\nCreate another customer with the same name?`
        )) {
          return;
        }
      } catch {
        // The check is a help only; if the list cannot be read, carry on.
      }
    }

    setLoading(true);

    try {
      const customerData = {
        name: form.name,
        contact: form.contact,
        address: form.address,
        email: form.email,
        phone: form.phone,
        officePhone: form.officePhone,
        taxId: cleanedTaxId,
        updatedAt: serverTimestamp(),
        ...(customer ? {} : { createdAt: serverTimestamp() })
      };

      if (customer) {
        // Update existing customer (use customer code as document ID)
        await updateDoc(doc(db, 'customers', customer.customerCode), customerData);
      } else {
        // Create new customer. createCustomer refuses a code that already exists
        // (it throws instead of overwriting), so a taken number stops here.
        await customerService.createCustomer({
          customerCode: form.customerCode,
          name: form.name,
          contact: form.contact,
          address: form.address,
          email: form.email,
          phone: form.phone,
          officePhone: form.officePhone,
          taxId: cleanedTaxId
        });

        // Move the Settings counter only after the customer was saved.
        await incrementCustomerIdSequence();
      }

      // Show success message
      setSuccessMessage(customer ? 'Changes saved!' : 'Customer created successfully!');
      setShowSuccess(true);
      
      // Close modal after showing success for 1 second
      setTimeout(() => {
        onSuccess();
      }, 1000);
    } catch (err) {
      console.error('Error saving customer:', err);
      setError((err as { message?: string } | null)?.message || 'Failed to save customer. Please try again.');
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!customer) return;
    if (!currentUser) {
      setError('You must be signed in to delete a customer.');
      return;
    }
    
    setLoading(true);
    try {
      // App fix 11 (owner, 2026-12-16): the customer moves to the Recycle Bin (restore or delete
      // permanently there), like a Job; it is no longer deleted for good here.
      await deleteCustomer(customer.customerCode, { userId: currentUser.uid, softDelete: true });
      
      // Show success message
      setSuccessMessage('Customer moved to the Recycle Bin.');
      setShowSuccess(true);
      
      // Close modal after showing success for 1 second
      setTimeout(() => {
        onSuccess();
      }, 1000);
    } catch (err) {
      console.error('Error deleting customer:', err);
      setError('Failed to delete customer. Please try again.');
      setLoading(false);
    }
  };

  return (
    // App fix 14 (2026-12-16): a click outside no longer closes the window (typed data was lost); use × or Cancel.
    <div className="modal">
      <div className="modal-content max-w-2xl" onClick={e => e.stopPropagation()}>
        {/* Loading/Success Overlay */}
        {(loading || showSuccess) && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 rounded-lg">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4">
              <div className="text-center">
                {showSuccess ? (
                  <>
                    {/* Success Checkmark */}
                    <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
                      <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-green-600 mb-2">
                      {successMessage}
                    </h3>
                    <p className="text-gray-600 text-sm">Redirecting...</p>
                  </>
                ) : (
                  <>
                    {/* Loading Spinner */}
                    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mx-auto mb-4"></div>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      {showDeleteConfirm ? 'Deleting customer...' : customer ? 'Saving changes...' : 'Creating customer...'}
                    </h3>
                    <p className="text-gray-600 text-sm">Please wait</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">
            {customer ? 'Edit Customer' : 'Create New Customer'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.customerCode}
                onChange={(e) => handleChange('customerCode', e.target.value)}
                className="input"
                required
                disabled={!!customer}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contact Person
            </label>
            <input
              type="text"
              value={form.contact}
              onChange={(e) => handleChange('contact', e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address
            </label>
            <textarea
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
              className="input"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              className="input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Phone
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Office Phone
              </label>
              <input
                type="tel"
                value={form.officePhone}
                onChange={(e) => handleChange('officePhone', e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tax ID
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={form.taxId}
              onChange={(e) => handleChange('taxId', e.target.value)}
              className="input"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t border-gray-200">
            {customer && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="btn btn-danger disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loading || !canDeleteCustomer}
                title={canDeleteCustomer ? 'Delete this customer' : CUSTOMER_DELETE_NOT_PERMITTED_TITLE}
              >
                Delete
              </button>
            )}
            <div className={`flex space-x-3 ${customer ? '' : 'ml-auto'}`}>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-secondary"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Saving...' : customer ? 'Update Customer' : 'Create Customer'}
              </button>
            </div>
          </div>
        </form>

        {/* Delete Confirmation */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
            <div className="bg-white rounded-lg p-6 max-w-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Confirm Delete</h3>
              <p className="text-gray-600 mb-4">
                Move this customer to the Recycle Bin? It can be restored from the Recycle Bin, or deleted permanently there.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="btn btn-secondary"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="btn btn-danger"
                  disabled={loading}
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

