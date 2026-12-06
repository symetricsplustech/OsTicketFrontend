import { saasadminApi } from "./base";
import type { ApiSuccess, ApiRecord, ListQuery } from "./types";

export interface DashboardFilters {
  from: string;
  to: string;
  organizationId?: string;
}

export interface DashboardActivityFilters extends DashboardFilters {
  page: number;
  limit: number;
  search?: string;
  action?: string;
  resourceType?: string;
  actorId?: string;
  outcome?: string;
  requestId?: string;
}

/**
 * Platform dashboard — mounted at `/admin/dashboard`.
 */
export const dashboardApi = saasadminApi.injectEndpoints({
  endpoints: (build) => ({
    dashboardSummary: build.query<ApiSuccess<ApiRecord>, DashboardFilters>({
      query: (params) => ({
        url: "/admin/dashboard/summary",
        params: params ?? undefined,
      }),
      providesTags: ["Dashboard"],
    }),
    dashboardOrganizationGrowth: build.query<
      ApiSuccess<ApiRecord[]>,
      DashboardFilters | void
    >({
      query: (params) => ({
        url: "/admin/dashboard/organization-growth",
        params: params ?? undefined,
      }),
      providesTags: ["Dashboard"],
    }),
    dashboardOrganizationStatus: build.query<
      ApiSuccess<ApiRecord>,
      DashboardFilters | void
    >({
      query: (params) => ({
        url: "/admin/dashboard/organization-status",
        params: params ?? undefined,
      }),
      providesTags: ["Dashboard"],
    }),
    dashboardAnalytics: build.query<
      ApiSuccess<ApiRecord>,
      DashboardFilters
    >({
      query: (params) => ({
        url: "/admin/dashboard/analytics",
        params,
      }),
      providesTags: ["Dashboard"],
    }),
    dashboardPlatformHealth: build.query<ApiSuccess<ApiRecord>, void>({
      query: () => ({ url: "/admin/dashboard/platform-health" }),
      providesTags: ["Dashboard"],
    }),
    dashboardRecentActivity: build.query<
      ApiSuccess<{ rows: ApiRecord[]; meta: ApiRecord }>,
      DashboardActivityFilters
    >({
      query: (params) => ({
        url: "/admin/dashboard/recent-activity",
        params: params ?? undefined,
      }),
      providesTags: ["Dashboard"],
    }),
    dashboardRecentActivityDetail: build.query<ApiSuccess<ApiRecord>, string>({
      query: (eventId) => ({
        url: `/admin/dashboard/recent-activity/${encodeURIComponent(eventId)}`,
      }),
      providesTags: (_result, _error, eventId) => [
        { type: "Dashboard", id: eventId },
      ],
    }),
    dashboardAlerts: build.query<ApiSuccess<ApiRecord[]>, void>({
      query: () => ({ url: "/admin/dashboard/alerts" }),
      providesTags: ["Dashboard"],
    }),
    dashboardWorkQueue: build.query<
      ApiSuccess<ApiRecord[]>,
      DashboardFilters & ListQuery
    >({
      query: (params) => ({
        url: "/admin/dashboard/work-queue",
        params: params ?? undefined,
      }),
      providesTags: ["Dashboard"],
    }),
  }),
});

export const {
  useDashboardSummaryQuery,
  useDashboardOrganizationGrowthQuery,
  useDashboardOrganizationStatusQuery,
  useDashboardAnalyticsQuery,
  useDashboardPlatformHealthQuery,
  useDashboardRecentActivityQuery,
  useDashboardRecentActivityDetailQuery,
  useDashboardAlertsQuery,
  useDashboardWorkQueueQuery,
} = dashboardApi;
