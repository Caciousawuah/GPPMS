// Utility functions and UI helpers for GPPMS
(function (GPPMS) {

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateCode(prefix = 'GP', length = 4) {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${result}`;
}

function formatDateTime(dateInput) {
  if (!dateInput) return '-';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }) + ' ' + d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function formatDate(dateInput) {
  if (!dateInput) return '-';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatTime(dateInput) {
  if (!dateInput) return '-';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function calculateDuration(startInput, endInput) {
  if (!startInput || !endInput) return 'In progress';
  const start = new Date(startInput).getTime();
  const end = new Date(endInput).getTime();
  const diffMs = Math.max(0, end - start);
  const totalMins = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(totalMins / 60);
  const minutes = totalMins % 60;

  if (hours > 0) {
    return `${hours} hr ${minutes} min`;
  }
  return `${minutes} min`;
}

function showToast(message, type = 'info', duration = 4000) {
  let toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : type === 'warning' ? '⚠' : 'ℹ';
  toast.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-message">${escapeHtml(message)}</div>
    <button class="toast-close" aria-label="Close">&times;</button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.remove();
  });

  toastContainer.appendChild(toast);

  // Animate in
  setTimeout(() => toast.classList.add('show'), 10);

  // Auto remove
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Synthetic beep using Web Audio API for interactive feedback
function playChime(success = true) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (success) {
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else {
      osc.frequency.setValueAtTime(260, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch (e) {
    // Audio context not allowed or supported, ignore
  }
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.classList.add('modal-open');
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.classList.remove('modal-open');
  }
}

// Pure SVG Circular Score Ring (0-100)
function renderScoreRingSVG(score, size = 96) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;
  const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#0d9488' : pct >= 50 ? '#f59e0b' : '#ef4444';

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;">
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="var(--border-color)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
        stroke-linecap="round" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle"
        font-size="${Math.round(size * 0.24)}" font-weight="800" fill="currentColor">${pct}</text>
    </svg>
  `;
}

// Pure SVG Horizontal Bar Chart for Member Comparison
function renderBarChartSVG(items) {
  if (!items || items.length === 0) {
    return '<div style="color:var(--text-muted);font-size:0.85rem;">No member data to chart.</div>';
  }
  const rowH = 38;
  const width = 460;
  const height = items.length * rowH + 16;
  const labelW = 135;
  const barMaxW = width - labelW - 55;

  const rows = items.map((item, idx) => {
    const y = idx * rowH + 10;
    const val = Math.max(0, Math.min(100, Number(item.value) || 0));
    const barW = Math.max(4, (val / 100) * barMaxW);
    const color = val >= 80 ? '#10b981' : val >= 60 ? '#0d9488' : val >= 50 ? '#f59e0b' : '#ef4444';
    const shortLabel = item.label.length > 18 ? item.label.slice(0, 17) + '…' : item.label;

    return `
      <g>
        <text x="0" y="${y + 16}" font-size="12" font-weight="600" fill="var(--text-main)">${escapeHtml(shortLabel)}</text>
        <rect x="${labelW}" y="${y + 4}" width="${barMaxW}" height="16" rx="8" fill="var(--border-color)" opacity="0.5"/>
        <rect x="${labelW}" y="${y + 4}" width="${barW.toFixed(1)}" height="16" rx="8" fill="${color}"/>
        <text x="${labelW + barMaxW + 8}" y="${y + 16}" font-size="12" font-weight="700" fill="var(--text-main)">${val}%</text>
      </g>
    `;
  }).join('');

  return `<svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">${rows}</svg>`;
}

// Pure SVG Attendance Trend Chart
function renderTrendChartSVG(points) {
  if (!points || points.length === 0) {
    return '<div style="color:var(--text-muted);font-size:0.85rem;">No meeting trend data yet.</div>';
  }
  const width = 460;
  const height = 160;
  const padL = 34;
  const padR = 20;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
    const val = Math.max(0, Math.min(100, Number(p.value) || 0));
    const y = padT + plotH - (val / 100) * plotH;
    return { x, y, val, label: p.label };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = coords.length > 1
    ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${padT + plotH} L ${coords[0].x.toFixed(1)} ${padT + plotH} Z`
    : '';

  return `
    <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">
      <line x1="${padL}" y1="${padT}" x2="${padL + plotW}" y2="${padT}" stroke="var(--border-color)" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${padT + plotH / 2}" x2="${padL + plotW}" y2="${padT + plotH / 2}" stroke="var(--border-color)" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--border-color)"/>
      <text x="4" y="${padT + 4}" font-size="10" fill="var(--text-muted)">100%</text>
      <text x="8" y="${padT + plotH / 2 + 4}" font-size="10" fill="var(--text-muted)">50%</text>
      <text x="14" y="${padT + plotH + 4}" font-size="10" fill="var(--text-muted)">0%</text>
      ${areaPath ? `<path d="${areaPath}" fill="rgba(13, 148, 136, 0.14)"/>` : ''}
      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="#0d9488" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${coords.map(c => `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
        <text x="${c.x.toFixed(1)}" y="${c.y - 9}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-main)">${c.val}%</text>
        <text x="${c.x.toFixed(1)}" y="${height - 6}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${escapeHtml(c.label)}</text>
      `).join('')}
    </svg>
  `;
}

GPPMS.escapeHtml = escapeHtml;
GPPMS.generateCode = generateCode;
GPPMS.formatDateTime = formatDateTime;
GPPMS.formatDate = formatDate;
GPPMS.formatTime = formatTime;
GPPMS.calculateDuration = calculateDuration;
GPPMS.showToast = showToast;
GPPMS.playChime = playChime;
GPPMS.openModal = openModal;
GPPMS.closeModal = closeModal;
GPPMS.renderScoreRingSVG = renderScoreRingSVG;
GPPMS.renderBarChartSVG = renderBarChartSVG;
GPPMS.renderTrendChartSVG = renderTrendChartSVG;
})(window.GPPMS = window.GPPMS || {});

