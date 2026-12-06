import { saasadminApi, API_URL } from "./base";
import type { ApiSuccess, ApiRecord, ListQuery } from "./types";
import { TokenStore } from "@services/auth/tokenStore";
import { logout } from "@services/auth/authSlice";
import { store } from "@store";

/**
 * Reporting and exports — mounted at `/admin/reports`.
 */
export const reportsApi = saasadminApi.injectEndpoints({
  endpoints: (build) => ({
    reportCatalog: build.query<ApiSuccess<ApiRecord[]>, void>({
      query: () => ({ url: "/admin/reports/catalog" }),
      providesTags: ["Report"],
    }),
    runReport: build.mutation<ApiSuccess<ApiRecord>, ApiRecord>({
      query: (body) => ({ url: "/admin/reports/run", method: "POST", body }),
      invalidatesTags: ["Report"],
    }),
    listReportRuns: build.query<ApiSuccess<ApiRecord[]>, ListQuery | void>({
      query: (params) => ({
        url: "/admin/reports/runs",
        params: params ?? undefined,
      }),
      providesTags: ["Report"],
    }),
    getReportRun: build.query<ApiSuccess<ApiRecord>, string>({
      query: (runId) => ({
        url: `/admin/reports/runs/${encodeURIComponent(runId)}`,
      }),
      providesTags: (_r, _e, runId) => [{ type: "Report", id: runId }],
    }),
    downloadReportRun: build.query<ApiSuccess<ApiRecord>, string>({
      query: (runId) => ({
        url: `/admin/reports/runs/${encodeURIComponent(runId)}/download`,
      }),
      providesTags: (_r, _e, runId) => [{ type: "Report", id: runId }],
    }),
    listReportExports: build.query<ApiSuccess<ApiRecord[]>, ListQuery | void>({
      query: (params) => ({
        url: "/admin/reports/exports",
        params: params ?? undefined,
      }),
      providesTags: ["Report"],
    }),
    createReportExport: build.mutation<ApiSuccess<ApiRecord>, ApiRecord>({
      query: (body) => ({
        url: "/admin/reports/exports",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Report"],
    }),
    getReportExport: build.query<ApiSuccess<ApiRecord>, string>({
      query: (exportId) => ({
        url: `/admin/reports/exports/${encodeURIComponent(exportId)}`,
      }),
      providesTags: (_r, _e, exportId) => [{ type: "Report", id: exportId }],
    }),
    deleteReportExport: build.mutation<null, string>({
      query: (exportId) => ({
        url: `/admin/reports/exports/${encodeURIComponent(exportId)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Report"],
    }),
    organizationUsageReport: build.query<ApiSuccess<ApiRecord>, ListQuery | void>({
      query: (params) => ({
        url: "/admin/reports/organization-usage",
        params: params ?? undefined,
      }),
      providesTags: ["Report"],
    }),
    activityReport: build.query<ApiSuccess<ApiRecord>, ListQuery | void>({
      query: (params) => ({
        url: "/admin/reports/activity",
        params: params ?? undefined,
      }),
      providesTags: ["Report"],
    }),
    securitySummaryReport: build.query<ApiSuccess<ApiRecord>, ListQuery | void>(
      {
        query: (params) => ({
          url: "/admin/reports/security-summary",
          params: params ?? undefined,
        }),
        providesTags: ["Report"],
      },
    ),
  }),
});

export const {
  useReportCatalogQuery,
  useRunReportMutation,
  useListReportRunsQuery,
  useGetReportRunQuery,
  useDownloadReportRunQuery,
  useListReportExportsQuery,
  useCreateReportExportMutation,
  useGetReportExportQuery,
  useDeleteReportExportMutation,
  useOrganizationUsageReportQuery,
  useActivityReportQuery,
  useSecuritySummaryReportQuery,
} = reportsApi;

/**
 * Streams a completed report/export artifact through the authenticated API and
 * saves it as a file. Binary downloads cannot go through RTK Query JSON hooks
 * (they need the bearer token), so this fetches the blob directly. On HTTP 401
 * it attempts one shared silent refresh (POST /auth/refresh) and retries; if
 * refresh fails it logs the user out — mirroring `baseQueryWithAuth` so
 * downloads are never stranded by an expired access token.
 */
let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  const refreshToken = TokenStore.getRefresh();
  if (!refreshToken) return false;
  try {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return false;
    const body = await response.json();
    const session = (body as { data?: { accessToken?: unknown } })?.data;
    if (!session || typeof session.accessToken !== "string") return false;
    TokenStore.set(session.accessToken);
    return true;
  } catch {
    return false;
  }
}

export async function downloadReportArtifact(runId: string): Promise<void> {
  const download = async (): Promise<Response> => {
    const token = TokenStore.get();
    return fetch(`${API_URL}/admin/reports/runs/${encodeURIComponent(runId)}/download`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
  };

  let response = await download();
  if (response.status === 401) {
    if (!refreshInFlight) {
      refreshInFlight = refreshSession().finally(() => {
        refreshInFlight = null;
      });
    }
    const refreshed = await refreshInFlight;
    if (!refreshed) {
      store.dispatch(logout());
      throw new Error("Session expired. Please sign in again.");
    }
    response = await download();
  }

  if (!response.ok) {
    throw new Error(
      "This export is not ready or has expired. Generate a new export.",
    );
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const fileName =
    /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `report-${runId}.csv`;
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
