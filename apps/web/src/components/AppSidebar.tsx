import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  ChevronsUpDown,
  FileText,
  Megaphone,
  MessageSquarePlus,
  Network,
  ScrollText,
  Settings,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { useWorkspaceCountsQuery } from '@/lib/api/overview';
import { usePermissions, useSessionStore } from '../stores/useSessionStore';
import { ProfileMenuContent } from './ProfileMenuContent';

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="16"
        cy="16"
        r="15"
        className="fill-[#222226] dark:fill-[#26262B] stroke-black/10 dark:stroke-white/10"
        strokeWidth="1"
      />
      <path
        d="M8.5 10.2L15.1 16L8.5 21.8V10.2Z"
        className="fill-[#52525B] dark:fill-[#686870]"
      />
      <path
        d="M23.5 10.2L16.9 16L23.5 21.8V10.2Z"
        className="fill-[#111318] dark:fill-[#F5F5F7]"
      />
    </svg>
  );
}

function HomeDoorIcon({ active }: { active?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M4 10.5L12 4L20 10.5V19C20 19.8284 19.3284 20.5 18.5 20.5H5.5C4.67157 20.5 4 19.8284 4 19V10.5Z"
        className={
          active
            ? 'fill-white dark:fill-[#111215]'
            : 'stroke-current fill-none'
        }
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect
        x="10.5"
        y="12.5"
        width="3"
        height="5"
        rx="1.5"
        className={active ? 'fill-[#111215] dark:fill-white' : 'fill-current'}
      />
    </svg>
  );
}

