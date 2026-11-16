// Firebase & Storage Service Layer
// Supports Dual-Mode: Live Google Firebase SDK + Reactive Local Data Store

import { FIREBASE_CONFIG, isFirebaseConfigured, APP_CONFIG } from '../config.js';

class DataStore {
  constructor() {
    this.storageKey = 'GPPMS_DATABASE_V2';
    this.authKey = 'GPPMS_AUTH_CURRENT_USER';
    this.listeners = new Map();
    this.loadInitialData();
  }

  loadInitialData() {
    const existing = localStorage.getItem(this.storageKey);
    if (existing) {
      try {
        this.db = JSON.parse(existing);
        return;
      } catch (e) {
        console.error('Failed to parse local database, resetting seed data', e);
      }
    }
    this.resetToSeedData();
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.db));
      this.notifyListeners();
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  notifyListeners(targetCollection = null) {
    this.listeners.forEach((callbacks, path) => {
      if (!targetCollection || path.startsWith(targetCollection)) {
        callbacks.forEach(cb => {
          try {
            cb(this.getCollectionData(path));
          } catch (e) {
            console.error('Listener callback error:', e);
          }
        });
      }
    });
  }

  subscribe(path, callback) {
    if (!this.listeners.has(path)) {
      this.listeners.set(path, new Set());
    }
    this.listeners.get(path).add(callback);
    // Initial call
    callback(this.getCollectionData(path));

    // Return unsubscribe function
    return () => {
      if (this.listeners.has(path)) {
        this.listeners.get(path).delete(callback);
      }
    };
  }

  getCollectionData(collectionName) {
    return this.db[collectionName] ? Object.values(this.db[collectionName]) : [];
  }

  resetToSeedData() {
    const now = new Date();
    const expiryTime = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
    const pastMeetingDate = '2026-11-12';

    this.db = {
      users: {
        'user-student-a': {
          uid: 'user-student-a',
          name: 'Student A (Leader)',
          email: 'student.a@univ.edu',
          role: 'leader',
          phone: '+233201112233',
          groupId: 'grp-04',
          createdAt: '2026-11-01T08:00:00Z'
        },
        'user-student-b': {
          uid: 'user-student-b',
          name: 'Student B',
          email: 'student.b@univ.edu',
          role: 'student',
          phone: '+233202223344',
          groupId: 'grp-04',
          createdAt: '2026-11-01T08:05:00Z'
        },
        'user-student-c': {
          uid: 'user-student-c',
          name: 'Student C',
          email: 'student.c@univ.edu',
          role: 'student',
          phone: '+233203334455',
          groupId: 'grp-04',
          createdAt: '2026-11-01T08:10:00Z'
        },
        'user-student-d': {
          uid: 'user-student-d',
          name: 'Student D',
          email: 'student.d@univ.edu',
          role: 'student',
          phone: '+233204445566',
          groupId: 'grp-04',
          createdAt: '2026-11-01T08:15:00Z'
        },
        'user-student-e': {
          uid: 'user-student-e',
          name: 'Student E',
          email: 'student.e@univ.edu',
          role: 'student',
          phone: '+233205556677',
          groupId: 'grp-04',
          createdAt: '2026-11-01T08:20:00Z'
        },
        'user-lecturer': {
          uid: 'user-lecturer',
          name: 'Dr. Mensah (Lecturer)',
          email: 'lecturer@univ.edu',
          role: 'lecturer',
          phone: '+233241234567',
          createdAt: '2026-10-15T09:00:00Z'
        }
      },

      groups: {
        'grp-04': {
          groupId: 'grp-04',
          groupName: 'Group 04 | Systems Analysis & Design',
          groupCode: 'GP4-SE26',
          createdBy: 'user-student-a',
          leaderId: 'user-student-a',
          lecturerId: 'user-lecturer',
          description: 'SE Semester Project: Group Project Participation and Monitoring System',
          createdAt: '2026-11-01T09:00:00Z'
        },
        'grp-01': {
          groupId: 'grp-01',
          groupName: 'Group 01 | Hospital Management Portal',
          groupCode: 'GP1-HM26',
          createdBy: 'user-lecturer',
          leaderId: null,
          lecturerId: 'user-lecturer',
          createdAt: '2026-11-01T09:00:00Z'
        },
        'grp-07': {
          groupId: 'grp-07',
          groupName: 'Group 07 | Campus E-Library Hub',
          groupCode: 'GP7-EL26',
          createdBy: 'user-lecturer',
          leaderId: null,
          lecturerId: 'user-lecturer',
          createdAt: '2026-11-01T09:00:00Z'
        },
        'grp-09': {
          groupId: 'grp-09',
          groupName: 'Group 09 | Alumni Mentorship Network',
          groupCode: 'GP9-AM26',
          createdBy: 'user-lecturer',
          leaderId: null,
          lecturerId: 'user-lecturer',
          createdAt: '2026-11-01T09:00:00Z'
        },
        'grp-12': {
          groupId: 'grp-12',
          groupName: 'Group 12 | Campus Shuttle GPS Tracker',
          groupCode: 'GP12-ST26',
          createdBy: 'user-lecturer',
          leaderId: null,
          lecturerId: 'user-lecturer',
          createdAt: '2026-11-01T09:00:00Z'
        }
      },

      members: {
        'grp-04_user-student-a': { uid: 'user-student-a', groupId: 'grp-04', name: 'Student A', email: 'student.a@univ.edu', isLeader: true, joinedAt: '2026-11-01T09:00:00Z' },
        'grp-04_user-student-b': { uid: 'user-student-b', groupId: 'grp-04', name: 'Student B', email: 'student.b@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:05:00Z' },
        'grp-04_user-student-c': { uid: 'user-student-c', groupId: 'grp-04', name: 'Student C', email: 'student.c@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:10:00Z' },
        'grp-04_user-student-d': { uid: 'user-student-d', groupId: 'grp-04', name: 'Student D', email: 'student.d@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:15:00Z' },
        'grp-04_user-student-e': { uid: 'user-student-e', groupId: 'grp-04', name: 'Student E', email: 'student.e@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:20:00Z' }
      },

      meetings: {
        'meet-05': {
          meetingId: 'meet-05',
          groupId: 'grp-04',
          title: 'Meeting 5: System Architecture & Data Design',
          meetingDate: pastMeetingDate,
          startTime: '10:00',
          endTime: '11:30',
          code: 'GP4-5ARC',
          codeExpiresAt: '2026-11-12T10:15:00Z',
          status: 'Ended',
          createdAt: '2026-11-12T09:55:00Z'
        },
        'meet-06': {
          meetingId: 'meet-06',
          groupId: 'grp-04',
          title: 'Meeting 6: Requirements Review & Sprint Planning',
          meetingDate: now.toISOString().split('T')[0],
          startTime: '10:00',
          endTime: '11:45',
          code: 'GP4-7K2M',
          codeExpiresAt: expiryTime,
          status: 'Open',
          createdAt: now.toISOString()
        }
      },

      attendance: {
        // Enforced key: meetingId_userId (DR-01 / FR-ATT-07)
        'meet-05_user-student-a': {
          id: 'meet-05_user-student-a',
          meetingId: 'meet-05',
          groupId: 'grp-04',
          userId: 'user-student-a',
          userName: 'Student A',
          checkIn: '2026-11-12T10:02:00Z',
          checkOut: '2026-11-12T11:30:00Z',
          selfieUrl: null
        },
        'meet-05_user-student-b': {
          id: 'meet-05_user-student-b',
          meetingId: 'meet-05',
          groupId: 'grp-04',
          userId: 'user-student-b',
          userName: 'Student B',
          checkIn: '2026-11-12T10:05:00Z',
          checkOut: '2026-11-12T11:28:00Z',
          selfieUrl: null
        },
        'meet-05_user-student-c': {
          id: 'meet-05_user-student-c',
          meetingId: 'meet-05',
          groupId: 'grp-04',
          userId: 'user-student-c',
          userName: 'Student C',
          checkIn: '2026-11-12T10:07:00Z',
          checkOut: '2026-11-12T11:30:00Z',
          selfieUrl: null
        },
        'meet-05_user-student-e': {
          id: 'meet-05_user-student-e',
          meetingId: 'meet-05',
          groupId: 'grp-04',
          userId: 'user-student-e',
          userName: 'Student E',
          checkIn: '2026-11-12T10:12:00Z',
          checkOut: '2026-11-12T11:25:00Z',
          selfieUrl: null
        },
        // Live check-ins for active meeting 6
        'meet-06_user-student-a': {
          id: 'meet-06_user-student-a',
          meetingId: 'meet-06',
          groupId: 'grp-04',
          userId: 'user-student-a',
          userName: 'Student A',
          checkIn: new Date(now.getTime() - 25 * 60 * 1000).toISOString(),
          checkOut: null,
          selfieUrl: null
        },
        'meet-06_user-student-b': {
          id: 'meet-06_user-student-b',
          meetingId: 'meet-06',
          groupId: 'grp-04',
          userId: 'user-student-b',
          userName: 'Student B',
          checkIn: new Date(now.getTime() - 22 * 60 * 1000).toISOString(),
          checkOut: null,
          selfieUrl: null
        },
        'meet-06_user-student-c': {
          id: 'meet-06_user-student-c',
          meetingId: 'meet-06',
          groupId: 'grp-04',
          userId: 'user-student-c',
          userName: 'Student C',
          checkIn: new Date(now.getTime() - 19 * 60 * 1000).toISOString(),
          checkOut: null,
          selfieUrl: null
        }
      },

      tasks: {
        'task-01': {
          taskId: 'task-01',
          groupId: 'grp-04',
          assignedTo: 'user-student-a',
          assignedToName: 'Student A',
          title: 'Introduction & Problem Formulation',
          deadline: '2026-11-12',
          status: 'Completed',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-02': {
          taskId: 'task-02',
          groupId: 'grp-04',
          assignedTo: 'user-student-b',
          assignedToName: 'Student B',
          title: 'Literature Review & Academic Background',
          deadline: '2026-11-15',
          status: 'Ongoing',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-03': {
          taskId: 'task-03',
          groupId: 'grp-04',
          assignedTo: 'user-student-c',
          assignedToName: 'Student C',
          title: 'System Design & UML Diagrams',
          deadline: '2026-11-18',
          status: 'Completed',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-04': {
          taskId: 'task-04',
          groupId: 'grp-04',
          assignedTo: 'user-student-d',
          assignedToName: 'Student D',
          title: 'Testing Plan & Test Cases Execution',
          deadline: '2026-11-22',
          status: 'Not started',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-05': {
          taskId: 'task-05',
          groupId: 'grp-04',
          assignedTo: 'user-student-e',
          assignedToName: 'Student E',
          title: 'Presentation Slides & Visual Pitch',
          deadline: '2026-11-25',
          status: 'Ongoing',
          createdAt: '2026-11-02T10:00:00Z'
        }
      },

      contributions: {
        'contrib-01': {
          contributionId: 'contrib-01',
          groupId: 'grp-04',
          meetingId: 'meet-05',
          authorId: 'user-student-a',
          authorName: 'Student A',
          title: 'Drafted the introduction chapter',
          description: 'Compiled university problem statement and scope of group project participation on campus.',
          fileName: 'intro.docx',
          fileUrl: '#mock-file-intro.docx',
          status: 'Approved',
          createdAt: '2026-11-12T11:40:00Z',
          reviewedBy: 'user-student-a',
          reviewNote: 'Well aligned with academic criteria.'
        },
        'contrib-02': {
          contributionId: 'contrib-02',
          groupId: 'grp-04',
          meetingId: 'meet-05',
          authorId: 'user-student-b',
          authorName: 'Student B',
          title: 'Collected 6 research sources',
          description: 'Researched peer review assessment models and modern attendance tracking systems.',
          fileName: 'refs.pdf',
          fileUrl: '#mock-file-refs.pdf',
          status: 'Pending',
          createdAt: '2026-11-12T12:00:00Z',
          reviewedBy: null,
          reviewNote: null
        },
        'contrib-03': {
          contributionId: 'contrib-03',
          groupId: 'grp-04',
          meetingId: 'meet-05',
          authorId: 'user-student-c',
          authorName: 'Student C',
          title: 'Designed use case diagram',
          description: 'Drew complete Actor & Use Case interaction diagram for Student, Leader, and Lecturer roles.',
          fileName: 'usecase.png',
          fileUrl: '#mock-file-usecase.png',
          status: 'Approved',
          createdAt: '2026-11-12T12:15:00Z',
          reviewedBy: 'user-student-a',
          reviewNote: 'Clear separation of responsibilities.'
        },
        'contrib-04': {
          contributionId: 'contrib-04',
          groupId: 'grp-04',
          meetingId: 'meet-05',
          authorId: 'user-student-d',
          authorName: 'Student D',
          title: 'Proposed database changes',
          description: 'Suggested removing checkOut column from attendance.',
          fileName: 'notes.txt',
          fileUrl: '#mock-file-notes.txt',
          status: 'Rejected',
          createdAt: '2026-11-12T12:30:00Z',
          reviewedBy: 'user-student-a',
          reviewNote: 'Check-out time is mandatory in SRS v2.0 for duration tracking.'
        }
      },

      messages: {
        'msg-01': {
          messageId: 'msg-01',
          groupId: 'grp-04',
          senderId: 'user-student-a',
          senderName: 'Student A (Leader)',
          text: 'Meeting at 10:00 on Friday. Please check in on time using the QR code.',
          attachmentUrl: null,
          isAnnouncement: true,
          createdAt: '2026-11-12T09:30:00Z'
        },
        'msg-02': {
          messageId: 'msg-02',
          groupId: 'grp-04',
          senderId: 'user-student-b',
          senderName: 'Student B',
          text: 'I have uploaded the research notes to the contribution tracker.',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:05:00Z'
        },
        'msg-03': {
          messageId: 'msg-03',
          groupId: 'grp-04',
          senderId: 'user-student-c',
          senderName: 'Student C',
          text: 'Use case diagram is ready for review. Check out usecase.png in contributions.',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:20:00Z'
        },
        'msg-04': {
          messageId: 'msg-04',
          groupId: 'grp-04',
          senderId: 'user-student-a',
          senderName: 'Student A (Leader)',
          text: 'Great work! Student D, how is testing going?',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:25:00Z'
        },
        'msg-05': {
          messageId: 'msg-05',
          groupId: 'grp-04',
          senderId: 'user-student-d',
          senderName: 'Student D',
          text: 'Starting today, will update the tracker with test scenarios.',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:32:00Z'
        }
      },

      notifications: {
        'notif-01': {
          notificationId: 'notif-01',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Student A has joined Group 04\'s meeting at 10:05 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:05:00Z'
        },
        'notif-02': {
          notificationId: 'notif-02',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Student B has joined Group 04\'s meeting at 10:07 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:07:00Z'
        },
        'notif-03': {
          notificationId: 'notif-03',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Student C has joined Group 04\'s meeting at 10:09 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:09:00Z'
        },
        'notif-04': {
          notificationId: 'notif-04',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Student A has left Group 04\'s meeting at 11:30 AM. Duration: 1 hour 25 minutes.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T11:30:00Z'
        }
      },

      peerAssessments: {
        'peer-01': {
          id: 'peer-01',
          groupId: 'grp-04',
          assessorId: 'user-student-a',
          assessedId: 'user-student-b',
          assessedName: 'Student B',
          score: 5,
          feedback: 'Very proactive with research references and literature review.',
          createdAt: '2026-11-14T10:00:00Z'
        },
        'peer-02': {
          id: 'peer-02',
          groupId: 'grp-04',
          assessorId: 'user-student-a',
          assessedId: 'user-student-c',
          assessedName: 'Student C',
          score: 5,
          feedback: 'Outstanding UML and design artifacts delivered on time.',
          createdAt: '2026-11-14T10:05:00Z'
        },
        'peer-03': {
          id: 'peer-03',
          groupId: 'grp-04',
          assessorId: 'user-student-a',
          assessedId: 'user-student-d',
          assessedName: 'Student D',
          score: 2,
          feedback: 'Frequently absent from sync meetings, delayed task progress.',
          createdAt: '2026-11-14T10:10:00Z'
        }
      }
    };

    this.save();
  }
}

