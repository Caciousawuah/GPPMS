// Individual Contribution Tracking & Task Management Service
// Implements FR-CON-01 through FR-CON-08 and DR-04, DR-07
(function (GPPMS) {
const { firebaseService } = GPPMS;

class ContributionService {
  // FR-CON-01, 02, 08: Submit contribution
  async submitContribution(author, groupId, meetingId, title, description, fileObj = null) {
    const contributionId = 'contrib-' + Date.now().toString(36);
    const now = new Date().toISOString();

    const contribution = {
      contributionId,
      groupId,
      meetingId: meetingId || null,
      authorId: author.uid,
      authorName: author.name,
      title: title.trim(),
      description: description.trim(),
      fileName: fileObj ? fileObj.name : null,
      fileUrl: fileObj ? fileObj.dataUrl || `#file-${fileObj.name}` : null,
      fileSize: fileObj ? fileObj.size : null,
      status: 'Pending', // Pending | Approved | Rejected (DR-04)
      createdAt: now,
      reviewedBy: null,
      reviewNote: null
    };

    firebaseService.setDoc('contributions', contributionId, contribution);
    return contribution;
  }

  // FR-CON-05: Group leader approves or rejects contribution
  async reviewContribution(contributionId, reviewer, status, reviewNote = '') {
    if (!['Approved', 'Rejected'].includes(status)) {
      throw new Error('Status must be either Approved or Rejected.');
    }

    return firebaseService.updateDoc('contributions', contributionId, {
      status,
      reviewedBy: reviewer.name,
      reviewNote: reviewNote.trim(),
      reviewedAt: new Date().toISOString()
    });
  }

  // FR-CON-03: Group leader assigns task
  async createTask(groupId, assignedToUser, title, deadline, priority = 'Medium') {
    const taskId = 'task-' + Date.now().toString(36);
    const task = {
      taskId,
      groupId,
      assignedTo: assignedToUser.uid,
      assignedToName: assignedToUser.name,
      title: title.trim(),
      deadline,
      priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
      status: 'Not started', // Not started | Ongoing | Completed
      createdAt: new Date().toISOString()
    };

    firebaseService.setDoc('tasks', taskId, task);
    return task;
  }

  // FR-CON-04: Student updates task status
  async updateTaskStatus(taskId, status) {
    const validStatuses = ['Not started', 'Ongoing', 'Completed'];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    return firebaseService.updateDoc('tasks', taskId, {
      status,
      updatedAt: new Date().toISOString()
    });
  }

  // FR-CON-07: Get contributions by author or group
  getStudentContributions(studentUid) {
    return firebaseService.getCollection('contributions', c => c.authorId === studentUid);
  }

  getGroupContributions(groupId) {
    return firebaseService.getCollection('contributions', c => c.groupId === groupId);
  }

  getGroupTasks(groupId) {
    return firebaseService.getCollection('tasks', t => t.groupId === groupId);
  }
}

GPPMS.ContributionService = ContributionService;
GPPMS.contributionService = new ContributionService();
})(window.GPPMS = window.GPPMS || {});

