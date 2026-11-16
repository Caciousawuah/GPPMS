// Authentication & Role Management Module (FR-AUTH)

import { firebaseService } from '../../services/firebaseService.js';
import { showToast, escapeHtml, openModal, closeModal } from '../../utils/helpers.js';

export class AuthModule {
  constructor(onAuthSuccess) {
    this.onAuthSuccess = onAuthSuccess;
  }

  renderAuthView(container) {
    container.innerHTML = `
      <div style="min-height: 80vh; display: flex; align-items: center; justify-content: center; padding: 2rem 1rem;">
        <div class="card" style="width: 100%; max-width: 460px; box-shadow: var(--shadow-lg); border-radius: var(--radius-lg);">
          <div style="background-color: var(--primary-navy); color: #ffffff; padding: 2rem; text-align: center; border-radius: var(--radius-lg) var(--radius-lg) 0 0;">
            <div style="width: 48px; height: 48px; background: linear-gradient(135deg, var(--secondary-teal), #06b6d4); border-radius: var(--radius-md); display: inline-flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 800; margin-bottom: 0.75rem;">
              G
            </div>
            <h2 style="font-size: 1.35rem; font-weight: 700;">GPPMS Portal</h2>
            <p style="font-size: 0.85rem; color: #94a3b8; margin-top: 0.25rem;">Group Project Participation and Monitoring System</p>
          </div>

          <div class="card-body" style="padding: 1.75rem;">
            <!-- Tabs -->
            <div style="display: flex; border-bottom: 1px solid var(--border-color); margin-bottom: 1.5rem;">
              <button id="auth-tab-login" class="btn" style="flex: 1; border-radius: 0; border-bottom: 2px solid var(--secondary-teal); font-weight: 700; color: var(--secondary-teal); background: transparent;">Sign In</button>
              <button id="auth-tab-register" class="btn" style="flex: 1; border-radius: 0; border-bottom: 2px solid transparent; color: var(--text-muted); background: transparent;">Register</button>
            </div>

            <!-- Login Form -->
            <form id="form-login">
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" id="login-email" class="form-control" required placeholder="e.g. cacious.atta@univ.edu" value="cacious.atta@univ.edu">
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

            <!-- Register Form (Hidden by default) -->
            <form id="form-register" style="display: none;">
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" id="reg-name" class="form-control" required placeholder="e.g. John Doe">
              </div>
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" id="reg-email" class="form-control" required placeholder="e.g. j.doe@univ.edu">
              </div>
              <div class="form-group">
                <label class="form-label">Password</label>
                <input type="password" id="reg-password" class="form-control" required placeholder="Minimum 6 characters">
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
                <label class="form-label">Phone Number (Required for Lecturers / SMS)</label>
                <input type="tel" id="reg-phone" class="form-control" placeholder="+233 24 123 4567">
              </div>
              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">Create Account</button>
            </form>

            <!-- Quick Demo Personas -->
            <div style="margin-top: 1.75rem; padding-top: 1.25rem; border-top: 1px dashed var(--border-color); text-align: center;">
              <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">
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
    `;

    this.bindEvents(container);
  }

  bindEvents(container) {
    const tabLogin = container.querySelector('#auth-tab-login');
    const tabRegister = container.querySelector('#auth-tab-register');
    const formLogin = container.querySelector('#form-login');
    const formRegister = container.querySelector('#form-register');

    tabLogin.addEventListener('click', () => {
      tabLogin.style.borderBottomColor = 'var(--secondary-teal)';
      tabLogin.style.color = 'var(--secondary-teal)';
      tabLogin.style.fontWeight = '700';
      tabRegister.style.borderBottomColor = 'transparent';
      tabRegister.style.color = 'var(--text-muted)';
      tabRegister.style.fontWeight = 'normal';
      formLogin.style.display = 'block';
      formRegister.style.display = 'none';
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.style.borderBottomColor = 'var(--secondary-teal)';
      tabRegister.style.color = 'var(--secondary-teal)';
      tabRegister.style.fontWeight = '700';
      tabLogin.style.borderBottomColor = 'transparent';
      tabLogin.style.color = 'var(--text-muted)';
      tabLogin.style.fontWeight = 'normal';
      formRegister.style.display = 'block';
      formLogin.style.display = 'none';
    });

    // Form Login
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

    // Form Register
    formRegister.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = container.querySelector('#reg-name').value;
      const email = container.querySelector('#reg-email').value;
      const password = container.querySelector('#reg-password').value;
      const role = container.querySelector('#reg-role').value;
      const phone = container.querySelector('#reg-phone').value;

      try {
        const user = await firebaseService.register(name, email, password, role, phone);
        showToast(`Account successfully created for ${user.name}!`, 'success');
        if (this.onAuthSuccess) this.onAuthSuccess(user);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Quick demo switcher buttons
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
      showToast('Password reset link has been dispatched to your email address.', 'info');
    });
  }
}

