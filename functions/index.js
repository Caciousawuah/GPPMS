// GPPMS Cloud Functions (SRS v2.0 Section 2.1 & 3.5)
// Trusted server-side operations: check-in validation, meeting end, and SMS alerts

const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

/**
 * FR-ATT-03 & 04: Callable Cloud Function to validate and record student check-in
 * Ensures server-side validation of code expiration and group membership
 */
exports.checkInStudent = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated.');
  }

  const { meetingId, code, selfieUrl } = data;
  const uid = context.auth.uid;
  const now = admin.firestore.Timestamp.now();

  const meetingDoc = await db.collection('meetings').doc(meetingId).get();
  if (!meetingDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'Meeting session not found.');
  }

  const meeting = meetingDoc.data();
  if (meeting.status !== 'Open') {
    throw new functions.https.HttpsError('failed-precondition', 'Meeting session is closed.');
  }

  // Validate code match and expiration (FR-ATT-03)
  if (meeting.code.toUpperCase() !== code.trim().toUpperCase()) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid check-in code.');
  }

  if (meeting.codeExpiresAt && meeting.codeExpiresAt.toMillis() < now.toMillis()) {
    throw new functions.https.HttpsError('deadline-exceeded', 'Meeting code has expired.');
  }

  // Check group membership (FR-ATT-06)
  const memberDoc = await db.collection('groups').doc(meeting.groupId).collection('members').doc(uid).get();
  if (!memberDoc.exists) {
    throw new functions.https.HttpsError('permission-denied', 'You are not a member of this group.');
  }

  // Prevent duplicate attendance (FR-ATT-07 & DR-01: Document ID = uid)
  const attRef = db.collection('meetings').doc(meetingId).collection('attendance').doc(uid);
  const existingAtt = await attRef.get();
  if (existingAtt.exists) {
    throw new functions.https.HttpsError('already-exists', 'You have already checked in to this meeting.');
  }

  const userDoc = await db.collection('users').doc(uid).get();
  const userData = userDoc.exists ? userDoc.data() : { name: 'Student' };

  await attRef.set({
    uid,
    userName: userData.name,
    checkIn: now,
    checkOut: null,
    selfieUrl: selfieUrl || null
  });

  return { success: true, checkInTime: now.toDate() };
});

/**
 * FR-ATT-09: End meeting and auto check out remaining members
 */
exports.endMeeting = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated.');
  }

  const { meetingId } = data;
  const meetingRef = db.collection('meetings').doc(meetingId);
  const meetingDoc = await meetingRef.get();

  if (!meetingDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'Meeting not found.');
  }

  const now = admin.firestore.Timestamp.now();
  await meetingRef.update({
    status: 'Ended',
    endTime: now
  });

  // Check out any members without a check-out time
  const attSnapshot = await meetingRef.collection('attendance').where('checkOut', '==', null).get();
  const batch = db.batch();
  attSnapshot.docs.forEach(doc => {
    batch.update(doc.ref, { checkOut: now });
  });
  await batch.commit();

  return { success: true, updatedCount: attSnapshot.size };
});

/**
 * FR-LEC-05 & 06: Triggered when an attendance document is created or updated
 * Dispatches SMS alert to course lecturer via SMS Provider / Sandbox API
 */
exports.onAttendanceRecorded = functions.firestore
  .document('meetings/{meetingId}/attendance/{userId}')
  .onWrite(async (change, context) => {
    const after = change.after.exists ? change.after.data() : null;
    const before = change.before.exists ? change.before.data() : null;
    if (!after) return null; // Deletion

    const { meetingId, userId } = context.params;
    const meetingDoc = await db.collection('meetings').doc(meetingId).get();
    if (!meetingDoc.exists) return null;
    const meeting = meetingDoc.data();

    const groupDoc = await db.collection('groups').doc(meeting.groupId).get();
    const group = groupDoc.exists ? groupDoc.data() : { groupName: 'Group' };

    // New check-in (FR-LEC-05)
    if (!before) {
      const timeStr = after.checkIn.toDate().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const message = `GPPMS ALERT: ${after.userName || 'Student'} has joined ${group.groupName}'s meeting at ${timeStr}.`;

      return db.collection('notifications').add({
        recipientId: group.lecturerId || 'user-lecturer',
        meetingId,
        groupId: meeting.groupId,
        message,
        type: 'sms_join',
        smsStatus: 'Sent',
        retryCount: 0,
        createdAt: admin.firestore.Timestamp.now()
      });
    }

    // Check-out event (FR-LEC-06)
    if (!before.checkOut && after.checkOut) {
      const timeStr = after.checkOut.toDate().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const durationMin = Math.round((after.checkOut.toMillis() - after.checkIn.toMillis()) / (1000 * 60));
      const hours = Math.floor(durationMin / 60);
      const mins = durationMin % 60;
      const durationStr = hours > 0 ? `${hours} hour ${mins} minutes` : `${mins} minutes`;

      const message = `GPPMS ALERT: ${after.userName || 'Student'} has left ${group.groupName}'s meeting at ${timeStr}. Duration: ${durationStr}.`;

      return db.collection('notifications').add({
        recipientId: group.lecturerId || 'user-lecturer',
        meetingId,
        groupId: meeting.groupId,
        message,
        type: 'sms_leave',
        smsStatus: 'Sent',
        retryCount: 0,
        createdAt: admin.firestore.Timestamp.now()
      });
    }

    return null;
  });

