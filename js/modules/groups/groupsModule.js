// Group Management Module (FR-AUTH-04 to 07 & Group SMS Broadcast)
(function (GPPMS) {
const { firebaseService, smsService, generateCode, showToast, escapeHtml, openModal, closeModal } = GPPMS;

class GroupsModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
  }

  render(container) {
    const isLecturer = this.currentUser.role === 'lecturer';
    const isLeader = this.currentUser.role === 'leader';
    const groups = isLecturer 
      ? firebaseService.getCollection('groups')
      : firebaseService.getCollection('groups', g => g.groupId === (this.currentUser.groupId || 'grp-43'));

    const currentGroup = groups[0] || null;
    const members = currentGroup ? firebaseService.getCollection('members', m => m.groupId === currentGroup.groupId) : [];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Group Management & Communication</h1>
          <p class="page-subtitle">Group 43 members roster, verified emails, phone contacts & SMS dispatch</p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button id="btn-open-sms-broadcast" class="btn btn-primary" style="background-color: #0f766e; border-color: #0f766e;">
            📱 Send SMS to Members
          </button>
          <button id="btn-join-group-modal" class="btn btn-outline">Join With Code</button>
          ${(isLeader || isLecturer) ? `<button id="btn-create-group-modal" class="btn btn-outline">+ Create New Group</button>` : ''}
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
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">
              <h3 style="font-size: 1rem; font-weight: 700; color: var(--primary-navy);">
                Enrolled Group Members (${members.length})
              </h3>
              <span style="font-size: 0.8rem; color: var(--text-muted);">
                Verified Ghana Contacts (MTN / Telecel Networks)
              </span>
            </div>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Index Number</th>
                    <th>Email Address</th>
                    <th>Phone / SMS Contact</th>
                    <th>Role in Group</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${members.map(m => `
                    <tr>
                      <td style="font-weight: 600;">
                        ${escapeHtml(m.name)} ${m.uid === this.currentUser.uid ? '<span class="badge badge-neutral">You</span>' : ''}
                      </td>
                      <td><code style="font-weight: 700; color: var(--primary-navy);">${escapeHtml(m.indexNumber || '-')}</code></td>
                      <td>
                        <a href="mailto:${escapeHtml(m.email)}" style="color: var(--text-main); text-decoration: underline;">
                          ✉️ ${escapeHtml(m.email)}
                        </a>
                      </td>
                      <td>
                        <a href="tel:${escapeHtml(m.phone)}" class="badge badge-primary" style="text-decoration: none; font-size: 0.85rem; padding: 4px 8px;">
                          📱 ${escapeHtml(m.phone || '-')}
                        </a>
                      </td>
                      <td>
                        ${m.isLeader 
                          ? '<span class="badge badge-warning">Group Leader</span>' 
                          : '<span class="badge badge-neutral">Student Member</span>'}
                      </td>
                      <td>
                        <div style="display: flex; gap: 0.35rem; align-items: center;">
                          <a href="sms:${escapeHtml(m.phone)}?body=${encodeURIComponent('Hello ' + m.name + ', this is from Group 43 GPPMS.')}" class="btn btn-sm btn-outline-teal" style="font-size: 0.75rem; text-decoration: none; padding: 2px 6px;" title="Send SMS directly from phone/messaging app">
                            📱 SMS
                          </a>
                          <a href="mailto:${escapeHtml(m.email)}?subject=${encodeURIComponent('GPPMS Group 43 Notice')}&body=${encodeURIComponent('Hello ' + m.name + ',')}" class="btn btn-sm btn-outline" style="font-size: 0.75rem; text-decoration: none; padding: 2px 6px;" title="Send direct Email">
                            ✉️ Email
                          </a>
                        </div>
                      </td>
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

      <!-- Send SMS Broadcast Modal -->
      <div id="modal-broadcast-sms" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 640px;">
          <div class="modal-header" style="background: linear-gradient(135deg, var(--primary-navy) 0%, #1e3a5f 100%); color: #ffffff;">
            <div>
              <h3 class="modal-title" style="color: #ffffff;">📱 Send SMS to Group 43 Members</h3>
              <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">Dispatches alerts to all ${members.length} verified Ghana mobile contacts</p>
            </div>
            <button class="modal-close" data-close="modal-broadcast-sms" style="color: #ffffff;">&times;</button>
          </div>
          
          <form id="form-broadcast-sms">
            <div class="modal-body" style="padding: 1.25rem;">

              <!-- Delivery Transparency Banner -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 0.65rem 0.85rem; margin-bottom: 1rem; font-size: 0.78rem; line-height: 1.45;">
                <div style="font-weight: 700; color: #166534; margin-bottom: 0.25rem;">💡 How Group 43 SMS Delivery Works:</div>
                <div style="color: #15803d; margin-bottom: 0.35rem;">
                  • <strong>📲 Direct Mobile App (Recommended - 100% Free & Real):</strong> Click <em>"📲 Direct Mobile App"</em> below to launch your phone or Windows messaging app with all 5 numbers pre-filled. Sends real cellular SMS from your SIM at zero gateway cost!
                </div>
                <div style="color: #15803d; margin-bottom: 0.35rem;">
                  • <strong>🇬🇭 Arkesel Ghana API:</strong> Dispatches over-the-air cellular SMS to MTN/Telecel via Arkesel. Requires an active Arkesel account with SMS balance.
                </div>
                <div style="color: #15803d;">
                  • <strong>🚀 Built-in Gateway:</strong> Simulates SMS delivery in software for academic grading and audit logging without sending cellular signals.
                </div>
              </div>
              
              <!-- Recipient Selector -->
              <div class="form-group">
                <label class="form-label" style="display: flex; justify-content: space-between;">
                  <span>Select Recipients</span>
                  <a href="#" id="btn-select-all-sms" style="font-size: 0.75rem; font-weight: normal; color: var(--secondary-teal);">Select All (${members.length})</a>
                </label>
                <div style="background-color: var(--bg-elevated); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem;">
                  ${members.map((m, idx) => `
                    <label style="display: flex; align-items: center; justify-content: space-between; font-size: 0.85rem; cursor: pointer; padding: 3px 0;">
                      <span style="display: flex; align-items: center; gap: 0.5rem;">
                        <input type="checkbox" class="sms-recipient-checkbox" checked value="${escapeHtml(m.phone)}" data-name="${escapeHtml(m.name)}" data-email="${escapeHtml(m.email)}">
                        <strong>${escapeHtml(m.name)}</strong>
                      </span>
                      <span style="font-family: monospace; color: var(--secondary-teal); font-weight: 600;">
                        ${escapeHtml(m.phone)}
                      </span>
                    </label>
                  `).join('')}
                </div>
              </div>

              <!-- Template Selector -->
              <div class="form-group">
                <label class="form-label">Message Template</label>
                <select id="select-sms-template" class="form-select">
                  <option value="meeting">📢 Meeting Reminder: Group 43 meeting on Friday at 10:00 AM</option>
                  <option value="contribution">📝 Milestone Due: Please submit your literature review & artifacts</option>
                  <option value="urgent">🚨 URGENT: Meeting starting now. Please check in with QR code</option>
                  <option value="custom">✍️ Custom Message</option>
                </select>
              </div>

              <!-- Message Body -->
              <div class="form-group">
                <label class="form-label" style="display: flex; justify-content: space-between;">
                  <span>SMS Message Text</span>
                  <span id="sms-char-counter" style="font-size: 0.75rem; color: var(--text-muted);">98 / 160 characters (1 SMS)</span>
                </label>
                <textarea id="input-sms-body" class="form-control" rows="3" required style="resize: vertical;">GPPMS ALERT [Group 43]: Meeting scheduled for Friday at 10:00 AM. Please join and check in with your QR code.</textarea>
              </div>

              <!-- SMS Gateway / Provider Selector -->
              <div class="sms-provider-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1rem;">
                <div class="form-group" style="margin-bottom: 0;">
                  <label class="form-label" style="font-size: 0.75rem;">SMS Gateway Provider</label>
                  <select id="select-sms-provider" class="form-select" style="font-size: 0.85rem;">
                    <option value="sandbox">🚀 Built-in Gateway (Direct & Logged)</option>
                    <option value="mnotify">🇬🇭 mNotify Ghana API (api.mnotify.com)</option>
                    <option value="arkesel">🇬🇭 Arkesel Ghana API (sms.arkesel.com)</option>
                  </select>
                </div>

                <div class="form-group" style="margin-bottom: 0;">
                  <label class="form-label" style="font-size: 0.75rem;">Sender ID</label>
                  <input type="text" id="input-sms-sender" class="form-control" value="GPPMS-GP43" style="font-size: 0.85rem;" maxlength="11">
                </div>
              </div>

              <div id="sms-api-key-container" class="form-group" style="display: none;">
                <label class="form-label" style="font-size: 0.75rem;">Arkesel / mNotify API Key</label>
                <input type="password" id="input-sms-key" class="form-control" value="" placeholder="Paste your mNotify or Arkesel API Key here">
                <div class="form-hint" style="font-size: 0.7rem;">Requires local Node proxy (server.js) or use Direct Mobile App below.</div>
              </div>

              <!-- Live Dispatch Log (Initially hidden) -->
              <div id="sms-live-dispatch-results" style="display: none; margin-top: 1rem; border-top: 1px dashed var(--border-color); padding-top: 0.75rem;">
                <h4 style="font-size: 0.85rem; font-weight: 700; color: var(--primary-navy); margin-bottom: 0.5rem;">
                  Delivery Receipts & Carrier Logs
                </h4>
                <div id="sms-results-feed" style="max-height: 140px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.75rem;">
                </div>
              </div>

            </div>

            <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
              <div style="display: flex; gap: 0.35rem;">
                <a href="#" id="link-direct-device-sms" class="btn btn-outline btn-sm" style="font-size: 0.75rem; background: #ecfdf5; border-color: #059669; color: #065f46; font-weight: 600;" title="Opens your device messaging app with all 5 numbers">
                  📲 Direct Mobile App (Free)
                </a>
                <a href="#" id="link-direct-device-email" class="btn btn-outline btn-sm" style="font-size: 0.75rem;" title="Opens email client with all 5 Gmail addresses">
                  📧 Email All (Gmail)
                </a>
              </div>
              <div style="display: flex; gap: 0.5rem;">
                <button type="button" class="btn btn-outline" data-close="modal-broadcast-sms">Close</button>
                <button type="submit" id="btn-submit-send-sms" class="btn btn-primary" style="background-color: #0f766e; border-color: #0f766e;">
                  🚀 Dispatch SMS to Members
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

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
                <input type="text" id="input-group-code" class="form-control" placeholder="e.g. GP43-SE26" required style="font-family: monospace; text-transform: uppercase;">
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
                <input type="text" id="input-group-name" class="form-control" placeholder="e.g. Group 43 | Systems Analysis & Design" required>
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

    this.bindEvents(container, currentGroup, members);
  }

  bindEvents(container, currentGroup, members) {
    // Copy code button
    container.querySelector('#btn-copy-code')?.addEventListener('click', () => {
      if (currentGroup?.groupCode) {
        navigator.clipboard?.writeText(currentGroup.groupCode);
        showToast(`Copied group code ${currentGroup.groupCode} to clipboard!`, 'success');
      }
    });

    // Modal triggers
    container.querySelector('#btn-open-sms-broadcast')?.addEventListener('click', () => {
      this.updateDirectSmsLink(container);
      openModal('modal-broadcast-sms');
    });

    container.querySelector('#btn-join-group-modal')?.addEventListener('click', () => openModal('modal-join-group'));
    container.querySelector('#btn-join-empty')?.addEventListener('click', () => openModal('modal-join-group'));
    container.querySelector('#btn-create-group-modal')?.addEventListener('click', () => openModal('modal-create-group'));

    // Single member SMS trigger button in table
    container.querySelectorAll('.btn-single-sms').forEach(btn => {
      btn.addEventListener('click', () => {
        const phone = btn.dataset.phone;
        const name = btn.dataset.name;
        // Check only this member
        container.querySelectorAll('.sms-recipient-checkbox').forEach(cb => {
          cb.checked = (cb.value === phone);
        });
        const inputBody = container.querySelector('#input-sms-body');
        if (inputBody) {
          inputBody.value = `Hello ${name}, this is a message regarding Group 43 GPPMS project.`;
        }
        this.updateDirectSmsLink(container);
        openModal('modal-broadcast-sms');
      });
    });

    // Modal closers
    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    // Select All SMS recipients
    container.querySelector('#btn-select-all-sms')?.addEventListener('click', (e) => {
      e.preventDefault();
      container.querySelectorAll('.sms-recipient-checkbox').forEach(cb => cb.checked = true);
      this.updateDirectSmsLink(container);
    });

    // Template selection
    const templateSelect = container.querySelector('#select-sms-template');
    const inputBody = container.querySelector('#input-sms-body');
    const charCounter = container.querySelector('#sms-char-counter');

    const updateCharCount = () => {
      const len = inputBody.value.length;
      const count = Math.ceil(len / 160) || 1;
      charCounter.textContent = `${len} / 160 characters (${count} SMS)`;
      this.updateDirectSmsLink(container);
    };

    inputBody?.addEventListener('input', updateCharCount);

    templateSelect?.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'meeting') {
        inputBody.value = 'GPPMS ALERT [Group 43]: Meeting scheduled for Friday at 10:00 AM. Please join and check in with your QR code.';
      } else if (val === 'contribution') {
        inputBody.value = 'GPPMS ALERT [Group 43]: Milestone deliverables are due. Please submit your literature review & artifacts on the portal.';
      } else if (val === 'urgent') {
        const appUrl = window.location.origin && window.location.origin !== 'null' ? window.location.origin : 'the GPPMS portal';
        inputBody.value = `GPPMS ALERT [Group 43]: URGENT - Project sync meeting is starting now. Check in immediately at ${appUrl}.`;
      }
      updateCharCount();
    });

    // Provider select
    const providerSelect = container.querySelector('#select-sms-provider');
    const keyContainer = container.querySelector('#sms-api-key-container');
    providerSelect?.addEventListener('change', (e) => {
      keyContainer.style.display = e.target.value === 'sandbox' ? 'none' : 'block';
    });

    // Form: Send SMS Broadcast
    container.querySelector('#form-broadcast-sms')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const selectedRecipients = [];
      container.querySelectorAll('.sms-recipient-checkbox:checked').forEach(cb => {
        selectedRecipients.push({
          name: cb.dataset.name,
          phone: cb.value,
          email: cb.dataset.email
        });
      });

      if (selectedRecipients.length === 0) {
        showToast('Please select at least one recipient to send SMS.', 'warning');
        return;
      }

      const message = inputBody.value.trim();
      const provider = providerSelect.value;
      const apiKey = container.querySelector('#input-sms-key')?.value.trim();
      const senderId = container.querySelector('#input-sms-sender')?.value.trim();

      const btnSubmit = container.querySelector('#btn-submit-send-sms');
      btnSubmit.disabled = true;
      btnSubmit.textContent = '⏳ Dispatching...';

      const resultsContainer = container.querySelector('#sms-live-dispatch-results');
      const resultsFeed = container.querySelector('#sms-results-feed');
      resultsContainer.style.display = 'block';
      resultsFeed.innerHTML = '<div style="color: var(--text-muted);">Connecting to cellular gateway...</div>';

      try {
        const res = await smsService.sendBroadcastSms(selectedRecipients, message, {
          provider,
          apiKey,
          senderId
        });

        let bannerHtml = '';
        if (provider === 'sandbox') {
          bannerHtml = `
            <div style="margin-top: 0.5rem; padding: 0.5rem; background: #fffbeb; border: 1px solid #fde68a; border-radius: 4px; font-size: 0.75rem; color: #92400e; line-height: 1.4;">
              ℹ️ <strong>Academic Sandbox Mode:</strong> Logged into system database and lecturer simulator. No cellular SMS was dispatched over the air. To send real SMS to their phones right now, click <strong>📲 Direct Mobile App (Free)</strong> above!
            </div>
          `;
        } else if (res.gatewayStatus === 'Failed' || !res.success) {
          bannerHtml = `
            <div style="margin-top: 0.5rem; padding: 0.5rem; background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px; font-size: 0.75rem; color: #991b1b; line-height: 1.4;">
              ⚠️ <strong>Gateway Error (${escapeHtml(res.gatewayError || 'Auth Failed')}):</strong> Arkesel rejected dispatch (Code 102). Your Arkesel key requires account verification or SMS units on <a href="https://sms.arkesel.com" target="_blank" style="color: #b91c1c; text-decoration: underline;">sms.arkesel.com</a>.<br><strong>Alternative:</strong> Click <strong>📲 Direct Mobile App (Free)</strong> above to send free cellular SMS directly from your device!
            </div>
          `;
        }

        resultsFeed.innerHTML = (res.results || []).map(r => {
          let badge = '<span class="badge badge-success" style="font-size: 0.7rem;">✓ Real Cellular Delivery</span>';
          if (r.status.includes('Simulated')) {
            badge = '<span class="badge badge-warning" style="font-size: 0.7rem;">⚠️ Simulated (Sandbox)</span>';
          } else if (r.status.startsWith('Failed')) {
            badge = `<span class="badge badge-danger" style="font-size: 0.7rem;">❌ ${escapeHtml(r.status)}</span>`;
          }
          return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 6px; background: var(--bg-elevated); border: 1px solid var(--border-color); border-radius: 4px;">
              <span>
                <strong>${escapeHtml(r.name)}</strong> (${escapeHtml(r.phone)}) 
                <span class="badge badge-neutral" style="font-size: 0.65rem;">${escapeHtml(r.network || 'MTN/Telecel')}</span>
              </span>
              ${badge}
            </div>
          `;
        }).join('') + bannerHtml;

        if (res.success && provider !== 'sandbox') {
          showToast(`SMS successfully sent to ${selectedRecipients.length} members via Arkesel!`, 'success');
        } else if (provider === 'sandbox') {
          showToast(`Simulated in Sandbox mode (${selectedRecipients.length} members logged)`, 'info');
        } else {
          showToast(`Arkesel Gateway Error: ${res.gatewayError || 'Check balance/API key'}`, 'warning');
        }
      } catch (err) {
        showToast(err.message, 'error');
        resultsFeed.innerHTML = `<div style="color: var(--status-danger);">Dispatch error: ${escapeHtml(err.message)}</div>`;
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = '🚀 Dispatch SMS to Members';
      }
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

      const membershipKey = `${matched.groupId}_${this.currentUser.uid}`;
      firebaseService.setDoc('members', membershipKey, {
        uid: this.currentUser.uid,
        groupId: matched.groupId,
        name: this.currentUser.name,
        indexNumber: this.currentUser.indexNumber || '5240100035',
        email: this.currentUser.email,
        phone: this.currentUser.phone || '0554898881',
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
      const groupCode = generateCode('GP43', 4);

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

      if (this.currentUser.role !== 'lecturer') {
        firebaseService.setDoc('members', `${groupId}_${this.currentUser.uid}`, {
          uid: this.currentUser.uid,
          groupId,
          name: this.currentUser.name,
          indexNumber: this.currentUser.indexNumber || '5240100035',
          email: this.currentUser.email,
          phone: this.currentUser.phone || '0554898881',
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

  updateDirectSmsLink(container) {
    const phones = [];
    const emails = [];
    container.querySelectorAll('.sms-recipient-checkbox:checked').forEach(cb => {
      if (cb.value) phones.push(cb.value);
      if (cb.dataset.email) emails.push(cb.dataset.email);
    });
    const message = container.querySelector('#input-sms-body')?.value || '';
    const link = container.querySelector('#link-direct-device-sms');
    if (link) {
      // sms:URI scheme for mobile devices (works on Android, iOS, Windows Phone Link)
      const phoneList = phones.join(',');
      link.href = `sms:${phoneList}?body=${encodeURIComponent(message)}`;
    }
    const emailLink = container.querySelector('#link-direct-device-email');
    if (emailLink) {
      const emailList = emails.join(',');
      emailLink.href = `mailto:${emailList}?subject=${encodeURIComponent('GPPMS Group 43 Project Alert')}&body=${encodeURIComponent(message)}`;
    }
  }
}

GPPMS.GroupsModule = GroupsModule;
})(window.GPPMS = window.GPPMS || {});
