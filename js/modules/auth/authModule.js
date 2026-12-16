// Authentication & Role Management Module (FR-AUTH)
(function (GPPMS) {
const { firebaseService, getActiveFirebaseConfig, isFirebaseConfigured, saveCustomFirebaseConfig, clearCustomFirebaseConfig, showToast, escapeHtml, openModal, closeModal } = GPPMS;

class AuthModule {
  constructor(onAuthSuccess) {
    this.onAuthSuccess = onAuthSuccess;
  }

  renderAuthView(container) {
    const connStatus = firebaseService.getConnectionStatus();
    const isLive = connStatus.mode === 'firebase';
    const activeCfg = getActiveFirebaseConfig();

    container.innerHTML = `
      <div class="auth-showcase-page" style="max-width: 1180px; margin: 0 auto; padding: 1.75rem 1.5rem 3rem;">
        <!-- Top Navbar (Matches NexusCRM Header) -->
        <nav class="nexus-nav">
          <div class="nexus-brand">
            <span class="nexus-brand-icon">✓</span>
            <span>GPPMS</span>
          </div>
          <div class="nexus-nav-links">
            <span>Attendance</span>
            <span>Contributions</span>
            <span>Analytics</span>
            <span>Audit Log</span>
          </div>
          <div style="display:flex;align-items:center;gap:0.85rem;flex-wrap:wrap;">
            <button type="button" id="btn-open-fb-setup" class="db-status-pill ${isLive ? 'live' : 'local'}" title="Configure Firebase Firestore connection">
              <span class="db-dot"></span>
              ${isLive ? `Firebase Live` : 'Local Mode'}
            </button>
            <button type="button" id="btn-nav-login" style="background:none;border:none;color:#e2e8f0;font-size:0.85rem;font-weight:600;cursor:pointer;">Log In</button>
            <button type="button" id="btn-nav-get-started" class="btn-white-pill" style="font-size:0.82rem;">Get Started</button>
          </div>
        </nav>

        <!-- 2-Column Hero (Matches NexusCRM Split Hero + macOS Dashboard Preview) -->
        <div class="nexus-hero-grid">
          <div>
            <h1 class="nexus-hero-title">
              Monitor your group with intelligent data.
            </h1>
            <p class="nexus-hero-sub">
              The all-in-one student participation and project accountability platform designed for modern university teams and lecturers.
            </p>
            <div style="display:flex;gap:0.85rem;flex-wrap:wrap;align-items:center;">
              <button type="button" id="btn-hero-signin" class="btn btn-primary" style="padding: 0.75rem 1.65rem;">Sign In to Workspace</button>
              <button type="button" id="btn-hero-demo" class="btn btn-outline" style="padding: 0.75rem 1.5rem;">View Demo</button>
            </div>
          </div>

          <!-- macOS Dashboard Preview Window -->
          <div class="nexus-window" aria-label="GPPMS Dashboard Preview">
            <div class="nexus-window-bar">
              <span class="nexus-dot red"></span>
              <span class="nexus-dot yellow"></span>
              <span class="nexus-dot green"></span>
            </div>
            <div class="nexus-window-body">
              <div class="nexus-mini-rail">
                <div class="nexus-rail-icons">
                  <div class="nexus-rail-tile active"></div>
                  <div class="nexus-rail-tile"></div>
                  <div class="nexus-rail-tile"></div>
                  <div class="nexus-rail-tile"></div>
                </div>
                <div style="width:24px;height:24px;border-radius:50%;background:#e2e8f0;"></div>
              </div>
              <div class="nexus-window-main">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <div style="font-size:1.05rem;font-weight:700;color:#ffffff;">Dashboard</div>
                    <div style="font-size:0.72rem;color:var(--text-muted);">Overview of your project performance</div>
                  </div>
                  <span style="font-size:0.7rem;color:var(--text-muted);background:rgba(255,255,255,0.06);padding:4px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);">Last 30 Days</span>
                </div>

                <div class="nexus-kpi-grid">
                  <div class="nexus-kpi-card">
                    <div class="nexus-kpi-label">Fairness Score</div>
                    <div class="nexus-kpi-value">92/100</div>
                    <div class="nexus-kpi-delta">↑ 12%</div>
                  </div>
                  <div class="nexus-kpi-card">
                    <div class="nexus-kpi-label">Attendance Rate</div>
                    <div class="nexus-kpi-value">96%</div>
                    <div class="nexus-kpi-delta">↑ 5.4%</div>
                  </div>
                  <div class="nexus-kpi-card">
                    <div class="nexus-kpi-label">Approved Work</div>
                    <div class="nexus-kpi-value">14</div>
                    <div class="nexus-kpi-delta">↑ 3.2%</div>
                  </div>
                </div>

                <div class="nexus-bento-split">
                  <div class="nexus-kpi-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                    <div style="font-size:0.78rem;font-weight:600;color:#e2e8f0;margin-bottom:0.5rem;">Participation Trajectory</div>
                    <svg viewBox="0 0 260 95" style="width:100%;height:95px;overflow:visible;">
                      <defs>
                        <linearGradient id="nexusPreviewGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.45"/>
                          <stop offset="100%" stop-color="#6366f1" stop-opacity="0.02"/>
                        </linearGradient>
                      </defs>
                      <path d="M0,78 C45,74 75,62 115,44 C155,28 205,30 260,8 L260,92 L0,92 Z" fill="url(#nexusPreviewGrad)"/>
                      <path d="M0,78 C45,74 75,62 115,44 C155,28 205,30 260,8" fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-linecap="round"/>
                    </svg>
                  </div>

                  <div class="nexus-kpi-card" style="display:flex;flex-direction:column;gap:0.55rem;">
                    <div style="font-size:0.78rem;font-weight:600;color:#e2e8f0;">Tasks</div>
                    <div class="nexus-task-row">
                      <span class="nexus-task-dot" style="background:#6366f1;"></span>
                      <div style="flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,0.12);"><div style="width:82%;height:100%;border-radius:4px;background:#8b5cf6;"></div></div>
                    </div>
                    <div class="nexus-task-row">
                      <span class="nexus-task-dot" style="background:#22c55e;"></span>
                      <div style="flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,0.12);"><div style="width:100%;height:100%;border-radius:4px;background:#22c55e;"></div></div>
                    </div>
                    <div class="nexus-task-row">
                      <span class="nexus-task-dot" style="background:#64748b;"></span>
                      <div style="flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,0.12);"><div style="width:45%;height:100%;border-radius:4px;background:#64748b;"></div></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Demo Personas Bar -->
        <div id="auth-demo-section" style="margin-top: 2.5rem; padding: 1.25rem; background: rgba(19, 23, 43, 0.72); border: 1px solid var(--border-color); border-radius: 16px; text-align: center;">
          <span style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.06em;">
            Instant Group 43 Demo Access (1-Click Sign In)
          </span>
          <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; margin-top: 0.75rem;">
            <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-awuah-cacious">Awuah Cacious Atta (Leader)</button>
            <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-rebecca">Kudabakim Rebecca</button>
            <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-isaac">Isaac Ofori</button>
            <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-fred">Osei Addo Fred</button>
            <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-abigail">Boateng Adoma Abigail</button>
            <button type="button" class="btn btn-primary btn-sm demo-switch-btn" data-uid="user-lecturer">Dr. Mensah (Lecturer)</button>
          </div>
        </div>
      </div>

      <!-- Sign In / Register Modal -->
      <div id="modal-auth-portal" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 460px;">
          <div class="modal-header">
            <div style="display:flex;align-items:center;gap:0.6rem;">
              <span class="nexus-brand-icon">✓</span>
              <h3 class="modal-title">GPPMS Portal Access</h3>
            </div>
            <button class="modal-close" data-close="modal-auth-portal">&times;</button>
          </div>
          <div class="modal-body">
            <div class="auth-tabs">
              <button id="auth-tab-login" class="auth-tab-btn active">Sign In</button>
              <button id="auth-tab-register" class="auth-tab-btn">Register</button>
            </div>

            <form id="form-login">
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" id="login-email" class="form-control" required placeholder="e.g. caciousawuah678@gmail.com" value="caciousawuah678@gmail.com">
              </div>
              <div class="form-group">
                <label class="form-label">Password</label>
                <input type="password" id="login-password" class="form-control" required placeholder="••••••••" value="password123">
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; font-size: 0.8rem;">
                <label style="display: flex; align-items: center; gap: 0.35rem; color: var(--text-muted); cursor: pointer;">
                  <input type="checkbox" checked> Remember me
                </label>
                <a href="#" id="btn-forgot-password" style="color: #a78bfa; text-decoration: none;">Forgot password?</a>
              </div>
              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">Sign In to GPPMS</button>
            </form>

            <form id="form-register" style="display: none;">
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" id="reg-name" class="form-control" required placeholder="e.g. John Doe">
              </div>
              <div class="form-group">
                <label class="form-label">Index / Staff ID Number</label>
                <input type="text" id="reg-index" class="form-control" placeholder="e.g. 5240100036">
              </div>
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" id="reg-email" class="form-control" required placeholder="e.g. j.doe@univ.edu">
              </div>
              <div class="form-group">
                <label class="form-label">Password</label>
                <input type="password" id="reg-password" class="form-control" required minlength="6" placeholder="Minimum 6 characters">
              </div>
              <div class="form-group">
                <label class="form-label">System Role</label>
                <select id="reg-role" class="form-select" required>
                  <option value="student">Student (Group Member)</option>
                  <option value="leader">Student Group Leader</option>
                  <option value="lecturer">Lecturer / Academic Staff</option>
                </select>
                <div class="form-hint">Choose your institutional role as approved by your department.</div>
              </div>
              <div class="form-group">
                <label class="form-label">Phone Number (for SMS alerts)</label>
                <input type="tel" id="reg-phone" class="form-control" placeholder="+233 24 123 4567">
              </div>
              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">Create Account</button>
            </form>
          </div>
        </div>
      </div>

      <!-- Firebase Setup Modal -->
      <div id="modal-firebase-setup" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 560px;">
          <div class="modal-header">
            <h3 class="modal-title">🔥 Connect Firebase Firestore Database</h3>
            <button class="modal-close" data-close="modal-firebase-setup">&times;</button>
          </div>
          <form id="form-firebase-setup">
            <div class="modal-body">
              <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">
                Paste your Firebase Web App credentials from <strong>Firebase Console → Project Settings → Your Apps</strong> (or edit <code>js/config.js</code>). When connected, all attendance, chat, tasks, and peer reviews sync live to Cloud Firestore.
              </p>
              <div class="form-group">
                <label class="form-label">API Key</label>
                <input type="text" id="fb-api-key" class="form-control" required placeholder="AIzaSy..." value="${isFirebaseConfigured() ? escapeHtml(activeCfg.apiKey) : ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Project ID</label>
                <input type="text" id="fb-project-id" class="form-control" required placeholder="my-gppms-app" value="${isFirebaseConfigured() ? escapeHtml(activeCfg.projectId) : ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Auth Domain</label>
                <input type="text" id="fb-auth-domain" class="form-control" placeholder="my-gppms-app.firebaseapp.com" value="${isFirebaseConfigured() ? escapeHtml(activeCfg.authDomain || '') : ''}">
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">App ID</label>
                <input type="text" id="fb-app-id" class="form-control" placeholder="1:123456:web:abcdef" value="${isFirebaseConfigured() ? escapeHtml(activeCfg.appId || '') : ''}">
              </div>
            </div>
            <div class="modal-footer" style="justify-content: space-between;">
              <button type="button" id="btn-clear-fb-config" class="btn btn-outline btn-sm">Use Local Demo Mode</button>
              <div style="display: flex; gap: 0.5rem;">
                <button type="button" class="btn btn-outline" data-close="modal-firebase-setup">Cancel</button>
                <button type="submit" class="btn btn-primary">Save & Connect</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;

    this.bindEvents(container);
  }

  bindEvents(container) {
    const tabLogin = container.querySelector('#auth-tab-login');
    const tabRegister = container.querySelector('#auth-tab-register');
    const formLogin = container.querySelector('#form-login');
    const formRegister = container.querySelector('#form-register');

    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      formLogin.style.display = 'block';
      formRegister.style.display = 'none';
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      formRegister.style.display = 'block';
      formLogin.style.display = 'none';
    });

    const openAuthModal = (mode = 'login') => {
      if (mode === 'register') tabRegister.click();
      else tabLogin.click();
      openModal('modal-auth-portal');
    };

    container.querySelector('#btn-nav-login')?.addEventListener('click', () => openAuthModal('login'));
    container.querySelector('#btn-hero-signin')?.addEventListener('click', () => openAuthModal('login'));
    container.querySelector('#btn-nav-get-started')?.addEventListener('click', () => openAuthModal('register'));
    container.querySelector('#btn-hero-demo')?.addEventListener('click', () => {
      container.querySelector('#auth-demo-section')?.scrollIntoView({ behavior: 'smooth' });
    });

    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = container.querySelector('#login-email').value;
      const password = container.querySelector('#login-password').value;
      try {
        const user = await firebaseService.login(email, password);
        showToast(`Welcome back, ${user.name}!`, 'success');
        if (this.onAuthSuccess) this.onAuthSuccess(user);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    formRegister.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = container.querySelector('#reg-name').value;
      const indexNumber = container.querySelector('#reg-index').value;
      const email = container.querySelector('#reg-email').value;
      const password = container.querySelector('#reg-password').value;
      const role = container.querySelector('#reg-role').value;
      const phone = container.querySelector('#reg-phone').value;

      try {
        const user = await firebaseService.register(name, email, password, role, phone, indexNumber);
        showToast(`Account successfully created for ${user.name}!`, 'success');
        if (this.onAuthSuccess) this.onAuthSuccess(user);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    container.querySelectorAll('.demo-switch-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.dataset.uid;
        try {
          const user = await firebaseService.switchPersona(uid);
          showToast(`Switched persona to ${user.name} (${user.role})`, 'info');
          if (this.onAuthSuccess) this.onAuthSuccess(user);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    container.querySelector('#btn-forgot-password')?.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Demo password for seeded accounts is "password123".', 'info');
    });

    // Firebase Setup Modal
    container.querySelector('#btn-open-fb-setup')?.addEventListener('click', () => openModal('modal-firebase-setup'));
    container.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    container.querySelector('#form-firebase-setup')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const apiKey = container.querySelector('#fb-api-key').value.trim();
      const projectId = container.querySelector('#fb-project-id').value.trim();
      const authDomain = container.querySelector('#fb-auth-domain').value.trim() || `${projectId}.firebaseapp.com`;
      const appId = container.querySelector('#fb-app-id').value.trim();

      saveCustomFirebaseConfig({
        apiKey,
        projectId,
        authDomain,
        storageBucket: `${projectId}.appspot.com`,
        appId
      });

      closeModal('modal-firebase-setup');
      showToast('Connecting to Firebase Firestore...', 'info');
      const ok = await firebaseService.reconnectFirebase();
      if (ok) {
        showToast(`Connected to Firebase project: ${projectId}!`, 'success');
      } else {
        showToast('Could not connect to Firebase. Check your credentials or Firestore rules.', 'error');
      }
      this.renderAuthView(container);
    });

    container.querySelector('#btn-clear-fb-config')?.addEventListener('click', async () => {
      clearCustomFirebaseConfig();
      closeModal('modal-firebase-setup');
      await firebaseService.reconnectFirebase();
      showToast('Switched to Local Demo Mode.', 'info');
      this.renderAuthView(container);
    });
  }
}

GPPMS.AuthModule = AuthModule;
})(window.GPPMS = window.GPPMS || {});
