// Smart Meeting Attendance Service
// Implements FR-ATT-01 through FR-ATT-10 and DR-01, DR-05
(function (GPPMS) {
const { firebaseService, smsService, APP_CONFIG, generateCode } = GPPMS;

class AttendanceService {
  // FR-ATT-01 & FR-ATT-02: Create meeting with code & QR
  async createMeeting(groupId, title, meetingDate, startTime, leaderUser) {
    const meetingId = 'meet-' + Date.now().toString(36);
    const group = firebaseService.getDoc('groups', groupId);
    const prefix = group?.groupCode ? group.groupCode.split('-')[0] : 'GP43';
    const code = generateCode(prefix, 4);

    // FR-ATT-03: Expiry period from config (default 15 minutes)
    const now = new Date();
    const expiryMinutes = APP_CONFIG.codeExpiryMinutes || 15;
    const expiryTime = new Date(now.getTime() + expiryMinutes * 60 * 1000).toISOString();

    const meeting = {
      meetingId,
      groupId,
      title,
      meetingDate,
      startTime,
      endTime: null,
      code,
      codeExpiresAt: expiryTime,
      status: 'Open',
      createdBy: leaderUser.uid,
      createdAt: now.toISOString()
    };

    firebaseService.setDoc('meetings', meetingId, meeting);
    return meeting;
  }

  // FR-ATT-03, 04, 05, 06, 07: Validate & record check-in
  async checkInStudent(user, codeOrMeetingId, selfieUrl = null) {
    const cleanCode = codeOrMeetingId.trim().toUpperCase();
    const allMeetings = firebaseService.getCollection('meetings');
    
    // Find matching open meeting by code or meetingId
    const meeting = allMeetings.find(m => 
      m.status === 'Open' && (m.code === cleanCode || m.meetingId === cleanCode)
    );

    if (!meeting) {
      throw new Error('Invalid or closed meeting code. Please verify with your group leader.');
    }

    // FR-ATT-03: Expiry validation
    const now = new Date();
    if (meeting.codeExpiresAt && new Date(meeting.codeExpiresAt) < now) {
      throw new Error(`This meeting check-in code expired at ${new Date(meeting.codeExpiresAt).toLocaleTimeString()}.`);
    }

    // FR-ATT-06: Membership verification
    const group = firebaseService.getDoc('groups', meeting.groupId);
    const membershipKey = `${meeting.groupId}_${user.uid}`;
    const membership = firebaseService.getDoc('members', membershipKey);

    // Also check user's assigned group or group leader
    if (!membership && user.groupId !== meeting.groupId && group?.createdBy !== user.uid) {
      throw new Error(`Access Denied: You are not a registered member of ${group?.groupName || 'this group'}.`);
    }

    // FR-ATT-07 & DR-01: Enforce single attendance record with meetingId_userId key
    const attendanceDocId = `${meeting.meetingId}_${user.uid}`;
    const existing = firebaseService.getDoc('attendance', attendanceDocId);
    if (existing) {
      throw new Error(`You have already checked into this meeting at ${new Date(existing.checkIn).toLocaleTimeString()}.`);
    }

    // Save attendance record
    const checkInTime = now.toISOString();
    const record = {
      id: attendanceDocId,
      meetingId: meeting.meetingId,
      groupId: meeting.groupId,
      userId: user.uid,
      userName: user.name,
      checkIn: checkInTime,
      checkOut: null,
      selfieUrl: selfieUrl || null
    };

    firebaseService.setDoc('attendance', attendanceDocId, record);

    // FR-LEC-05: Trigger SMS Alert to Lecturer
    if (group) {
      smsService.notifyCheckIn(user, group, meeting, checkInTime);
    }

    return { success: true, meeting, record };
  }

  // Student manual check-out
  async checkOutStudent(user, meetingId) {
    const attendanceDocId = `${meetingId}_${user.uid}`;
    const record = firebaseService.getDoc('attendance', attendanceDocId);
    
    if (!record) {
      throw new Error('No check-in record found for this meeting.');
    }
    if (record.checkOut) {
      throw new Error('You have already checked out of this meeting.');
    }

    const checkOutTime = new Date().toISOString();
    firebaseService.updateDoc('attendance', attendanceDocId, {
      checkOut: checkOutTime
    });

    const meeting = firebaseService.getDoc('meetings', meetingId);
    const group = meeting ? firebaseService.getDoc('groups', meeting.groupId) : null;
    if (group && meeting) {
      smsService.notifyCheckOut(user, group, meeting, record.checkIn, checkOutTime);
    }

    return { success: true, checkOutTime };
  }

  // FR-ATT-09: Group leader ends meeting & checks out remaining active members
  async endMeeting(meetingId, leaderUser, minutes = '') {
    const meeting = firebaseService.getDoc('meetings', meetingId);
    if (!meeting) throw new Error('Meeting not found.');

    const now = new Date();
    const endTime = now.toISOString();

    // Close meeting and save optional meeting minutes
    firebaseService.updateDoc('meetings', meetingId, {
      status: 'Ended',
      endTime: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      minutes: (minutes || '').trim() || null
    });

    // Auto check out any members still checked in
    const attendanceList = firebaseService.getCollection('attendance', a => a.meetingId === meetingId);
    const group = firebaseService.getDoc('groups', meeting.groupId);

    let checkedOutCount = 0;
    attendanceList.forEach(rec => {
      if (!rec.checkOut) {
        firebaseService.updateDoc('attendance', rec.id, {
          checkOut: endTime
        });
        checkedOutCount++;
        if (group) {
          const studentObj = { name: rec.userName, uid: rec.userId };
          smsService.notifyCheckOut(studentObj, group, meeting, rec.checkIn, endTime);
        }
      }
    });

    // Notify summary if in consolidated mode
    if (group) {
      const allMembers = firebaseService.getCollection('members', m => m.groupId === group.groupId);
      const updatedAttendance = firebaseService.getCollection('attendance', a => a.meetingId === meetingId);
      const totalMins = updatedAttendance.reduce((sum, rec) => {
        const startMs = new Date(rec.checkIn).getTime();
        const endMs = new Date(rec.checkOut || endTime).getTime();
        return sum + Math.max(0, Math.round((endMs - startMs) / 60000));
      }, 0);
      const avgMins = updatedAttendance.length > 0 ? Math.round(totalMins / updatedAttendance.length) : 0;
      const avgHours = Math.floor(avgMins / 60);
      const avgRemMins = avgMins % 60;
      const avgDuration = avgHours > 0 ? `${avgHours}h ${avgRemMins}m` : `${avgRemMins}m`;

      smsService.notifyMeetingSummary(group, meeting, {
        present: updatedAttendance.length,
        total: allMembers.length || updatedAttendance.length,
        avgDuration
      });
    }

    return { success: true, checkedOutCount };
  }

  // Live check-in list listener (FR-ATT-10)
  onMeetingAttendance(meetingId, callback) {
    return firebaseService.onSnapshot('attendance', (records) => {
      const filtered = records.filter(r => r.meetingId === meetingId);
      callback(filtered);
    });
  }
}

GPPMS.AttendanceService = AttendanceService;
GPPMS.attendanceService = new AttendanceService();
})(window.GPPMS = window.GPPMS || {});

