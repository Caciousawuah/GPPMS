// Lecturer Dashboard & SMS Notification Center (FR-LEC-01 to 10)
(function (GPPMS) {
const { firebaseService, reportService, smsService, showToast, escapeHtml, openModal, closeModal, formatTime, formatDate, calculateDuration, renderBarChartSVG, renderTrendChartSVG } = GPPMS;

class LecturerModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
    this.selectedGroupId = 'grp-43';
  }

  render(container) {
    const allGroups = firebaseService.getCollection('groups');
    if (allGroups.length > 0 && !allGroups.some(g => g.groupId === this.selectedGroupId)) {
      this.selectedGroupId = allGroups[0].groupId;
    }

    const stats = reportService.getGroupParticipationStats(this.selectedGroupId);
    const allMeetings = firebaseService.getCollection('meetings')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const notifications = firebaseService.getCollection('notifications')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const currentSmsMode = smsService.getSendMode();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Lecturer Participation Dashboard</h1>
          <p class="page-subtitle">Group monitoring, real-time SMS alerts, attendance distribution and accountability audit</p>
        </div>
        <div class="page-actions-wrap">
          <select id="select-dashboard-group" class="form-select" style="width: auto; min-width: 210px; font-weight: 600;">
            ${allGroups.map(g => `<option value="${escapeHtml(g.groupId)}" ${g.groupId === this.selectedGroupId ? 'selected' : ''}>${escapeHtml(g.groupName)}</option>`).join('')}
          </select>
          <button id="btn-export-csv" class="btn btn-outline">
            📥 Export CSV
          </button>
          <button id="btn-print-report" class="btn btn-navy">
            🖨 Printable Report
          </button>
          <button id="btn-lecturer-sms" class="btn btn-primary">
            📱 Broadcast SMS
          </button>
        </div>
      </div>

      <!-- Top 4 Metric Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Registered Groups</span>
            <span class="stat-icon">👥</span>
          </div>
          <div class="stat-value">${allGroups.length}</div>
          <div class="stat-desc">Active semester cohorts</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Total Meetings</span>
            <span class="stat-icon">📅</span>
          </div>
          <div class="stat-value teal">${allMeetings.length}</div>
          <div class="stat-desc">Recorded across all groups</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Avg. Attendance</span>
            <span class="stat-icon">📊</span>
          </div>
          <div class="stat-value amber">${stats.avgAttendance}%</div>
          <div class="stat-desc">Selected group participation</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Low Participation</span>
            <span class="stat-icon">⚠️</span>
          </div>
          <div class="stat-value red">${stats.lowParticipationCount}</div>
          <div class="stat-desc">Students below 50% threshold</div>
        </div>
      </div>

      <!-- Visual Analytics Charts (Pure SVG) -->
      <div class="dashboard-grid-2col" style="margin-bottom: 1.75rem;">
        <div class="card" style="margin-bottom: 0;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Fairness Score Comparison</h2>
              <span style="font-size: 0.78rem; color: var(--text-muted);">Weighted score (Attendance + Work + Peer Rating)</span>
            </div>
          </div>
          <div class="card-body">
            ${renderBarChartSVG(stats.memberStats.map(m => ({ label: m.name, value: m.participationScore })))}
          </div>
        </div>

        <div class="card" style="margin-bottom: 0;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Attendance Trend</h2>
              <span style="font-size: 0.78rem; color: var(--text-muted);">Group turnout % across recorded meetings</span>
            </div>
          </div>
          <div class="card-body">
            ${renderTrendChartSVG(stats.attendanceTrend)}
          </div>
        </div>
      </div>

      <!-- Main 2-Column Split: Attendance Bars & SMS Mobile Handset -->
      <div class="lecturer-grid" style="margin-bottom: 1.75rem;">
        <!-- Left: Attendance by Member for Selected Group -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Attendance by Member (${escapeHtml(stats.group?.groupName || 'Selected Group')})</h2>
              <span style="font-size: 0.8rem; color: var(--text-muted);">Real-time attendance percentage breakdown per enrolled student</span>
            </div>
            <span class="badge badge-primary">${stats.memberStats.length} Members</span>
          </div>
          <div class="card-body">
            ${stats.memberStats.length === 0 ? `
              <p style="color: var(--text-muted); font-size: 0.875rem;">No members enrolled in this group yet.</p>
            ` : `
              <div style="display: flex; flex-direction: column; gap: 1.25rem;">
                ${stats.memberStats.map(m => {
                  const colorClass = m.attendanceRate >= 80 ? 'progress-success' : m.attendanceRate >= 50 ? 'progress-warning' : 'progress-danger';
                  return `
                    <div class="attendance-member-row">
                      <div class="attendance-member-meta">
                        <span>
                          ${escapeHtml(m.name)}
                          <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: normal;">(${escapeHtml(m.indexNumber)})</span>
                          ${m.isLeader ? '<span class="badge badge-warning" style="font-size: 0.65rem; margin-left: 4px;">Leader</span>' : ''}
                          ${m.isLowParticipation ? '<span class="badge badge-danger" style="font-size: 0.65rem; margin-left: 4px;">At Risk</span>' : ''}
                        </span>
                        <strong style="color: ${m.attendanceRate < 50 ? 'var(--status-danger)' : 'var(--text-main)'};">
                          ${m.attendanceRate}%
                        </strong>
                      </div>
                      <div class="progress-container">
                        <div class="progress-bar ${colorClass}" style="width: ${m.attendanceRate}%;"></div>
                      </div>
                      <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: var(--text-muted); margin-top: 4px; gap: 0.5rem; flex-wrap: wrap;">
                        <span>Attended: ${m.attendedCount}/${m.totalMeetings} &bull; Work: <strong>${m.approvedContribs}</strong></span>
                        <span style="display:inline-flex;align-items:center;gap:0.5rem;">
                          <span>Fairness Score: <strong>${m.participationScore}/100</strong></span>
                          ${m.isLowParticipation ? `<button type="button" class="btn btn-sm btn-danger btn-send-warning" data-student-uid="${escapeHtml(m.uid)}" data-student-name="${escapeHtml(m.name)}" data-rate="${m.attendanceRate}" style="padding:2px 8px;font-size:0.7rem;">⚠ Warn</button>` : ''}
                        </span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>

        <!-- Right: Real-time SMS Feed Mockup Handset -->
        <div class="card">
          <div class="card-header" style="flex-wrap: wrap; gap: 0.5rem;">
            <div>
              <h2 class="card-title">Lecturer SMS Alerts</h2>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Live feed for ${escapeHtml(this.currentUser.phone || '+233 24 123 4567')}</span>
            </div>
            <div>
              <select id="select-sms-mode" class="form-select" style="font-size: 0.78rem; padding: 0.35rem 0.6rem; width: auto;">
                <option value="individual" ${currentSmsMode === 'individual' ? 'selected' : ''}>Mode: Individual Alerts</option>
                <option value="consolidated" ${currentSmsMode === 'consolidated' ? 'selected' : ''}>Mode: Consolidated Summary</option>
              </select>
            </div>
          </div>
          <div class="card-body" style="background-color: #f8fafc; padding: 1.25rem 0.75rem;">
            <div class="sms-phone-mockup">
              <div class="sms-phone-screen">
                <div class="sms-phone-header">
                  Messages &bull; GPPMS Alerts
                </div>
                <div class="sms-phone-messages">
                  ${notifications.length === 0 ? `
                    <div style="text-align: center; color: #94a3b8; font-size: 0.75rem; margin-top: 3rem;">
                      No SMS alerts received yet.<br>Alerts appear here as students check in or out.
                    </div>
                  ` : notifications.map(n => `
                    <div class="sms-bubble">
                      <div>${escapeHtml(n.message)}</div>
                      <div class="sms-bubble-time">${formatTime(n.createdAt)} &bull; ${escapeHtml(n.smsStatus)}</div>
                    </div>
                  `).join('')}
                </div>
                <div style="padding: 0.5rem; text-align: center; background-color: #ffffff; border-top: 1px solid var(--border-color); font-size: 0.7rem; color: var(--text-muted);">
                  Option: ${currentSmsMode === 'consolidated' ? 'one consolidated report per session' : 'instant live alerts per member'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Multi-Group Cohort Comparison -->
      <div class="card" style="margin-bottom: 1.75rem;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Cohort Group Comparison</h2>
            <span style="font-size: 0.8rem; color: var(--text-muted);">Side-by-side health metrics across all registered project groups</span>
          </div>
          <span class="badge badge-primary">${allGroups.length} Groups</span>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Group Name</th>
                  <th>Members</th>
                  <th>Avg Attendance</th>
                  <th>Avg Fairness</th>
                  <th>At-Risk</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${allGroups.map(g => {
                  const gStats = reportService.getGroupParticipationStats(g.groupId);
                  const avgFairness = gStats.memberStats.length > 0
                    ? Math.round(gStats.memberStats.reduce((s, m) => s + m.participationScore, 0) / gStats.memberStats.length)
                    : 0;
                  const isCurrent = g.groupId === this.selectedGroupId;
                  return `
                    <tr>
                      <td style="font-weight: 600;">
                        ${escapeHtml(g.groupName)}
                        ${isCurrent ? '<span class="badge badge-primary" style="margin-left:4px;font-size:0.65rem;">Selected</span>' : ''}
                      </td>
                      <td>${gStats.membersCount}</td>
                      <td>
                        <span class="badge ${gStats.avgAttendance >= 75 ? 'badge-success' : gStats.avgAttendance >= 50 ? 'badge-warning' : 'badge-danger'}">
                          ${gStats.avgAttendance}%
                        </span>
                      </td>
                      <td><strong>${avgFairness}/100</strong></td>
                      <td>${gStats.lowParticipationCount > 0 ? `<span class="badge badge-danger">${gStats.lowParticipationCount}</span>` : '<span class="badge badge-success">0</span>'}</td>
                      <td>
                        <button type="button" class="btn btn-sm ${isCurrent ? 'btn-navy' : 'btn-outline'} btn-inspect-group" data-group-id="${escapeHtml(g.groupId)}">
                          ${isCurrent ? 'Viewing' : 'Inspect'}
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

      <!-- Recent Meetings Table (Dynamic) -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Group Meetings & Attendance Audits</h2>
          <span class="badge badge-neutral">${allMeetings.length} sessions</span>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Group</th>
                  <th>Meeting</th>
                  <th>Date</th>
                  <th>Present Ratio</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${allMeetings.length === 0 ? `
                  <tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No meetings recorded yet.</td></tr>
                ` : allMeetings.map(mtg => {
                  const grp = firebaseService.getDoc('groups', mtg.groupId);
                  const grpMembers = firebaseService.getCollection('members', m => m.groupId === mtg.groupId);
                  const attRecords = firebaseService.getCollection('attendance', a => a.meetingId === mtg.meetingId);
                  const total = grpMembers.length || attRecords.length || 1;
                  const pct = Math.round((attRecords.length / total) * 100);
                  const ratioClass = pct >= 75 ? 'badge-success' : pct >= 50 ? 'badge-warning' : 'badge-danger';

                  return `
                    <tr>
                      <td style="font-weight: 600;">${escapeHtml(grp?.groupName || mtg.groupId)}</td>
                      <td>${escapeHtml(mtg.title)}</td>
                      <td style="white-space: nowrap;">${formatDate(mtg.meetingDate)}</td>
                      <td><span class="badge ${ratioClass}">${attRecords.length} / ${total} (${pct}%)</span></td>
                      <td>
                        <span class="badge ${mtg.status === 'Open' ? 'badge-success' : 'badge-neutral'}">${escapeHtml(mtg.status)}</span>
                      </td>
                      <td>
                        <button class="btn btn-sm btn-outline btn-audit-view" data-meeting-id="${escapeHtml(mtg.meetingId)}">View Roster</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Meeting Audit Detail Modal -->
      <div id="modal-lecturer-audit" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 640px;">
          <div class="modal-header">
            <h3 class="modal-title" id="audit-modal-title">Meeting Attendance Audit</h3>
            <button class="modal-close" data-close="modal-lecturer-audit">&times;</button>
          </div>
          <div class="modal-body" id="audit-modal-body"></div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close="modal-lecturer-audit">Close</button>
          </div>
        </div>
      </div>

      <!-- Printable Report Modal -->
      <div id="modal-printable-report" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 820px;">
          <div class="modal-header">
            <h3 class="modal-title">Official Participation & Accountability Audit Report</h3>
            <button class="modal-close" data-close="modal-printable-report">&times;</button>
          </div>
          <div class="modal-body print-area" id="printable-report-content" style="padding: 1.75rem;">
            <div style="border-bottom: 2px solid var(--primary-navy); padding-bottom: 1rem; margin-bottom: 1.5rem;">
              <h2 style="color: var(--primary-navy); font-size: 1.35rem;">Group Project Participation and Monitoring System (GPPMS)</h2>
              <div style="font-size: 0.85rem; color: var(--text-muted);">
                Department of Computer Science &bull; Software Engineering Semester Project
              </div>
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; margin-top: 0.75rem; font-size: 0.85rem;">
                <span><strong>Cohort:</strong> ${escapeHtml(stats.group?.groupName || this.selectedGroupId)}</span>
                <span><strong>Report Date:</strong> ${new Date().toLocaleDateString()}</span>
                <span><strong>Lecturer:</strong> ${escapeHtml(this.currentUser.name)}</span>
              </div>
            </div>

            <h4 style="color: var(--primary-navy); margin-bottom: 0.75rem;">1. Individual Member Participation Metrics</h4>
            <div class="table-responsive">
              <table class="data-table" style="margin-bottom: 1.5rem;">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Index Number</th>
                    <th>Attendance %</th>
                    <th>Approved Work</th>
                    <th>Completed Tasks</th>
                    <th>Peer Rating</th>
                    <th>Score</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${stats.memberStats.map(m => `
                    <tr>
                      <td style="font-weight: 600;">${escapeHtml(m.name)}</td>
                      <td><code>${escapeHtml(m.indexNumber)}</code></td>
                      <td>${m.attendanceRate}%</td>
                      <td>${m.approvedContribs} items</td>
                      <td>${m.completedTasks} / ${m.totalTasks}</td>
                      <td>★ ${m.avgPeerScore}</td>
                      <td><strong>${m.participationScore}/100</strong></td>
                      <td>
                        <span class="badge ${m.isLowParticipation ? 'badge-danger' : 'badge-success'}">
                          ${escapeHtml(m.scoreTier)}
                        </span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <h4 style="color: var(--primary-navy); margin-bottom: 0.5rem;">2. Lecturer Assessment Recommendation</h4>
            <p style="font-size: 0.85rem; color: var(--text-main); line-height: 1.6; background-color: #f8fafc; padding: 1rem; border-radius: 6px; border: 1px solid var(--border-color);">
              Based on the 3-pillar accountability formula (Attendance + Contribution + Communication), student contribution records corroborate meeting presence.
              Students with attendance above 80% and approved work items demonstrated active collaboration. Students marked with Low Participation Warnings should be scheduled for academic review before final grading.
            </p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close="modal-printable-report">Close</button>
            <button type="button" id="btn-trigger-print" class="btn btn-primary">🖨 Print / Save as PDF</button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container);
  }

  bindEvents(container) {
    container.querySelector('#select-dashboard-group')?.addEventListener('change', (e) => {
      this.selectedGroupId = e.target.value;
      this.render(container);
    });

    container.querySelector('#select-sms-mode')?.addEventListener('change', (e) => {
      smsService.setSendMode(e.target.value);
      showToast(`SMS dispatch mode updated to ${e.target.value}.`, 'info');
      this.render(container);
    });

    container.querySelector('#btn-export-csv')?.addEventListener('click', () => {
      reportService.exportGroupReportCSV(this.selectedGroupId);
      showToast('Exported participation CSV report successfully!', 'success');
    });

    container.querySelector('#btn-print-report')?.addEventListener('click', () => {
      openModal('modal-printable-report');
    });

    container.querySelector('#btn-trigger-print')?.addEventListener('click', () => {
      window.print();
    });

    container.querySelector('#btn-lecturer-sms')?.addEventListener('click', () => {
      document.querySelector('[data-route="groups"]')?.click();
      setTimeout(() => {
        document.querySelector('#btn-open-sms-broadcast')?.click();
      }, 150);
    });

    container.querySelectorAll('.btn-inspect-group').forEach(btn => {
      btn.addEventListener('click', () => {
        this.selectedGroupId = btn.dataset.groupId;
        this.render(container);
      });
    });

    container.querySelectorAll('.btn-send-warning').forEach(btn => {
      btn.addEventListener('click', async () => {
        const studentName = btn.dataset.studentName;
        const rate = btn.dataset.rate;
        const studentUid = btn.dataset.studentUid;
        const msg = `GPPMS WARNING: ${studentName}, your group attendance is ${rate}% (below the 50% requirement). Please attend upcoming sessions and submit assigned work.`;
        await smsService.createNotification({
          recipientId: studentUid,
          groupId: this.selectedGroupId,
          message: msg,
          type: 'sms_warning',
          smsStatus: 'Sent',
          retryCount: 0
        });
        showToast(`Attendance warning SMS dispatched to ${studentName}.`, 'warning');
        this.render(container);
      });
    });

    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    container.querySelectorAll('.btn-audit-view').forEach(btn => {
      btn.addEventListener('click', () => {
        const meetingId = btn.dataset.meetingId;
        const meeting = firebaseService.getDoc('meetings', meetingId);
        const records = firebaseService.getCollection('attendance', a => a.meetingId === meetingId);
        const titleEl = container.querySelector('#audit-modal-title');
        const bodyEl = container.querySelector('#audit-modal-body');

        if (titleEl) titleEl.textContent = meeting?.title || 'Meeting Attendance Audit';
        if (bodyEl) {
          bodyEl.innerHTML = records.length === 0
            ? `<p style="color: var(--text-muted);">No attendance records found for this session.</p>`
            : `
              <div class="table-responsive">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${records.map(r => `
                      <tr>
                        <td style="font-weight: 600;">${escapeHtml(r.userName)}</td>
                        <td>${formatTime(r.checkIn)}</td>
                        <td>${r.checkOut ? formatTime(r.checkOut) : '<span class="badge badge-warning">Active</span>'}</td>
                        <td>${calculateDuration(r.checkIn, r.checkOut)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `;
        }
        openModal('modal-lecturer-audit');
      });
    });
  }
}

GPPMS.LecturerModule = LecturerModule;
})(window.GPPMS = window.GPPMS || {});
