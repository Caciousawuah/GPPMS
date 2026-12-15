// Student & Group Leader Home Dashboard
(function (GPPMS) {
const { firebaseService, reportService, escapeHtml, formatDate, formatTime, openModal, closeModal, renderScoreRingSVG } = GPPMS;

class DashboardModule {
  constructor(currentUser, onNavigate) {
    this.currentUser = currentUser;
    this.onNavigate = onNavigate;
  }

  render(container) {
    const groupId = this.currentUser.groupId || 'grp-43';
    const group = firebaseService.getDoc('groups', groupId);
    const stats = reportService.getGroupParticipationStats(groupId);
    const myStats = stats.memberStats.find(m => m.uid === this.currentUser.uid) || {
      attendanceRate: 0,
      completedTasks: 0,
      totalTasks: 0,
      totalContributions: 0,
      approvedContribs: 0,
      participationScore: 0,
      scoreTier: 'Needs Attention',
      scoreBreakdown: { attPoints: 0, workPoints: 0, peerPoints: 0 }
    };
    const myContribs = firebaseService.getCollection('contributions', c => c.groupId === groupId && c.authorId === this.currentUser.uid);

    const allTasks = firebaseService.getCollection('tasks', t => t.groupId === groupId);
    const myTasks = allTasks.filter(t => t.assignedTo === this.currentUser.uid);
    const displayTasks = myTasks.length > 0 ? myTasks : allTasks;
    const nextMeeting = firebaseService.getCollection('meetings', m => m.groupId === groupId && m.status === 'Open')[0];

    // Build dynamic recent activity feed from real database records
    const activities = [];
    firebaseService.getCollection('attendance', a => a.groupId === groupId && a.userId === this.currentUser.uid).forEach(a => {
      const mtg = firebaseService.getDoc('meetings', a.meetingId);
      activities.push({
        time: a.checkIn,
        text: `Checked in to ${mtg?.title || a.meetingId}`,
        dotClass: 'teal'
      });
      if (a.checkOut) {
        activities.push({
          time: a.checkOut,
          text: `Checked out of ${mtg?.title || a.meetingId}`,
          dotClass: 'navy'
        });
      }
    });
    firebaseService.getCollection('contributions', c => c.groupId === groupId).forEach(c => {
      activities.push({
        time: c.createdAt,
        text: `${c.authorId === this.currentUser.uid ? 'You' : c.authorName} submitted "${c.title}" (${c.status})`,
        dotClass: c.status === 'Approved' ? 'success' : 'amber'
      });
    });
    firebaseService.getCollection('messages', m => m.groupId === groupId && m.isAnnouncement).forEach(m => {
      activities.push({
        time: m.createdAt,
        text: `Announcement: ${m.text.slice(0, 65)}${m.text.length > 65 ? '...' : ''}`,
        dotClass: 'teal'
      });
    });

    const recentActivities = activities
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 6);

    container.innerHTML = `
      <!-- Welcome Banner -->
      <div class="welcome-banner">
        <div>
          <h1 class="welcome-title">Welcome back, ${escapeHtml(this.currentUser.name)}</h1>
          <div class="welcome-group">
            <span>📚 ${escapeHtml(group?.groupName || 'No Group Assigned')}</span>
            ${this.currentUser.indexNumber ? `<span class="hide-xs">&bull;</span> <span>Index: <strong>${escapeHtml(this.currentUser.indexNumber)}</strong></span>` : ''}
            <span class="badge ${this.currentUser.role === 'leader' ? 'badge-warning' : 'badge-primary'}">
              ${this.currentUser.role === 'leader' ? 'Group Leader' : 'Student Member'}
            </span>
          </div>
        </div>
        <div class="welcome-actions" style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button id="btn-open-portfolio" class="btn btn-outline" style="border-color: rgba(255,255,255,0.45); color: #ffffff;">
            📄 My Portfolio
          </button>
          <button id="btn-quick-checkin" class="btn btn-primary welcome-cta">
            🎯 Quick Check-in
          </button>
        </div>
      </div>

      <!-- Individual Participation Fairness Score Card -->
      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-body" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap;">
            <div style="color: var(--primary-navy);">${renderScoreRingSVG(myStats.participationScore, 88)}</div>
            <div>
              <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                <h2 style="font-size: 1.1rem; font-weight: 700; color: var(--primary-navy);">Individual Participation Score</h2>
                <span class="badge ${myStats.participationScore >= 70 ? 'badge-success' : myStats.participationScore >= 50 ? 'badge-warning' : 'badge-danger'}">${escapeHtml(myStats.scoreTier)}</span>
              </div>
              <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.25rem;">
                Weighted accountability index: 40% Attendance + 35% Approved Work & Tasks + 25% Peer Feedback
              </p>
            </div>
          </div>
          <div style="display: flex; gap: 1.25rem; flex-wrap: wrap; font-size: 0.82rem;">
            <div><span style="color: var(--text-muted); display: block;">Attendance</span><strong>${myStats.scoreBreakdown.attPoints} / 40 pts</strong></div>
            <div><span style="color: var(--text-muted); display: block;">Work & Tasks</span><strong>${myStats.scoreBreakdown.workPoints} / 35 pts</strong></div>
            <div><span style="color: var(--text-muted); display: block;">Peer Rating</span><strong>${myStats.scoreBreakdown.peerPoints} / 25 pts</strong></div>
          </div>
        </div>
      </div>

      <!-- 4 Key Performance Metric Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Attendance Rate</span>
            <span class="stat-icon">⏱️</span>
          </div>
          <div class="stat-value teal">${myStats.attendanceRate}%</div>
          <div class="stat-desc">Cohort avg: ${stats.avgAttendance}%</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">My Tasks Completed</span>
            <span class="stat-icon">✅</span>
          </div>
          <div class="stat-value">${myStats.completedTasks} / ${myStats.totalTasks}</div>
          <div class="stat-desc">Project milestone progress</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">My Contributions</span>
            <span class="stat-icon">📁</span>
          </div>
          <div class="stat-value amber">${myStats.totalContributions}</div>
          <div class="stat-desc">Documents, code & artifacts</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Active Meeting</span>
            <span class="stat-icon">🗓️</span>
          </div>
          <div class="stat-value" style="font-size: 1.3rem; padding-top: 0.35rem;">
            ${nextMeeting ? escapeHtml(nextMeeting.startTime) : 'None Open'}
          </div>
          <div class="stat-desc">${nextMeeting ? escapeHtml(nextMeeting.title) : 'No active session right now'}</div>
        </div>
      </div>

      <!-- 2-Column Layout: Assigned Tasks & Recent Activity -->
      <div class="dashboard-grid-2col">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${myTasks.length > 0 ? 'My Assigned Tasks' : 'Group Tasks'}</h2>
            <button id="btn-view-all-tasks" class="btn btn-sm btn-outline">View All</button>
          </div>
          <div class="card-body">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Deadline</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${displayTasks.length === 0 ? `
                    <tr><td colspan="3" style="text-align: center; color: var(--text-muted);">No tasks assigned yet.</td></tr>
                  ` : displayTasks.map(t => {
                    const statusClass = t.status === 'Completed' ? 'badge-success' : t.status === 'Ongoing' ? 'badge-warning' : 'badge-danger';
                    return `
                      <tr>
                        <td style="font-weight: 600; color: var(--primary-navy);">${escapeHtml(t.title)}</td>
                        <td style="white-space: nowrap;">${formatDate(t.deadline)}</td>
                        <td><span class="badge ${statusClass}">${escapeHtml(t.status)}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Recent Activity</h2>
            <span class="badge badge-neutral">Live</span>
          </div>
          <div class="card-body">
            ${recentActivities.length === 0 ? `
              <p style="color: var(--text-muted); font-size: 0.875rem;">No recent activity recorded yet.</p>
            ` : `
              <ul class="activity-list">
                ${recentActivities.map(act => `
                  <li class="activity-item">
                    <div class="activity-dot"></div>
                    <div class="activity-text">${escapeHtml(act.text)}</div>
                    <div class="activity-time">${formatDate(act.time)}</div>
                  </li>
                `).join('')}
              </ul>
            `}
          </div>
        </div>
      </div>

      <!-- Personal Proof-of-Work Portfolio Modal -->
      <div id="modal-student-portfolio" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 720px;">
          <div class="modal-header">
            <h3 class="modal-title">Personal Participation Portfolio</h3>
            <button class="modal-close" data-close="modal-student-portfolio">&times;</button>
          </div>
          <div class="modal-body print-area" style="padding: 1.5rem;">
            <div style="border-bottom: 2px solid var(--primary-navy); padding-bottom: 0.85rem; margin-bottom: 1.25rem;">
              <h2 style="font-size: 1.25rem; color: var(--primary-navy);">GPPMS Verified Participation Record</h2>
              <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">
                <strong>Student:</strong> ${escapeHtml(this.currentUser.name)} ${this.currentUser.indexNumber ? `(${escapeHtml(this.currentUser.indexNumber)})` : ''} &bull;
                <strong>Group:</strong> ${escapeHtml(group?.groupName || groupId)}
              </div>
              <div style="margin-top: 0.5rem; font-size: 0.85rem;">
                <strong>Fairness Score:</strong> ${myStats.participationScore}/100 (${escapeHtml(myStats.scoreTier)}) &bull;
                <strong>Attendance:</strong> ${myStats.attendanceRate}% &bull;
                <strong>Approved Work:</strong> ${myStats.approvedContribs || 0} items
              </div>
            </div>

            <h4 style="color: var(--primary-navy); margin-bottom: 0.5rem;">Submitted Contributions (${myContribs.length})</h4>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr><th>Title</th><th>Date</th><th>Status</th></tr>
                </thead>
                <tbody>
                  ${myContribs.length === 0 ? `
                    <tr><td colspan="3" style="text-align:center;color:var(--text-muted);">No contributions submitted yet.</td></tr>
                  ` : myContribs.map(c => `
                    <tr>
                      <td style="font-weight:600;">${escapeHtml(c.title)}</td>
                      <td>${formatDate(c.createdAt)}</td>
                      <td><span class="badge ${c.status === 'Approved' ? 'badge-success' : c.status === 'Pending' ? 'badge-warning' : 'badge-danger'}">${escapeHtml(c.status)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close="modal-student-portfolio">Close</button>
            <button type="button" id="btn-print-portfolio" class="btn btn-primary">🖨 Print / Save PDF</button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container);
  }

  bindEvents(container) {
    container.querySelector('#btn-quick-checkin')?.addEventListener('click', () => {
      if (this.onNavigate) this.onNavigate('attendance');
    });

    container.querySelector('#btn-view-all-tasks')?.addEventListener('click', () => {
      if (this.onNavigate) this.onNavigate('contributions');
    });

    container.querySelector('#btn-open-portfolio')?.addEventListener('click', () => {
      openModal('modal-student-portfolio');
    });

    container.querySelector('#btn-print-portfolio')?.addEventListener('click', () => {
      window.print();
    });

    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
  }
}

GPPMS.DashboardModule = DashboardModule;
})(window.GPPMS = window.GPPMS || {});
