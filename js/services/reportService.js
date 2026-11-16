// Participation Analytics & Report Generation Service
// Implements FR-LEC-01, FR-LEC-02, FR-LEC-03, FR-LEC-04, FR-LEC-09, FR-LEC-10

import { firebaseService } from './firebaseService.js';
import { APP_CONFIG } from '../config.js';
import { formatDate, formatTime, calculateDuration } from '../utils/helpers.js';

export class ReportService {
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
        isLowParticipation
      };
    });

    const avgAttendance = memberStats.length > 0
      ? Math.round(memberStats.reduce((acc, m) => acc + m.attendanceRate, 0) / memberStats.length)
      : 0;

    const lowParticipationCount = memberStats.filter(m => m.isLowParticipation).length;

    return {
      group,
      totalMeetings,
      membersCount: members.length,
      avgAttendance,
      lowParticipationCount,
      memberStats,
      contributionsCount: contributions.length,
      tasksCount: tasks.length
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
      'Participation Status'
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
      m.isLowParticipation ? '"Low Participation Warning"' : '"Active"'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GPPMS_${stats.group?.groupName.replace(/\s+/g, '_')}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export const reportService = new ReportService();

