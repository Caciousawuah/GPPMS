// Individual Contribution Tracking & Task Management Module (FR-CON-01 to 08)
(function (GPPMS) {
const { firebaseService, contributionService, showToast, escapeHtml, openModal, closeModal, formatDate } = GPPMS;

class ContributionsModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
    this.taskViewMode = 'board';
    this.contribStatusFilter = 'All';
    this.contribSearch = '';
  }

  isTaskOverdue(task) {
    if (!task.deadline || task.status === 'Completed') return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(task.deadline) < today;
  }

  renderTaskBoard(tasks, isLeader, isLecturer) {
    const columns = [
      { key: 'Not started', label: 'Not Started', dot: 'var(--status-danger)' },
      { key: 'Ongoing', label: 'In Progress', dot: 'var(--status-warning)' },
      { key: 'Completed', label: 'Completed', dot: 'var(--status-success)' }
    ];

    return `
      <div class="kanban-board">
        ${columns.map(col => {
          const colTasks = tasks.filter(t => t.status === col.key);
          return `
            <div class="kanban-col">
              <div class="kanban-col-header">
                <span style="display:flex;align-items:center;gap:0.45rem;">
                  <span style="width:9px;height:9px;border-radius:50%;background:${col.dot};display:inline-block;"></span>
                  ${col.label}
                </span>
                <span class="badge badge-neutral">${colTasks.length}</span>
              </div>
              ${colTasks.length === 0 ? `
                <div style="padding:1.25rem 0.5rem;text-align:center;color:var(--text-muted);font-size:0.8rem;">No tasks here</div>
              ` : colTasks.map(t => {
                const isMyTask = t.assignedTo === this.currentUser.uid;
                const canEdit = isMyTask || isLeader || isLecturer;
                const prio = (t.priority || 'Medium').toLowerCase();
                const overdue = this.isTaskOverdue(t);
                return `
                  <div class="kanban-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;">
                      <span class="priority-badge priority-${prio}">${escapeHtml(t.priority || 'Medium')}</span>
                      ${overdue ? '<span class="badge badge-danger" style="font-size:0.65rem;">Overdue</span>' : ''}
                    </div>
                    <div class="kanban-card-title">${escapeHtml(t.title)}</div>
                    <div class="kanban-card-meta">
                      <span>👤 ${escapeHtml(t.assignedToName)} ${isMyTask ? '(You)' : ''}</span>
                      <span>📅 ${formatDate(t.deadline)}</span>
                    </div>
                    ${canEdit ? `
                      <div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-top:0.25rem;">
                        ${col.key !== 'Not started' ? `<button type="button" class="btn btn-sm btn-outline btn-kanban-move" data-task-id="${t.taskId}" data-next-status="Not started" style="font-size:0.72rem;padding:2px 8px;">↩ Reset</button>` : ''}
                        ${col.key !== 'Ongoing' ? `<button type="button" class="btn btn-sm btn-outline-teal btn-kanban-move" data-task-id="${t.taskId}" data-next-status="Ongoing" style="font-size:0.72rem;padding:2px 8px;">▶ Start</button>` : ''}
                        ${col.key !== 'Completed' ? `<button type="button" class="btn btn-sm btn-success btn-kanban-move" data-task-id="${t.taskId}" data-next-status="Completed" style="font-size:0.72rem;padding:2px 8px;">✓ Done</button>` : ''}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderTaskTable(tasks, isLeader, isLecturer) {
    return `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Assigned Task</th>
              <th>Priority</th>
              <th>Deadline</th>
              <th>Status</th>
              <th>Progress Action</th>
            </tr>
          </thead>
          <tbody>
            ${tasks.map(t => {
              const isMyTask = t.assignedTo === this.currentUser.uid;
              const statusClass = t.status === 'Completed' ? 'badge-success' : t.status === 'Ongoing' ? 'badge-warning' : 'badge-danger';
              const prio = (t.priority || 'Medium').toLowerCase();
              const overdue = this.isTaskOverdue(t);
              return `
                <tr>
                  <td style="font-weight: 600;">
                    ${escapeHtml(t.assignedToName)} ${isMyTask ? '<span class="badge badge-neutral">You</span>' : ''}
                  </td>
                  <td>${escapeHtml(t.title)}</td>
                  <td><span class="priority-badge priority-${prio}">${escapeHtml(t.priority || 'Medium')}</span></td>
                  <td style="white-space:nowrap;">
                    ${formatDate(t.deadline)}
                    ${overdue ? '<span class="badge badge-danger" style="font-size:0.65rem;margin-left:4px;">Overdue</span>' : ''}
                  </td>
                  <td><span class="badge ${statusClass}">${escapeHtml(t.status)}</span></td>
                  <td>
                    ${(isMyTask || isLeader || isLecturer) ? `
                      <select class="form-select form-select-sm task-status-select" data-task-id="${t.taskId}" style="width: auto; padding: 2px 8px; font-size: 0.8rem;">
                        <option value="Not started" ${t.status === 'Not started' ? 'selected' : ''}>Not started</option>
                        <option value="Ongoing" ${t.status === 'Ongoing' ? 'selected' : ''}>Ongoing</option>
                        <option value="Completed" ${t.status === 'Completed' ? 'selected' : ''}>Completed</option>
                      </select>
                    ` : `<span style="font-size: 0.75rem; color: var(--text-muted);">${escapeHtml(t.status)}</span>`}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  render(container) {
    const isLeader = this.currentUser.role === 'leader';
    const isLecturer = this.currentUser.role === 'lecturer';
    const groupId = this.currentUser.groupId || 'grp-43';

    const allContributions = firebaseService.getCollection('contributions', c => c.groupId === groupId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const q = this.contribSearch.trim().toLowerCase();
    const contributions = allContributions.filter(c => {
      const statusMatch = this.contribStatusFilter === 'All' || c.status === this.contribStatusFilter;
      const searchMatch = !q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.authorName.toLowerCase().includes(q);
      return statusMatch && searchMatch;
    });

    const tasks = firebaseService.getCollection('tasks', t => t.groupId === groupId);
    const members = firebaseService.getCollection('members', m => m.groupId === groupId);
    const meetings = firebaseService.getCollection('meetings', m => m.groupId === groupId);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Contribution Tracker & Tasks</h1>
          <p class="page-subtitle">Document individual output, manage Kanban milestones, and verify deliverables</p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button id="btn-submit-contrib-modal" class="btn btn-primary">
            + Submit Contribution
          </button>
          ${(isLeader || isLecturer) ? `
            <button id="btn-assign-task-modal" class="btn btn-outline">
              + Assign Task
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Assigned Tasks Tracker (Kanban Board / Table Toggle) -->
      <div class="card" style="margin-bottom: 2rem;">
        <div class="card-header" style="flex-wrap: wrap; gap: 0.75rem;">
          <div style="display:flex;align-items:center;gap:0.65rem;">
            <h2 class="card-title">Group Task Tracker</h2>
            <span class="badge badge-primary">${tasks.length} total</span>
          </div>
          <div class="segmented-control" role="group" aria-label="Task view mode">
            <button type="button" class="segmented-btn ${this.taskViewMode === 'board' ? 'active' : ''}" data-task-view="board">Kanban Board</button>
            <button type="button" class="segmented-btn ${this.taskViewMode === 'table' ? 'active' : ''}" data-task-view="table">Table View</button>
          </div>
        </div>
        <div class="card-body">
          ${this.taskViewMode === 'board'
            ? this.renderTaskBoard(tasks, isLeader, isLecturer)
            : this.renderTaskTable(tasks, isLeader, isLecturer)}
        </div>
      </div>

      <!-- Contributions Tracker (Figure 4) -->
      <div class="card">
        <div class="card-header" style="flex-wrap: wrap; gap: 0.75rem;">
          <div>
            <h2 class="card-title">Contributions by Meeting</h2>
            <span style="font-size: 0.8rem; color: var(--text-muted);">Ideas, documentation chapters, and research artifacts</span>
          </div>
          <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
            <input type="search" id="input-contrib-search" class="form-control" style="width: 210px; padding: 0.38rem 0.75rem; font-size: 0.82rem;" placeholder="Search contributions..." value="${escapeHtml(this.contribSearch)}">
            <div class="filter-pills">
              ${['All', 'Pending', 'Approved', 'Rejected'].map(st => `
                <button type="button" class="filter-pill ${this.contribStatusFilter === st ? 'active' : ''}" data-contrib-filter="${st}">${st}</button>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Contribution Title & Details</th>
                  <th>Attached Files</th>
                  <th>Meeting</th>
                  <th>Status</th>
                  ${(isLeader || isLecturer) ? `<th>Review Action</th>` : ''}
                </tr>
              </thead>
              <tbody>
                ${contributions.length === 0 ? `
                  <tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No contributions recorded yet.</td></tr>
                ` : contributions.map(c => {
                  const meeting = meetings.find(m => m.meetingId === c.meetingId);
                  const statusBadge = c.status === 'Approved' ? 'badge-success' : c.status === 'Pending' ? 'badge-warning' : 'badge-danger';

                  return `
                    <tr>
                      <td style="font-weight: 600;">
                        ${escapeHtml(c.authorName)}
                        ${c.authorId === this.currentUser.uid ? '<span class="badge badge-neutral" style="margin-left: 4px;">You</span>' : ''}
                      </td>
                      <td>
                        <strong style="color: var(--primary-navy); display: block;">${escapeHtml(c.title)}</strong>
                        <span style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(c.description)}</span>
                        ${c.reviewNote ? `<div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px; font-style: italic;">Note: ${escapeHtml(c.reviewNote)}</div>` : ''}
                      </td>
                      <td>
                        ${c.fileName ? (
                          c.fileUrl && c.fileUrl.startsWith('data:')
                            ? `<a href="${c.fileUrl}" class="badge badge-primary" style="text-decoration: none;" download="${escapeHtml(c.fileName)}">📄 ${escapeHtml(c.fileName)}</a>`
                            : `<span class="badge badge-primary">📄 ${escapeHtml(c.fileName)}</span>`
                        ) : '<span style="color: var(--text-muted); font-size: 0.75rem;">None</span>'}
                      </td>
                      <td>
                        <span style="font-size: 0.8rem;">${escapeHtml(meeting?.title || 'General / Async')}</span>
                      </td>
                      <td>
                        <span class="badge ${statusBadge}">${escapeHtml(c.status)}</span>
                      </td>
                      ${(isLeader || isLecturer) ? `
                        <td>
                          <div style="display: flex; gap: 0.35rem;">
                            <button class="btn btn-sm btn-success btn-review-action" data-contrib-id="${c.contributionId}" data-status="Approved" title="Approve">
                              ✓ Approve
                            </button>
                            <button class="btn btn-sm btn-danger btn-review-action" data-contrib-id="${c.contributionId}" data-status="Rejected" title="Reject">
                              ✕ Reject
                            </button>
                          </div>
                        </td>
                      ` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Submit Contribution Modal (FR-CON-01, 02) -->
      <div id="modal-submit-contrib" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">Submit Group Contribution</h3>
            <button class="modal-close" data-close="modal-submit-contrib">&times;</button>
          </div>
          <form id="form-submit-contrib">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Contribution Headline</label>
                <input type="text" id="input-contrib-title" class="form-control" placeholder="e.g. Drafted the introduction chapter" required>
              </div>
              <div class="form-group">
                <label class="form-label">Associated Meeting</label>
                <select id="select-contrib-meeting" class="form-select">
                  <option value="">-- Select Meeting Session --</option>
                  ${meetings.map(m => `<option value="${m.meetingId}">${escapeHtml(m.title)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Detailed Description</label>
                <textarea id="input-contrib-desc" class="form-control" rows="3" placeholder="Outline specific findings, code modules, or diagrams produced..." required></textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Attach Artifact / Research File (FR-CON-02)</label>
                <input type="file" id="input-contrib-file" class="form-control">
                <div class="form-hint">Accepted formats: PDF, DOCX, PNG, ZIP, TXT (Subject to Storage rules).</div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-submit-contrib">Cancel</button>
              <button type="submit" class="btn btn-primary">Submit for Review</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Assign Task Modal (FR-CON-03) -->
      <div id="modal-assign-task" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">Assign Project Task</h3>
            <button class="modal-close" data-close="modal-assign-task">&times;</button>
          </div>
          <form id="form-assign-task">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Assign To Member</label>
                <select id="select-task-member" class="form-select" required>
                  ${members.map(m => `<option value="${m.uid}">${escapeHtml(m.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Task Title</label>
                <input type="text" id="input-task-title" class="form-control" placeholder="e.g. Conduct usability testing with 5 participants" required>
              </div>
              <div class="form-group">
                <label class="form-label">Deadline</label>
                <input type="date" id="input-task-deadline" class="form-control" required value="${new Date().toISOString().split('T')[0]}">
              </div>
              <div class="form-group">
                <label class="form-label">Priority</label>
                <select id="select-task-priority" class="form-select">
                  <option value="High">High</option>
                  <option value="Medium" selected>Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-assign-task">Cancel</button>
              <button type="submit" class="btn btn-primary">Assign Task</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.bindEvents(container);
  }

  bindEvents(container) {
    // Modal openers
    container.querySelector('#btn-submit-contrib-modal')?.addEventListener('click', () => openModal('modal-submit-contrib'));
    container.querySelector('#btn-assign-task-modal')?.addEventListener('click', () => openModal('modal-assign-task'));

    // Modal closers
    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    // Task view mode toggle (Kanban Board vs Table)
    container.querySelectorAll('[data-task-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.taskViewMode = btn.dataset.taskView;
        this.render(container);
      });
    });

    // Kanban quick move buttons
    container.querySelectorAll('.btn-kanban-move').forEach(btn => {
      btn.addEventListener('click', async () => {
        const taskId = btn.dataset.taskId;
        const nextStatus = btn.dataset.nextStatus;
        try {
          await contributionService.updateTaskStatus(taskId, nextStatus);
          showToast(`Task moved to ${nextStatus}`, 'success');
          this.render(container);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Contribution status filter pills & search
    container.querySelectorAll('[data-contrib-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.contribStatusFilter = btn.dataset.contribFilter;
        this.render(container);
      });
    });

    const searchInput = container.querySelector('#input-contrib-search');
    searchInput?.addEventListener('input', (e) => {
      this.contribSearch = e.target.value;
      const cursor = e.target.selectionStart;
      this.render(container);
      const nextInput = container.querySelector('#input-contrib-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(cursor, cursor);
      }
    });

    // Task status change dropdown (FR-CON-04)
    container.querySelectorAll('.task-status-select').forEach(sel => {
      sel.addEventListener('change', async () => {
        const taskId = sel.dataset.taskId;
        const newStatus = sel.value;
        try {
          await contributionService.updateTaskStatus(taskId, newStatus);
          showToast(`Task status updated to ${newStatus}`, 'success');
          this.render(container);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Leader review actions (FR-CON-05)
    container.querySelectorAll('.btn-review-action').forEach(btn => {
      btn.addEventListener('click', async () => {
        const contribId = btn.dataset.contribId;
        const status = btn.dataset.status;
        const reviewNote = prompt(`Optional feedback / review comment for this ${status.toLowerCase()} submission:`, '');
        if (reviewNote !== null) {
          try {
            await contributionService.reviewContribution(contribId, this.currentUser, status, reviewNote);
            showToast(`Contribution marked as ${status}!`, 'success');
            this.render(container);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });

    // Form Submit Contribution
    container.querySelector('#form-submit-contrib')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = container.querySelector('#input-contrib-title').value;
      const meetingId = container.querySelector('#select-contrib-meeting').value;
      const desc = container.querySelector('#input-contrib-desc').value;
      const fileInput = container.querySelector('#input-contrib-file');

      let fileObj = null;
      if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        if (file.size > 1.5 * 1024 * 1024) {
          showToast('File exceeds 1.5MB browser storage limit; attaching filename metadata only.', 'warning');
          fileObj = { name: file.name, size: file.size, dataUrl: null };
        } else {
          const dataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target.result);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
          });
          fileObj = {
            name: file.name,
            size: file.size,
            dataUrl
          };
        }
      }

      try {
        await contributionService.submitContribution(
          this.currentUser,
          this.currentUser.groupId || 'grp-43',
          meetingId,
          title,
          desc,
          fileObj
        );
        closeModal('modal-submit-contrib');
        showToast('Contribution submitted for review!', 'success');
        this.render(container);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Form Assign Task
    container.querySelector('#form-assign-task')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const memberUid = container.querySelector('#select-task-member').value;
      const memberObj = firebaseService.getDoc('users', memberUid) || { uid: memberUid, name: 'Student' };
      const title = container.querySelector('#input-task-title').value;
      const deadline = container.querySelector('#input-task-deadline').value;
      const priority = container.querySelector('#select-task-priority')?.value || 'Medium';

      try {
        await contributionService.createTask(this.currentUser.groupId || 'grp-43', memberObj, title, deadline, priority);
        closeModal('modal-assign-task');
        showToast('Task assigned successfully!', 'success');
        this.render(container);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
}

GPPMS.ContributionsModule = ContributionsModule;
})(window.GPPMS = window.GPPMS || {});

