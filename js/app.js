// GPPMS Main Application Orchestrator & Router

import { firebaseService } from './services/firebaseService.js';
import { AuthModule } from './modules/auth/authModule.js';
import { DashboardModule } from './modules/dashboard/dashboardModule.js';
import { GroupsModule } from './modules/groups/groupsModule.js';
import { MeetingsModule } from './modules/meetings/meetingsModule.js';
import { AttendanceModule } from './modules/attendance/attendanceModule.js';
import { ContributionsModule } from './modules/contributions/contributionsModule.js';
import { ChatModule } from './modules/chat/chatModule.js';
import { LecturerModule } from './modules/lecturer/lecturerModule.js';
import { PeerModule } from './modules/peer/peerModule.js';
import { showToast, escapeHtml } from './utils/helpers.js';

class App {
  constructor() {
    this.root = document.getElementById('app-root');
    this.currentUser = null;
    this.currentRoute = 'dashboard';
    this.activeModuleInstance = null;
    this.init();
  }

  init() {
    firebaseService.onAuthStateChanged((user) => {
      this.currentUser = user;
      if (!user) {
        this.renderAuth();
      } else {
        // Default lecturer to lecturer dashboard
        if (user.role === 'lecturer' && this.currentRoute === 'dashboard') {
          this.currentRoute = 'lecturer';
        }
        this.renderShell();
      }
    });
  }

  renderAuth() {
    if (this.activeModuleInstance && this.activeModuleInstance.destroy) {
      this.activeModuleInstance.destroy();
    }
    const authModule = new AuthModule((user) => {
      this.currentUser = user;
      this.currentRoute = user.role === 'lecturer' ? 'lecturer' : 'dashboard';
      this.renderShell();
    });
    authModule.renderAuthView(this.root);
  }

  renderShell() {
    const isLecturer = this.currentUser.role === 'lecturer';
    const isLeader = this.currentUser.role === 'leader';

    this.root.innerHTML = `
      <!-- Top Navigation Header -->
      <header class="top-header">
        <div class="brand-wrapper">
          <div class="brand-logo">G</div>
          <div>
            <span class="brand-title">GPPMS</span>
            <span class="brand-badge">v2.0 Firebase</span>
          </div>
        </div>

        <div class="header-actions">
          <!-- Quick Persona Switcher for Grading / Demonstration -->
          <div class="role-switcher-container">
            <span>🎭 Switch User:</span>
            <select id="header-persona-switcher" class="role-switcher-select">
              <option value="user-awuah-cacious" ${this.currentUser.uid === 'user-awuah-cacious' ? 'selected' : ''}>Awuah Cacious Atta (Leader)</option>
              <option value="user-rebecca" ${this.currentUser.uid === 'user-rebecca' ? 'selected' : ''}>Kudabakim Rebecca (5240100031)</option>
              <option value="user-isaac" ${this.currentUser.uid === 'user-isaac' ? 'selected' : ''}>Isaac Ofori (5240100032)</option>
              <option value="user-fred" ${this.currentUser.uid === 'user-fred' ? 'selected' : ''}>Osei Addo Fred (5240100033)</option>
              <option value="user-abigail" ${this.currentUser.uid === 'user-abigail' ? 'selected' : ''}>Boateng Adoma Abigail (5240100034)</option>
              <option value="user-lecturer" ${this.currentUser.uid === 'user-lecturer' ? 'selected' : ''}>Dr. Mensah (Lecturer)</option>
            </select>
          </div>

          <div class="user-profile-menu">
            <div class="user-avatar">${this.currentUser.name.charAt(0)}</div>
            <div class="user-info">
              <span class="user-name">${escapeHtml(this.currentUser.name)}</span>
              <span class="user-role-label">${this.currentUser.role}</span>
            </div>
            <button id="btn-logout" class="btn btn-sm btn-outline" style="border-color: rgba(255,255,255,0.3); color: #ffffff; margin-left: 0.5rem;" title="Sign out">
              Log out
            </button>
          </div>
        </div>
      </header>

      <!-- App Main Layout with Sidebar -->
      <div class="app-container">
        <!-- Sidebar Navigation -->
        <aside class="app-sidebar">
          <div>
            <div class="nav-section-title">Navigation</div>
            <ul class="nav-links">
              ${!isLecturer ? `
                <li>
                  <button class="nav-item-btn ${this.currentRoute === 'dashboard' ? 'active' : ''}" data-route="dashboard">
                    <span class="nav-icon">📊</span> Dashboard
                  </button>
                </li>
              ` : `
                <li>
                  <button class="nav-item-btn ${this.currentRoute === 'lecturer' ? 'active' : ''}" data-route="lecturer">
                    <span class="nav-icon">📈</span> Lecturer Overview
                  </button>
                </li>
              `}

              <li>
                <button class="nav-item-btn ${this.currentRoute === 'groups' ? 'active' : ''}" data-route="groups">
                  <span class="nav-icon">👥</span> My Group
                </button>
              </li>

              <li>
                <button class="nav-item-btn ${this.currentRoute === 'meetings' ? 'active' : ''}" data-route="meetings">
                  <span class="nav-icon">🗓️</span> Meetings & QR
                </button>
              </li>

              ${!isLecturer ? `
                <li>
                  <button class="nav-item-btn ${this.currentRoute === 'attendance' ? 'active' : ''}" data-route="attendance">
                    <span class="nav-icon">📸</span> Check-In
                  </button>
                </li>
              ` : ''}

              <li>
                <button class="nav-item-btn ${this.currentRoute === 'contributions' ? 'active' : ''}" data-route="contributions">
                  <span class="nav-icon">📝</span> Contributions
                </button>
              </li>

              <li>
                <button class="nav-item-btn ${this.currentRoute === 'chat' ? 'active' : ''}" data-route="chat">
                  <span class="nav-icon">💬</span> Group Chat
                </button>
              </li>

              <li>
                <button class="nav-item-btn ${this.currentRoute === 'peer' ? 'active' : ''}" data-route="peer">
                  <span class="nav-icon">⭐</span> Peer Assessment
                </button>
              </li>
            </ul>
          </div>

          <div class="sidebar-footer">
            <button id="btn-reset-seed" class="btn btn-outline btn-sm" style="font-size: 0.75rem; width: 100%;" title="Reset sample test data">
              ↺ Reset Sample Data
            </button>
            <div style="font-size: 0.7rem; color: var(--text-muted); text-align: center;">
              GPPMS Semester Project &bull; v2.0
            </div>
          </div>
        </aside>

        <!-- Main Content Area -->
        <main class="app-main" id="main-content">
          <!-- Dynamic Module Views rendered here -->
        </main>
      </div>
    `;

    this.bindShellEvents();
    this.renderCurrentRoute();
  }

