// GPPMS Main Application Orchestrator & Router
(function (GPPMS) {
const {
  firebaseService,
  AuthModule,
  DashboardModule,
  GroupsModule,
  MeetingsModule,
  AttendanceModule,
  ContributionsModule,
  ChatModule,
  LecturerModule,
  PeerModule,
  TimelineModule,
  showToast,
  escapeHtml
} = GPPMS;

class App {
  constructor() {
    this.root = document.getElementById('app-root');
    this.currentUser = null;
    this.currentRoute = 'dashboard';
    this.activeModuleInstance = null;
    this.theme = localStorage.getItem('GPPMS_THEME') || 'light';
    this.applyTheme(this.theme);
    this.init();
  }

  applyTheme(theme) {
    this.theme = theme;
    localStorage.setItem('GPPMS_THEME', theme);
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  getUnreadChatCount() {
    if (!this.currentUser || this.currentRoute === 'chat') return 0;
    const groupId = this.currentUser.groupId || 'grp-43';
    const lastSeen = Number(localStorage.getItem(`GPPMS_CHAT_SEEN_${this.currentUser.uid}`) || 0);
    const msgs = firebaseService.getCollection('messages', m => m.groupId === groupId && m.senderId !== this.currentUser.uid);
    return msgs.filter(m => new Date(m.createdAt).getTime() > lastSeen).length;
  }

  markChatSeen() {
    if (!this.currentUser) return;
    localStorage.setItem(`GPPMS_CHAT_SEEN_${this.currentUser.uid}`, String(Date.now()));
  }

  getRoleNotifications() {
    if (!this.currentUser) return [];
    const alerts = [];
    const groupId = this.currentUser.groupId || 'grp-43';
    const role = this.currentUser.role;

    const openMeeting = firebaseService.getCollection('meetings', m => m.groupId === groupId && m.status === 'Open')[0];
    if (openMeeting && role !== 'lecturer') {
      const checkedIn = firebaseService.getDoc('attendance', `${openMeeting.meetingId}_${this.currentUser.uid}`);
      if (!checkedIn) {
        alerts.push({ title: `Active Meeting: ${openMeeting.title}`, sub: `Code: ${openMeeting.code} — Tap to check in`, route: 'attendance', type: 'warning' });
      }
    }

    if (role === 'leader') {
      const pending = firebaseService.getCollection('contributions', c => c.groupId === groupId && c.status === 'Pending');
      pending.forEach(c => {
        alerts.push({ title: `Review Pending: ${c.title}`, sub: `Submitted by ${c.authorName}`, route: 'contributions', type: 'info' });
      });
    } else if (role === 'student') {
      const myOpenTasks = firebaseService.getCollection('tasks', t => t.groupId === groupId && t.assignedTo === this.currentUser.uid && t.status !== 'Completed');
      myOpenTasks.forEach(t => {
        alerts.push({ title: `Task (${t.status}): ${t.title}`, sub: `Due ${t.deadline}`, route: 'contributions', type: 'info' });
      });
    } else if (role === 'lecturer') {
      const stats = GPPMS.reportService.getGroupParticipationStats(groupId);
      stats.memberStats.filter(m => m.isLowParticipation).forEach(m => {
        alerts.push({ title: `Low Attendance: ${m.name}`, sub: `${m.attendanceRate}% attendance (below 50%)`, route: 'lecturer', type: 'danger' });
      });
    }

    return alerts;
  }

  init() {
    firebaseService.onAuthStateChanged((user) => {
      this.currentUser = user;
      if (!user) {
        this.renderAuth();
      } else {
        if (user.role === 'lecturer' && this.currentRoute === 'dashboard') {
          this.currentRoute = 'lecturer';
        }
        this.renderShell();
      }
    });

    // Update DB connection pill dynamically when Firebase finishes connecting
    firebaseService.onConnectionStatusChange(({ mode }) => {
      const pill = document.getElementById('header-db-status');
      if (pill) {
        pill.className = `db-status-pill ${mode === 'firebase' ? 'live' : 'local'}`;
        pill.innerHTML = `<span class="db-dot"></span><span>${mode === 'firebase' ? 'Firebase Live' : mode === 'connecting' ? 'Connecting...' : 'Local Mode'}</span>`;
      }
    });

    // Automatically re-render active view when Firestore pushes live remote changes
    let syncTimer = null;
    firebaseService.onSnapshot('*', () => {
      if (!this.currentUser) return;
      if (this.currentRoute === 'chat') return; // ChatModule already has its own live stream listener
      if (document.querySelector('.modal-overlay.active')) return;
      const activeEl = document.activeElement;
      if (activeEl && activeEl.closest('#main-content') && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName)) {
        return;
      }
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => this.renderCurrentRoute(), 150);
    });

    // Global modal backdrop & Escape key close support
    document.addEventListener('click', (e) => {
      if (e.target.classList && e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
        document.body.classList.remove('modal-open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.currentUser) {
          this.openCommandPalette();
        }
        return;
      }
      if (e.key === 'Escape') {
        this.closeCommandPalette();
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        document.body.classList.remove('modal-open');
        this.closeMobileDrawer();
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
    const conn = firebaseService.getConnectionStatus();
    const isLive = conn.mode === 'firebase';
    const alerts = this.getRoleNotifications();
    const unreadChat = this.getUnreadChatCount();
    const activeGroup = firebaseService.getDoc('groups', this.currentUser.groupId || 'grp-43');

    this.root.innerHTML = `
      <!-- Top Navigation Header -->
      <header class="top-header">
        <div class="brand-wrapper">
          <button id="btn-mobile-menu" class="mobile-menu-btn" aria-label="Toggle Menu">
            ☰
          </button>
          <div class="brand-logo">G</div>
          <div class="brand-text-group">
            <span class="brand-title">GPPMS</span>
            <span id="header-db-status" class="db-status-pill ${isLive ? 'live' : 'local'}">
              <span class="db-dot"></span>
              <span>${isLive ? 'Firebase Live' : conn.mode === 'connecting' ? 'Connecting...' : 'Local Mode'}</span>
            </span>
          </div>
        </div>

        <div class="header-actions">
          <!-- Quick Command Palette Trigger -->
          <button id="btn-cmd-palette" class="cmd-search-btn" title="Quick Search & Actions (Ctrl+K)" aria-label="Quick Search">
            <span>🔍</span>
            <span class="cmd-label">Quick Jump</span>
            <span class="cmd-kbd">Ctrl K</span>
          </button>

          <!-- Quick Persona Switcher -->
          <div class="role-switcher-container">
            <span class="role-switcher-label">🎭 Switch:</span>
            <select id="header-persona-switcher" class="role-switcher-select" aria-label="Switch user persona">
              <option value="user-awuah-cacious" ${this.currentUser.uid === 'user-awuah-cacious' ? 'selected' : ''}>Awuah Cacious Atta (Leader)</option>
              <option value="user-rebecca" ${this.currentUser.uid === 'user-rebecca' ? 'selected' : ''}>Kudabakim Rebecca</option>
              <option value="user-isaac" ${this.currentUser.uid === 'user-isaac' ? 'selected' : ''}>Isaac Ofori</option>
              <option value="user-fred" ${this.currentUser.uid === 'user-fred' ? 'selected' : ''}>Osei Addo Fred</option>
              <option value="user-abigail" ${this.currentUser.uid === 'user-abigail' ? 'selected' : ''}>Boateng Adoma Abigail</option>
              <option value="user-lecturer" ${this.currentUser.uid === 'user-lecturer' ? 'selected' : ''}>Dr. Mensah (Lecturer)</option>
            </select>
          </div>

          <!-- Theme Toggle & Notification Bell -->
          <button id="btn-theme-toggle" class="header-icon-btn" title="Toggle Dark/Light Theme" aria-label="Toggle Theme">
            ${this.theme === 'dark' ? '☀️' : '🌙'}
          </button>

          <div class="notif-bell-wrapper">
            <button id="btn-notif-bell" class="header-icon-btn" title="Notifications" aria-label="Notifications">
              🔔
              ${alerts.length > 0 ? `<span class="notif-badge">${alerts.length}</span>` : ''}
            </button>
            <div id="notif-dropdown" class="notif-dropdown">
              <div class="notif-dropdown-header">
                <strong>Notifications</strong>
                <span class="badge badge-primary">${alerts.length}</span>
              </div>
              <div class="notif-dropdown-body">
                ${alerts.length === 0 ? `
                  <div style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.82rem;">You're all caught up!</div>
                ` : alerts.map(a => `
                  <button class="notif-item-btn" data-notif-route="${escapeHtml(a.route)}">
                    <div class="notif-item-title">${escapeHtml(a.title)}</div>
                    <div class="notif-item-sub">${escapeHtml(a.sub)}</div>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="user-profile-menu">
            <div class="user-avatar">${escapeHtml(this.currentUser.name.charAt(0))}</div>
            <div class="user-info">
              <span class="user-name">${escapeHtml(this.currentUser.name)}</span>
              <span class="user-role-label">${escapeHtml(this.currentUser.role)}</span>
            </div>
            <button id="btn-logout" class="btn btn-sm btn-header-logout" title="Sign out">
              Log out
            </button>
          </div>
        </div>
      </header>

      <!-- Mobile Drawer Backdrop -->
      <div id="sidebar-backdrop" class="sidebar-backdrop"></div>

      <!-- App Main Layout with Sidebar -->
      <div class="app-container">
        <aside class="app-sidebar" id="app-sidebar">
          <div>
            <div class="sidebar-mobile-header">
              <span style="font-weight: 700; color: var(--primary-navy);">Menu</span>
              <button id="btn-close-drawer" class="modal-close" aria-label="Close Menu">&times;</button>
            </div>
            ${activeGroup ? `
              <div class="sidebar-group-card">
                <div class="sidebar-group-label">${isLecturer ? 'Default Cohort' : 'Active Project Group'}</div>
                <div class="sidebar-group-name">${escapeHtml(activeGroup.groupName)}</div>
                <span class="sidebar-group-code">${escapeHtml(activeGroup.groupCode || activeGroup.groupId)}</span>
              </div>
            ` : ''}
            <div class="nav-section-title">Workspace</div>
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
                <button class="nav-item-btn ${this.currentRoute === 'contributions' ? 'active' : ''}" data-route="contributions">
                  <span class="nav-icon">📝</span> Contributions & Tasks
                </button>
              </li>

              <li>
                <button class="nav-item-btn ${this.currentRoute === 'timeline' ? 'active' : ''}" data-route="timeline">
                  <span class="nav-icon">🧭</span> Timeline & Audit
                </button>
              </li>
            </ul>

            <div class="nav-section-title" style="margin-top: 0.9rem;">Collaboration</div>
            <ul class="nav-links">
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
                <button class="nav-item-btn ${this.currentRoute === 'chat' ? 'active' : ''}" data-route="chat">
                  <span class="nav-icon">💬</span> Group Chat
                  ${unreadChat > 0 ? `<span class="badge badge-danger" style="margin-left:auto;font-size:0.68rem;">${unreadChat}</span>` : ''}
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
              GPPMS Platform &bull; v2.0
            </div>
          </div>
        </aside>

        <!-- Main Content Area -->
        <main class="app-main" id="main-content"></main>
      </div>

      <!-- Mobile Bottom Navigation Bar -->
      <nav class="mobile-bottom-nav" aria-label="Mobile Navigation">
        ${!isLecturer ? `
          <button class="mobile-nav-btn ${this.currentRoute === 'dashboard' ? 'active' : ''}" data-route="dashboard">
            <span>📊</span><small>Home</small>
          </button>
        ` : `
          <button class="mobile-nav-btn ${this.currentRoute === 'lecturer' ? 'active' : ''}" data-route="lecturer">
            <span>📈</span><small>Overview</small>
          </button>
        `}
        <button class="mobile-nav-btn ${this.currentRoute === 'meetings' ? 'active' : ''}" data-route="meetings">
          <span>🗓️</span><small>Meetings</small>
        </button>
        ${!isLecturer ? `
          <button class="mobile-nav-btn ${this.currentRoute === 'attendance' ? 'active' : ''}" data-route="attendance">
            <span>📸</span><small>Check-In</small>
          </button>
        ` : `
          <button class="mobile-nav-btn ${this.currentRoute === 'groups' ? 'active' : ''}" data-route="groups">
            <span>👥</span><small>Groups</small>
          </button>
        `}
        <button class="mobile-nav-btn ${this.currentRoute === 'contributions' ? 'active' : ''}" data-route="contributions">
          <span>📝</span><small>Work</small>
        </button>
        <button class="mobile-nav-btn ${this.currentRoute === 'chat' ? 'active' : ''}" data-route="chat">
          <span>💬</span><small>Chat</small>
        </button>
      </nav>

      <!-- Quick Command Palette Overlay -->
      <div id="cmd-palette-overlay" class="cmd-palette-overlay" role="dialog" aria-modal="true" aria-label="Quick Command Palette">
        <div class="cmd-palette-dialog">
          <div class="cmd-palette-input-wrap">
            <span>🔍</span>
            <input type="text" id="cmd-palette-input" class="cmd-palette-input" placeholder="Search pages, tasks, contributions, or actions...">
            <button type="button" id="btn-close-cmd" class="modal-close" style="font-size: 1.2rem;">&times;</button>
          </div>
          <div id="cmd-palette-results" class="cmd-palette-results"></div>
          <div class="cmd-palette-footer">
            <span>Jump to modules, tasks, or switch theme</span>
            <span>ESC to close</span>
          </div>
        </div>
      </div>
    `;

    this.bindShellEvents();
    this.renderCurrentRoute();
  }

  openMobileDrawer() {
    document.getElementById('app-sidebar')?.classList.add('open');
    document.getElementById('sidebar-backdrop')?.classList.add('active');
    document.body.classList.add('modal-open');
  }

  closeMobileDrawer() {
    document.getElementById('app-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('active');
    document.body.classList.remove('modal-open');
  }

  bindShellEvents() {
    this.root.querySelector('#btn-mobile-menu')?.addEventListener('click', () => this.openMobileDrawer());
    this.root.querySelector('#btn-close-drawer')?.addEventListener('click', () => this.closeMobileDrawer());
    this.root.querySelector('#sidebar-backdrop')?.addEventListener('click', () => this.closeMobileDrawer());

    this.root.querySelectorAll('.nav-item-btn, .mobile-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const route = btn.dataset.route;
        this.closeMobileDrawer();
        this.navigateTo(route);
      });
    });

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

    this.root.querySelector('#btn-cmd-palette')?.addEventListener('click', () => this.openCommandPalette());
    this.root.querySelector('#btn-close-cmd')?.addEventListener('click', () => this.closeCommandPalette());
    this.root.querySelector('#cmd-palette-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'cmd-palette-overlay') this.closeCommandPalette();
    });
    this.root.querySelector('#cmd-palette-input')?.addEventListener('input', (e) => {
      this.renderCommandResults(e.target.value);
    });

    this.root.querySelector('#btn-theme-toggle')?.addEventListener('click', () => {
      const next = this.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(next);
      const btn = this.root.querySelector('#btn-theme-toggle');
      if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
    });

    const bellBtn = this.root.querySelector('#btn-notif-bell');
    const dropdown = this.root.querySelector('#notif-dropdown');
    bellBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown?.classList.toggle('open');
    });

    this.root.querySelectorAll('.notif-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        dropdown?.classList.remove('open');
        this.navigateTo(btn.dataset.notifRoute);
      });
    });

    document.addEventListener('click', () => dropdown?.classList.remove('open'), { once: false });

    this.root.querySelector('#btn-logout')?.addEventListener('click', async () => {
      await firebaseService.logout();
      showToast('Signed out of GPPMS.', 'info');
    });

    this.root.querySelector('#btn-reset-seed')?.addEventListener('click', async () => {
      if (confirm('Reset database to clean initial Group 43 seed data?')) {
        await firebaseService.resetData();
        showToast('Database reset to fresh seed dataset.', 'success');
        this.renderShell();
      }
    });
  }

  navigateTo(route) {
    this.currentRoute = route;
    if (route === 'chat') {
      this.markChatSeen();
    }
    this.root.querySelectorAll('.nav-item-btn, .mobile-nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.route === route);
    });
    this.renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

      case 'timeline':
        this.activeModuleInstance = new TimelineModule(this.currentUser);
        this.activeModuleInstance.render(mainContainer);
        break;

      default:
        mainContainer.innerHTML = `<div class="card"><div class="card-body"><h2>Page Not Found</h2></div></div>`;
    }
  }

  openCommandPalette() {
    const overlay = document.getElementById('cmd-palette-overlay');
    const input = document.getElementById('cmd-palette-input');
    if (!overlay || !input) return;
    overlay.classList.add('active');
    input.value = '';
    this.renderCommandResults('');
    setTimeout(() => input.focus(), 20);
  }

  closeCommandPalette() {
    document.getElementById('cmd-palette-overlay')?.classList.remove('active');
  }

  renderCommandResults(query) {
    const resultsEl = document.getElementById('cmd-palette-results');
    if (!resultsEl || !this.currentUser) return;
    const q = (query || '').trim().toLowerCase();
    const isLecturer = this.currentUser.role === 'lecturer';
    const groupId = this.currentUser.groupId || 'grp-43';

    const items = [
      !isLecturer
        ? { icon: '📊', title: 'Go to Dashboard', sub: 'Personal fairness score & overview', action: () => this.navigateTo('dashboard') }
        : { icon: '📈', title: 'Go to Lecturer Overview', sub: 'Cohort analytics & SMS alerts', action: () => this.navigateTo('lecturer') },
      { icon: '👥', title: 'My Group & Roster', sub: 'Members, invite code & roles', action: () => this.navigateTo('groups') },
      { icon: '📝', title: 'Contributions & Kanban Tasks', sub: 'Submit work, review artifacts & track tasks', action: () => this.navigateTo('contributions') },
      { icon: '🧭', title: 'Project Timeline & Audit Log', sub: 'Milestones & verifiable activity trail', action: () => this.navigateTo('timeline') },
      { icon: '🗓️', title: 'Meetings & Smart QR', sub: 'Start session, view QR code & minutes', action: () => this.navigateTo('meetings') },
      ...(!isLecturer ? [{ icon: '📸', title: 'Meeting Check-In', sub: 'Scan QR or enter meeting code', action: () => this.navigateTo('attendance') }] : []),
      { icon: '💬', title: 'Group Chat', sub: 'Team stream & announcements', action: () => this.navigateTo('chat') },
      { icon: '⭐', title: 'Peer Assessment', sub: 'Confidential teammate evaluation', action: () => this.navigateTo('peer') },
      {
        icon: this.theme === 'dark' ? '☀️' : '🌙',
        title: `Switch to ${this.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        sub: 'Toggle application appearance',
        action: () => {
          const next = this.theme === 'dark' ? 'light' : 'dark';
          this.applyTheme(next);
          const btn = document.getElementById('btn-theme-toggle');
          if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
        }
      }
    ];

    // Add live tasks & contributions to search results
    firebaseService.getCollection('tasks', t => t.groupId === groupId).forEach(t => {
      items.push({
        icon: '✅',
        title: `Task: ${t.title}`,
        sub: `${t.assignedToName} • ${t.status} • Due ${t.deadline}`,
        action: () => this.navigateTo('contributions')
      });
    });

    firebaseService.getCollection('contributions', c => c.groupId === groupId).forEach(c => {
      items.push({
        icon: '📄',
        title: `Contribution: ${c.title}`,
        sub: `By ${c.authorName} • ${c.status}`,
        action: () => this.navigateTo('contributions')
      });
    });

    const filtered = q
      ? items.filter(i => i.title.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q))
      : items.slice(0, 9);

    if (filtered.length === 0) {
      resultsEl.innerHTML = `<div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.85rem;">No matching pages, tasks, or contributions found.</div>`;
      return;
    }

    resultsEl.innerHTML = filtered.slice(0, 12).map((item, idx) => `
      <button type="button" class="cmd-palette-item" data-cmd-idx="${idx}">
        <div class="cmd-palette-item-left">
          <span style="font-size: 1.1rem;">${item.icon}</span>
          <div>
            <div class="cmd-palette-item-title">${escapeHtml(item.title)}</div>
            <div class="cmd-palette-item-sub">${escapeHtml(item.sub)}</div>
          </div>
        </div>
        <span style="font-size: 0.72rem; color: var(--text-muted);">↵</span>
      </button>
    `).join('');

    resultsEl.querySelectorAll('.cmd-palette-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = filtered[Number(btn.dataset.cmdIdx)];
        this.closeCommandPalette();
        if (chosen && chosen.action) chosen.action();
      });
    });
  }
}

function bootApp() {
  try {
    new App();
  } catch (err) {
    console.error('GPPMS Boot Error:', err);
    const root = document.getElementById('app-root');
    if (root) {
      root.innerHTML = `<div style="padding:2rem;font-family:sans-serif;color:#991b1b;"><h2>GPPMS failed to load</h2><p>${String(err.message || err)}</p></div>`;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}
})(window.GPPMS = window.GPPMS || {});
