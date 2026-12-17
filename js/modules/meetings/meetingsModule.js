// Meeting Management & Live Attendance Monitor (FR-ATT-01, 02, 03, 09, 10)
(function (GPPMS) {
const { firebaseService, attendanceService, renderQRCodeSVG, showToast, escapeHtml, openModal, closeModal, formatTime, calculateDuration } = GPPMS;

class MeetingsModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
    this.countdownTimer = null;
    this.attendanceUnsub = null;
  }

  destroy() {
    if (this.countdownTimer) clearInterval(this.countdownTimer);
    if (this.attendanceUnsub) this.attendanceUnsub();
  }

  render(container) {
    this.destroy();
    const isLeader = this.currentUser.role === 'leader';
    const isLecturer = this.currentUser.role === 'lecturer';
    const groupId = this.currentUser.groupId || 'grp-43';
    const meetings = firebaseService.getCollection('meetings', m => m.groupId === groupId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const activeMeeting = meetings.find(m => m.status === 'Open') || null;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Meetings & Smart Attendance</h1>
          <p class="page-subtitle">Generate time-limited QR check-in codes, track attendance sessions, and monitor live arrivals</p>
        </div>
        <div>
          ${(isLeader || isLecturer) ? `
            <button id="btn-create-meeting-modal" class="btn btn-primary">
              + Start / Schedule Meeting
            </button>
          ` : ''}
        </div>
      </div>

      ${activeMeeting ? `
        <!-- Active Meeting Banner & Live Leader Session Card (Figure 3) -->
        <div class="card" style="border: 2px solid var(--secondary-teal); margin-bottom: 2rem;">
          <div class="card-header" style="background-color: var(--secondary-teal-light);">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span class="status-dot online"></span>
              <strong style="color: var(--secondary-teal);">ACTIVE MEETING IN PROGRESS</strong>
            </div>
            <span class="badge badge-success">Open for Check-in</span>
          </div>

          <div class="card-body">
            <div class="meeting-session-container">
              <!-- Left: QR Code & Code Display (Figure 3 Left) -->
              <div class="meeting-leader-card">
                <h2 style="font-size: 1.25rem; font-weight: 700; color: var(--primary-navy); margin-bottom: 0.25rem;">
                  ${escapeHtml(activeMeeting.title)}
                </h2>
                
                <div id="meeting-timer-display" class="meeting-expiry-timer">
                  ⏱ Calculating code expiry...
                </div>

                <div class="qr-code-wrapper" id="meeting-qr-container">
                  <!-- QR SVG dynamically rendered here -->
                </div>

                <div style="margin: 0.5rem 0;">
                  <div class="meeting-code-display">Code: ${escapeHtml(activeMeeting.code)}</div>
                </div>

                ${(isLeader || isLecturer) ? `
                  <button id="btn-end-meeting" class="btn btn-danger btn-lg" style="width: 100%; max-width: 260px;">
                    End Meeting
                  </button>
                ` : `
                  <button id="btn-jump-checkin" class="btn btn-primary btn-lg" style="width: 100%; max-width: 260px;">
                    Open Student Check-in
                  </button>
                `}
              </div>

              <!-- Right: Live Check-ins Roster (Figure 3 Right) -->
              <div style="background-color: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-color); padding: 1.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem;">
                  <h3 style="font-size: 1.05rem; font-weight: 700; color: var(--primary-navy);">Live Check-ins</h3>
                  <span id="live-checkin-count" class="badge badge-primary">0 present</span>
                </div>

                <ul class="live-checkins-list" id="live-checkins-ul">
                  <li style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem 0;">Waiting for arrivals...</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      ` : `
        <div class="card" style="text-align: center; padding: 2.5rem 1.5rem; margin-bottom: 2rem;">
          <h3 style="font-size: 1.15rem; font-weight: 700; color: var(--primary-navy);">No Active Meeting Session</h3>
          <p style="color: var(--text-muted); margin: 0.5rem 0 1.25rem;">Group leaders can create a meeting to initiate QR and text code check-in.</p>
          ${(isLeader || isLecturer) ? `<button id="btn-empty-start-meeting" class="btn btn-primary">+ Start Meeting Now</button>` : ''}
        </div>
      `}

      <!-- Meeting History Table -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Meeting Session History</h2>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Meeting Title</th>
                  <th>Date</th>
                  <th>Start / End Time</th>
                  <th>Status</th>
                  <th>Present Members</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${meetings.map(m => {
                  const attRecords = firebaseService.getCollection('attendance', a => a.meetingId === m.meetingId);
                  return `
                    <tr>
                      <td style="font-weight: 600; color: var(--primary-navy);">${escapeHtml(m.title)}</td>
                      <td>${escapeHtml(m.meetingDate)}</td>
                      <td>${escapeHtml(m.startTime || '-')} &ndash; ${escapeHtml(m.endTime || 'Active')}</td>
                      <td>
                        ${m.status === 'Open' 
                          ? '<span class="badge badge-success">Open</span>' 
                          : '<span class="badge badge-neutral">Ended</span>'}
                      </td>
                      <td><strong>${attRecords.length}</strong> checked in</td>
                      <td>
                        <button class="btn btn-sm btn-outline btn-view-meeting" data-meeting-id="${m.meetingId}">
                          View Attendance
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Create Meeting Modal -->
      <div id="modal-create-meeting" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">Create New Meeting Session</h3>
            <button class="modal-close" data-close="modal-create-meeting">&times;</button>
          </div>
          <form id="form-create-meeting">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Meeting Title</label>
                <input type="text" id="input-meeting-title" class="form-control" placeholder="e.g. Meeting 7: Integration & Test Review" required>
              </div>
              <div class="form-group">
                <label class="form-label">Meeting Date</label>
                <input type="date" id="input-meeting-date" class="form-control" required value="${new Date().toISOString().split('T')[0]}">
              </div>
              <div class="form-group">
                <label class="form-label">Start Time</label>
                <input type="time" id="input-meeting-time" class="form-control" required value="${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}">
              </div>
              <div class="form-hint">A temporary QR Code and 6-character check-in code will be automatically generated with a 15-minute expiration timer (FR-ATT-03).</div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-create-meeting">Cancel</button>
              <button type="submit" class="btn btn-primary">Start Meeting</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Attendance Roster Detail Modal -->
      <div id="modal-view-attendance" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 620px;">
          <div class="modal-header">
            <h3 class="modal-title" id="view-meeting-modal-title">Meeting Attendance Record</h3>
            <button class="modal-close" data-close="modal-view-attendance">&times;</button>
          </div>
          <div class="modal-body" id="view-meeting-modal-body">
            <!-- Dynamic attendance list -->
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close="modal-view-attendance">Close</button>
          </div>
        </div>
      </div>

      <!-- End Meeting & Record Minutes Modal -->
      <div id="modal-end-meeting" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">End Meeting & Record Minutes</h3>
            <button class="modal-close" data-close="modal-end-meeting">&times;</button>
          </div>
          <form id="form-end-meeting">
            <div class="modal-body">
              <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">
                Ending this meeting will automatically check out all active members and compute their attendance durations.
              </p>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">Meeting Minutes / Decisions & Action Items (Optional)</label>
                <textarea id="input-meeting-minutes" class="form-control" rows="4" placeholder="Summarize key decisions, blockers resolved, and next action items..."></textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-end-meeting">Cancel</button>
              <button type="submit" class="btn btn-danger">End Meeting & Finalize</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.bindEvents(container, activeMeeting);
  }

  bindEvents(container, activeMeeting) {
    // Modal triggers
    container.querySelector('#btn-create-meeting-modal')?.addEventListener('click', () => openModal('modal-create-meeting'));
    container.querySelector('#btn-empty-start-meeting')?.addEventListener('click', () => openModal('modal-create-meeting'));

    // Modal closers
    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    // Form: Create Meeting
    container.querySelector('#form-create-meeting')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = container.querySelector('#input-meeting-title').value;
      const date = container.querySelector('#input-meeting-date').value;
      const time = container.querySelector('#input-meeting-time').value;

      try {
        await attendanceService.createMeeting(this.currentUser.groupId || 'grp-43', title, date, time, this.currentUser);
        closeModal('modal-create-meeting');
        showToast('Meeting started! Temporary QR and access code active.', 'success');
        this.render(container);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Active Meeting logic
    if (activeMeeting) {
      // Render QR SVG
      renderQRCodeSVG(activeMeeting.code, container.querySelector('#meeting-qr-container'), 190);

      // Setup 15-minute countdown timer (FR-ATT-03)
      const timerDisplay = container.querySelector('#meeting-timer-display');
      const updateTimer = () => {
        if (!activeMeeting.codeExpiresAt) {
          timerDisplay.textContent = 'Code Active';
          return;
        }
        const diffMs = new Date(activeMeeting.codeExpiresAt).getTime() - Date.now();
        if (diffMs <= 0) {
          timerDisplay.textContent = '⚠️ Code Expired';
          timerDisplay.style.color = 'var(--status-danger)';
        } else {
          const totalSecs = Math.floor(diffMs / 1000);
          const mins = Math.floor(totalSecs / 60);
          const secs = totalSecs % 60;
          timerDisplay.textContent = `⏱ Code expires in ${mins}:${secs < 10 ? '0' : ''}${secs}`;
        }
      };
      updateTimer();
      this.countdownTimer = setInterval(updateTimer, 1000);

      // Subscribe to live check-ins (FR-ATT-10)
      const ul = container.querySelector('#live-checkins-ul');
      const badgeCount = container.querySelector('#live-checkin-count');

      this.attendanceUnsub = attendanceService.onMeetingAttendance(activeMeeting.meetingId, (records) => {
        if (!ul) return;
        badgeCount.textContent = `${records.length} present`;
        if (records.length === 0) {
          ul.innerHTML = `<li style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem 0;">Waiting for arrivals...</li>`;
          return;
        }
        ul.innerHTML = records.map(r => `
          <li class="live-checkin-item">
            <div class="live-checkin-student">
              <span class="status-dot online"></span>
              <span>${escapeHtml(r.userName)}</span>
              ${r.selfieUrl ? '<span class="badge badge-primary" style="font-size: 0.65rem;">Selfie ✓</span>' : ''}
            </div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">
              Checked in: ${formatTime(r.checkIn)}
            </div>
          </li>
        `).join('');
      });

      // End Meeting Button -> opens Minutes modal
      container.querySelector('#btn-end-meeting')?.addEventListener('click', () => {
        openModal('modal-end-meeting');
      });

      container.querySelector('#form-end-meeting')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const minutes = container.querySelector('#input-meeting-minutes')?.value || '';
        try {
          await attendanceService.endMeeting(activeMeeting.meetingId, this.currentUser, minutes);
          closeModal('modal-end-meeting');
          showToast('Meeting ended. Attendance & minutes saved.', 'info');
          this.render(container);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      // Jump to Checkin button for students
      container.querySelector('#btn-jump-checkin')?.addEventListener('click', () => {
        document.querySelector('[data-route="attendance"]')?.click();
      });
    }

    // View past meeting attendance details
    container.querySelectorAll('.btn-view-meeting').forEach(btn => {
      btn.addEventListener('click', () => {
        const meetingId = btn.dataset.meetingId;
        const meeting = firebaseService.getDoc('meetings', meetingId);
        const records = firebaseService.getCollection('attendance', a => a.meetingId === meetingId);

        container.querySelector('#view-meeting-modal-title').textContent = meeting.title;
        const body = container.querySelector('#view-meeting-modal-body');

        const minutesHtml = meeting.minutes
          ? `<div style="background: var(--secondary-teal-light); border-left: 3px solid var(--secondary-teal); padding: 0.75rem 1rem; border-radius: 6px; margin-bottom: 1rem; font-size: 0.85rem;">
               <strong style="display:block; color: var(--primary-navy); margin-bottom: 0.25rem;">📝 Meeting Minutes & Action Items</strong>
               <span>${escapeHtml(meeting.minutes)}</span>
             </div>`
          : '';

        if (records.length === 0) {
          body.innerHTML = `${minutesHtml}<p style="color: var(--text-muted);">No attendance records recorded for this meeting.</p>`;
        } else {
          body.innerHTML = `${minutesHtml}
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Duration</th>
                    <th>Verification</th>
                  </tr>
                </thead>
                <tbody>
                  ${records.map(r => `
                    <tr>
                      <td style="font-weight: 600;">${escapeHtml(r.userName)}</td>
                      <td>${formatTime(r.checkIn)}</td>
                      <td>${r.checkOut ? formatTime(r.checkOut) : '<span class="badge badge-warning">Active</span>'}</td>
                      <td>${calculateDuration(r.checkIn, r.checkOut)}</td>
                      <td>
                        ${r.selfieUrl 
                          ? `<img src="${r.selfieUrl}" class="selfie-preview-thumbnail" alt="Selfie">` 
                          : '<span style="color: var(--text-muted); font-size: 0.75rem;">Code Only</span>'}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        }
        openModal('modal-view-attendance');
      });
    });
  }
}

GPPMS.MeetingsModule = MeetingsModule;
})(window.GPPMS = window.GPPMS || {});

