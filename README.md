# Group Project Participation and Monitoring System (GPPMS)
**Version 2.0 | Web-Based Student Collaboration & Accountability Platform**  
*Academic Semester Project in Software Engineering*

---

## 🌟 Project Purpose & Core Philosophy
Group assignments in tertiary institutions frequently give every team member the same grade, even though contributions are often profoundly unequal. In practice:
- One or two students do almost all the heavy lifting.
- Passive members simply attach their names to the final submission.
- Meeting attendance is irregular and undocumented.
- Group leaders lack verifiable evidence to demonstrate individual effort.
- Lecturers cannot monitor who actually participated.

**GPPMS** solves this problem by uniting three pillars into one transparent record:
```
Attendance (Who participated?) 
+ Contribution (What did they do?) 
+ Communication (How did they collaborate?)
= Individual Participation Accountability
```

---

## 🚀 Key Features Implemented

### 1. User Authentication & Group Management (FR-AUTH)
- Individual student and faculty accounts (no shared credentials).
- Role-based access control (`student`, `leader`, `lecturer`).
- Group creation with auto-generated unique invitation codes (e.g. `GP4-SE26`).
- Self-enrollment via group invitation codes and roster management.

### 2. Smart Meeting Attendance System (FR-ATT)
- Group leaders schedule or start meeting sessions.
- Generates dynamic SVG QR Codes and temporary alphanumeric access codes (e.g. `GP4-7K2M`).
- Real-time 15-minute expiration countdown timer.
- Attendance verification via camera QR scanner or manual code entry.
- Optional selfie verification snapshot using device webcam/camera.
- **Integrity Rule DR-01**: Document key `meetingId_userId` guarantees exactly one attendance record per student per meeting.
- Real-time live check-in list for leaders.
- "End Meeting" action that automatically checks out active members and computes durations.

### 3. Individual Contribution Tracking (FR-CON)
- Milestone task tracker (`Not started` ➔ `Ongoing` ➔ `Completed`).
- Contribution submissions linked to specific meetings with file artifact uploads.
- Leader review workflow: `Pending` ➔ `Approved` or `Rejected` with feedback notes.
- Personal contribution history and artifact download.

### 4. Integrated Group Chat (FR-CHAT)
- Private, real-time message stream per project group.
- Leader announcement tagging with prominent visual highlighting.
- File and research link sharing in chat.
- Live synchronization without manual page refreshes.

### 5. Lecturer Dashboard & SMS Notifications (FR-LEC)
- High-level cohort metrics: Registered groups, weekly meetings, average attendance %, and low-participation warning alerts (< 50%).
- Individual student attendance progress meters (Green for satisfactory, Red for at-risk).
- Interactive mobile handset simulator receiving real-time SMS notifications:
  - `GPPMS ALERT: Student A has joined Group 04's meeting at 10:05 AM.`
  - `GPPMS ALERT: Student A has left Group 04's meeting at 11:30 AM. Duration: 1 hour 25 minutes.`
- Dispatch toggle: Instant individual SMS alerts vs. Consolidated session summaries.
- One-click report generation with CSV export and printable PDF layout.

### 6. Confidential Peer Assessment (FR-OPT-01 / Section 4)
- Teammates confidentially evaluate each other's output on a 1–5 scale with constructive qualitative remarks.
- Enforced by Security Rules to remain visible **strictly to the course lecturer**, providing fair corroboration without automated grading bias.

---

## 🛠️ Technology Stack
- **Frontend**: Plain HTML5, CSS3 Custom Properties, Vanilla JavaScript (ES6+ Modules).
- **Backend Architecture**: Google Firebase (Authentication, Cloud Firestore, Cloud Storage, Cloud Functions, Firebase Hosting).
- **Security**: Declarative `firestore.rules` and `storage.rules`.
- **Local Dev Server**: Built-in zero-dependency Node server (`server.js`).

---

## 💻 Quick Start & Running Locally

### 1. Start the Local Server
From the project root directory, run:
```bash
node server.js
```
or
```bash
npm start
```
The server will start at:
```
http://localhost:3000
```

### 2. Immediate Interactive Testing (Group 43 Cohort)
The application is pre-configured with **Group 43 | Systems Analysis & Design (GPPMS)**:

| Student Name | Index Number | Project Role | Email Address |
|---|---|---|---|
| **Awuah Cacious Atta** | `5240100035` | Group Leader | `cacious.atta@univ.edu` |
| **Kudabakim Rebecca** | `5240100031` | Student Member | `rebecca.kudabakim@univ.edu` |
| **Isaac Ofori** | `5240100032` | Student Member | `isaac.ofori@univ.edu` |
| **Osei Addo Fred** | `5240100033` | Student Member | `fred.osei@univ.edu` |
| **Boateng Adoma Abigail** | `5240100034` | Student Member | `abigail.boateng@univ.edu` |
| **Dr. Mensah** | Staff ID | Course Lecturer | `lecturer@univ.edu` |

You can instantly switch between system personas using the dropdown menu in the top bar:
- **Awuah Cacious Atta (Leader)**: Start meetings, generate QR codes, approve contributions, assign tasks, and post announcements.
- **Kudabakim Rebecca, Isaac Ofori, Osei Addo Fred, Boateng Adoma Abigail**: Check in to meetings (with camera or code `GP43-7K2M`), submit research documents, update task status, chat, and submit confidential peer evaluations.
- **Dr. Mensah (Lecturer)**: Monitor attendance progress bars, view live SMS notifications in the mobile mockup, inspect peer reviews, and export CSV/printable reports.

---

## ☁️ Deploying to Google Firebase

### Step 1: Install Firebase CLI
```bash
npm install -g firebase-tools
```

### Step 2: Login & Initialize
```bash
firebase login
firebase use --add <your-firebase-project-id>
```

### Step 3: Deploy Rules, Functions, and Hosting
```bash
firebase deploy
```
Your application will be live at `https://<your-project-id>.web.app` with HTTPS enabled by default.

---

## 📁 Repository Directory Structure
```
GPPMS/
├── index.html                  # Single Page Application root
├── server.js                   # Zero-dependency local dev server
├── package.json                # Project scripts and metadata
├── firebase.json               # Firebase Hosting & Emulator configuration
├── firestore.rules             # Role-based Firestore security rules
├── storage.rules               # Cloud Storage security rules
├── css/
│   ├── main.css                # Base layout, colors & typography
│   ├── components.css          # Buttons, tables, cards, badges & modals
│   ├── dashboard.css           # Student & lecturer dashboard styles
│   └── chat.css                # Real-time chat stream & announcements
├── js/
│   ├── app.js                  # Application orchestrator & router
│   ├── config.js               # Firebase & environment settings
│   ├── services/
│   │   ├── firebaseService.js  # Dual-mode data & auth abstraction
│   │   ├── attendanceService.js# QR generation, expiry & check-in logic
│   │   ├── contributionService.js # Contributions & task tracker
│   │   ├── chatService.js      # Group chat & announcements
│   │   ├── smsService.js       # SMS alerts & delivery logger
│   │   └── reportService.js    # Statistics calculation & CSV export
│   ├── modules/
│   │   ├── auth/               # Sign in, register & role management
│   │   ├── groups/             # Group rosters & invite codes
│   │   ├── meetings/           # Meeting sessions & QR display
│   │   ├── attendance/         # Camera QR scanner & check-in form
│   │   ├── contributions/      # Task management & leader review
│   │   ├── chat/               # Live group chat UI
│   │   ├── lecturer/           # Lecturer dashboard & SMS feed
│   │   └── peer/               # Confidential peer assessment
│   └── utils/
│       ├── qrcode.js           # Lightweight standalone QR code generator
│       ├── qrscanner.js        # HTML5 camera scanner & selfie capture
│       └── helpers.js          # Date formatting, audio chimes & toasts
├── functions/
│   ├── index.js                # Server-side validation & SMS triggers
│   └── package.json
└── docs/
    ├── SRS_v2.0.md             # Complete requirements specification
    └── DATA_MODEL.md           # Firestore collection schema & rules
```

---

## 📜 Academic Attribution
- **Institution**: Department of Computer Science & Software Engineering
- **Project**: Group Project Participation and Monitoring System (GPPMS)
- **Author**: Awuah Cacious Atta (November 2026)

