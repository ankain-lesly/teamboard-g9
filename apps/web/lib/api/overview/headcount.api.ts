import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  DonutSliceItem,
  HeadcountDonutSeries,
  OverviewHeadcountPayload,
  Role,
} from '@/lib/types';
import {
  mockDepartments,
  mockEmployees,
  simulateLatency,
} from '../mockDb';
import { PALETTE_PAIRS } from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';

export function buildOverviewHeadcount(): OverviewHeadcountPayload {
  const activeEmployees = mockEmployees.filter((e) => e.user.isActive);

  const deptSlicesRaw = mockDepartments.map((dept, idx) => {
    const count = activeEmployees.filter(
      (e) => e.departmentId === dept.id
    ).length;
    const palette = PALETTE_PAIRS[idx % PALETTE_PAIRS.length];
    return {
      id: dept.id,
      label: dept.name,
      count,
      colorDark: palette.dark,
      colorLight: palette.light,
      drilldown: {
        route: '/directory' as const,
        departmentId: dept.id,
        label: `Filter ${dept.name}`,
      },
    };
  });

  const deptTotal = Math.max(1, activeEmployees.length);
  const deptSlices: DonutSliceItem[] = deptSlicesRaw.map((s) => ({
    ...s,
    percentage: Math.round((s.count / deptTotal) * 100),
  }));
  const largestDept = [...deptSlices].sort((a, b) => b.count - a.count)[0];

  const byDeptDonut: HeadcountDonutSeries = {
    mode: 'By Department',
    totalNumeric: activeEmployees.length,
    totalLabel: 'Active Staff',
    defaultActiveSliceId: largestDept?.id ?? deptSlices[0]?.id ?? 'dept-eng',
    insight: largestDept
      ? `${largestDept.label} leads headcount with ${largestDept.count} active teammates (${largestDept.percentage}% of active staff).`
      : 'No active department assignments yet.',
    slices: deptSlices,
  };

  const roleDefs: Array<{ role: Role; label: string; idx: number }> = [
    { role: Role.ADMIN, label: 'Admins', idx: 0 },
    { role: Role.EMPLOYEE, label: 'Employees', idx: 1 },
    { role: Role.VIEWER, label: 'Viewers', idx: 2 },
  ];
  const totalEmp = Math.max(1, mockEmployees.length);
  const roleSlices: DonutSliceItem[] = roleDefs.map((r) => {
    const count = mockEmployees.filter((e) => e.user.role === r.role).length;
    const palette = PALETTE_PAIRS[r.idx];
    return {
      id: r.role,
      label: r.label,
      count,
      percentage: Math.round((count / totalEmp) * 100),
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
    totalNumeric: mockEmployees.length,
    totalLabel: 'Directory Roles',
    defaultActiveSliceId: Role.EMPLOYEE,
    insight: `${
      roleSlices.find((s) => s.id === Role.EMPLOYEE)?.count ?? 0
    } standard employees and ${
      roleSlices.find((s) => s.id === Role.ADMIN)?.count ?? 0
    } workspace admins are currently provisioned.`,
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
    queryFn: () =>
      simulateLatency<ApiResponse<OverviewHeadcountPayload>>(
        { data: buildOverviewHeadcount() },
        160
      ),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}