export function AppSidebar() {
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  const currentUser = useSessionStore((s) => s.currentUser);
  const { isAdmin, isDepartmentHead } = usePermissions();
  const { data: countsData } = useWorkspaceCountsQuery();
  const counts = countsData?.data;
  const totalActiveEmployees = counts?.activeEmployeesCount;
  const totalAnnouncements = counts?.totalAnnouncementsCount;
  const totalDocuments = counts?.totalDocumentsCount;
  const totalDepartments = counts?.totalDepartmentsCount;

  const fullName = currentUser.profile
    ? `${currentUser.profile.firstName} ${currentUser.profile.lastName}`
    : currentUser.email;
  const initials = currentUser.profile
    ? `${currentUser.profile.firstName[0] ?? ''}${
        currentUser.profile.lastName[0] ?? ''
      }`.toUpperCase()
    : 'TB';

  const workspaceItems = [
    {
      id: 'overview',
      to: '/',
      label: 'Overview',
      isActive: pathname === '/',
      icon: <HomeDoorIcon active={pathname === '/'} />,
      badge: 'Active',
      badgeClass:
        'bg-[#4B8DF8]/15 text-[#2563EB] dark:bg-[#6CA6FF]/20 dark:text-[#93C5FD] border-transparent',
    },
    {
      id: 'directory',
      to: '/directory',
      label: 'Directory',
      isActive: pathname.startsWith('/directory'),
      icon: <Users className="h-4 w-4" strokeWidth={1.75} />,
      badge: totalActiveEmployees !== undefined ? String(totalActiveEmployees) : '—',
      badgeClass:
        'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    },
    {
      id: 'announcements',
      to: '/announcements',
      label: 'Announcements',
      isActive: pathname.startsWith('/announcements'),
      icon: <Megaphone className="h-4 w-4" strokeWidth={1.75} />,
      badge: totalAnnouncements !== undefined ? String(totalAnnouncements) : '—',
      badgeClass:
        'bg-[#16A34A]/12 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80] border-transparent',
    },
    {
      id: 'documents',
      to: '/documents',
      label: 'Documents',
      isActive: pathname.startsWith('/documents'),
      icon: <FileText className="h-4 w-4" strokeWidth={1.75} />,
      badge: totalDocuments !== undefined ? String(totalDocuments) : '—',
      badgeClass:
        'bg-[#F97316]/15 text-[#C2410C] dark:bg-[#F97316]/20 dark:text-[#FDBA74] border-transparent',
    },
    {
      id: 'events',
      to: '/events',
      label: 'Events',
      isActive: pathname.startsWith('/events'),
      icon: <CalendarDays className="h-4 w-4" strokeWidth={1.75} />,
      badge: undefined,
      badgeClass: '',
    },
    {
      id: 'org-chart',
      to: '/org-chart',
      label: 'Org Chart',
      isActive: pathname.startsWith('/org-chart'),
      icon: <Network className="h-4 w-4" strokeWidth={1.75} />,
      badge: undefined,
      badgeClass: '',
    },
    {
      id: 'activity-logs',
      to: '/activity-logs',
      label: 'Activity Logs',
      isActive: pathname.startsWith('/activity-logs'),
      icon: <ScrollText className="h-4 w-4" strokeWidth={1.75} />,
      badge: undefined,
      badgeClass: '',
      restricted: true,
    },
    {
      id: 'departments',
      to: '/departments',
      label: 'Departments',
      isActive: pathname.startsWith('/departments'),
      icon: <Building2 className="h-4 w-4" strokeWidth={1.75} />,
      badge: totalDepartments !== undefined ? String(totalDepartments) : '—',
      badgeClass:
        'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    },
  ];

  const systemItems: Array<{
    id: string;
    to: string;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'feedback',
      to: '/feedback',
      label: 'Feedback',
      icon: <MessageSquarePlus className="h-4 w-4" strokeWidth={1.75} />,
    },
    {
      id: 'settings',
      to: '/settings',
      label: 'Settings',
      icon: <Settings className="h-4 w-4" strokeWidth={1.75} />,
    },
  ];

  function handleNavClick() {
    if (isMobile) {
      setOpenMobile(false);
    }
  }

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="px-3 pt-4 pb-2">
        <Link
          to="/"
          onClick={handleNavClick}
          className="flex items-center gap-2.5 overflow-hidden px-1 py-1 rounded-xl hover:bg-sidebar-accent/50 transition-colors"
        >
          <BrandMark />
          <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
            <span className="font-display text-sm font-semibold tracking-tight text-sidebar-foreground truncate">
              TeamBoard
            </span>
            <span className="text-[11px] text-muted-foreground truncate">
              Internal Hub
            </span>
          </div>
          <Badge
            variant="outline"
            className="ml-auto h-5 px-1.5 text-[10px] font-medium group-data-[collapsible=icon]:hidden"
          >
            Pro
          </Badge>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="px-1.5 py-2">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-medium tracking-wide text-muted-foreground">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {workspaceItems
                .filter((item) =>
                  item.id !== 'activity-logs'
                    ? true
                    : isAdmin || isDepartmentHead
                )
                .map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={item.isActive}
                    tooltip={item.label}
                    aria-current={item.isActive ? 'page' : undefined}
                    render={<Link to={item.to} onClick={handleNavClick} />}
                    className={`h-9 rounded-xl px-2.5 transition-colors ${
                      item.isActive
                        ? 'bg-[#111318] text-white hover:bg-[#111318]/90 hover:text-white dark:bg-white dark:text-[#111215] dark:hover:bg-white/95 dark:hover:text-[#111215] font-medium shadow-xs'
                        : 'text-[var(--text-secondary)] hover:bg-sidebar-accent hover:text-sidebar-foreground'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.badge && (
                    <SidebarMenuBadge className="right-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none ${item.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="my-1" />

        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-medium tracking-wide text-muted-foreground">
            System
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {systemItems.map((item) => {
                const isActive = pathname.startsWith(item.to);
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      aria-current={isActive ? 'page' : undefined}
                      render={<Link to={item.to} onClick={handleNavClick} />}
                      className={`h-9 rounded-xl px-2.5 transition-colors ${
                        isActive
                          ? 'bg-[#111318] text-white hover:bg-[#111318]/90 hover:text-white dark:bg-white dark:text-[#111215] dark:hover:bg-white/95 dark:hover:text-[#111215] font-medium shadow-xs'
                          : 'text-[var(--text-secondary)] hover:bg-sidebar-accent hover:text-sidebar-foreground'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge className="right-2">
                        <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums leading-none">
                          {item.badge}
                        </span>
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      {/* Sidebar Bottom Profile Dropdown */}
      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    tooltip={fullName}
                    className="h-12 rounded-xl px-2 hover:bg-sidebar-accent data-open:bg-sidebar-accent"
                  />
                }
              >
                <Avatar className="h-8 w-8 rounded-full shrink-0">
                  <AvatarImage
                    src={currentUser.profile?.avatarUrl ?? undefined}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                  />
                  <AvatarFallback className="bg-[var(--accent-blue)] text-xs font-semibold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate text-xs font-semibold text-sidebar-foreground">
                    {fullName}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {currentUser.email}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto h-4 w-4 text-muted-foreground group-data-[collapsible=icon]:hidden" />
              </DropdownMenuTrigger>

              <ProfileMenuContent
                side={isMobile ? 'top' : 'right'}
                align="end"
                sideOffset={8}
                onActionComplete={handleNavClick}
              />
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
