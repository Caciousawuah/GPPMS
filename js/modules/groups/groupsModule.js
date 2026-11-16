// Group Management Module (FR-AUTH-04 to 07)

import { firebaseService } from '../../services/firebaseService.js';
import { generateCode, showToast, escapeHtml, openModal, closeModal } from '../../utils/helpers.js';

export class GroupsModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
  }

  render(container) {
    const isLecturer = this.currentUser.role === 'lecturer';
    const isLeader = this.currentUser.role === 'leader';
    const groups = isLecturer 
      ? firebaseService.getCollection('groups')
      : firebaseService.getCollection('groups', g => g.groupId === (this.currentUser.groupId || 'grp-04'));

    const currentGroup = groups[0] || null;
    const members = currentGroup ? firebaseService.getCollection('members', m => m.groupId === currentGroup.groupId) : [];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Group Management</h1>
          <p class="page-subtitle">Collaborate with assigned peers, manage rosters and invitations</p>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <button id="btn-join-group-modal" class="btn btn-outline">Join With Code</button>
          ${(isLeader || isLecturer) ? `<button id="btn-create-group-modal" class="btn btn-primary">+ Create New Group</button>` : ''}
        </div>
      </div>

      ${currentGroup ? `
        <div class="card" style="margin-bottom: 1.5rem;">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(currentGroup.groupName)}</h2>
              <span style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(currentGroup.description || 'Semester Software Engineering Project')}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <span class="badge badge-primary" style="font-size: 0.85rem; padding: 0.4rem 0.85rem;">
                Invite Code: <strong style="font-family: monospace; letter-spacing: 1px;">${escapeHtml(currentGroup.groupCode)}</strong>
              </span>
              <button id="btn-copy-code" class="btn btn-sm btn-outline" title="Copy code">📋 Copy</button>
            </div>
          </div>
          <div class="card-body">
            <h3 style="font-size: 1rem; font-weight: 700; color: var(--primary-navy); margin-bottom: 1rem;">
              Enrolled Group Members (${members.length})
            </h3>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Index Number</th>
                    <th>Email Address</th>
                    <th>Role in Group</th>
                    <th>Enrolled Date</th>
                    ${(isLeader || isLecturer) ? `<th>Actions</th>` : ''}
                  </tr>
                </thead>
                <tbody>
                  ${members.map(m => `
                    <tr>
                      <td style="font-weight: 600;">
                        ${escapeHtml(m.name)} ${m.uid === this.currentUser.uid ? '<span class="badge badge-neutral">You</span>' : ''}
                      </td>
                      <td><code style="font-weight: 700; color: var(--primary-navy);">${escapeHtml(m.indexNumber || '-')}</code></td>
                      <td>${escapeHtml(m.email)}</td>
                      <td>
                        ${m.isLeader 
                          ? '<span class="badge badge-warning">Group Leader</span>' 
                          : '<span class="badge badge-neutral">Student Member</span>'}
                      </td>
                      <td>${new Date(m.joinedAt).toLocaleDateString()}</td>
                      ${(isLeader || isLecturer) ? `
                        <td>
                          ${!m.isLeader ? `<button class="btn btn-sm btn-outline-teal btn-promote-leader" data-uid="${m.uid}">Make Leader</button>` : '<span style="font-size: 0.75rem; color: var(--text-muted);">Assigned Leader</span>'}
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : `
        <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
          <h3 style="font-size: 1.25rem; font-weight: 700; color: var(--primary-navy);">You are not yet enrolled in a group</h3>
          <p style="color: var(--text-muted); margin: 0.5rem 0 1.5rem;">Use an invitation code from your group leader or create a new group.</p>
          <button id="btn-join-empty" class="btn btn-primary">Join Group Now</button>
        </div>
      `}

      <!-- Join Group Modal -->
      <div id="modal-join-group" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">Join a Project Group</h3>
            <button class="modal-close" data-close="modal-join-group">&times;</button>
          </div>
          <form id="form-join-group">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Enter Group Invitation Code</label>
                <input type="text" id="input-group-code" class="form-control" placeholder="e.g. GP4-SE26" required style="font-family: monospace; text-transform: uppercase;">
                <div class="form-hint">Obtain this unique code from your group leader or course lecturer.</div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-join-group">Cancel</button>
              <button type="submit" class="btn btn-primary">Join Group</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Create Group Modal -->
      <div id="modal-create-group" class="modal-overlay">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3 class="modal-title">Create New Project Group</h3>
            <button class="modal-close" data-close="modal-create-group">&times;</button>
          </div>
          <form id="form-create-group">
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Group Name</label>
                <input type="text" id="input-group-name" class="form-control" placeholder="e.g. Group 08 | AI Student Assistant" required>
              </div>
              <div class="form-group">
                <label class="form-label">Project Description</label>
                <textarea id="input-group-desc" class="form-control" placeholder="Brief project summary or theme..."></textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close="modal-create-group">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Group</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.bindEvents(container, currentGroup);
  }

  bindEvents(container, currentGroup) {
    // Copy code button
    container.querySelector('#btn-copy-code')?.addEventListener('click', () => {
      if (currentGroup?.groupCode) {
        navigator.clipboard?.writeText(currentGroup.groupCode);
        showToast(`Copied group code ${currentGroup.groupCode} to clipboard!`, 'success');
      }
    });

    // Modal triggers
    container.querySelector('#btn-join-group-modal')?.addEventListener('click', () => openModal('modal-join-group'));
    container.querySelector('#btn-join-empty')?.addEventListener('click', () => openModal('modal-join-group'));
    container.querySelector('#btn-create-group-modal')?.addEventListener('click', () => openModal('modal-create-group'));

    // Modal closers
    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    // Form: Join Group
    container.querySelector('#form-join-group')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = container.querySelector('#input-group-code').value.trim().toUpperCase();
      const groups = firebaseService.getCollection('groups');
      const matched = groups.find(g => g.groupCode.toUpperCase() === code);

      if (!matched) {
        showToast('Invalid group invitation code. Please verify and try again.', 'error');
        return;
      }

      // Add user to members
      const membershipKey = `${matched.groupId}_${this.currentUser.uid}`;
      firebaseService.setDoc('members', membershipKey, {
        uid: this.currentUser.uid,
        groupId: matched.groupId,
        name: this.currentUser.name,
        email: this.currentUser.email,
        isLeader: false,
        joinedAt: new Date().toISOString()
      });

      firebaseService.updateDoc('users', this.currentUser.uid, {
        groupId: matched.groupId
      });
      this.currentUser.groupId = matched.groupId;

      closeModal('modal-join-group');
      showToast(`Successfully enrolled in ${matched.groupName}!`, 'success');
      this.render(container);
    });

    // Form: Create Group
    container.querySelector('#form-create-group')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#input-group-name').value.trim();
      const desc = container.querySelector('#input-group-desc').value.trim();
      const groupId = 'grp-' + Date.now().toString(36);
      const groupCode = generateCode('GP', 4);

      const newGroup = {
        groupId,
        groupName: name,
        groupCode,
        createdBy: this.currentUser.uid,
        leaderId: this.currentUser.role === 'leader' ? this.currentUser.uid : null,
        lecturerId: this.currentUser.role === 'lecturer' ? this.currentUser.uid : 'user-lecturer',
        description: desc,
        createdAt: new Date().toISOString()
      };

      firebaseService.setDoc('groups', groupId, newGroup);

      // Add creator as leader member if student/leader
      if (this.currentUser.role !== 'lecturer') {
        firebaseService.setDoc('members', `${groupId}_${this.currentUser.uid}`, {
          uid: this.currentUser.uid,
          groupId,
          name: this.currentUser.name,
          email: this.currentUser.email,
          isLeader: true,
          joinedAt: new Date().toISOString()
        });
        this.currentUser.groupId = groupId;
        firebaseService.updateDoc('users', this.currentUser.uid, { groupId });
      }

      closeModal('modal-create-group');
      showToast(`Group "${name}" created with code ${groupCode}!`, 'success');
      this.render(container);
    });
  }
}

