/**
 * Equipment File Service
 * Handles file uploads and management for equipment attachments
 *
 * Files are scoped to: jobs/{jobId}/equipment/{equipmentId}/attachments
 * - Metadata stored in Firestore, on the job's item with that stable id
 * - Actual files stored in Firebase Storage
 *
 * Phase 46D: items are found by their stable `id` (ADR-002 Phase 2), never by
 * position. The form's row number and the saved array's index differ whenever
 * rows were added, removed or reordered and not saved yet, or a blank row was
 * dropped on save — and a file then landed on the wrong instrument. Files
 * uploaded before this phase keep the storagePath they were stored under
 * (jobs/{jobId}/equipment/{index}/attachments/…); delete uses that stored path.
 */

import { storage, db } from './firebase';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import type { EquipmentAttachment, Equipment } from '../types';

/** Thrown when the job has no item with the given id — it exists only in the open form. */
export const ITEM_NOT_SAVED_MESSAGE = 'This item is not saved yet. Save the job first to attach files.';

/**
 * Storage path pattern: jobs/{jobId}/equipment/{equipmentId}/attachments/{fileName}
 */
const getStoragePath = (jobId: string, equipmentId: string, fileName: string): string => {
  return `jobs/${jobId}/equipment/${equipmentId}/attachments/${fileName}`;
};

/**
 * Change one item's file list in a single transaction: read the job, find the
 * item by id, write the array back. Reading inside the transaction means a
 * change made meanwhile (another upload, or a save of the job form) is never
 * overwritten with an older copy of the array.
 */
const updateItemAttachments = async (
  jobId: string,
  equipmentId: string,
  change: (attachments: EquipmentAttachment[]) => EquipmentAttachment[],
  alsoWrite: Record<string, unknown> = {}
): Promise<void> => {
  if (!equipmentId) throw new Error(ITEM_NOT_SAVED_MESSAGE);
  const jobRef = doc(db, 'jobs', jobId);
  await runTransaction(db, async (transaction) => {
    const jobDoc = await transaction.get(jobRef);
    if (!jobDoc.exists()) {
      throw new Error('Job not found');
    }

    const equipment: Equipment[] = jobDoc.data().equipment || [];
    const index = equipment.findIndex((eq) => eq.id === equipmentId);
    if (index === -1) {
      throw new Error(ITEM_NOT_SAVED_MESSAGE);
    }

    // Note: Firestore doesn't support nested arrayUnion, so we need to update the entire equipment array
    const updatedEquipment = [...equipment];
    updatedEquipment[index] = {
      ...updatedEquipment[index],
      attachments: change(updatedEquipment[index].attachments || []),
    };
    transaction.update(jobRef, { equipment: updatedEquipment, ...alsoWrite });
  });
};

/**
 * Upload a file for an equipment item
 */
export const uploadEquipmentFile = async (
  jobId: string,
  equipmentId: string,
  file: File,
  uploadedBy: string,
  onProgress?: (progress: number) => void
): Promise<EquipmentAttachment> => {
  // Refuse before uploading anything: an item without an id was never saved.
  if (!equipmentId) throw new Error(ITEM_NOT_SAVED_MESSAGE);
  try {
    // Generate unique filename with timestamp
    const timestamp = Date.now();
    // Removed unused variable: fileExtension
    const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${timestamp}_${sanitizedFileName}`;

    // Create storage reference
    const storagePath = getStoragePath(jobId, equipmentId, fileName);
    const storageReference = ref(storage, storagePath);
    
    // Upload file to Firebase Storage with progress tracking
    const uploadTask = uploadBytesResumable(storageReference, file);
    
    // Return a promise that resolves when upload completes
    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          // Progress callback
          if (onProgress) {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress(progress);
          }
        },
        (error) => {
          // Error callback
          console.error('Upload error:', error);
          reject(error);
        },
        async () => {
          // Success callback
          try {
            // Get download URL
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            
            // Create attachment metadata
            const attachment: EquipmentAttachment = {
              id: `${timestamp}_${Math.random().toString(36).substr(2, 9)}`,
              fileName: file.name,
              fileType: file.type || 'application/octet-stream',
              fileSize: file.size,
              storagePath,
              downloadURL,
              uploadedBy,
              uploadedAt: new Date(),
            };
            
            // Save metadata to Firestore, on the item with this id
            try {
              await updateItemAttachments(
                jobId,
                equipmentId,
                (attachments) => [...attachments, attachment],
                { updatedAt: serverTimestamp() }
              );
            } catch (recordError) {
              // The file is in Storage but no item lists it: remove it again
              // rather than leave an orphan nobody can see or delete.
              await deleteObject(storageReference).catch((cleanupError) =>
                console.warn('Could not remove the uploaded file after a failed save:', cleanupError)
              );
              throw recordError;
            }

            resolve(attachment);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  } catch (error) {
    console.error('Error uploading equipment file:', error);
    throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : String(error)}`);
  }
};

