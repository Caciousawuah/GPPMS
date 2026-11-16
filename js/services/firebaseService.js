// Firebase & Storage Service Layer
// Group 43 Cohort Architecture: Awuah Cacious Atta, Kudabakim Rebecca, Isaac Ofori, Osei Addo Fred, Boateng Adoma Abigail

import { FIREBASE_CONFIG, isFirebaseConfigured, APP_CONFIG } from '../config.js';

class DataStore {
  constructor() {
    this.storageKey = 'GPPMS_DATABASE_V2_GRP43';
    this.authKey = 'GPPMS_AUTH_CURRENT_USER_GRP43';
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
    callback(this.getCollectionData(path));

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
        'user-awuah-cacious': {
          uid: 'user-awuah-cacious',
          name: 'Awuah Cacious Atta',
          indexNumber: '5240100035',
          email: 'cacious.atta@univ.edu',
          role: 'leader',
          phone: '+233201112235',
          groupId: 'grp-43',
          createdAt: '2026-11-01T08:00:00Z'
        },
        'user-rebecca': {
          uid: 'user-rebecca',
          name: 'Kudabakim Rebecca',
          indexNumber: '5240100031',
          email: 'rebecca.kudabakim@univ.edu',
          role: 'student',
          phone: '+233201112231',
          groupId: 'grp-43',
          createdAt: '2026-11-01T08:05:00Z'
        },
        'user-isaac': {
          uid: 'user-isaac',
          name: 'Isaac Ofori',
          indexNumber: '5240100032',
          email: 'isaac.ofori@univ.edu',
          role: 'student',
          phone: '+233201112232',
          groupId: 'grp-43',
          createdAt: '2026-11-01T08:10:00Z'
        },
        'user-fred': {
          uid: 'user-fred',
          name: 'Osei Addo Fred',
          indexNumber: '5240100033',
          email: 'fred.osei@univ.edu',
          role: 'student',
          phone: '+233201112233',
          groupId: 'grp-43',
          createdAt: '2026-11-01T08:15:00Z'
        },
        'user-abigail': {
          uid: 'user-abigail',
          name: 'Boateng Adoma Abigail',
          indexNumber: '5240100034',
          email: 'abigail.boateng@univ.edu',
          role: 'student',
          phone: '+233201112234',
          groupId: 'grp-43',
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
        'grp-43': {
          groupId: 'grp-43',
          groupName: 'Group 43 | Systems Analysis & Design (GPPMS)',
          groupCode: 'GP43-SE26',
          createdBy: 'user-awuah-cacious',
          leaderId: 'user-awuah-cacious',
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
        'grp-43_user-awuah-cacious': { uid: 'user-awuah-cacious', groupId: 'grp-43', name: 'Awuah Cacious Atta', indexNumber: '5240100035', email: 'cacious.atta@univ.edu', isLeader: true, joinedAt: '2026-11-01T09:00:00Z' },
        'grp-43_user-rebecca': { uid: 'user-rebecca', groupId: 'grp-43', name: 'Kudabakim Rebecca', indexNumber: '5240100031', email: 'rebecca.kudabakim@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:05:00Z' },
        'grp-43_user-isaac': { uid: 'user-isaac', groupId: 'grp-43', name: 'Isaac Ofori', indexNumber: '5240100032', email: 'isaac.ofori@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:10:00Z' },
        'grp-43_user-fred': { uid: 'user-fred', groupId: 'grp-43', name: 'Osei Addo Fred', indexNumber: '5240100033', email: 'fred.osei@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:15:00Z' },
        'grp-43_user-abigail': { uid: 'user-abigail', groupId: 'grp-43', name: 'Boateng Adoma Abigail', indexNumber: '5240100034', email: 'abigail.boateng@univ.edu', isLeader: false, joinedAt: '2026-11-01T09:20:00Z' }
      },

      meetings: {
        'meet-05': {
          meetingId: 'meet-05',
          groupId: 'grp-43',
          title: 'Meeting 5: Architecture & Data Model Design',
          meetingDate: pastMeetingDate,
          startTime: '10:00',
          endTime: '11:30',
          code: 'GP43-5ARC',
          codeExpiresAt: '2026-11-12T10:15:00Z',
          status: 'Ended',
          createdAt: '2026-11-12T09:55:00Z'
        },
        'meet-06': {
          meetingId: 'meet-06',
          groupId: 'grp-43',
          title: 'Meeting 6: Requirements Review & Sprint Planning',
          meetingDate: now.toISOString().split('T')[0],
          startTime: '10:00',
          endTime: '11:45',
          code: 'GP43-7K2M',
          codeExpiresAt: expiryTime,
          status: 'Open',
          createdAt: now.toISOString()
        }
      },

      attendance: {
        // Enforced key: meetingId_userId (DR-01 / FR-ATT-07)
        'meet-05_user-awuah-cacious': {
          id: 'meet-05_user-awuah-cacious',
          meetingId: 'meet-05',
          groupId: 'grp-43',
          userId: 'user-awuah-cacious',
          userName: 'Awuah Cacious Atta',
          checkIn: '2026-11-12T10:02:00Z',
          checkOut: '2026-11-12T11:30:00Z',
          selfieUrl: null
        },
        'meet-05_user-rebecca': {
          id: 'meet-05_user-rebecca',
          meetingId: 'meet-05',
          groupId: 'grp-43',
          userId: 'user-rebecca',
          userName: 'Kudabakim Rebecca',
          checkIn: '2026-11-12T10:05:00Z',
          checkOut: '2026-11-12T11:28:00Z',
          selfieUrl: null
        },
        'meet-05_user-isaac': {
          id: 'meet-05_user-isaac',
          meetingId: 'meet-05',
          groupId: 'grp-43',
          userId: 'user-isaac',
          userName: 'Isaac Ofori',
          checkIn: '2026-11-12T10:07:00Z',
          checkOut: '2026-11-12T11:30:00Z',
          selfieUrl: null
        },
        'meet-05_user-abigail': {
          id: 'meet-05_user-abigail',
          meetingId: 'meet-05',
          groupId: 'grp-43',
          userId: 'user-abigail',
          userName: 'Boateng Adoma Abigail',
          checkIn: '2026-11-12T10:10:00Z',
          checkOut: '2026-11-12T11:25:00Z',
          selfieUrl: null
        },
        // Live arrivals for active meeting 6
        'meet-06_user-awuah-cacious': {
          id: 'meet-06_user-awuah-cacious',
          meetingId: 'meet-06',
          groupId: 'grp-43',
          userId: 'user-awuah-cacious',
          userName: 'Awuah Cacious Atta',
          checkIn: new Date(now.getTime() - 25 * 60 * 1000).toISOString(),
          checkOut: null,
          selfieUrl: null
        },
        'meet-06_user-rebecca': {
          id: 'meet-06_user-rebecca',
          meetingId: 'meet-06',
          groupId: 'grp-43',
          userId: 'user-rebecca',
          userName: 'Kudabakim Rebecca',
          checkIn: new Date(now.getTime() - 22 * 60 * 1000).toISOString(),
          checkOut: null,
          selfieUrl: null
        },
        'meet-06_user-isaac': {
          id: 'meet-06_user-isaac',
          meetingId: 'meet-06',
          groupId: 'grp-43',
          userId: 'user-isaac',
          userName: 'Isaac Ofori',
          checkIn: new Date(now.getTime() - 19 * 60 * 1000).toISOString(),
          checkOut: null,
          selfieUrl: null
        }
      },

      tasks: {
        'task-01': {
          taskId: 'task-01',
          groupId: 'grp-43',
          assignedTo: 'user-awuah-cacious',
          assignedToName: 'Awuah Cacious Atta',
          title: 'SRS v2.0 Specification & Architecture Design',
          deadline: '2026-11-12',
          status: 'Completed',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-02': {
          taskId: 'task-02',
          groupId: 'grp-43',
          assignedTo: 'user-rebecca',
          assignedToName: 'Kudabakim Rebecca',
          title: 'Literature Review & Academic Background Search',
          deadline: '2026-11-15',
          status: 'Ongoing',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-03': {
          taskId: 'task-03',
          groupId: 'grp-43',
          assignedTo: 'user-isaac',
          assignedToName: 'Isaac Ofori',
          title: 'UML Use Case & Firestore Collection Schema',
          deadline: '2026-11-18',
          status: 'Completed',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-04': {
          taskId: 'task-04',
          groupId: 'grp-43',
          assignedTo: 'user-fred',
          assignedToName: 'Osei Addo Fred',
          title: 'Testing Scenarios & Test Suite Setup',
          deadline: '2026-11-22',
          status: 'Ongoing',
          createdAt: '2026-11-02T10:00:00Z'
        },
        'task-05': {
          taskId: 'task-05',
          groupId: 'grp-43',
          assignedTo: 'user-abigail',
          assignedToName: 'Boateng Adoma Abigail',
          title: 'Frontend UI Components & Presentation Slides',
          deadline: '2026-11-25',
          status: 'Ongoing',
          createdAt: '2026-11-02T10:00:00Z'
        }
      },

      contributions: {
        'contrib-01': {
          contributionId: 'contrib-01',
          groupId: 'grp-43',
          meetingId: 'meet-05',
          authorId: 'user-awuah-cacious',
          authorName: 'Awuah Cacious Atta',
          title: 'Authored SRS v2.0 Architecture Documentation',
          description: 'Compiled university problem statement, serverless Firebase architecture, and 3-tier mapping.',
          fileName: 'srs_v2.docx',
          fileUrl: '#mock-file-srs_v2.docx',
          status: 'Approved',
          createdAt: '2026-11-12T11:40:00Z',
          reviewedBy: 'Awuah Cacious Atta',
          reviewNote: 'Approved. Meets academic criteria.'
        },
        'contrib-02': {
          contributionId: 'contrib-02',
          groupId: 'grp-43',
          meetingId: 'meet-05',
          authorId: 'user-rebecca',
          authorName: 'Kudabakim Rebecca',
          title: 'Collected 6 Academic Literature Sources',
          description: 'Researched peer review assessment models, group mark disparities, and modern attendance tracking.',
          fileName: 'lit_review.pdf',
          fileUrl: '#mock-file-lit_review.pdf',
          status: 'Approved',
          createdAt: '2026-11-12T12:00:00Z',
          reviewedBy: 'Awuah Cacious Atta',
          reviewNote: 'Strong references on accountability.'
        },
        'contrib-03': {
          contributionId: 'contrib-03',
          groupId: 'grp-43',
          meetingId: 'meet-05',
          authorId: 'user-isaac',
          authorName: 'Isaac Ofori',
          title: 'Designed Use Case & Entity Relationship Diagrams',
          description: 'Created Actor interaction diagrams for Student, Leader, and Lecturer with Firestore document mappings.',
          fileName: 'diagrams.png',
          fileUrl: '#mock-file-diagrams.png',
          status: 'Approved',
          createdAt: '2026-11-12T12:15:00Z',
          reviewedBy: 'Awuah Cacious Atta',
          reviewNote: 'Clear separation of responsibilities.'
        },
        'contrib-04': {
          contributionId: 'contrib-04',
          groupId: 'grp-43',
          meetingId: 'meet-05',
          authorId: 'user-abigail',
          authorName: 'Boateng Adoma Abigail',
          title: 'Designed Student & Lecturer UI Wireframes',
          description: 'Created mobile-responsive wireframes for student check-in handset and lecturer dashboard charts.',
          fileName: 'ui_mockup.png',
          fileUrl: '#mock-file-ui_mockup.png',
          status: 'Approved',
          createdAt: '2026-11-12T12:20:00Z',
          reviewedBy: 'Awuah Cacious Atta',
          reviewNote: 'Clean card layout aligned with project requirements.'
        },
        'contrib-05': {
          contributionId: 'contrib-05',
          groupId: 'grp-43',
          meetingId: 'meet-05',
          authorId: 'user-fred',
          authorName: 'Osei Addo Fred',
          title: 'Drafted Verification Test Matrix',
          description: 'Outlined test cases for code expiry, duplicate prevention, and SMS trigger handling.',
          fileName: 'test_matrix.xlsx',
          fileUrl: '#mock-file-test_matrix.xlsx',
          status: 'Pending',
          createdAt: '2026-11-12T12:35:00Z',
          reviewedBy: null,
          reviewNote: null
        }
      },

      messages: {
        'msg-01': {
          messageId: 'msg-01',
          groupId: 'grp-43',
          senderId: 'user-awuah-cacious',
          senderName: 'Awuah Cacious Atta (Leader)',
          text: 'Welcome team to Group 43! Meeting at 10:00 on Friday. Please check in with the QR code on time.',
          attachmentUrl: null,
          isAnnouncement: true,
          createdAt: '2026-11-12T09:30:00Z'
        },
        'msg-02': {
          messageId: 'msg-02',
          groupId: 'grp-43',
          senderId: 'user-rebecca',
          senderName: 'Kudabakim Rebecca',
          text: 'I have uploaded the literature review references to the contribution tracker.',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:05:00Z'
        },
        'msg-03': {
          messageId: 'msg-03',
          groupId: 'grp-43',
          senderId: 'user-isaac',
          senderName: 'Isaac Ofori',
          text: 'Use case diagram and data model are ready for review. Check out diagrams.png in contributions.',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:20:00Z'
        },
        'msg-04': {
          messageId: 'msg-04',
          groupId: 'grp-43',
          senderId: 'user-abigail',
          senderName: 'Boateng Adoma Abigail',
          text: 'The UI components and dashboard layouts are ready. Great collaboration everyone!',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:25:00Z'
        },
        'msg-05': {
          messageId: 'msg-05',
          groupId: 'grp-43',
          senderId: 'user-fred',
          senderName: 'Osei Addo Fred',
          text: 'Drafted test matrix, will update once Meeting 6 check-ins are concluded.',
          attachmentUrl: null,
          isAnnouncement: false,
          createdAt: '2026-11-12T12:38:00Z'
        }
      },

      notifications: {
        'notif-01': {
          notificationId: 'notif-01',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Awuah Cacious Atta has joined Group 43\'s meeting at 10:02 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:02:00Z'
        },
        'notif-02': {
          notificationId: 'notif-02',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Kudabakim Rebecca has joined Group 43\'s meeting at 10:05 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:05:00Z'
        },
        'notif-03': {
          notificationId: 'notif-03',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Isaac Ofori has joined Group 43\'s meeting at 10:07 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:07:00Z'
        },
        'notif-04': {
          notificationId: 'notif-04',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Boateng Adoma Abigail has joined Group 43\'s meeting at 10:10 AM.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T10:10:00Z'
        },
        'notif-05': {
          notificationId: 'notif-05',
          recipientId: 'user-lecturer',
          message: 'GPPMS ALERT: Awuah Cacious Atta has left Group 43\'s meeting at 11:30 AM. Duration: 1 hour 28 minutes.',
          type: 'sms',
          smsStatus: 'Sent',
          retryCount: 0,
          createdAt: '2026-11-12T11:30:00Z'
        }
      },

      peerAssessments: {
        'peer-01': {
          id: 'peer-01',
          groupId: 'grp-43',
          assessorId: 'user-awuah-cacious',
          assessedId: 'user-rebecca',
          assessedName: 'Kudabakim Rebecca',
          score: 5,
          feedback: 'Very proactive with research references, literature search and documentation support.',
          createdAt: '2026-11-14T10:00:00Z'
        },
        'peer-02': {
          id: 'peer-02',
          groupId: 'grp-43',
          assessorId: 'user-awuah-cacious',
          assessedId: 'user-isaac',
          assessedName: 'Isaac Ofori',
          score: 5,
          feedback: 'Outstanding UML and design artifacts delivered strictly on schedule.',
          createdAt: '2026-11-14T10:05:00Z'
        },
        'peer-03': {
          id: 'peer-03',
          groupId: 'grp-43',
          assessorId: 'user-awuah-cacious',
          assessedId: 'user-abigail',
          assessedName: 'Boateng Adoma Abigail',
          score: 5,
          feedback: 'Excellent UI designs and responsive wireframes.',
          createdAt: '2026-11-14T10:10:00Z'
        },
        'peer-04': {
          id: 'peer-04',
          groupId: 'grp-43',
          assessorId: 'user-awuah-cacious',
          assessedId: 'user-fred',
          assessedName: 'Osei Addo Fred',
          score: 4,
          feedback: 'Participated in discussions and submitted initial test plan scenarios.',
          createdAt: '2026-11-14T10:15:00Z'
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
  async register(name, email, password, role = 'student', phone = '', indexNumber = '') {
    const users = this.store.getCollectionData('users');
    if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email address already exists.');
    }
    const uid = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const newUser = {
      uid,
      name: name.trim(),
      indexNumber: indexNumber.trim(),
      email: email.trim(),
      role,
      phone: phone.trim(),
      groupId: 'grp-43',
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
      this.setSessionUser(this.store.db.users['user-awuah-cacious']);
    }
  }
}

export const firebaseService = new FirebaseService();
