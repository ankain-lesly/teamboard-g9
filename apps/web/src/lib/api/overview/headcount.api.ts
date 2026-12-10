import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  DonutSliceItem,
  HeadcountDonutSeries,
  OverviewHeadcountPayload,
  Role,
} from '@/lib/types';
import { apiRequest } from '../client';
import {
  ApiDepartment,
  LaravelPaginatedResponse,
  mapDepartmentWithCount,
} from '../mappers';
import { PALETTE_PAIRS } from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';
import { fetchDashboardStats } from './liveData';

export async function buildOverviewHeadcount(): Promise<OverviewHeadcountPayload> {
  const [stats, deptRes] = await Promise.all([
    fetchDashboardStats(),
    apiRequest<LaravelPaginatedResponse<ApiDepartment>>('/departments', {
      query: { per_page: 100 },
    }),
  ]);

  const departments = deptRes.data.map(mapDepartmentWithCount);
  const deptTotal = Math.max(1, stats.active_employees);

  const deptSlices: DonutSliceItem[] = departments.map((dept, idx) => {
    const palette = PALETTE_PAIRS[idx % PALETTE_PAIRS.length];
    return {
      id: dept.id,
      label: dept.name,
      count: dept.employeeCount,
      percentage: Math.round((dept.employeeCount / deptTotal) * 100),
      colorDark: palette.dark,
      colorLight: palette.light,
      drilldown: {
        route: '/directory',
        departmentId: dept.id,
        label: `Filter ${dept.name}`,
      },
    };
  });

  const largestDept = [...deptSlices].sort((a, b) => b.count - a.count)[0];

  const byDeptDonut: HeadcountDonutSeries = {
    mode: 'By Department',
    totalNumeric: stats.active_employees,
    totalLabel: 'Active Staff',
    defaultActiveSliceId: largestDept?.id ?? deptSlices[0]?.id ?? '',
    insight: largestDept
      ? `${largestDept.label} leads headcount with ${largestDept.count} active teammates (${largestDept.percentage}% of active staff).`
      : 'No active department assignments yet.',
    slices: deptSlices,
  };

  const roleCounts = stats.role_counts;
  const totalUsers = Math.max(
    1,
    roleCounts.admin + roleCounts.employee + roleCounts.viewer
  );

  const roleDefs: Array<{
    role: Role;
    label: string;
    count: number;
    idx: number;
  }> = [
    { role: Role.ADMIN, label: 'Admins', count: roleCounts.admin, idx: 0 },
    {
      role: Role.EMPLOYEE,
      label: 'Employees',
      count: roleCounts.employee,
      idx: 1,
    },
    { role: Role.VIEWER, label: 'Viewers', count: roleCounts.viewer, idx: 2 },
  ];

  const roleSlices: DonutSliceItem[] = roleDefs.map((r) => {
    const palette = PALETTE_PAIRS[r.idx];
    return {
      id: r.role,
      label: r.label,
      count: r.count,
      percentage: Math.round((r.count / totalUsers) * 100),
      colorDark: palette.dark,
      colorLight: palette.light,
      drilldown: {
        route: '/directory',
        role: r.role,
        label: `View ${r.label}`,
      },
    };
  });

  const byRoleDonut: HeadcountDonutSeries = {
    mode: 'By Role',
    totalNumeric: roleCounts.admin + roleCounts.employee + roleCounts.viewer,
    totalLabel: 'Workspace Accounts',
    defaultActiveSliceId: Role.EMPLOYEE,
    insight: `${roleCounts.employee} standard employees and ${roleCounts.admin} workspace admins are currently provisioned.`,
    slices: roleSlices,
  };

  return {
    donutByMode: {
      'By Department': byDeptDonut,
      'By Role': byRoleDonut,
    },
  };
}

export function useOverviewHeadcountQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.headcount,
    queryFn: async (): Promise<ApiResponse<OverviewHeadcountPayload>> => ({
      data: await buildOverviewHeadcount(),
    }),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}
