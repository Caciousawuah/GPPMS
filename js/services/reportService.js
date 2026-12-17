// Participation Analytics & Report Generation Service
// Implements FR-LEC-01, FR-LEC-02, FR-LEC-03, FR-LEC-04, FR-LEC-09, FR-LEC-10
(function (GPPMS) {
const { firebaseService, APP_CONFIG } = GPPMS;

class ReportService {
  // Calculate comprehensive group participation statistics
  getGroupParticipationStats(groupId) {
    const group = firebaseService.getDoc('groups', groupId);
    const members = firebaseService.getCollection('members', m => m.groupId === groupId);
    const meetings = firebaseService.getCollection('meetings', m => m.groupId === groupId);
    const allAttendance = firebaseService.getCollection('attendance', a => a.groupId === groupId);
    const contributions = firebaseService.getCollection('contributions', c => c.groupId === groupId);
    const tasks = firebaseService.getCollection('tasks', t => t.groupId === groupId);
    const peerRatings = firebaseService.getCollection('peerAssessments', p => p.groupId === groupId);

    const totalMeetings = meetings.length || 1;
    const maxApprovedInGroup = Math.max(1, ...members.map(m =>
      contributions.filter(c => c.authorId === m.uid && c.status === 'Approved').length
    ));

    const memberStats = members.map(member => {
      const memberAttendance = allAttendance.filter(a => a.userId === member.uid);
      const attendedCount = memberAttendance.length;
      const attendanceRate = Math.round((attendedCount / totalMeetings) * 100);

      const memberContribs = contributions.filter(c => c.authorId === member.uid);
      const approvedContribs = memberContribs.filter(c => c.status === 'Approved').length;
      const pendingContribs = memberContribs.filter(c => c.status === 'Pending').length;
      const rejectedContribs = memberContribs.filter(c => c.status === 'Rejected').length;

      const memberTasks = tasks.filter(t => t.assignedTo === member.uid);
      const completedTasks = memberTasks.filter(t => t.status === 'Completed').length;

      const memberPeerRatings = peerRatings.filter(p => p.assessedId === member.uid);
      const avgPeerScore = memberPeerRatings.length > 0
        ? (memberPeerRatings.reduce((sum, p) => sum + Number(p.score || 0), 0) / memberPeerRatings.length).toFixed(1)
        : 'N/A';

      const isLowParticipation = attendanceRate < APP_CONFIG.attendanceThresholdLow;

      // Weighted Individual Participation Fairness Score (0-100)
      // 40% Attendance + 35% Approved Contributions & Tasks + 25% Peer Rating
      const attPoints = Math.round((attendanceRate / 100) * 40);
      const contribPoints = Math.round((approvedContribs / maxApprovedInGroup) * 20);
      const taskRate = memberTasks.length > 0 ? completedTasks / memberTasks.length : (approvedContribs > 0 ? 1 : 0);
      const taskPoints = Math.round(taskRate * 15);
      const peerPoints = avgPeerScore !== 'N/A' ? Math.round((Number(avgPeerScore) / 5) * 25) : 15;
      const participationScore = Math.min(100, attPoints + contribPoints + taskPoints + peerPoints);
      const scoreTier = participationScore >= 85 ? 'Exemplary' : participationScore >= 70 ? 'Active' : participationScore >= 50 ? 'Needs Attention' : 'At Risk';

      return {
        uid: member.uid,
        name: member.name,
        indexNumber: member.indexNumber || '-',
        email: member.email,
        isLeader: member.isLeader,
        attendedCount,
        totalMeetings,
        attendanceRate,
        totalContributions: memberContribs.length,
        approvedContribs,
        pendingContribs,
        rejectedContribs,
        completedTasks,
        totalTasks: memberTasks.length,
        avgPeerScore,
        isLowParticipation,
        participationScore,
        scoreTier,
        scoreBreakdown: { attPoints, workPoints: contribPoints + taskPoints, peerPoints }
      };
    });

    const avgAttendance = memberStats.length > 0
      ? Math.round(memberStats.reduce((acc, m) => acc + m.attendanceRate, 0) / memberStats.length)
      : 0;

    const lowParticipationCount = memberStats.filter(m => m.isLowParticipation).length;
    const attendanceTrend = meetings
      .slice()
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((mtg, i) => {
        const count = allAttendance.filter(a => a.meetingId === mtg.meetingId).length;
        const pct = members.length > 0 ? Math.round((count / members.length) * 100) : 0;
        return { label: `M${i + 1}`, value: pct };
      });

    return {
      group,
      totalMeetings,
      membersCount: members.length,
      avgAttendance,
      lowParticipationCount,
      memberStats,
      contributionsCount: contributions.length,
      tasksCount: tasks.length,
      attendanceTrend
    };
  }

  // Export CSV of participation report (FR-LEC-10)
  exportGroupReportCSV(groupId) {
    const stats = this.getGroupParticipationStats(groupId);
    const headers = [
      'Student Name',
      'Index Number',
      'Email',
      'Role',
      'Attendance Count',
      'Total Meetings',
      'Attendance Rate (%)',
      'Approved Contributions',
      'Pending Contributions',
      'Completed Tasks',
      'Avg Peer Rating',
      'Fairness Score (0-100)',
      'Participation Tier'
    ];

    const rows = stats.memberStats.map(m => [
      `"${m.name}"`,
      `"${m.indexNumber}"`,
      `"${m.email}"`,
      m.isLeader ? '"Group Leader"' : '"Member"',
      m.attendedCount,
      m.totalMeetings,
      `${m.attendanceRate}%`,
      m.approvedContribs,
      m.pendingContribs,
      `${m.completedTasks}/${m.totalTasks}`,
      m.avgPeerScore,
      m.participationScore,
      `"${m.scoreTier}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GPPMS_${(stats.group?.groupName || groupId).replace(/\s+/g, '_')}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

GPPMS.ReportService = ReportService;
GPPMS.reportService = new ReportService();
})(window.GPPMS = window.GPPMS || {});

