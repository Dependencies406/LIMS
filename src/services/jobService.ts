import type { Job } from '../types';
import { firestoreToDate } from '../utils/dateUtils';
import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
  onSnapshot,
  runTransaction
} from './firebase';
import { deleteJob as deleteJobLifecycle } from './firestoreDeletionService';

/**
 * Recursively removes undefined values from an object so Firestore can accept it.
 * Firestore rejects documents that contain `undefined` as a field value.
 */
export function removeUndefinedForFirestore(value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(removeUndefinedForFirestore);
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, removeUndefinedForFirestore(v)])
  );
}

export interface JobInput {
  jobId: string;
  requestNo?: string;
  title: string;
  status: Job['status'];
  customerCode: string;
  customerContact?: string;
  assignedStaff?: string;
  equipment: Job['equipment'];
  startDate?: string;
  receivedDate?: string;
  appointmentDate?: string;
  expectedFinishDate?: string;
  completedDate?: string;
  comments?: string;
  poNumber?: string;
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  serviceInformation?: Job['serviceInformation'];
  workAuthorization?: Job['workAuthorization'];
  pdfTemplateId?: string;
  certificateNumber?: string;
  parentJobId?: string;
  isDeleted?: boolean;
}

/** Shown when a new job has no equipment row with a name or a model. */
export const JOB_EQUIPMENT_REQUIRED_MESSAGE = 'At least one equipment entry is required';

/** The equipment rows a new job keeps: those with a name or a model. */
export function namedEquipmentRows(equipment: JobInput['equipment']): JobInput['equipment'] {
  return equipment.filter((eq) => eq.name || eq.model);
}

/**
 * The document written for a new job, shared by `createJob` and
 * `createJobFromServiceRequest`: blank equipment rows dropped (and an error if
 * none remain), undefined values removed, timestamps and `createdBy` added.
 */
function prepareNewJobData(data: JobInput, userId: string) {
  const validEquipment = namedEquipmentRows(data.equipment);

  if (validEquipment.length === 0) {
    throw new Error(JOB_EQUIPMENT_REQUIRED_MESSAGE);
  }

  return removeUndefinedForFirestore({
    ...data,
    equipment: validEquipment,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: userId,
  });
}

/** Thrown by `createJobFromServiceRequest` when the request is no longer Pending. */
export const REQUEST_NOT_PENDING_MESSAGE = 'This request has already been converted or cancelled.';

/**
 * Service for managing job-related operations
 * Provides CRUD operations and real-time subscriptions
 */
