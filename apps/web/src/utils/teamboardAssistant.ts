import {
  mockAnnouncements,
  mockDepartments,
  mockDocumentCategories,
  mockDocuments,
  mockEmployees,
  mockFeedbackEntries,
} from '@/lib/api/mockDb';
import {
  OverviewCalendarEvent,
  OverviewDigest,
  OverviewDrilldownTarget,
  Role,
} from '@/lib/types';

export interface TeamBoardAssistantContext {
  digest: OverviewDigest;
  selectedDateKey: string;
  selectedDateLabel: string;
  selectedDayEvents: OverviewCalendarEvent[];
}

export interface TeamBoardAssistantReply {
  answer: string;
  actions: OverviewDrilldownTarget[];
}

export interface TeamBoardChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actions?: OverviewDrilldownTarget[];
}

function formatMb(bytes: number): string {
  const mb = bytes / 1_000_000;
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1000)} KB`;
}

export function answerTeamBoardQuestion(
  query: string,
  ctx: TeamBoardAssistantContext
): TeamBoardAssistantReply {
  const q = query.trim().toLowerCase();
  const { digest, selectedDateLabel, selectedDayEvents } = ctx;

  if (!q) {
    return {
      answer:
        'Ask about department headcount, pinned announcements, recent document uploads, or activity on a selected calendar date.',
      actions: [
        { route: '/directory', label: 'Open Directory' },
        { route: '/announcements', label: 'Open Notices' },
      ],
    };
  }

  // 1. Specific department match
  const matchedDept = mockDepartments.find((d) =>
    q.includes(d.name.toLowerCase()) ||
    q.includes(d.name.split(' ')[0].toLowerCase())
  );
  if (matchedDept) {
    const members = mockEmployees.filter(
      (e) => e.departmentId === matchedDept.id && e.user.isActive
    );
    const notices = mockAnnouncements.filter(
      (a) => a.departmentId === matchedDept.id
    );
    const sampleNames = members
      .slice(0, 3)
      .map((m) => `${m.firstName} ${m.lastName}`)
      .join(', ');
    return {
      answer: `${matchedDept.name} has ${members.length} active teammates${
        sampleNames ? ` (including ${sampleNames})` : ''
      } and ${notices.length} department ${
        notices.length === 1 ? 'announcement' : 'announcements'
      }.`,
      actions: [
        {
          route: '/directory',
          departmentId: matchedDept.id,
          label: `View ${matchedDept.name} Team`,
        },
        {
          route: '/announcements',
          departmentId: matchedDept.id,
          label: `${matchedDept.name} Notices`,
        },
      ],
    };
  }

  // 2. Specific teammate lookup
  const matchedEmployee = mockEmployees.find((e) => {
    const full = `${e.firstName} ${e.lastName}`.toLowerCase();
    return (
      q.includes(full) ||
      q.includes(e.firstName.toLowerCase()) ||
      q.includes(e.lastName.toLowerCase())
    );
  });
  if (matchedEmployee) {
    const fullName = `${matchedEmployee.firstName} ${matchedEmployee.lastName}`;
    return {
      answer: `${fullName} is ${matchedEmployee.jobTitle} in ${
        matchedEmployee.department.name
      } (${matchedEmployee.user.role} · ${
        matchedEmployee.user.isActive ? 'Active' : 'Inactive'
      }). Reachable at ${matchedEmployee.user.email}.`,
      actions: [
        {
          route: '/directory',
          search: fullName,
          label: `Open ${matchedEmployee.firstName}'s Profile`,
        },
        {
          route: '/directory',
          departmentId: matchedEmployee.departmentId,
          label: `View ${matchedEmployee.department.name}`,
        },
      ],
    };
  }

  // 3. Calendar / selected day queries
  if (
    q.includes('day') ||
    q.includes('date') ||
    q.includes('calendar') ||
    q.includes('today') ||
    q.includes('schedule') ||
    q.includes('event')
  ) {
    if (selectedDayEvents.length === 0) {
      return {
        answer: `No workspace events are logged on ${selectedDateLabel}. Select another marked date on the calendar or browse recent announcements and uploads.`,
        actions: [
          { route: '/announcements', label: 'Browse Notices' },
          { route: '/documents', label: 'Browse Files' },
        ],
      };
    }
    const summaryList = selectedDayEvents
      .slice(0, 3)
      .map((ev) => `${ev.typeLabel}: ${ev.title}`)
      .join(' · ');
    return {
      answer: `${selectedDateLabel} recorded ${selectedDayEvents.length} ${
        selectedDayEvents.length === 1 ? 'event' : 'events'
      }: ${summaryList}.`,
      actions: selectedDayEvents.slice(0, 2).map((ev) => ev.drilldown),
    };
  }

  // 4. Announcements & pinned notices
  if (
    q.includes('notice') ||
    q.includes('announce') ||
    q.includes('pin') ||
    q.includes('news') ||
    q.includes('update') ||
    q.includes('post')
  ) {
    const sortedNotices = [...mockAnnouncements].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    const pinned = sortedNotices.filter((n) => n.isPinned);
    const headlines = (pinned.length > 0 ? pinned : sortedNotices)
      .slice(0, 2)
      .map((n) => `"${n.title}"`)
      .join(' and ');
    return {
      answer: `There are ${digest.pinnedNoticesCount} pinned notices out of ${sortedNotices.length} total announcements. Top highlights: ${headlines}.`,
      actions: [
        {
          route: '/announcements',
          pinnedOnly: true,
          label: 'View Pinned Notices',
        },
        {
          route: '/announcements',
          label: 'All Announcements',
        },
      ],
    };
  }

  // 5. Documents & storage
  if (
    q.includes('doc') ||
    q.includes('file') ||
    q.includes('storage') ||
    q.includes('pdf') ||
    q.includes('upload') ||
    q.includes('policy') ||
    q.includes('handbook')
  ) {
    const latestDoc = [...mockDocuments].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
    return {
      answer: `TeamBoard hosts ${digest.totalDocumentsCount} shared documents (${formatMb(
        digest.totalStorageBytes
      )}) across ${mockDocumentCategories.length} categories.${
        latestDoc
          ? ` Latest upload: "${latestDoc.title}" in ${latestDoc.category.name}.`
          : ''
      }`,
      actions: [
        ...(latestDoc
          ? [
              {
                route: '/documents' as const,
                categoryId: latestDoc.categoryId,
                label: `Open ${latestDoc.category.name}`,
              },
            ]
          : []),
        { route: '/documents', label: 'All Shared Documents' },
      ],
    };
  }

  // 6. Headcount, teams & roles
  if (
    q.includes('headcount') ||
    q.includes('team') ||
    q.includes('department') ||
    q.includes('staff') ||
    q.includes('employee') ||
    q.includes('who') ||
    q.includes('largest') ||
    q.includes('admin') ||
    q.includes('role')
  ) {
    const deptSlices = mockDepartments
      .map((dept) => ({
        label: dept.name,
        count: mockEmployees.filter(
          (e) => e.departmentId === dept.id && e.user.isActive
        ).length,
        drilldown: {
          route: '/directory' as const,
          departmentId: dept.id,
          label: `Filter ${dept.name}`,
        },
      }))
      .sort((a, b) => b.count - a.count);
    const topDept = deptSlices[0];
    const admins = mockEmployees.filter((e) => e.user.role === Role.ADMIN).length;
    return {
      answer: `${digest.activeEmployeesCount} of ${
        digest.totalEmployeesCount
      } employees are active across ${
        digest.totalDepartmentsCount
      } departments (${admins} admins).${
        topDept
          ? ` ${topDept.label} is the largest team with ${topDept.count} active members.`
          : ''
      }`,
      actions: [
        ...(topDept ? [topDept.drilldown] : []),
        { route: '/departments', label: 'View All Departments' },
      ],
    };
  }

  // 7. Feedback
  if (q.includes('feedback') || q.includes('bug') || q.includes('suggest')) {
    const latestFb = mockFeedbackEntries[0];
    return {
      answer: `There are ${digest.feedbackCount} workspace feedback submissions.${
        latestFb ? ` Most recent: "${latestFb.subject}".` : ''
      }`,
      actions: [{ route: '/feedback', label: 'Open Feedback Log' }],
    };
  }

  // Default executive digest
  return {
    answer: digest.fullText,
    actions: [
      { route: '/directory', label: 'Directory' },
      { route: '/announcements', label: 'Announcements' },
      { route: '/documents', label: 'Documents' },
    ],
  };
}
