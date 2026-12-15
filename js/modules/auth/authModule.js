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
      <div class="auth-page-wrapper">
        <div class="card auth-card">
          <div class="auth-card-hero">
            <div class="auth-logo">G</div>
            <h2 class="auth-title">GPPMS Portal</h2>
            <p class="auth-subtitle">Group Project Participation and Monitoring System</p>
            <div style="margin-top: 0.75rem;">
              <button type="button" id="btn-open-fb-setup" class="db-status-pill ${isLive ? 'live' : 'local'}" title="Configure Firebase Firestore connection">
                <span class="db-dot"></span>
                ${isLive ? `Firebase Live (${escapeHtml(activeCfg.projectId)})` : 'Local Demo Mode • Connect Firebase'}
              </button>
            </div>
          </div>

          <div class="card-body" style="padding: 1.75rem;">
            <!-- Tabs -->
            <div class="auth-tabs">
              <button id="auth-tab-login" class="auth-tab-btn active">Sign In</button>
              <button id="auth-tab-register" class="auth-tab-btn">Register</button>
            </div>

            <!-- Login Form -->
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
                <a href="#" id="btn-forgot-password" style="color: var(--secondary-teal); text-decoration: none;">Forgot password?</a>
              </div>
              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">Sign In to GPPMS</button>
            </form>

            <!-- Register Form -->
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

            <!-- Quick Demo Personas -->
            <div style="margin-top: 1.5rem; padding-top: 1.25rem; border-top: 1px dashed var(--border-color); text-align: center;">
              <span style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
                Quick Demo Switcher
              </span>
              <div style="display: flex; flex-wrap: wrap; gap: 0.4rem; justify-content: center; margin-top: 0.65rem;">
                <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-awuah-cacious">Awuah Cacious Atta (Leader)</button>
                <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-rebecca">Kudabakim Rebecca</button>
                <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-isaac">Isaac Ofori</button>
                <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-fred">Osei Addo Fred</button>
                <button type="button" class="btn btn-outline btn-sm demo-switch-btn" data-uid="user-abigail">Boateng Adoma Abigail</button>
                <button type="button" class="btn btn-navy btn-sm demo-switch-btn" data-uid="user-lecturer">Dr. Mensah (Lecturer)</button>
              </div>
            </div>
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
