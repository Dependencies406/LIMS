/**
 * Notification Service
 * Handles notifications for document publishing and workflow events
 * ISO/IEC 17025:2017 - Notify staff when new documents are published
 */

import { db, collection, doc, setDoc, serverTimestamp, getDocs, query, where } from './firebase';
import type { Document } from '../types';

export interface Notification {
  id: string;
  type: 'document_published' | 'document_review_required' | 'document_approval_required' | 'job_assigned' | 'job_message' | 'job_unassigned' | 'equipment_alert';
  /** App fix 20: equipment notifications open /equipment/{equipmentId}. */
  equipmentId?: string;
  title: string;
  message: string;
  documentId?: string;
  documentTitle?: string;
  jobId?: string;
  jobTitle?: string;
  userId: string; // Target user ID
  read: boolean;
  createdAt: Date;
  fromUserId?: string; // User who sent the notification/message
}

/**
 * Create a notification for document publishing
 */
export const notifyDocumentPublished = async (
  document: Document,
  userIds: string[]
): Promise<void> => {
  try {
    if (!document.id) {
      console.warn('Cannot create notification: document ID is missing');
      return;
    }

    const notifications = userIds.map(userId => {
      const notificationData: any = {
        type: 'document_published' as const,
        title: 'New Document Published',
        message: `A new document "${document.title}" (${document.documentId}) has been published.`,
        documentId: document.id,
        documentTitle: document.title,
        userId,
        read: false,
        createdAt: serverTimestamp(),
      };

      // Remove any undefined values
      Object.keys(notificationData).forEach(key => {
        if (notificationData[key] === undefined) {
          delete notificationData[key];
        }
      });

      return notificationData;
    });

    // Create notifications in batch
    const batchPromises = notifications.map(notification => {
      const notificationRef = doc(collection(db, 'notifications'));
      return setDoc(notificationRef, notification);
    });

    await Promise.all(batchPromises);
  } catch (error) {
    console.error('Error creating notifications:', error);
    // Don't throw - notifications are non-critical
  }
};

/**
 * Create a notification for review required
 */
export const notifyReviewRequired = async (
  document: Document,
  reviewerId: string
): Promise<void> => {
  try {
    if (!document.id) {
      console.warn('Cannot create notification: document ID is missing');
      return;
    }

    const notificationRef = doc(collection(db, 'notifications'));
    
    // Build notification data, only including defined values
    const notificationData: any = {
      type: 'document_review_required' as const,
      title: 'Document Review Required',
      message: `Document "${document.title}" (${document.documentId}) requires your review.`,
      userId: reviewerId,
      read: false,
      createdAt: serverTimestamp(),
    };
    
    // Only add optional fields if they have values
    if (document.id) {
      notificationData.documentId = document.id;
    }
    if (document.title) {
      notificationData.documentTitle = document.title;
    }

    await setDoc(notificationRef, notificationData);
  } catch (error) {
    console.error('Error creating review notification:', error);
  }
};

/**
 * Create a notification for approval required
 */
export const notifyApprovalRequired = async (
  document: Document,
  approverId: string
): Promise<void> => {
  try {
    if (!document.id) {
      console.warn('Cannot create notification: document ID is missing');
      return;
    }

    const notificationRef = doc(collection(db, 'notifications'));
    const notificationData: any = {
      type: 'document_approval_required' as const,
      title: 'Document Approval Required',
      message: `Document "${document.title}" (${document.documentId}) requires your approval.`,
      documentId: document.id,
      documentTitle: document.title,
      userId: approverId,
      read: false,
      createdAt: serverTimestamp(),
    };

    // Remove any undefined values
    Object.keys(notificationData).forEach(key => {
      if (notificationData[key] === undefined) {
        delete notificationData[key];
      }
    });

    await setDoc(notificationRef, notificationData);
  } catch (error) {
    console.error('Error creating approval notification:', error);
  }
};

/**
 * Create a notification for job assignment
 */
