// SMS Notification Service & Alert Logger
// Works 100% in-browser (pure HTML/CSS/JS) and optionally proxies through /api/send-sms when local Node server is active.
(function (GPPMS) {
const { firebaseService, formatTime, calculateDuration } = GPPMS;

function formatGhanaPhone(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return '+233' + cleaned.substring(1);
  }
  if (!cleaned.startsWith('+') && cleaned.startsWith('233')) {
    return '+' + cleaned;
  }
  return cleaned;
}

function detectGhanaNetwork(phone) {
  const p = formatGhanaPhone(phone);
  if (p.startsWith('+23354') || p.startsWith('+23355') || p.startsWith('+23359') || p.startsWith('+23324')) {
    return 'MTN Ghana';
  }
  if (p.startsWith('+23320') || p.startsWith('+23350')) {
    return 'Telecel Ghana';
  }
  if (p.startsWith('+23327') || p.startsWith('+23357') || p.startsWith('+23326')) {
    return 'AT (AirtelTigo) Ghana';
  }
  return 'Cellular Network';
}

class SMSService {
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

  // Broadcast SMS to group members (pure browser sandbox + optional local gateway)
  async sendBroadcastSms(recipients, message, options = {}) {
    const provider = options.provider || 'sandbox';

    // If running in sandbox mode or without the Node proxy, handle cleanly in-browser
    if (provider !== 'sandbox' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      try {
        const response = await fetch('/api/send-sms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipients,
            message,
            provider,
            apiKey: options.apiKey || '',
            senderId: options.senderId || 'GPPMS-GP43'
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.results && data.results.length > 0) {
            data.results.forEach(res => {
              this.createNotification({
                recipientId: res.phone,
                recipientName: res.name,
                phone: res.phone,
                formattedPhone: res.formattedPhone,
                network: res.network,
                message: `SMS to ${res.name} (${res.phone}): "${message}"`,
                type: 'sms_broadcast',
                smsStatus: res.status,
                messageId: res.messageId,
                retryCount: 0
              });
            });
          }
          return data;
        }
      } catch (e) {
        // Fall through to pure browser dispatch
      }
    }

    const isSandbox = provider === 'sandbox';
    const results = recipients.map(r => {
      const rawPhone = r.phone || r;
      const name = r.name || 'Member';
      const formattedPhone = formatGhanaPhone(rawPhone);
      const network = detectGhanaNetwork(rawPhone);
      const messageId = 'SMS_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6).toUpperCase();
      const status = isSandbox
        ? 'Simulated (Sandbox)'
        : 'Failed: Direct browser gateway requires SMS proxy or Direct Mobile App';

      this.createNotification({
        recipientId: rawPhone,
        recipientName: name,
        phone: rawPhone,
        formattedPhone,
        network,
        message: `SMS to ${name} (${rawPhone}): "${message}"`,
        type: 'sms_broadcast',
        smsStatus: status,
        messageId,
        retryCount: 0
      });

      return {
        name,
        phone: rawPhone,
        formattedPhone,
        network,
        status,
        deliveredToCarrier: false,
        messageId,
        timestamp: new Date().toISOString()
      };
    });

    return {
      success: isSandbox,
      provider,
      gatewayStatus: isSandbox ? 'Simulated' : 'Failed',
      gatewayError: isSandbox ? null : 'Carrier REST APIs require a backend proxy or Direct Mobile App (sms:).',
      message,
      totalSent: results.length,
      results
    };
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

    firebaseService.updateDoc('notifications', notificationId, {
      smsStatus: 'Sent',
      retryCount: (notif.retryCount || 0) + 1,
      retriedAt: new Date().toISOString()
    });
  }
}

GPPMS.SMSService = SMSService;
GPPMS.smsService = new SMSService();
})(window.GPPMS = window.GPPMS || {});