/**
 * Delete an equipment file (removes from both Storage and Firestore)
 *
 * The item's list is changed first and the Storage object deleted after. In
 * the other order, a failure between the two left the item pointing at a
 * deleted file — and a file already missing from Storage could never be
 * removed from the list at all.
 */
export const deleteEquipmentFile = async (
  jobId: string,
  equipmentId: string,
  attachment: EquipmentAttachment,
  _deletedBy: string
): Promise<void> => {
  try {
    // Check if user has permission (uploader or admin)
    // Note: Admin check should be done in the component before calling this

    // Remove metadata from Firestore, on the item with this id
    await updateItemAttachments(
      jobId,
      equipmentId,
      (attachments) => attachments.filter((att) => att.id !== attachment.id),
      { updatedAt: serverTimestamp() }
    );
  } catch (error) {
    console.error('Error deleting equipment file:', error);
    throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : String(error)}`);
  }

  // Delete from Firebase Storage, at the path the file was stored under. The
  // job no longer lists it, so a failure here leaves only an unseen orphan.
  try {
    await deleteObject(ref(storage, attachment.storagePath));
  } catch (error) {
    console.warn('File removed from the item, but deleting it from Storage failed:', error);
  }
};

/**
 * Rename an equipment file attachment in Firestore (display name only).
 */
export const renameEquipmentFile = async (
  jobId: string,
  equipmentId: string,
  attachmentId: string,
  newName: string
): Promise<void> => {
  await updateItemAttachments(jobId, equipmentId, (attachments) =>
    attachments.map((a) => (a.id === attachmentId ? { ...a, fileName: newName.trim() } : a))
  );
};

/**
 * Get download URL for an equipment file
 */
export const getEquipmentFileDownloadURL = async (
  storagePath: string
): Promise<string> => {
  try {
    const storageReference = ref(storage, storagePath);
    return await getDownloadURL(storageReference);
  } catch (error) {
    console.error('Error getting download URL:', error);
    throw new Error(`Failed to get download URL: ${error instanceof Error ? error.message : String(error)}`);
  }
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Get file type icon/color
 */
export const getFileTypeInfo = (fileType: string): { icon: string; color: string } => {
  const type = fileType.toLowerCase();
  
  if (type.includes('pdf')) {
    return { icon: '📄', color: 'text-red-600' };
  }
  if (type.includes('image')) {
    return { icon: '🖼️', color: 'text-blue-600' };
  }
  if (type.includes('excel') || type.includes('spreadsheet')) {
    return { icon: '📊', color: 'text-green-600' };
  }
  if (type.includes('word') || type.includes('document')) {
    return { icon: '📝', color: 'text-blue-600' };
  }
  if (type.includes('zip') || type.includes('archive')) {
    return { icon: '📦', color: 'text-gray-600' };
  }
  
  return { icon: '📎', color: 'text-gray-600' };
};