export const notifyJobAssigned = async (
  jobId: string,
  jobTitle: string,
  assignedToUserId: string,
  assignedByUserId: string
): Promise<void> => {
  try {
    const notificationRef = doc(collection(db, 'notifications'));
    const notificationData: any = {
      type: 'job_assigned' as const,
      title: 'Job Assigned to You',
      message: `Job "${jobTitle}" (${jobId}) has been assigned to you.`,
      jobId: jobId,
      jobTitle: jobTitle,
      userId: assignedToUserId,
      fromUserId: assignedByUserId,
      read: false,
      createdAt: serverTimestamp(),
    };

    await setDoc(notificationRef, notificationData);
  } catch (error) {
    console.error('Error creating job assignment notification:', error);
  }
};

/**
 * Create a notification/message for job communication
 */
export const notifyJobMessage = async (
  jobId: string,
  jobTitle: string,
  toUserId: string,
  fromUserId: string,
  message: string
): Promise<void> => {
  try {
    const notificationRef = doc(collection(db, 'notifications'));
    const notificationData: any = {
      type: 'job_message' as const,
      title: `Message about Job ${jobId}`,
      message: message,
      jobId: jobId,
      jobTitle: jobTitle,
      userId: toUserId,
      fromUserId: fromUserId,
      read: false,
      createdAt: serverTimestamp(),
    };

    await setDoc(notificationRef, notificationData);
  } catch (error) {
    console.error('Error creating job message notification:', error);
  }
};

/**
 * Tell the person who held a job that it has been reassigned to someone else
 * (Phase 46E).
 */
export const notifyJobUnassigned = async (
  jobId: string,
  jobTitle: string,
  previousUserId: string,
  newAssigneeName: string,
  reassignedByUserId: string
): Promise<void> => {
  try {
    const notificationRef = doc(collection(db, 'notifications'));
    const notificationData: any = {
      type: 'job_unassigned' as const,
      title: 'Job reassigned',
      message: `Job "${jobTitle}" (${jobId}) has been reassigned to ${newAssigneeName}.`,
      jobId: jobId,
      jobTitle: jobTitle,
      userId: previousUserId,
      fromUserId: reassignedByUserId,
      read: false,
      createdAt: serverTimestamp(),
    };

    await setDoc(notificationRef, notificationData);
  } catch (error) {
    console.error('Error creating job reassignment notification:', error);
  }
};

/**
 * App fix 20 (2026-12-16): tell every active Admin (the lab manager role) about an
 * equipment event — a FAIL usage log, or a registration waiting for approval.
 * Never throws: a failed notification must not undo the saved work.
 */
export const notifyEquipmentAdmins = async (
  equipmentId: string,
  title: string,
  message: string,
  fromUserId: string
): Promise<number> => {
  try {
    const admins = await getDocs(query(collection(db, 'users'), where('role', '==', 'admin')));
    let sent = 0;
    for (const a of admins.docs) {
      const data = a.data() as { isActive?: boolean };
      if (data.isActive === false || a.id === fromUserId) continue;
      await setDoc(doc(collection(db, 'notifications')), {
        type: 'equipment_alert' as const,
        title,
        message,
        equipmentId,
        userId: a.id,
        fromUserId,
        read: false,
        createdAt: serverTimestamp(),
      });
      sent += 1;
    }
    return sent;
  } catch (error) {
    console.error('Error creating equipment notification:', error);
    return 0;
  }
};

/** Notification types that point at a job: clicking one opens that job (Phase 46E). */
export const JOB_NOTIFICATION_TYPES: ReadonlyArray<Notification['type']> = [
  'job_assigned',
  'job_message',
  'job_unassigned',
];

/** True when a click on this notification should open its job. */
export const opensJob = (notification: Pick<Notification, 'type' | 'jobId'>): boolean =>
  !!notification.jobId && JOB_NOTIFICATION_TYPES.includes(notification.type);

export const notificationService = {
  notifyDocumentPublished,
  notifyReviewRequired,
  notifyApprovalRequired,
  notifyJobAssigned,
  notifyJobMessage,
  notifyJobUnassigned,
  notifyEquipmentAdmins,
};

