// Project Milestones & Accountability Audit Log Module
(function (GPPMS) {
const { firebaseService, showToast, escapeHtml, openModal, closeModal, formatDate, formatDateTime } = GPPMS;

class TimelineModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
    this.auditFilter = 'all';
  }

  buildAuditEvents(groupId) {
    const events = [];

    firebaseService.getCollection('attendance', a => a.groupId === groupId).forEach(a => {
      const mtg = firebaseService.getDoc('meetings', a.meetingId);
      events.push({
        type: 'attendance',
        time: a.checkIn,
        title: `${a.userName} checked in to ${mtg?.title || a.meetingId}`,
        meta: a.selfieUrl ? 'Verified with selfie + code' : 'Verified with meeting code',
        badge: 'Check-In',
        badgeClass: 'badge-primary'
      });
      if (a.checkOut) {
        events.push({
          type: 'attendance',
          time: a.checkOut,
          title: `${a.userName} checked out of ${mtg?.title || a.meetingId}`,
          meta: 'Session attendance finalized',
          badge: 'Check-Out',
          badgeClass: 'badge-neutral'
        });
      }
    });

    firebaseService.getCollection('contributions', c => c.groupId === groupId).forEach(c => {
      events.push({
        type: 'contribution',
        time: c.createdAt,
        title: `${c.authorName} submitted "${c.title}"`,
        meta: c.fileName ? `Artifact: ${c.fileName}` : 'Text contribution',
        badge: c.status,
        badgeClass: c.status === 'Approved' ? 'badge-success' : c.status === 'Pending' ? 'badge-warning' : 'badge-danger'
      });
      if (c.reviewedAt && c.reviewedBy) {
        events.push({
          type: 'contribution',
          time: c.reviewedAt,
          title: `${c.reviewedBy} marked "${c.title}" as ${c.status}`,
          meta: c.reviewNote ? `Note: ${c.reviewNote}` : 'Contribution reviewed',
          badge: 'Reviewed',
          badgeClass: c.status === 'Approved' ? 'badge-success' : 'badge-danger'
        });
      }
    });

    firebaseService.getCollection('tasks', t => t.groupId === groupId).forEach(t => {
      events.push({
        type: 'task',
        time: t.updatedAt || t.createdAt,
        title: `Task "${t.title}" (${t.status})`,
        meta: `Assigned to ${t.assignedToName} • Due ${formatDate(t.deadline)}`,
        badge: t.priority || 'Medium',
        badgeClass: t.status === 'Completed' ? 'badge-success' : t.status === 'Ongoing' ? 'badge-warning' : 'badge-neutral'
      });
    });

    firebaseService.getCollection('messages', m => m.groupId === groupId && m.isAnnouncement).forEach(m => {
      events.push({
        type: 'announcement',
        time: m.createdAt,
        title: `Announcement by ${m.senderName}`,
        meta: m.text,
        badge: 'Announcement',
        badgeClass: 'badge-primary'
      });
    });

    return events.sort((a, b) => new Date(b.time) - new Date(a.time));
  }

  render(container) {
    const isLeader = this.currentUser.role === 'leader';
    const isLecturer = this.currentUser.role === 'lecturer';
    const groupId = this.currentUser.groupId || 'grp-43';

    const milestones = firebaseService.getCollection('milestones', m => m.groupId === groupId)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    const overallProgress = milestones.length > 0
      ? Math.round(milestones.reduce((sum, m) => sum + Number(m.progress || 0), 0) / milestones.length)
      : 0;

    const allEvents = this.buildAuditEvents(groupId);
    const filteredEvents = this.auditFilter === 'all'
      ? allEvents
      : allEvents.filter(ev => ev.type === this.auditFilter);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Project Timeline & Audit Log</h1>
          <p class="page-subtitle">Track semester phase milestones and inspect the verifiable participation audit trail</p>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;">
          ${(isLeader || isLecturer) ? `
            <button id="btn-add-milestone" class="btn btn-primary">+ Add Milestone</button>
          ` : ''}
        </div>
      </div>

      <!-- Overall Milestone Progress Card -->
      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Project Phase Milestones</h2>
            <span style="font-size: 0.8rem; color: var(--text-muted);">Overall completion across ${milestones.length} tracked phases</span>
          </div>
          <span class="badge ${overallProgress >= 75 ? 'badge-success' : overallProgress >= 40 ? 'badge-warning' : 'badge-primary'}" style="font-size: 0.85rem;">
            ${overallProgress}% Complete
          </span>
        </div>
        <div class="card-body">
          <div class="progress-container" style="height: 10px; margin-bottom: 1.25rem;">
            <div class="progress-bar progress-success" style="width: ${overallProgress}%;"></div>
          </div>

          ${milestones.length === 0 ? `
            <p style="color: var(--text-muted); font-size: 0.875rem;">No project milestones defined yet.</p>
          ` : `
            <div class="milestones-grid">
              ${milestones.map(ms => {
                const statusBadge = ms.status === 'Completed' ? 'badge-success' : ms.status === 'In Progress' ? 'badge-warning' : 'badge-neutral';
                const barClass = ms.progress >= 80 ? 'progress-success' : ms.progress >= 40 ? 'progress-warning' : 'progress-danger';
                return `
                  <div class="milestone-card">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
                      <div class="milestone-title">${escapeHtml(ms.title)}</div>
                      <span class="badge ${statusBadge}">${escapeHtml(ms.status)}</span>
                    </div>
                    <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.45;">${escapeHtml(ms.description || '')}</p>
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:4px;">
                        <span style="color:var(--text-muted);">Due ${formatDate(ms.dueDate)}</span>
                        <strong>${ms.progress}%</strong>
                      </div>
                      <div class="progress-container">
                        <div class="progress-bar ${barClass}" style="width: ${ms.progress}%;"></div>
                      </div>
                    </div>
                    ${(isLeader || isLecturer) && ms.status !== 'Completed' ? `
                      <div style="display:flex;gap:0.4rem;margin-top:0.25rem;">
                        <button type="button" class="btn btn-sm btn-outline btn-ms-progress" data-ms-id="${ms.milestoneId}" data-progress="50">50%</button>
                        <button type="button" class="btn btn-sm btn-outline btn-ms-progress" data-ms-id="${ms.milestoneId}" data-progress="75">75%</button>
                        <button type="button" class="btn btn-sm btn-success btn-ms-progress" data-ms-id="${ms.milestoneId}" data-progress="100">✓ Complete</button>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>

      <!-- Verifiable Accountability Audit Log -->
      <div class="card">
        <div class="card-header" style="flex-wrap: wrap; gap: 0.75rem;">
          <div>
            <h2 class="card-title">Verifiable Accountability Audit Log</h2>
            <span style="font-size: 0.8rem; color: var(--text-muted);">Chronological record of attendance, deliverables, tasks & announcements</span>
          </div>
          <div class="filter-pills">
            ${[
              { key: 'all', label: `All (${allEvents.length})` },
              { key: 'attendance', label: 'Attendance' },
              { key: 'contribution', label: 'Contributions' },
              { key: 'task', label: 'Tasks' },
              { key: 'announcement', label: 'Announcements' }
            ].map(f => `
              <button type="button" class="filter-pill ${this.auditFilter === f.key ? 'active' : ''}" data-audit-filter="${f.key}">${f.label}</button>
            `).join('')}
          </div>
        </div>
        <div class="card-body">
          ${filteredEvents.length === 0 ? `
            <p style="color: var(--text-muted); font-size: 0.875rem; text-align: center; padding: 1.5rem 0;">No audit events match this filter.</p>
          ` : `
            <div class="timeline-feed">
              ${filteredEvents.slice(0, 30).map(ev => `
                <div class="timeline-entry">
                  <span class="timeline-dot ${ev.type}"></span>
                  <div style="min-width: 0; flex: 1;">
                    <div style="font-size: 0.875rem; font-weight: 600; color: var(--text-main);">${escapeHtml(ev.title)}</div>
                    <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">${escapeHtml(ev.meta)}</div>
                  </div>
                  <div style="text-align: right; flex-shrink: 0;">
                    <span class="badge ${ev.badgeClass}" style="font-size: 0.68rem;">${escapeHtml(ev.badge)}</span>
                    <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 4px;">${formatDateTime(ev.time)}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <!-- Add Milestone Modal -->
      <div id="modal-add-milestone" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">Create Project Milestone</h3>
            <button class="modal-close" data-close="modal-add-milestone">&times;</button>
          </div>
          <form id="form-add-milestone">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Phase / Milestone Title</label>
                <input type="text" id="input-ms-title" class="form-control" placeholder="e.g. Phase 5: Deployment & Documentation" required>
              </div>
              <div class="form-group">
                <label class="form-label">Description</label>
                <textarea id="input-ms-desc" class="form-control" rows="3" placeholder="Key deliverables expected for this phase..." required></textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Target Due Date</label>
                <input type="date" id="input-ms-date" class="form-control" required value="${new Date().toISOString().split('T')[0]}">
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-add-milestone">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Milestone</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.bindEvents(container, groupId);
  }

  bindEvents(container, groupId) {
    container.querySelector('#btn-add-milestone')?.addEventListener('click', () => openModal('modal-add-milestone'));
    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    container.querySelectorAll('[data-audit-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.auditFilter = btn.dataset.auditFilter;
        this.render(container);
      });
    });

    container.querySelectorAll('.btn-ms-progress').forEach(btn => {
      btn.addEventListener('click', () => {
        const msId = btn.dataset.msId;
        const progress = Number(btn.dataset.progress);
        const status = progress >= 100 ? 'Completed' : 'In Progress';
        firebaseService.updateDoc('milestones', msId, { progress, status });
        showToast(`Milestone updated to ${progress}%`, 'success');
        this.render(container);
      });
    });

    container.querySelector('#form-add-milestone')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#input-ms-title').value.trim();
      const description = container.querySelector('#input-ms-desc').value.trim();
      const dueDate = container.querySelector('#input-ms-date').value;
      const milestoneId = 'ms-' + Date.now().toString(36);

      firebaseService.setDoc('milestones', milestoneId, {
        milestoneId,
        groupId,
        title,
        description,
        dueDate,
        progress: 0,
        status: 'Upcoming',
        createdAt: new Date().toISOString()
      });

      closeModal('modal-add-milestone');
      showToast('Project milestone added!', 'success');
      this.render(container);
    });
  }
}

GPPMS.TimelineModule = TimelineModule;
})(window.GPPMS = window.GPPMS || {});
