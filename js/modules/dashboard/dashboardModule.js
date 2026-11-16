// Student & Group Leader Home Dashboard (Figure 1 in Proposal)

import { firebaseService } from '../../services/firebaseService.js';
import { reportService } from '../../services/reportService.js';
import { escapeHtml, formatDate } from '../../utils/helpers.js';

export class DashboardModule {
  constructor(currentUser, onNavigate) {
    this.currentUser = currentUser;
    this.onNavigate = onNavigate;
  }

  render(container) {
    const groupId = this.currentUser.groupId || 'grp-43';
    const group = firebaseService.getDoc('groups', groupId);
    const stats = reportService.getGroupParticipationStats(groupId);
    const myStats = stats.memberStats.find(m => m.uid === this.currentUser.uid) || {
      attendanceRate: 95,
      completedTasks: 5,
      totalTasks: 5,
      totalContributions: 5
    };

    const myTasks = firebaseService.getCollection('tasks', t => t.groupId === groupId);
    const nextMeeting = firebaseService.getCollection('meetings', m => m.groupId === groupId && m.status === 'Open')[0];

    container.innerHTML = `
      <!-- Welcome Banner (Figure 1 Top) -->
      <div class="welcome-banner">
        <div>
          <h1 class="welcome-title">Welcome back, ${escapeHtml(this.currentUser.name)}</h1>
          <div class="welcome-group">
            <span>📚 ${escapeHtml(group?.groupName || 'Group 43 | Systems Analysis & Design (GPPMS)')}</span>
            ${this.currentUser.indexNumber ? `<span>&bull;</span> <span>Index: <strong>${escapeHtml(this.currentUser.indexNumber)}</strong></span>` : ''}
            <span>&bull;</span>
            <span class="badge ${this.currentUser.role === 'leader' ? 'badge-warning' : 'badge-primary'}">
              ${this.currentUser.role === 'leader' ? 'Group Leader' : 'Student Member'}
            </span>
          </div>
        </div>
        <div style="display: flex; gap: 0.75rem;">
          <button id="btn-quick-checkin" class="btn btn-primary" style="background-color: var(--secondary-teal); border: 2px solid #ffffff;">
            🎯 Quick Check-in
          </button>
        </div>
      </div>

      <!-- 4 Key Performance Metric Cards (Figure 1 Middle) -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Attendance Rate</span>
            <span>⏱️</span>
          </div>
          <div class="stat-value teal">${myStats.attendanceRate}%</div>
          <div class="stat-desc">Target cohort average: 85%</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Tasks Completed</span>
            <span>✅</span>
          </div>
          <div class="stat-value">${myStats.completedTasks} / ${myStats.totalTasks || 6}</div>
          <div class="stat-desc">Project milestone progress</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Contributions</span>
            <span>📁</span>
          </div>
          <div class="stat-value amber">${myStats.totalContributions || 11}</div>
          <div class="stat-desc">Documents, code & artifacts</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Next Meeting</span>
            <span>🗓️</span>
          </div>
          <div class="stat-value" style="font-size: 1.4rem; padding-top: 0.35rem;">
            ${nextMeeting ? nextMeeting.startTime : 'Fri, 10:00 AM'}
          </div>
          <div class="stat-desc">${nextMeeting ? escapeHtml(nextMeeting.title) : 'Sync & review meeting'}</div>
        </div>
      </div>

      <!-- 2-Column Layout: Assigned Tasks & Recent Activity (Figure 1 Bottom) -->
      <div class="dashboard-grid-2col">
        
        <!-- Left: My Assigned Tasks -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">My Assigned Tasks</h2>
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
                  ${myTasks.map(t => {
                    const statusClass = t.status === 'Completed' ? 'badge-success' : t.status === 'Ongoing' ? 'badge-warning' : 'badge-danger';
                    return `
                      <tr>
                        <td style="font-weight: 600; color: var(--primary-navy);">${escapeHtml(t.title)}</td>
                        <td>${formatDate(t.deadline)}</td>
                        <td><span class="badge ${statusClass}">${escapeHtml(t.status)}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Right: Recent Activity Feed (Figure 1 Right) -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Recent Activity</h2>
          </div>
          <div class="card-body">
            <ul class="activity-list">
              <li class="activity-item">
                <div class="activity-dot"></div>
                <div class="activity-text">Checked in to meeting 5</div>
                <div class="activity-time">12 Nov</div>
              </li>
              <li class="activity-item">
                <div class="activity-dot"></div>
                <div class="activity-text">Uploaded research notes (refs.pdf)</div>
                <div class="activity-time">12 Nov</div>
              </li>
              <li class="activity-item">
                <div class="activity-dot"></div>
                <div class="activity-text">Task "System design" approved by leader</div>
                <div class="activity-time">13 Nov</div>
              </li>
              <li class="activity-item">
                <div class="activity-dot"></div>
                <div class="activity-text">New announcement posted in Group Chat</div>
                <div class="activity-time">14 Nov</div>
              </li>
              <li class="activity-item">
                <div class="activity-dot"></div>
                <div class="activity-text">Checked out of meeting 4 (Duration: 1h 25m)</div>
                <div class="activity-time">08 Nov</div>
              </li>
            </ul>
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
  }
}

