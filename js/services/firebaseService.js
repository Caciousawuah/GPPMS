// Firebase & Dual-Mode Data Service Layer
// Uses Cloud Firestore (via Firebase Compat SDK) when configured,
// and seamlessly falls back to localStorage for instant offline/file:// browser use.

(function (GPPMS) {
const { getActiveFirebaseConfig, isFirebaseConfigured } = GPPMS;

const COLLECTIONS = [
  'users',
  'groups',
  'members',
  'meetings',
  'attendance',
  'tasks',
  'contributions',
  'messages',
  'notifications',
  'peerAssessments',
  'milestones'
];

function createSeedDataset() {
  const now = new Date();
  const expiryTime = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
  const pastMeetingDate = '2026-11-12';

  return {
    users: {
      'user-awuah-cacious': {
        uid: 'user-awuah-cacious',
        name: 'Awuah Cacious Atta',
        indexNumber: '5240100035',
        email: 'caciousawuah678@gmail.com',
        password: 'password123',
        role: 'leader',
        phone: '0554898881',
        groupId: 'grp-43',
        createdAt: '2026-11-01T08:00:00Z'
      },
      'user-rebecca': {
        uid: 'user-rebecca',
        name: 'Kudabakim Rebecca',
        indexNumber: '5240100031',
        email: 'Kudabakimrebecca@gmail.com',
        password: 'password123',
        role: 'student',
        phone: '0594860048',
        groupId: 'grp-43',
        createdAt: '2026-11-01T08:05:00Z'
      },
      'user-isaac': {
        uid: 'user-isaac',
        name: 'Isaac Ofori',
        indexNumber: '5240100032',
        email: 'Isaac0594844398@gmail.com',
        password: 'password123',
        role: 'student',
        phone: '0594844398',
        groupId: 'grp-43',
        createdAt: '2026-11-01T08:10:00Z'
      },
      'user-fred': {
        uid: 'user-fred',
        name: 'Osei Addo Fred',
        indexNumber: '5240100033',
        email: 'fredoseiaddo939@gmail.com',
        password: 'password123',
        role: 'student',
        phone: '0594259978',
        groupId: 'grp-43',
        createdAt: '2026-11-01T08:15:00Z'
      },
      'user-abigail': {
        uid: 'user-abigail',
        name: 'Boateng Adoma Abigail',
        indexNumber: '5240100034',
        email: 'abigailboateng9853@gmail.com',
        password: 'password123',
        role: 'student',
        phone: '0552382886',
        groupId: 'grp-43',
        createdAt: '2026-11-01T08:20:00Z'
      },
      'user-lecturer': {
        uid: 'user-lecturer',
        name: 'Dr. Mensah (Lecturer)',
        email: 'lecturer@univ.edu',
        password: 'password123',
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
      'grp-43_user-awuah-cacious': { uid: 'user-awuah-cacious', groupId: 'grp-43', name: 'Awuah Cacious Atta', indexNumber: '5240100035', email: 'caciousawuah678@gmail.com', phone: '0554898881', isLeader: true, joinedAt: '2026-11-01T09:00:00Z' },
      'grp-43_user-rebecca': { uid: 'user-rebecca', groupId: 'grp-43', name: 'Kudabakim Rebecca', indexNumber: '5240100031', email: 'Kudabakimrebecca@gmail.com', phone: '0594860048', isLeader: false, joinedAt: '2026-11-01T09:05:00Z' },
      'grp-43_user-isaac': { uid: 'user-isaac', groupId: 'grp-43', name: 'Isaac Ofori', indexNumber: '5240100032', email: 'Isaac0594844398@gmail.com', phone: '0594844398', isLeader: false, joinedAt: '2026-11-01T09:10:00Z' },
      'grp-43_user-fred': { uid: 'user-fred', groupId: 'grp-43', name: 'Osei Addo Fred', indexNumber: '5240100033', email: 'fredoseiaddo939@gmail.com', phone: '0594259978', isLeader: false, joinedAt: '2026-11-01T09:15:00Z' },
      'grp-43_user-abigail': { uid: 'user-abigail', groupId: 'grp-43', name: 'Boateng Adoma Abigail', indexNumber: '5240100034', email: 'abigailboateng9853@gmail.com', phone: '0552382886', isLeader: false, joinedAt: '2026-11-01T09:20:00Z' }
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
        endTime: null,
        code: 'GP43-7K2M',
        codeExpiresAt: expiryTime,
        status: 'Open',
        createdAt: now.toISOString()
      }
    },

    attendance: {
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
        fileUrl: null,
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
        fileUrl: null,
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
        fileUrl: null,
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
        fileUrl: null,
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
        fileUrl: null,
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
        senderRole: 'leader',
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
        senderRole: 'student',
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
        senderRole: 'student',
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
        senderRole: 'student',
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
        senderRole: 'student',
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
    },

    milestones: {
      'ms-01': {
        milestoneId: 'ms-01',
        groupId: 'grp-43',
        title: 'Phase 1: Requirements & SRS v2.0',
        description: 'Finalize problem statement, functional requirements, and stakeholder personas.',
        dueDate: '2026-11-15',
        progress: 100,
        status: 'Completed',
        createdAt: '2026-11-01T09:30:00Z'
      },
      'ms-02': {
        milestoneId: 'ms-02',
        groupId: 'grp-43',
        title: 'Phase 2: System Architecture & UI Prototype',
        description: 'Complete Firestore schema, security rules, and responsive interface mockups.',
        dueDate: '2026-12-01',
        progress: 100,
        status: 'Completed',
        createdAt: '2026-11-12T10:00:00Z'
      },
      'ms-03': {
        milestoneId: 'ms-03',
        groupId: 'grp-43',
        title: 'Phase 3: Core Implementation & Verification',
        description: 'Implement QR attendance, contribution review workflow, and SMS alert integration.',
        dueDate: '2026-12-20',
        progress: 75,
        status: 'In Progress',
        createdAt: '2026-11-25T10:00:00Z'
      },
      'ms-04': {
        milestoneId: 'ms-04',
        groupId: 'grp-43',
        title: 'Phase 4: Final Testing & Cohort Defense',
        description: 'Run full test matrix, export lecturer audit reports, and prepare final presentation.',
        dueDate: '2026-12-30',
        progress: 25,
        status: 'Upcoming',
        createdAt: '2026-12-02T10:00:00Z'
      }
    }
  };
}

class FirebaseService {
  constructor() {
    this.storageKey = 'GPPMS_DATABASE_V2_GRP43_REAL_CONTACTS';
    this.authKey = 'GPPMS_AUTH_CURRENT_USER_GRP43_REAL';
    this.listeners = new Map();
    this.authListeners = new Set();
    this.statusListeners = new Set();

    this.db = this.loadLocalFallback();
    this.currentUser = null;
    this.loadCachedAuth();

    // Firebase runtime state
    this.mode = 'local'; // 'local' | 'connecting' | 'firebase' | 'error'
    this.connectionError = null;
    this.firestore = null;
    this.fsUnsubs = [];

    this.readyPromise = this.initFirebaseIfConfigured();
  }

  loadLocalFallback() {
    const existing = localStorage.getItem(this.storageKey);
    if (existing) {
      try {
        const parsed = JSON.parse(existing);
        if (parsed && parsed.users) return parsed;
      } catch (e) {
        console.warn('Corrupt localStorage DB, re-seeding.');
      }
    }
    const seed = createSeedDataset();
    localStorage.setItem(this.storageKey, JSON.stringify(seed));
    return seed;
  }

  saveLocal() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.db));
    } catch (e) {
      console.warn('localStorage save warning:', e);
    }
  }

  loadScript(src, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      const timer = setTimeout(() => reject(new Error(`Timeout loading ${src}`)), timeoutMs);
      script.onload = () => { clearTimeout(timer); resolve(); };
      script.onerror = () => { clearTimeout(timer); reject(new Error(`Failed to load ${src}`)); };
      document.head.appendChild(script);
    });
  }

  async initFirebaseIfConfigured() {
    if (!isFirebaseConfigured()) {
      this.setMode('local', null);
      return false;
    }

    this.setMode('connecting', null);
    try {
      if (typeof window.firebase === 'undefined') {
        await this.loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
        await this.loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js');
      }

      const cfg = getActiveFirebaseConfig();
      const appName = 'gppms-app-' + (cfg.projectId || 'default');
      const existing = window.firebase.apps.find(a => a.name === appName);
      const app = existing || window.firebase.initializeApp(cfg, appName);

      this.firestore = window.firebase.firestore(app);
      try {
        await this.firestore.enablePersistence({ synchronizeTabs: true });
      } catch (persistErr) {
        // Ignore multi-tab or unsupported persistence warnings
      }

      // Check if Firestore has been seeded yet
      const usersSnap = await this.firestore.collection('users').get();
      if (usersSnap.empty) {
        await this.seedFirestore(createSeedDataset());
      }

      // Attach real-time onSnapshot listeners to all collections
      this.attachFirestoreListeners();
      this.setMode('firebase', null);
      return true;
    } catch (err) {
      console.error('Firebase initialization failed, using local fallback:', err);
      this.setMode('error', err.message || 'Failed to connect to Firebase Firestore.');
      return false;
    }
  }

  async seedFirestore(dataset) {
    if (!this.firestore) return;
    const batch = this.firestore.batch();
    for (const colName of COLLECTIONS) {
      const colData = dataset[colName] || {};
      for (const [docId, docData] of Object.entries(colData)) {
        batch.set(this.firestore.collection(colName).doc(docId), docData);
      }
    }
    await batch.commit();
  }

  attachFirestoreListeners() {
    this.detachFirestoreListeners();
    if (!this.firestore) return;

    COLLECTIONS.forEach(colName => {
      const unsub = this.firestore.collection(colName).onSnapshot(
        (snapshot) => {
          const map = {};
          snapshot.forEach(d => {
            map[d.id] = d.data();
          });
          this.db[colName] = map;
          this.saveLocal();
          this.notifyListeners(colName);

          if (colName === 'users' && this.currentUser && map[this.currentUser.uid]) {
            this.currentUser = map[this.currentUser.uid];
            localStorage.setItem(this.authKey, JSON.stringify(this.currentUser));
          }
        },
        (err) => {
          console.error(`Firestore listener error on ${colName}:`, err);
        }
      );
      this.fsUnsubs.push(unsub);
    });
  }

  detachFirestoreListeners() {
    this.fsUnsubs.forEach(fn => {
      try { fn(); } catch (_) {}
    });
    this.fsUnsubs = [];
  }

  async reconnectFirebase() {
    this.detachFirestoreListeners();
    return this.initFirebaseIfConfigured();
  }

  setMode(mode, errorMsg = null) {
    this.mode = mode;
    this.connectionError = errorMsg;
    this.statusListeners.forEach(fn => fn({ mode, error: errorMsg }));
  }

  getConnectionStatus() {
    return { mode: this.mode, error: this.connectionError };
  }

  onConnectionStatusChange(callback) {
    this.statusListeners.add(callback);
    callback(this.getConnectionStatus());
    return () => this.statusListeners.delete(callback);
  }

  notifyListeners(targetCollection = null) {
    this.listeners.forEach((callbacks, path) => {
      if (path === '*') {
        callbacks.forEach(cb => {
          try { cb(targetCollection); } catch (e) { console.error('Listener error:', e); }
        });
      } else if (!targetCollection || path === targetCollection) {
        const data = this.getCollection(path);
        callbacks.forEach(cb => {
          try { cb(data); } catch (e) { console.error('Listener error:', e); }
        });
      }
    });
  }

  loadCachedAuth() {
    const cached = localStorage.getItem(this.authKey);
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
      localStorage.setItem(this.authKey, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.authKey);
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
    await this.readyPromise;
    const users = this.getCollection('users');
    const matched = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!matched) {
      throw new Error('No account found with this email address.');
    }
    const expectedPassword = matched.password || 'password123';
    if (password !== expectedPassword) {
      throw new Error('Incorrect password. Please try again.');
    }
    this.setSessionUser(matched);
    return matched;
  }

  // FR-AUTH: Register individual account
  async register(name, email, password, role = 'student', phone = '', indexNumber = '') {
    await this.readyPromise;
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }
    const users = this.getCollection('users');
    if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email address already exists.');
    }

    const uid = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const newUser = {
      uid,
      name: name.trim(),
      indexNumber: indexNumber.trim(),
      email: email.trim(),
      password,
      role,
      phone: phone.trim(),
      groupId: 'grp-43',
      createdAt: new Date().toISOString()
    };

    this.setDoc('users', uid, newUser);
    if (role !== 'lecturer') {
      this.setDoc('members', `grp-43_${uid}`, {
        uid,
        groupId: 'grp-43',
        name: newUser.name,
        indexNumber: newUser.indexNumber || '-',
        email: newUser.email,
        phone: newUser.phone || '-',
        isLeader: role === 'leader',
        joinedAt: newUser.createdAt
      });
    }
    this.setSessionUser(newUser);
    return newUser;
  }

  async switchPersona(uid) {
    await this.readyPromise;
    const user = this.db.users?.[uid];
    if (user) {
      this.setSessionUser(user);
      return user;
    }
    throw new Error('Persona user not found.');
  }

  async logout() {
    this.setSessionUser(null);
  }

  // Generic CRUD (Sync cache + Async Firestore persistence)
  getDoc(collectionName, id) {
    return this.db[collectionName] ? this.db[collectionName][id] || null : null;
  }

  setDoc(collectionName, id, data) {
    if (!this.db[collectionName]) {
      this.db[collectionName] = {};
    }
    const record = { ...data, id };
    this.db[collectionName][id] = record;
    this.saveLocal();
    this.notifyListeners(collectionName);

    if (this.mode === 'firebase' && this.firestore) {
      this.firestore.collection(collectionName).doc(id).set(record).catch(err => {
        console.error(`Firestore setDoc error (${collectionName}/${id}):`, err);
      });
    }

    return record;
  }

  updateDoc(collectionName, id, updates) {
    if (!this.db[collectionName] || !this.db[collectionName][id]) {
      throw new Error(`Document ${id} not found in collection ${collectionName}`);
    }
    const updated = { ...this.db[collectionName][id], ...updates };
    this.db[collectionName][id] = updated;
    this.saveLocal();
    this.notifyListeners(collectionName);

    if (this.mode === 'firebase' && this.firestore) {
      this.firestore.collection(collectionName).doc(id).update(updates).catch(err => {
        console.error(`Firestore updateDoc error (${collectionName}/${id}):`, err);
      });
    }

    return updated;
  }

  getCollection(collectionName, filterFn = null) {
    const items = this.db[collectionName] ? Object.values(this.db[collectionName]) : [];
    return filterFn ? items.filter(filterFn) : items;
  }

  onSnapshot(collectionName, callback) {
    if (!this.listeners.has(collectionName)) {
      this.listeners.set(collectionName, new Set());
    }
    this.listeners.get(collectionName).add(callback);
    callback(this.getCollection(collectionName));

    return () => {
      if (this.listeners.has(collectionName)) {
        this.listeners.get(collectionName).delete(callback);
      }
    };
  }

  async resetData() {
    const seed = createSeedDataset();
    this.db = seed;
    this.saveLocal();
    this.notifyListeners();

    if (this.mode === 'firebase' && this.firestore) {
      await this.seedFirestore(seed);
    }

    if (this.currentUser && this.db.users[this.currentUser.uid]) {
      this.setSessionUser(this.db.users[this.currentUser.uid]);
    } else {
      this.setSessionUser(this.db.users['user-awuah-cacious']);
    }
  }
}

GPPMS.FirebaseService = FirebaseService;
GPPMS.firebaseService = new FirebaseService();
})(window.GPPMS = window.GPPMS || {});
