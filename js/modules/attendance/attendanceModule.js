// Student Meeting Check-in & Verification Module (FR-ATT-04 to 08)

import { firebaseService } from '../../services/firebaseService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { QRScanner } from '../../utils/qrscanner.js';
import { showToast, playChime, escapeHtml, formatTime, calculateDuration } from '../../utils/helpers.js';

export class AttendanceModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
    this.scanner = null;
    this.capturedSelfieData = null;
  }

  destroy() {
    if (this.scanner) {
      this.scanner.stopCamera();
    }
  }

  render(container) {
    this.destroy();
    const groupId = this.currentUser.groupId || 'grp-43';
    const activeMeeting = firebaseService.getCollection('meetings', m => m.groupId === groupId && m.status === 'Open')[0] || null;

    // Check if current user already checked in to active meeting
    let currentAttendance = null;
    if (activeMeeting) {
      currentAttendance = firebaseService.getDoc('attendance', `${activeMeeting.meetingId}_${this.currentUser.uid}`);
    }

    // Historical attendance records for this student
    const myHistory = firebaseService.getCollection('attendance', a => a.userId === this.currentUser.uid);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Meeting Check-In</h1>
          <p class="page-subtitle">Scan group meeting QR code or enter session code with optional selfie verification</p>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr; max-width: 540px; margin: 0 auto;">
        ${currentAttendance ? `
          <!-- Already Checked In Card -->
          <div class="card" style="border-top: 4px solid var(--status-success); text-align: center; padding: 2rem 1.5rem;">
            <div style="width: 56px; height: 56px; border-radius: 50%; background-color: var(--status-success-bg); color: var(--status-success); display: inline-flex; align-items: center; justify-content: center; font-size: 1.75rem; margin-bottom: 1rem;">
              ✓
            </div>
            <h2 style="font-size: 1.35rem; font-weight: 700; color: var(--primary-navy);">
              Checked In to Meeting
            </h2>
            <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0.25rem;">
              ${escapeHtml(activeMeeting?.title || 'Current Group Meeting')}
            </p>

            <div style="background-color: #f8fafc; border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; margin: 1.5rem 0; text-align: left;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.85rem;">
                <span style="color: var(--text-muted);">Check-in Time:</span>
                <strong style="color: var(--primary-navy);">${formatTime(currentAttendance.checkIn)}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.85rem;">
                <span style="color: var(--text-muted);">Status:</span>
                <span class="badge ${currentAttendance.checkOut ? 'badge-neutral' : 'badge-success'}">
                  ${currentAttendance.checkOut ? 'Checked Out' : 'Currently Present'}
                </span>
              </div>
              ${currentAttendance.checkOut ? `
                <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                  <span style="color: var(--text-muted);">Total Duration:</span>
                  <strong>${calculateDuration(currentAttendance.checkIn, currentAttendance.checkOut)}</strong>
                </div>
              ` : ''}
              ${currentAttendance.selfieUrl ? `
                <div style="margin-top: 0.75rem; text-align: center;">
                  <span style="font-size: 0.75rem; color: var(--text-muted); display: block; margin-bottom: 0.25rem;">Selfie Verification:</span>
                  <img src="${currentAttendance.selfieUrl}" style="width: 80px; height: 80px; border-radius: 8px; object-fit: cover; border: 2px solid var(--secondary-teal);">
                </div>
              ` : ''}
            </div>

            ${!currentAttendance.checkOut ? `
              <button id="btn-checkout-now" class="btn btn-danger btn-lg" style="width: 100%;">
                Check Out of Meeting
              </button>
            ` : `
              <div class="alert alert-info" style="font-size: 0.85rem; color: var(--text-muted);">
                You have checked out of this session. Thank you for your active participation!
              </div>
            `}
          </div>
        ` : `
          <!-- Active Check-In Card (Figure 3 Right Mockup) -->
          <div class="student-checkin-card">
            <h2 style="font-size: 1.25rem; font-weight: 700; color: var(--primary-navy); text-align: center; margin-bottom: 0.25rem;">
              Check in to Meeting
            </h2>
            <p style="font-size: 0.825rem; color: var(--text-muted); text-align: center; margin-bottom: 1.25rem;">
              Scan QR code or enter meeting access code
            </p>

            <!-- Camera Viewfinder Box -->
            <div class="camera-preview-box" id="camera-box">
              <video id="scanner-video" playsinline></video>
              <div class="camera-reticle"></div>
              <div id="camera-placeholder" style="text-align: center; padding: 1rem;">
                <div style="font-size: 2rem; margin-bottom: 0.5rem;">📷</div>
                <button type="button" id="btn-activate-camera" class="btn btn-sm btn-outline-teal">
                  Enable Camera Scanner
                </button>
                <div style="font-size: 0.7rem; color: #94a3b8; margin-top: 0.5rem;">Or type code below if camera is unavailable</div>
              </div>
            </div>

            <form id="form-checkin">
              <div class="form-group">
                <label class="form-label" style="text-align: center;">Session Code</label>
                <input 
                  type="text" 
                  id="input-checkin-code" 
                  class="form-control" 
                  placeholder="e.g. GP4-7K2M" 
                  required 
                  value="${activeMeeting?.code || ''}" 
                  style="text-align: center; font-size: 1.25rem; font-weight: 700; font-family: monospace; letter-spacing: 2px; text-transform: uppercase;"
                >
              </div>

              <!-- Optional Selfie Verification (FR-ATT-08) -->
              <div style="margin-bottom: 1.25rem; text-align: center;">
                <button type="button" id="btn-toggle-selfie" class="btn btn-sm btn-outline" style="font-size: 0.8rem;">
                  📸 Optional: Add Selfie Verification
                </button>
                <input type="file" id="input-selfie-file" accept="image/*" capture="user" style="display: none;">
                
                <div id="selfie-preview-container" style="display: none; margin-top: 0.75rem;">
                  <img id="selfie-img-preview" class="selfie-preview-thumbnail" alt="Selfie preview">
                  <div style="font-size: 0.75rem; color: var(--status-success); margin-top: 0.25rem;">Selfie attached ✓</div>
                </div>
              </div>

              <button type="submit" class="btn btn-primary btn-lg" style="width: 100%;">
                Confirm Attendance
              </button>
            </form>
          </div>
        `}
      </div>

      <!-- My Past Attendance History -->
      <div class="card" style="max-width: 780px; margin: 2rem auto 0;">
        <div class="card-header">
          <h2 class="card-title">My Attendance Records (${myHistory.length})</h2>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Meeting Session</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${myHistory.length === 0 ? `
                  <tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No attendance records yet.</td></tr>
                ` : myHistory.map(h => {
                  const meeting = firebaseService.getDoc('meetings', h.meetingId);
                  return `
                    <tr>
                      <td style="font-weight: 600;">${escapeHtml(meeting?.title || h.meetingId)}</td>
                      <td>${formatTime(h.checkIn)}</td>
                      <td>${h.checkOut ? formatTime(h.checkOut) : '-'}</td>
                      <td>${calculateDuration(h.checkIn, h.checkOut)}</td>
                      <td>
                        <span class="badge ${h.checkOut ? 'badge-success' : 'badge-warning'}">
                          ${h.checkOut ? 'Completed' : 'Checked In'}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container, activeMeeting, currentAttendance);
  }

  bindEvents(container, activeMeeting, currentAttendance) {
    // Camera activation & QR scanner
    const btnActivateCamera = container.querySelector('#btn-activate-camera');
    const placeholder = container.querySelector('#camera-placeholder');

    btnActivateCamera?.addEventListener('click', async () => {
      this.scanner = new QRScanner(
        'scanner-video',
        (scannedCode) => {
          playChime(true);
          showToast(`QR Code scanned: ${scannedCode}`, 'success');
          const codeInput = container.querySelector('#input-checkin-code');
          if (codeInput) codeInput.value = scannedCode;
        },
        (errorMsg) => {
          showToast(errorMsg, 'warning');
        }
      );

      const started = await this.scanner.startCamera();
      if (started && placeholder) {
        placeholder.style.display = 'none';
      }
    });

    // Optional Selfie trigger (FR-ATT-08)
    const btnSelfie = container.querySelector('#btn-toggle-selfie');
    const selfieInput = container.querySelector('#input-selfie-file');
    const previewContainer = container.querySelector('#selfie-preview-container');
    const previewImg = container.querySelector('#selfie-img-preview');

    btnSelfie?.addEventListener('click', () => {
      if (this.scanner && this.scanner.scanning) {
        // Take snapshot directly from camera stream
        const snapshot = this.scanner.captureSnapshot();
        if (snapshot) {
          this.capturedSelfieData = snapshot;
          previewImg.src = snapshot;
          previewContainer.style.display = 'block';
          showToast('Selfie snapshot captured from webcam!', 'success');
          return;
        }
      }
      // Fallback: trigger file picker
      selfieInput?.click();
    });

    selfieInput?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          this.capturedSelfieData = event.target.result;
          previewImg.src = event.target.result;
          previewContainer.style.display = 'block';
          showToast('Selfie uploaded successfully!', 'success');
        };
        reader.readAsDataURL(file);
      }
    });

    // Checkin submission
    container.querySelector('#form-checkin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = container.querySelector('#input-checkin-code').value.trim();
      
      try {
        await attendanceService.checkInStudent(this.currentUser, code, this.capturedSelfieData);
        playChime(true);
        showToast('Attendance successfully verified and recorded!', 'success');
        this.render(container);
      } catch (err) {
        playChime(false);
        showToast(err.message, 'error');
      }
    });

    // Checkout submission
    container.querySelector('#btn-checkout-now')?.addEventListener('click', async () => {
      if (!activeMeeting) return;
      try {
        await attendanceService.checkOutStudent(this.currentUser, activeMeeting.meetingId);
        playChime(true);
        showToast('Successfully checked out of the meeting session.', 'info');
        this.render(container);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
}

