// SMS Notification Service & Alert Logger
// Implements FR-LEC-05, FR-LEC-06, FR-LEC-07, FR-LEC-08

import { firebaseService } from './firebaseService.js';
import { formatTime, calculateDuration } from '../utils/helpers.js';

export class SMSService {
  constructor() {
    this.sendMode = localStorage.getItem('GPPMS_SMS_MODE') || 'individual'; // 'individual' or 'consolidated'
  }

  setSendMode(mode) {
    this.sendMode = mode;
    localStorage.setItem('GPPMS_SMS_MODE', mode);
  }

  getSendMode() {
    return this.sendMode;
  }

  // FR-LEC-05: Student join alert
  async notifyCheckIn(student, group, meeting, checkInTime) {
    const formattedTime = formatTime(checkInTime);
    const message = `GPPMS ALERT: ${student.name} has joined ${group.groupName}'s meeting at ${formattedTime}.`;
    
    // In consolidated mode, do not blast individual SMS immediately, save to session queue
    const shouldDispatchImmediately = this.sendMode === 'individual';
    
    return this.createNotification({
      recipientId: group.lecturerId || 'user-lecturer',
      groupId: group.groupId,
      meetingId: meeting.meetingId,
      message,
      type: 'sms_join',
      smsStatus: shouldDispatchImmediately ? 'Sent' : 'Queued (Consolidated)',
      retryCount: 0
    });
  }

  // FR-LEC-06: Student leave / check-out alert
  async notifyCheckOut(student, group, meeting, checkInTime, checkOutTime) {
    const formattedTime = formatTime(checkOutTime);
    const duration = calculateDuration(checkInTime, checkOutTime);
    const message = `GPPMS ALERT: ${student.name} has left ${group.groupName}'s meeting at ${formattedTime}. Duration: ${duration}.`;
    
    const shouldDispatchImmediately = this.sendMode === 'individual';

    return this.createNotification({
      recipientId: group.lecturerId || 'user-lecturer',
      groupId: group.groupId,
      meetingId: meeting.meetingId,
      message,
      type: 'sms_leave',
      smsStatus: shouldDispatchImmediately ? 'Sent' : 'Queued (Consolidated)',
      retryCount: 0
    });
  }

  // FR-LEC-07: Send consolidated meeting report at meeting end
  async notifyMeetingSummary(group, meeting, attendeeStats) {
    const message = `GPPMS CONSOLIDATED ALERT: ${group.groupName} - ${meeting.title} ended. Present: ${attendeeStats.present}/${attendeeStats.total} members. Avg duration: ${attendeeStats.avgDuration}.`;

    return this.createNotification({
      recipientId: group.lecturerId || 'user-lecturer',
      groupId: group.groupId,
      meetingId: meeting.meetingId,
      message,
      type: 'sms_consolidated',
      smsStatus: 'Sent',
      retryCount: 0
    });
  }

  // FR-LEC-08: In-system notification persistence with retry capability
  createNotification(notifData) {
    const id = 'notif-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
    const notification = {
      notificationId: id,
      createdAt: new Date().toISOString(),
      ...notifData
    };
    firebaseService.setDoc('notifications', id, notification);
    return notification;
  }

  retryFailedNotification(notificationId) {
    const notif = firebaseService.getDoc('notifications', notificationId);
    if (!notif) return;

    // Simulate reliable retry
    firebaseService.updateDoc('notifications', notificationId, {
      smsStatus: 'Sent',
      retryCount: (notif.retryCount || 0) + 1,
      retriedAt: new Date().toISOString()
    });
  }
}

export const smsService = new SMSService();

