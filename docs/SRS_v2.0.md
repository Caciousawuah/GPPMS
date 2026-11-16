# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## GROUP PROJECT PARTICIPATION AND MONITORING SYSTEM (GPPMS)
**Version 2.0 | Revised Technology Stack**  
*Prepared by Awuah Cacious Atta*  
*November 2026*

---

## 1. Executive Summary
GPPMS is a web-based student collaboration and participation monitoring system designed to solve the common campus problem of unequal member contribution in tertiary group assignments. 

By linking **Attendance** ("Who participated?"), **Contribution** ("What did they do?"), and **Communication** ("How did they collaborate?"), GPPMS guarantees **Individual Participation Accountability**.

---

## 2. Core Functional Requirements Matrix

| ID | Description | Priority | Implemented Module |
|---|---|---|---|
| **FR-AUTH-01** | Student individual email/password registration & login | High | `js/modules/auth` |
| **FR-AUTH-02** | Separate roles: Lecturer, Group Leader, Student | High | `js/modules/auth` |
| **FR-AUTH-04** | Group creation with unique name | High | `js/modules/groups` |
| **FR-AUTH-05** | Unique group invitation code generation | High | `js/modules/groups` |
| **FR-AUTH-06** | Student joins group via invitation code | High | `js/modules/groups` |
| **FR-ATT-01** | Group leader creates meeting session | High | `js/modules/meetings` |
| **FR-ATT-02** | Unique QR code and temporary access code | High | `js/utils/qrcode.js` |
| **FR-ATT-03** | 15-minute countdown and server-side code expiry | High | `js/services/attendanceService.js` |
| **FR-ATT-04** | Camera QR scan or manual code check-in | High | `js/modules/attendance` |
| **FR-ATT-05** | Check-in and check-out timestamp recording | High | `js/services/attendanceService.js` |
| **FR-ATT-06** | Check-in restricted to enrolled group members | High | `js/services/attendanceService.js` |
| **FR-ATT-07** | Unique attendance per student enforced by document ID | High | `firestore.rules` & Service |
| **FR-ATT-08** | Optional selfie capture for biometric verification | Low | `js/utils/qrscanner.js` |
| **FR-ATT-09** | Group leader ends meeting & auto checks out members | High | `js/modules/meetings` |
| **FR-ATT-10** | Live real-time check-in arrival list | Medium | `js/modules/meetings` |
| **FR-CON-01** | Submit contribution linked to meeting | High | `js/modules/contributions` |
| **FR-CON-02** | Attach documents/files to contribution | High | `js/modules/contributions` |
| **FR-CON-03** | Group leader assigns tasks with deadlines | High | `js/modules/contributions` |
| **FR-CON-04** | Student updates task progress | High | `js/modules/contributions` |
| **FR-CON-05** | Leader reviews, approves, or rejects contributions | High | `js/modules/contributions` |
| **FR-CON-06** | Status display: Pending, Approved, Rejected | High | `js/modules/contributions` |
| **FR-CON-07** | Student views contribution history | High | `js/modules/contributions` |
| **FR-CHAT-01** | Group chat space restricted to members and lecturer | High | `js/modules/chat` |
| **FR-CHAT-02** | Real-time text messaging with server timestamps | High | `js/modules/chat` |
| **FR-CHAT-05** | Official announcements and meeting reminders | Medium | `js/modules/chat` |
| **FR-LEC-01** | Lecturer views registered groups & members | High | `js/modules/lecturer` |
| **FR-LEC-02** | Lecturer views attendance and check-in/out times | High | `js/modules/lecturer` |
| **FR-LEC-03** | Lecturer reviews individual contributions | High | `js/modules/lecturer` |
| **FR-LEC-04** | Dashboard metrics: avg. attendance & low participation | High | `js/modules/lecturer` |
| **FR-LEC-05** | SMS alert when student checks in | High | `js/services/smsService.js` |
| **FR-LEC-06** | SMS alert when student checks out with duration | High | `js/services/smsService.js` |
| **FR-LEC-07** | Consolidated meeting summary SMS toggle | Medium | `js/services/smsService.js` |
| **FR-LEC-08** | In-system notifications & retry mechanism | High | `js/services/smsService.js` |
| **FR-LEC-09** | Participation report generator (CSV & printable PDF) | High | `js/services/reportService.js` |
| **FR-OPT-01** | Confidential peer assessments (1 - 5 score & notes) | Low | `js/modules/peer` |
| **FR-OPT-02** | Peer ratings visible strictly to course lecturer | Low | `firestore.rules` & PeerModule |

---

## 3. Technology Stack Alignment
- **Client**: Semantic HTML5, CSS3 Custom Properties, Vanilla JavaScript (ES6+ Modules).
- **Backend & Cloud Services**: Google Firebase (Authentication, Cloud Firestore, Cloud Storage, Cloud Functions, Firebase Hosting).
- **Security**: Granular declarative Firestore & Storage Security Rules.
- **Local Dev Server**: Zero-dependency built-in Node server (`server.js`).

