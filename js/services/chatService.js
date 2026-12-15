// Integrated Group Chat Service
// Implements FR-CHAT-01 through FR-CHAT-06
(function (GPPMS) {
const { firebaseService } = GPPMS;

class ChatService {
  // FR-CHAT-02, 04, 05: Send message or announcement
  async sendMessage(groupId, sender, text, fileAttachment = null, isAnnouncement = false) {
    if (!text.trim() && !fileAttachment) {
      throw new Error('Message cannot be empty.');
    }

    const messageId = 'msg-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
    const message = {
      messageId,
      groupId,
      senderId: sender.uid,
      senderName: sender.name,
      senderRole: sender.role || 'student',
      text: text.trim(),
      attachmentName: fileAttachment ? fileAttachment.name : null,
      attachmentUrl: fileAttachment ? fileAttachment.dataUrl || `#attachment-${fileAttachment.name}` : null,
      isAnnouncement: Boolean(isAnnouncement),
      createdAt: new Date().toISOString()
    };

    firebaseService.setDoc('messages', messageId, message);
    return message;
  }

  // FR-CHAT-03 & FR-CHAT-06: Real-time chat listener
  onGroupMessages(groupId, callback) {
    return firebaseService.onSnapshot('messages', (allMessages) => {
      const groupMsgs = allMessages
        .filter(m => m.groupId === groupId)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      callback(groupMsgs);
    });
  }
}

GPPMS.ChatService = ChatService;
GPPMS.chatService = new ChatService();
})(window.GPPMS = window.GPPMS || {});

