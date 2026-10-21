/**
 * PDF Template Manager Modal
 * Lists and manages PDF templates - Modern SaaS Design
 */

import React, { useState, useEffect } from 'react';
import { pdfTemplateService } from '../services/pdfTemplateService';
import { PdfTemplateBuilderModal } from './PdfTemplateBuilderModal';
import { useToast } from '../hooks/useToast';
import { usePermissions } from '../contexts/PermissionContext';
import { useAuth } from '../contexts/AuthContext';
import { PdfTemplateHistoryModal } from './PdfTemplateHistoryModal';
import { pdfTemplateActorOf, type PdfTemplate } from '../modules/pdf-template-builder/types';
import type { User } from '../types';
import { TEMPLATE_MODULES, isAssigned, moduleLabel } from '../modules/pdf-template-builder/templateModules';

/** "Show:" filter value: 'all', one module's scope, or 'unassigned'. */
type ModuleFilter = 'all' | 'unassigned' | (typeof TEMPLATE_MODULES)[number]['value'];

/**
 * The signed-in user, or null outside an AuthProvider. useAuth() always runs (same hook
 * order every render); only its "no provider" throw is caught — the 48F/48G manager
 * tests render this modal without one.
 */
function useOptionalCurrentUser(): User | null {
  try {
    return useAuth().currentUser;
  } catch {
    return null;
  }
}

