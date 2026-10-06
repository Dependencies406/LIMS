import React, { useState, useEffect } from 'react';
import type { Job, User } from '../types';
import { jobService } from '../services/jobService';
import { jobLoggingService } from '../services/jobLoggingService';
import { userService, matchUserFromAssignedStaffValue } from '../services/userService';
import { notificationService } from '../services/notificationService';
import { useAuth } from '../contexts/AuthContext';

/** What the job holds after a successful assignment. */
export interface JobAssignmentResult {
  assignedStaff: string;
  expectedFinishDate: string;
  /** The new person's name, for messages. */
  assigneeName: string;
}

interface JobAssignmentModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: JobAssignmentResult) => void;
}

/** A staff member's name as the list shows it. */
const staffName = (user: User | undefined): string =>
  user
    ? user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : '';

/**
 * One follow-up step of an assignment: a log or a notification. The job is
 * already assigned when these run, so a failure is logged and never fails the
 * assignment (Phase 46E).
 */
const bestEffort = async (what: string, step: () => Promise<void>): Promise<void> => {
  try {
    await step();
  } catch (err: any) {
    console.warn(`Job assigned, but ${what} failed (non-blocking):`, err?.message || err);
  }
};

export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
  job,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [message, setMessage] = useState('');
  const [expectedFinishDate, setExpectedFinishDate] = useState<string>('');
  // Shown inline here rather than as a toast. This is a leftover of Phase 46E, when
  // toasts raised outside App were never drawn; since Phase 46G they are.
  const [error, setError] = useState('');

  // Every active user can be picked, the person assigning included (Phase 46E,
  // owner decision 3: the assigner may assign the job to themselves).
  const users = allUsers.filter((u) => u.isActive !== false);

  useEffect(() => {
    if (!isOpen) return;

    const loadUsers = async () => {
      try {
        const loaded = await userService.getAllUsers();
        setAllUsers(loaded);

        // Pre-select the current person only when the list can show them. A
        // legacy value that matches nobody would otherwise be submitted as if
        // it were a user id.
        const current = matchUserFromAssignedStaffValue(job?.assignedStaff || '', loaded);
        setSelectedStaffId(current && current.isActive !== false ? current.uid : '');

        if (job?.expectedFinishDate) {
          setExpectedFinishDate(job.expectedFinishDate);
        } else if (job?.appointmentDate) {
          setExpectedFinishDate(job.appointmentDate);
        } else {
          setExpectedFinishDate('');
        }
      } catch (err) {
        console.error('Error loading users:', err);
        setError('Failed to load staff members');
      }
    };

    loadUsers();
  }, [isOpen, job]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!job || !currentUser) return;
    setError('');

    if (!selectedStaffId) {
      setError('Please select a staff member to assign');
      return;
    }

    if (!expectedFinishDate) {
      setError('Please set an expected finish date');
      return;
    }

    // Who held the job before this assignment — read before anything is written.
    const previousValue = (job.assignedStaff || '').trim();
    const previousUser = matchUserFromAssignedStaffValue(previousValue, allUsers);
    const previousAssignee = previousUser ? previousUser.uid : previousValue || null;
    // A different person loses the job. The same person with a new date does not.
    const unassignedUser =
      previousUser && previousUser.uid !== selectedStaffId ? previousUser : undefined;
    const assigneeName = staffName(allUsers.find((u) => u.uid === selectedStaffId)) || 'staff member';

    setLoading(true);

    // 1. The assignment itself: the only step that can fail the action.
    try {
      await jobService.assignJob(job.id, selectedStaffId, currentUser.uid, expectedFinishDate);
    } catch (err: any) {
      console.error('Error assigning job:', err);
      setError(err?.message || 'Failed to assign job. Please try again.');
      setLoading(false);
      return;
    }

    // 2. Logs.
    await bestEffort('logging the assignment', () =>
      jobLoggingService.logJobAction(
        job.id,
        'assigned',
        { assignedTo: selectedStaffId, previousAssignee, expectedFinishDate },
        currentUser
      )
    );
    await bestEffort('logging the assignment for the assignee', () =>
      jobLoggingService.logStaffAction(selectedStaffId, 'assigned', job.id, { expectedFinishDate }, currentUser)
    );
    await bestEffort('logging the expected finish date', () =>
      jobLoggingService.logStaffAction(
        selectedStaffId,
        'expected_finish_date_set',
        job.id,
        { expectedFinishDate },
        currentUser
      )
    );
    if (unassignedUser) {
      await bestEffort('logging the reassignment for the previous assignee', () =>
        jobLoggingService.logStaffAction(
          unassignedUser.uid,
          'unassigned',
          job.id,
          { reassignedTo: selectedStaffId },
          currentUser
        )
      );
    }

    // 3. Notifications.
    await bestEffort('notifying the assignee', () =>
      notificationService.notifyJobAssigned(job.jobId, job.title, selectedStaffId, currentUser.uid)
    );
    if (unassignedUser) {
      await bestEffort('notifying the previous assignee', () =>
        notificationService.notifyJobUnassigned(
          job.jobId,
          job.title,
          unassignedUser.uid,
          assigneeName,
          currentUser.uid
        )
      );
    }
    if (message.trim()) {
      await bestEffort('sending the message', () =>
        notificationService.notifyJobMessage(
          job.jobId,
          job.title,
          selectedStaffId,
          currentUser.uid,
          message.trim()
        )
      );
    }

    setLoading(false);
    onSuccess({ assignedStaff: selectedStaffId, expectedFinishDate, assigneeName });
    handleClose();
  };

  const handleClose = () => {
    setSelectedStaffId('');
    setMessage('');
    setExpectedFinishDate('');
    setError('');
    onClose();
  };

  if (!isOpen || !job) return null;

  return (
    <div className="modal" onClick={handleClose}>
      <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">Assign Job</h2>
          <button onClick={handleClose} className="text-gray-500 hover:text-gray-700 text-2xl">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div role="alert" className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          <div>
            <p className="text-sm text-gray-600 mb-4">
              <span className="font-medium">Job:</span> {job.jobId} - {job.title}
            </p>
          </div>

          <div>
            <label htmlFor="job-assign-staff" className="block text-sm font-medium text-gray-700 mb-2">
              Assign To <span className="text-red-500">*</span>
            </label>
            <select
              id="job-assign-staff"
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="input w-full"
              required
            >
              <option value="">Select a staff member...</option>
              {users.map((user) => (
                <option key={user.uid} value={user.uid}>
                  {staffName(user)}
                  {user.position ? ` - ${user.position}` : ''}
                  {user.uid === currentUser?.uid ? ' (you)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="job-assign-date" className="block text-sm font-medium text-gray-700 mb-2">
              Expected Finish Date <span className="text-red-500">*</span>
            </label>
            <input
              id="job-assign-date"
              type="date"
              value={expectedFinishDate}
              onChange={(e) => setExpectedFinishDate(e.target.value)}
              className="input w-full"
              required
              min={job?.appointmentDate || undefined}
            />
            <p className="text-xs text-gray-500 mt-1">
              Used to track on-time vs overdue completion.
            </p>
          </div>

          <div>
            <label htmlFor="job-assign-message" className="block text-sm font-medium text-gray-700 mb-2">
              Message (Optional)
            </label>
            <textarea
              id="job-assign-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input w-full"
              rows={3}
              placeholder="Add a message or note about this assignment..."
            />
            <p className="text-xs text-gray-500 mt-1">
              This message will be sent as a notification to the assigned staff member.
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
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
              {loading ? 'Assigning...' : 'Assign Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
