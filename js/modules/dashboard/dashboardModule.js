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
      <!-- NexusCRM-Style Dashboard Header -->
      <div class="page-header" style="margin-bottom: 1.5rem;">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">Overview of your project participation &bull; ${escapeHtml(group?.groupName || 'No Group Assigned')}</p>
        </div>
        <div style="display: flex; gap: 0.65rem; flex-wrap: wrap;">
          <button id="btn-open-portfolio" class="btn btn-outline">
            📄 My Portfolio
          </button>
          <button id="btn-quick-checkin" class="btn btn-primary">
            Quick Check-in
          </button>
        </div>
      </div>

      <!-- 3 Top KPI Cards (Matches NexusCRM Total Revenue / Active Users / New Leads) -->
      <div class="nexus-kpi-grid" style="margin-bottom: 1.5rem;">
        <div class="nexus-kpi-card">
          <div class="nexus-kpi-label">Fairness Score</div>
          <div class="nexus-kpi-value">${myStats.participationScore}/100</div>
          <div class="nexus-kpi-delta">↑ ${escapeHtml(myStats.scoreTier)} &bull; ${myStats.scoreBreakdown.attPoints}/40 att</div>
        </div>

        <div class="nexus-kpi-card">
          <div class="nexus-kpi-label">Attendance Rate</div>
          <div class="nexus-kpi-value">${myStats.attendanceRate}%</div>
          <div class="nexus-kpi-delta">↑ Cohort avg: ${stats.avgAttendance}%</div>
        </div>

        <div class="nexus-kpi-card">
          <div class="nexus-kpi-label">Tasks & Contributions</div>
          <div class="nexus-kpi-value">${myStats.completedTasks} / ${myStats.totalTasks}</div>
          <div class="nexus-kpi-delta">↑ ${myStats.approvedContribs || 0} approved artifacts</div>
        </div>
      </div>

      <!-- 2-Column Bento Split: Violet Trajectory Chart + Tasks Progress -->
      <div class="nexus-bento-split" style="margin-bottom: 1.5rem;">
        <div class="card" style="margin-bottom: 0;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Participation Trajectory</h2>
              <span style="font-size: 0.78rem; color: var(--text-muted);">Cohort turnout & engagement curve across sessions</span>
            </div>
            <span class="badge badge-primary">${stats.totalMeetings} Sessions</span>
          </div>
          <div class="card-body">
            <svg viewBox="0 0 420 150" style="width:100%;height:150px;overflow:visible;">
              <defs>
                <linearGradient id="nexusDashGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.48"/>
                  <stop offset="100%" stop-color="#6366f1" stop-opacity="0.02"/>
                </linearGradient>
              </defs>
              <line x1="0" y1="130" x2="420" y2="130" stroke="var(--border-color)" stroke-width="1"/>
              <line x1="0" y1="70" x2="420" y2="70" stroke="var(--border-color)" stroke-dasharray="4 4" stroke-width="1"/>
              <path d="M0,115 C70,110 130,86 200,66 C270,46 340,42 420,16 L420,130 L0,130 Z" fill="url(#nexusDashGrad)"/>
              <path d="M0,115 C70,110 130,86 200,66 C270,46 340,42 420,16" fill="none" stroke="#8b5cf6" stroke-width="3" stroke-linecap="round"/>
              <circle cx="420" cy="16" r="4.5" fill="#ffffff" stroke="#8b5cf6" stroke-width="2.5"/>
            </svg>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.75rem;font-size:0.78rem;color:var(--text-muted);">
              <span>Active Meeting: <strong style="color:var(--text-main);">${nextMeeting ? escapeHtml(nextMeeting.title) : 'None Open'}</strong></span>
              <button type="button" class="btn btn-sm btn-outline btn-bento-nav" data-bento-route="meetings">Open Meetings →</button>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom: 0;">
          <div class="card-header">
            <h2 class="card-title">Tasks</h2>
            <button type="button" class="btn btn-sm btn-outline btn-bento-nav" data-bento-route="contributions">Kanban →</button>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:0.75rem;">
            ${displayTasks.length === 0 ? `
              <p style="color: var(--text-muted); font-size: 0.85rem;">No tasks assigned yet.</p>
            ` : displayTasks.slice(0, 4).map(t => {
              const dotColor = t.status === 'Completed' ? '#22c55e' : t.status === 'Ongoing' ? '#8b5cf6' : '#64748b';
              const pct = t.status === 'Completed' ? 100 : t.status === 'Ongoing' ? 60 : 20;
              return `
                <div class="nexus-task-row">
                  <span class="nexus-task-dot" style="background:${dotColor};"></span>
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:0.8rem;font-weight:600;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(t.title)}</div>
                    <div style="height:5px;border-radius:4px;background:var(--border-color);margin-top:5px;">
                      <div style="width:${pct}%;height:100%;border-radius:4px;background:${dotColor};"></div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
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

    container.querySelectorAll('.btn-bento-nav').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.onNavigate && btn.dataset.bentoRoute) {
          this.onNavigate(btn.dataset.bentoRoute);
        }
      });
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