export interface PdfTemplateManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PdfTemplateManagerModal: React.FC<PdfTemplateManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { success, error: showError } = useToast();
  // Each action shows only with its permission; firestore.rules enforces the same (Phase 48G).
  const { can } = usePermissions();
  const canCreate = can('pdfTemplates.create');
  const canEdit = can('pdfTemplates.edit');
  const canDuplicate = can('pdfTemplates.duplicate');
  const canDelete = can('pdfTemplates.delete');
  const [templates, setTemplates] = useState<PdfTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>();
  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>('all');
  // Phase 50G1: Delete archives; this view lists only the archived templates.
  const [showArchived, setShowArchived] = useState(false);
  const [historyTemplate, setHistoryTemplate] = useState<PdfTemplate | null>(null);
  const currentUser = useOptionalCurrentUser();
  // Phase 50G3: the History Reset button. Same rule as AuthContext's isAdmin.
  const isAdmin = currentUser?.role?.toLowerCase() === 'admin';

  const visibleTemplates = templates.filter((t) => {
    if (!!t.archived !== showArchived) return false;
    if (moduleFilter === 'all') return true;
    if (moduleFilter === 'unassigned') return !isAssigned(t);
    return t.scope === moduleFilter;
  });

  useEffect(() => {
    if (isOpen) {
      // Wrap in error handler to prevent unhandled promise rejections
      loadTemplates().catch(error => {
        console.error('Failed to load templates:', error);
      });
    }
  }, [isOpen]);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const loaded = await pdfTemplateService.getAllTemplates();
      setTemplates(loaded);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setEditingTemplateId(undefined);
    setShowBuilder(true);
  };

  const handleEdit = (templateId: string) => {
    setEditingTemplateId(templateId);
    setShowBuilder(true);
  };

  const handleDuplicate = async (templateId: string) => {
    try {
      await pdfTemplateService.duplicateTemplate(templateId);
      await loadTemplates();
      success('Template duplicated successfully');
    } catch (error) {
      console.error('Failed to duplicate template:', error);
      showError('Failed to duplicate template');
    }
  };

  // "Delete" archives (Phase 50G1): nothing is deleted, and Restore brings it back.
  const handleDelete = async (templateId: string) => {
    if (!confirm("Archive this template? It will no longer be offered for printing. Certificates and forms already printed are not affected. You can restore it from 'Show archived templates'.")) return;
    if (!currentUser) {
      showError('Failed to archive template: not signed in');
      return;
    }

    try {
      await pdfTemplateService.archiveTemplate(templateId, pdfTemplateActorOf(currentUser));
      await loadTemplates();
      success('Template archived');
    } catch (error) {
      console.error('Failed to archive template:', error);
      showError('Failed to archive template');
    }
  };

  const handleRestore = async (templateId: string) => {
    if (!currentUser) {
      showError('Failed to restore template: not signed in');
      return;
    }

    try {
      await pdfTemplateService.restoreTemplate(templateId, pdfTemplateActorOf(currentUser));
      await loadTemplates();
      success('Template restored');
    } catch (error) {
      console.error('Failed to restore template:', error);
      showError('Failed to restore template');
    }
  };

  const handleBuilderClose = async () => {
    setShowBuilder(false);
    setEditingTemplateId(undefined);
    // Await to prevent race conditions, wrap in try-catch to prevent unhandled rejections
    try {
      await loadTemplates();
    } catch (error) {
      console.error('Failed to reload templates after builder close:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
        <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between" style={{ borderBottomColor: '#E5E7EB' }}>
            <h2 className="text-xl font-bold text-gray-900" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
              PDF Template Manager
            </h2>
            <div className="flex items-center gap-3">
              {canCreate && (
                <button
                  onClick={handleCreateNew}
                  className="px-4 py-2 rounded-md text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: '#0055FF',
                    color: '#FFFFFF'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0044CC'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0055FF'}
                >
                  + New Template
                </button>
              )}
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none w-6 h-6 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          </div>

          {/* Content - Grid Layout */}
          <div className="flex-1 overflow-y-auto p-6" style={{ backgroundColor: '#FFFFFF' }}>
            {loading ? (
              <div className="text-center py-16">
                <div className="animate-spin rounded-full h-12 w-12 border-b-4 mx-auto" style={{ borderColor: '#0055FF' }}></div>
                <p className="mt-4 text-sm text-gray-500">Loading templates...</p>
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-16">
                <div className="mb-4">
                  <svg className="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="text-sm text-gray-500 mb-4">No templates found</p>
                {canCreate && (
                  <button
                    onClick={handleCreateNew}
                    className="px-4 py-2 rounded-md text-sm font-medium transition-colors"
                    style={{
                      backgroundColor: '#0055FF',
                      color: '#FFFFFF'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0044CC'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0055FF'}
                  >
                    Create Your First Template
                  </button>
                )}
              </div>
            ) : (
              <>
              <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                Show:
                <select
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value as ModuleFilter)}
                  className="text-sm border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-900"
                >
                  <option value="all">All</option>
                  {TEMPLATE_MODULES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                  <option value="unassigned">Not assigned</option>
                </select>
              </label>
              <label className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                Show archived templates
              </label>
              </div>
              {showArchived && visibleTemplates.length === 0 && (
                <p className="text-sm text-gray-500 mb-4">No archived templates</p>
              )}
              <div 
                className="grid gap-4"
                style={{
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))'
                }}
              >
                {visibleTemplates.map((template) => {
                  const updatedDate = template.metadata?.updatedAt 
                    ? new Date(template.metadata.updatedAt)
                    : null;
                  
                  return (
                    <div
                      key={template.id}
                      className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-all flex flex-col"
                      style={{
                        borderColor: '#E5E7EB',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#0055FF';
                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#E5E7EB';
                        e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)';
                      }}
                    >
                      {/* Thumbnail Preview */}
                      <div 
                        className="w-full h-40 flex items-center justify-center"
                        style={{ backgroundColor: '#F3F4F6' }}
                      >
                        <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>

                      {/* Content */}
                      <div className="p-4 flex-1 flex flex-col">
                        <h3 className="font-semibold text-base text-gray-900 mb-1" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif' }}>
                          {template.name || 'Untitled Template'}
                        </h3>
                        <span
                          className={`self-start text-xs px-2 py-0.5 rounded-full mb-1 ${isAssigned(template) ? 'bg-gray-100 text-gray-600' : 'bg-amber-100 text-amber-800'}`}
                        >
                          {moduleLabel(template)}
                        </span>
                        {updatedDate && (
                          <p className="text-xs text-gray-500 mb-3">
                            Updated {updatedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        )}
                        {/* History: every card, every role that can open the manager. In the
                            body, not the footer — a role with no action keeps no footer. */}
                        <button
                          onClick={() => setHistoryTemplate(template)}
                          title="Template history"
                          className="self-start mt-auto text-xs text-gray-500 hover:text-primary-600 underline"
                        >
                          History
                        </button>
                      </div>

                      {/* Archived card: Restore only (needs the Delete permission) */}
                      {template.archived && canDelete && (
                      <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-1" style={{ borderTopColor: '#E5E7EB' }}>
                        <button
                          onClick={() => template.id && handleRestore(template.id)}
                          title="Restore template"
                          className="px-2 py-1 rounded-lg text-sm text-gray-600 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                        >
                          Restore
                        </button>
                      </div>
                      )}

                      {/* Footer with Actions: only the ones the role grants; none → no footer */}
                      {!template.archived && (canEdit || (canDuplicate && canCreate) || canDelete) && (
                      <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-1" style={{ borderTopColor: '#E5E7EB' }}>
                        {canEdit && (
                        <button
                          onClick={() => template.id && handleEdit(template.id)}
                          title="Edit template"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                        </button>
                        )}
                        {canDuplicate && canCreate && (
                        <button
                          onClick={() => template.id && handleDuplicate(template.id)}
                          title="Duplicate template"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                        </button>
                        )}
                        {canDelete && (
                        <button
                          onClick={() => template.id && handleDelete(template.id)}
                          title="Delete template"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                        )}
                      </div>
                      )}
                    </div>
                  );
                })}
              </div>
              </>
            )}
          </div>
        </div>
      </div>

      {historyTemplate && (
        <PdfTemplateHistoryModal
          template={historyTemplate}
          onClose={() => setHistoryTemplate(null)}
          isAdmin={isAdmin}
          actor={currentUser ? pdfTemplateActorOf(currentUser) : undefined}
          onReset={loadTemplates}
        />
      )}

      {/* Template Builder Modal */}
      {showBuilder && (
        <PdfTemplateBuilderModal
          isOpen={showBuilder}
          onClose={handleBuilderClose}
          templateId={editingTemplateId}
          onSave={() => {
            // Refresh template list but don't close the builder modal
            // The user will close it manually after seeing the success message
            loadTemplates().catch(error => {
              console.error('Failed to reload templates:', error);
            });
          }}
        />
      )}
    </>
  );
};