  bindShellEvents() {
    // Nav Route Clicks
    this.root.querySelectorAll('.nav-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const route = btn.dataset.route;
        this.navigateTo(route);
      });
    });

    // Persona Switcher
    const switcher = this.root.querySelector('#header-persona-switcher');
    switcher?.addEventListener('change', async (e) => {
      const uid = e.target.value;
      try {
        const user = await firebaseService.switchPersona(uid);
        showToast(`Logged in as ${user.name}`, 'info');
        if (user.role === 'lecturer' && this.currentRoute === 'dashboard') {
          this.currentRoute = 'lecturer';
        } else if (user.role !== 'lecturer' && this.currentRoute === 'lecturer') {
          this.currentRoute = 'dashboard';
        }
        this.renderShell();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Logout
    this.root.querySelector('#btn-logout')?.addEventListener('click', async () => {
      await firebaseService.logout();
      showToast('Signed out of GPPMS.', 'info');
    });

    // Reset Seed Data
    this.root.querySelector('#btn-reset-seed')?.addEventListener('click', () => {
      if (confirm('Reset database to clean initial proposal seed data?')) {
        firebaseService.resetData();
        showToast('Database reset to fresh proposal dataset.', 'success');
        this.renderShell();
      }
    });
  }

  navigateTo(route) {
    this.currentRoute = route;
    this.root.querySelectorAll('.nav-item-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.route === route);
    });
    this.renderCurrentRoute();
  }

  renderCurrentRoute() {
    if (this.activeModuleInstance && this.activeModuleInstance.destroy) {
      this.activeModuleInstance.destroy();
    }

    const mainContainer = document.getElementById('main-content');
    if (!mainContainer) return;

    switch (this.currentRoute) {
      case 'dashboard':
        this.activeModuleInstance = new DashboardModule(this.currentUser, (route) => this.navigateTo(route));
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'groups':
        this.activeModuleInstance = new GroupsModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'meetings':
        this.activeModuleInstance = new MeetingsModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'attendance':
        this.activeModuleInstance = new AttendanceModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'contributions':
        this.activeModuleInstance = new ContributionsModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'chat':
        this.activeModuleInstance = new ChatModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'lecturer':
        this.activeModuleInstance = new LecturerModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      case 'peer':
        this.activeModuleInstance = new PeerModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      default:
        mainContainer.innerHTML = `<h2>Page Not Found</h2>`;
    }
  }
}

// Bootstrap Application on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  new App();
});

