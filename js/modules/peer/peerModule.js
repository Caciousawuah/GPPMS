// Confidential Peer Assessment Module (FR-OPT-01, FR-OPT-02, NFR-05)
(function (GPPMS) {
const { firebaseService, showToast, escapeHtml } = GPPMS;

class PeerModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
  }

  render(container) {
    const isLecturer = this.currentUser.role === 'lecturer';
    const groupId = this.currentUser.groupId || 'grp-43';
    const group = firebaseService.getDoc('groups', groupId);
    const members = firebaseService.getCollection('members', m => m.groupId === groupId);
    const peerRatings = firebaseService.getCollection('peerAssessments', p => p.groupId === groupId);

    // Filter peers that the current student can assess (everyone except themselves)
    const peersToAssess = members.filter(m => m.uid !== this.currentUser.uid);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Confidential Peer Assessment</h1>
          <p class="page-subtitle">Evaluate teammates on contribution quality, reliability, and collaborative effort</p>
        </div>
        <div>
          <span class="badge badge-warning">Confidential &bull; Lecturer Eyes Only</span>
        </div>
      </div>

      <!-- Information Banner (Section 4 & FR-OPT-02) -->
      <div class="card" style="background-color: var(--secondary-teal-light); border-left: 4px solid var(--secondary-teal); margin-bottom: 1.5rem;">
        <div class="card-body" style="padding: 1rem 1.25rem;">
          <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--primary-navy); margin-bottom: 0.25rem;">
            Academic Assessment Guidelines
          </h4>
          <p style="font-size: 0.85rem; color: var(--text-main);">
            Peer assessments are strictly confidential and visible only to course lecturers. Ratings corroborate meeting check-ins and contribution artifacts to support fair marking, preventing free-riding without automated grading bias.
          </p>
        </div>
      </div>

      ${isLecturer ? `
        <!-- Lecturer Overview of Submitted Peer Ratings -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Submitted Peer Reviews (${escapeHtml(group?.groupName || 'Group 04')})</h2>
            <span class="badge badge-primary">${peerRatings.length} submissions</span>
          </div>
          <div class="card-body">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Evaluated Student</th>
                    <th>Assessor</th>
                    <th>Score (1 - 5)</th>
                    <th>Confidential Feedback</th>
                    <th>Submission Date</th>
                  </tr>
                </thead>
                <tbody>
                  ${peerRatings.length === 0 ? `
                    <tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No peer assessments submitted yet.</td></tr>
                  ` : peerRatings.map(p => {
                    const assessor = firebaseService.getDoc('users', p.assessorId);
                    return `
                      <tr>
                        <td style="font-weight: 600;">${escapeHtml(p.assessedName)}</td>
                        <td>${escapeHtml(assessor?.name || p.assessorId)}</td>
                        <td>
                          <span style="color: #f59e0b; font-weight: 700;">★ ${p.score} / 5</span>
                        </td>
                        <td style="font-style: italic; color: var(--text-muted);">"${escapeHtml(p.feedback)}"</td>
                        <td>${new Date(p.createdAt).toLocaleDateString()}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : `
        <!-- Student Confidential Submission Form -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem;">
          ${peersToAssess.map(peer => {
            const existingReview = peerRatings.find(p => p.assessorId === this.currentUser.uid && p.assessedId === peer.uid);
            return `
              <div class="card">
                <div class="card-header">
                  <div>
                    <h3 class="card-title" style="font-size: 1rem;">${escapeHtml(peer.name)}</h3>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">${peer.isLeader ? 'Group Leader' : 'Peer Member'}</span>
                  </div>
                  ${existingReview ? '<span class="badge badge-success">Evaluated ✓</span>' : '<span class="badge badge-warning">Pending Review</span>'}
                </div>
                <div class="card-body">
                  <form class="form-peer-review" data-peer-uid="${peer.uid}" data-peer-name="${peer.name}">
                    <div class="form-group">
                      <label class="form-label">Contribution Score (1 to 5)</label>
                      <select class="form-select select-peer-score" required>
                        <option value="5" ${existingReview?.score == 5 ? 'selected' : ''}>5 - Outstanding (Consistent initiative & high quality output)</option>
                        <option value="4" ${existingReview?.score == 4 ? 'selected' : ''}>4 - Very Good (Met deadlines and attended syncs)</option>
                        <option value="3" ${existingReview?.score == 3 ? 'selected' : ''}>3 - Average (Completed minimum required tasks)</option>
                        <option value="2" ${existingReview?.score == 2 ? 'selected' : ''}>2 - Below Expectations (Frequent absence, delayed work)</option>
                        <option value="1" ${existingReview?.score == 1 ? 'selected' : ''}>1 - Poor (Did not participate meaningfully)</option>
                      </select>
                    </div>

                    <div class="form-group">
                      <label class="form-label">Qualitative Feedback</label>
                      <textarea class="form-control input-peer-feedback" rows="3" placeholder="Provide honest, constructive observations on individual contribution..." required>${escapeHtml(existingReview?.feedback || '')}</textarea>
                    </div>

                    <button type="submit" class="btn btn-primary" style="width: 100%;">
                      ${existingReview ? 'Update Confidential Evaluation' : 'Submit Evaluation'}
                    </button>
                  </form>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    this.bindEvents(container);
  }

  bindEvents(container) {
    container.querySelectorAll('.form-peer-review').forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const peerUid = form.dataset.peerUid;
        const peerName = form.dataset.peerName;
        const score = parseInt(form.querySelector('.select-peer-score').value, 10);
        const feedback = form.querySelector('.input-peer-feedback').value.trim();

        const id = `peer_${this.currentUser.uid}_${peerUid}`;
        const record = {
          id,
          groupId: this.currentUser.groupId || 'grp-43',
          assessorId: this.currentUser.uid,
          assessedId: peerUid,
          assessedName: peerName,
          score,
          feedback,
          createdAt: new Date().toISOString()
        };

        firebaseService.setDoc('peerAssessments', id, record);
        showToast(`Confidential evaluation recorded for ${peerName}!`, 'success');
        this.render(container);
      });
    });
  }
}

GPPMS.PeerModule = PeerModule;
})(window.GPPMS = window.GPPMS || {});