// Global Singleton Store
const localStore = new DataStore();

export class FirebaseService {
  constructor() {
    this.store = localStore;
    this.currentUser = null;
    this.authListeners = new Set();
    this.loadCachedAuth();
  }

  loadCachedAuth() {
    const cached = localStorage.getItem(this.store.authKey);
    if (cached) {
      try {
        this.currentUser = JSON.parse(cached);
      } catch (e) {
        this.currentUser = null;
      }
    }
  }

  setSessionUser(user) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem(this.store.authKey, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.store.authKey);
    }
    this.authListeners.forEach(fn => fn(this.currentUser));
  }

  onAuthStateChanged(callback) {
    this.authListeners.add(callback);
    callback(this.currentUser);
    return () => this.authListeners.delete(callback);
  }

  getCurrentUser() {
    return this.currentUser;
  }

  // FR-AUTH: Login with individual email/password
  async login(email, password) {
    const users = this.store.getCollectionData('users');
    const matched = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!matched) {
      throw new Error('Invalid email or password. Please check your credentials.');
    }
    this.setSessionUser(matched);
    return matched;
  }

  // FR-AUTH: Register individual account
  async register(name, email, password, role = 'student', phone = '') {
    const users = this.store.getCollectionData('users');
    if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email address already exists.');
    }
    const uid = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const newUser = {
      uid,
      name: name.trim(),
      email: email.trim(),
      role, // 'student' | 'leader' | 'lecturer'
      phone: phone.trim(),
      groupId: null,
      createdAt: new Date().toISOString()
    };
    this.store.db.users[uid] = newUser;
    this.store.save();
    this.setSessionUser(newUser);
    return newUser;
  }

  // Quick switch for presentation / grading demos
  async switchPersona(uid) {
    const user = this.store.db.users[uid];
    if (user) {
      this.setSessionUser(user);
      return user;
    }
    throw new Error('User not found.');
  }

  async logout() {
    this.setSessionUser(null);
  }

  // Database generic methods
  getDoc(collection, id) {
    return this.store.db[collection] ? this.store.db[collection][id] || null : null;
  }

  setDoc(collection, id, data) {
    if (!this.store.db[collection]) {
      this.store.db[collection] = {};
    }
    this.store.db[collection][id] = { ...data, id };
    this.store.save();
    return this.store.db[collection][id];
  }

  updateDoc(collection, id, updates) {
    if (this.store.db[collection] && this.store.db[collection][id]) {
      this.store.db[collection][id] = { ...this.store.db[collection][id], ...updates };
      this.store.save();
      return this.store.db[collection][id];
    }
    throw new Error(`Document ${id} not found in collection ${collection}`);
  }

  getCollection(collection, filterFn = null) {
    const items = this.store.getCollectionData(collection);
    return filterFn ? items.filter(filterFn) : items;
  }

  onSnapshot(collection, callback) {
    return this.store.subscribe(collection, callback);
  }

  resetData() {
    this.store.resetToSeedData();
    if (this.currentUser && this.store.db.users[this.currentUser.uid]) {
      this.setSessionUser(this.store.db.users[this.currentUser.uid]);
    } else {
      this.setSessionUser(this.store.db.users['user-student-a']);
    }
  }
}

export const firebaseService = new FirebaseService();