export const jobService = {
  /**
   * Subscribe to real-time job updates
   * @param callback Function called when jobs change
   * @returns Unsubscribe function
   */
  subscribeToJobs(
    callback: (jobs: Job[], error?: Error) => void
  ): () => void {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const jobs = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              ...data,
              createdAt: firestoreToDate(data.createdAt),
              updatedAt: firestoreToDate(data.updatedAt),
              deletedAt: data.deletedAt ? firestoreToDate(data.deletedAt) : undefined,
            } as Job;
          })
          .filter((j) => !j.isDeleted);

        callback(jobs);
      },
      (error) => {
        console.error('Error loading jobs:', error);
        callback([], error as Error);
      }
    );

    return unsubscribe;
  },

  /**
   * Get all jobs (one-time fetch)
   * @returns Promise with array of jobs
   */
  async getAllJobs(includeDeleted = false): Promise<Job[]> {
    try {
      const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      const jobs = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: firestoreToDate(data.createdAt),
          updatedAt: firestoreToDate(data.updatedAt),
          deletedAt: data.deletedAt ? firestoreToDate(data.deletedAt) : undefined,
        } as Job;
      });

      if (includeDeleted) return jobs;
      return jobs.filter((j) => !j.isDeleted);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      throw new Error('Failed to fetch jobs');
    }
  },

  /**
   * Get a single job by ID
   * @param id Job document ID
   * @returns Promise with job data
   */
  async getJobById(id: string): Promise<Job> {
    try {
      const jobDoc = await getDoc(doc(db, 'jobs', id));
      
      if (!jobDoc.exists()) {
        throw new Error('Job not found');
      }

      const data = jobDoc.data();
      return {
        id: jobDoc.id,
        ...data,
        createdAt: firestoreToDate(data.createdAt),
        updatedAt: firestoreToDate(data.updatedAt),
        deletedAt: data.deletedAt ? firestoreToDate(data.deletedAt) : undefined,
      } as Job;
    } catch (error) {
      console.error('Error fetching job:', error);
      throw error;
    }
  },

  /**
   * Create a new job
   * @param data Job input data
   * @param userId ID of user creating the job
   * @returns Promise with created job ID
   */
  async createJob(data: JobInput, userId: string): Promise<string> {
    try {
      const jobData = prepareNewJobData(data, userId);

      const newJobId = `job-${Date.now()}`;
      await setDoc(doc(db, 'jobs', newJobId), jobData);

      return newJobId;
    } catch (error) {
      console.error('Error creating job:', error);
      throw error;
    }
  },

  /**
   * Convert a service request into a new job — at most once (Phase 46C).
   *
   * One transaction reads the request, creates the job and marks the request
   * Converted. If the request is missing or no longer Pending (someone
   * converted or cancelled it, or this same conversion already went through),
   * nothing is written and the error says so. Before this, the job was created
   * first and the request updated afterwards, so a failure in between left the
   * request Pending and a second press created a second job.
   *
   * `data.jobId` must already be issued (jobNumberService.allocateJobNumber).
   *
   * @returns The new job's document ID
   */
  async createJobFromServiceRequest(requestId: string, data: JobInput, userId: string): Promise<string> {
    try {
      const jobData = prepareNewJobData(data, userId);

      const newJobId = `job-${Date.now()}`;
      const requestRef = doc(db, 'serviceRequests', requestId);
      const jobRef = doc(db, 'jobs', newJobId);

      await runTransaction(db, async (transaction) => {
        const requestSnap = await transaction.get(requestRef);
        if (!requestSnap.exists() || requestSnap.data().status !== 'Pending') {
          throw new Error(REQUEST_NOT_PENDING_MESSAGE);
        }

        transaction.set(jobRef, jobData as Record<string, unknown>);
        transaction.update(requestRef, {
          status: 'Converted',
          convertedToJobId: newJobId,
          updatedAt: serverTimestamp(),
        });
      });

      return newJobId;
    } catch (error) {
      console.error('Error converting service request to job:', error);
      throw error;
    }
  },

  /**
   * Update an existing job
   * @param id Job document ID
   * @param data Partial job data to update
   */
  async updateJob(id: string, data: Partial<JobInput>): Promise<void> {
    try {
      // If equipment is being updated, filter empty entries
      const updateData: any = { ...data };
      
      if (data.equipment) {
        updateData.equipment = data.equipment.filter(
          (eq) => eq.name || eq.model
        );
        
        if (updateData.equipment.length === 0) {
          throw new Error('At least one equipment entry is required');
        }
      }

      updateData.updatedAt = serverTimestamp();

      await updateDoc(doc(db, 'jobs', id), removeUndefinedForFirestore(updateData) as any);
    } catch (error) {
      console.error('Error updating job:', error);
      throw error;
    }
  },

  /**
   * Soft-delete a job (moves to Recycle Bin). Permanent removal is done from the Recycle Bin page.
   * @param id Job document ID
   * @param userId User performing the deletion (audit)
   */
  async deleteJob(id: string, userId: string): Promise<void> {
    try {
      await deleteJobLifecycle(id, {
        userId,
        softDelete: true,
        forceHardDelete: false,
      });
    } catch (error) {
      console.error('Error deleting job:', error);
      throw error;
    }
  },

  /**
   * Generate a unique job ID
   * @returns Job ID in format JOB-YYYYMMDD-XXXX
   */
  generateJobId(): string {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `JOB-${dateStr}-${randomStr}`;
  },

  /**
   * Search jobs by query string
   * @param jobs Array of jobs to search
   * @param searchTerm Search query
   * @returns Filtered jobs
   */
  searchJobs(jobs: Job[], searchTerm: string): Job[] {
    if (!searchTerm) return jobs;

    const term = searchTerm.toLowerCase();
    return jobs.filter(
      (job) =>
        job.jobId.toLowerCase().includes(term) ||
        job.title.toLowerCase().includes(term) ||
        job.customerCode.toLowerCase().includes(term) ||
        (job.customerName || '').toLowerCase().includes(term)
    );
  },

  /**
   * Filter jobs by status
   * @param jobs Array of jobs to filter
   * @param status Status to filter by ('all' for no filter)
   * @returns Filtered jobs
   */
  filterJobsByStatus(jobs: Job[], status: string): Job[] {
    if (status === 'all') return jobs;
    return jobs.filter((job) => job.status === status);
  },

  /**
   * Assign a job to a staff member
   */
  async assignJob(
    jobId: string,
    staffId: string,
    assignedBy: string,
    expectedFinishDate?: string
  ): Promise<void> {
    try {
      const updateData: Record<string, unknown> = {
        assignedStaff: staffId,
        updatedAt: serverTimestamp(),
      };
      if (expectedFinishDate) {
        updateData.expectedFinishDate = expectedFinishDate;
      }
      await updateDoc(doc(db, 'jobs', jobId), updateData as any);
    } catch (error) {
      console.error('Error assigning job:', error);
      throw error;
    }
  },
};

