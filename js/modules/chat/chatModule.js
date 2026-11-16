// Integrated Group Chat Module (FR-CHAT-01 to 06)

import { firebaseService } from '../../services/firebaseService.js';
import { chatService } from '../../services/chatService.js';
import { showToast, escapeHtml, formatTime } from '../../utils/helpers.js';

export class ChatModule {
  constructor(currentUser) {
    this.currentUser = currentUser;
    this.unsubscribe = null;
  }

  destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }

  render(container) {
    this.destroy();
    const groupId = this.currentUser.groupId || 'grp-43';
    const group = firebaseService.getDoc('groups', groupId);
    const isLeader = this.currentUser.role === 'leader';
    const isLecturer = this.currentUser.role === 'lecturer';

    container.innerHTML = `
      <div class="page-header" style="margin-bottom: 1rem;">
        <div>
          <h1 class="page-title">Group Collaboration Chat</h1>
          <p class="page-subtitle">Centralized communication stream for announcements, documents and meeting reminders</p>
        </div>
      </div>

      <div class="chat-room-container">
        <!-- Chat Header -->
        <div class="chat-room-header">
          <div class="chat-room-meta">
            <h2 class="chat-room-title">${escapeHtml(group?.groupName || 'Group 04 Chat')}</h2>
            <span class="chat-room-subtitle">Members only &bull; Real-time synchronized</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span class="badge badge-primary">Active Channel</span>
          </div>
        </div>

        <!-- Messages Stream -->
        <div class="chat-messages-stream" id="chat-messages-stream">
          <div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 1rem;">
            Connecting to group communication channel...
          </div>
        </div>

        <!-- Chat Input Bar -->
        <form id="form-chat-send" class="chat-input-bar">
          <input 
            type="text" 
            id="input-chat-text" 
            class="chat-input-control" 
            placeholder="Type a message or share an update with the group..." 
            autocomplete="off"
            required
          >
          
          ${(isLeader || isLecturer) ? `
            <label class="chat-announcement-toggle" title="Highlight message as official pinned announcement">
              <input type="checkbox" id="check-is-announcement">
              <span>📢 Announcement</span>
            </label>
          ` : ''}

          <button type="submit" class="btn btn-primary" style="border-radius: var(--radius-full); padding: 0.65rem 1.25rem;">
            Send
          </button>
        </form>
      </div>
    `;

    this.bindEvents(container, groupId);
  }

  bindEvents(container, groupId) {
    const stream = container.querySelector('#chat-messages-stream');
    const form = container.querySelector('#form-chat-send');
    const input = container.querySelector('#input-chat-text');
    const announcementCheck = container.querySelector('#check-is-announcement');

    // Subscribe to real-time chat (FR-CHAT-06)
    this.unsubscribe = chatService.onGroupMessages(groupId, (messages) => {
      if (!stream) return;
      if (messages.length === 0) {
        stream.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; margin-top: 2rem;">No messages yet. Send a greeting to initiate discussion!</div>`;
        return;
      }

      stream.innerHTML = messages.map(msg => {
        const isMe = msg.senderId === this.currentUser.uid;
        const isLeader = msg.senderRole === 'leader';
        const isAnnounce = Boolean(msg.isAnnouncement);

        return `
          <div class="chat-message-row ${isMe ? 'me' : 'other'} ${isAnnounce ? 'is-announcement' : ''}">
            <div class="chat-sender-info">
              <span>${escapeHtml(msg.senderName)}</span>
              ${isLeader ? '<span class="badge badge-warning" style="font-size: 0.6rem; padding: 1px 5px;">Leader</span>' : ''}
              ${isAnnounce ? '<span class="badge badge-primary" style="font-size: 0.6rem; padding: 1px 5px;">Announcement</span>' : ''}
            </div>
            <div class="chat-message-bubble">
              <div>${escapeHtml(msg.text)}</div>
              ${msg.attachmentName ? `
                <div class="chat-attachment-pill">
                  📎 <a href="${msg.attachmentUrl}" target="_blank" style="color: inherit; text-decoration: underline;">${escapeHtml(msg.attachmentName)}</a>
                </div>
              ` : ''}
              <div class="chat-timestamp" style="${isMe ? 'color: rgba(255,255,255,0.8);' : ''}">${formatTime(msg.createdAt)}</div>
            </div>
          </div>
        `;
      }).join('');

      // Auto scroll to bottom
      stream.scrollTop = stream.scrollHeight;
    });

    // Send message handler
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      const isAnnouncement = announcementCheck ? announcementCheck.checked : false;

      if (!text) return;

      try {
        await chatService.sendMessage(groupId, this.currentUser, text, null, isAnnouncement);
        input.value = '';
        if (announcementCheck) announcementCheck.checked = false;
        input.focus();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
}

