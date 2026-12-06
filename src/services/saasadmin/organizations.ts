import { saasadminApi } from "./base";
import type { ApiSuccess, ApiRecord, ListQuery } from "./types";

/**
 * Organization lifecycle management — mounted at `/admin/organizations`.
 */
export const organizationsApi = saasadminApi.injectEndpoints({
  endpoints: (build) => ({
    listOrganizations: build.query<ApiSuccess<ApiRecord[]>, ListQuery | void>({
      query: (params) => ({
        url: "/admin/organizations",
        params: params ?? undefined,
      }),
      providesTags: ["Organization"],
    }),
    createOrganization: build.mutation<ApiSuccess<ApiRecord>, ApiRecord>({
      query: (body) => ({ url: "/admin/organizations", method: "POST", body }),
      invalidatesTags: ["Organization"],
    }),
    getOrganization: build.query<ApiSuccess<ApiRecord>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}`,
      }),
      providesTags: (_r, _e, organizationId) => [{ type: "Organization", id: organizationId }],
    }),
    updateOrganization: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { organizationId }) => [
        "Organization",
        { type: "Organization", id: organizationId },
      ],
    }),
    activateOrganization: build.mutation<ApiSuccess<ApiRecord>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/activate`,
        method: "POST",
      }),
      invalidatesTags: (_r, _e, organizationId) => [
        "Organization",
        { type: "Organization", id: organizationId },
      ],
    }),
    suspendOrganization: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body?: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/suspend`,
        method: "POST",
        body: body ?? {},
      }),
      invalidatesTags: (_r, _e, { organizationId }) => [
        "Organization",
        { type: "Organization", id: organizationId },
      ],
    }),
    reactivateOrganization: build.mutation<ApiSuccess<ApiRecord>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/reactivate`,
        method: "POST",
      }),
      invalidatesTags: (_r, _e, organizationId) => [
        "Organization",
        { type: "Organization", id: organizationId },
      ],
    }),
    archiveOrganization: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body?: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/archive`,
        method: "POST",
        body: body ?? {},
      }),
      invalidatesTags: (_r, _e, { organizationId }) => [
        "Organization",
        { type: "Organization", id: organizationId },
      ],
    }),
    organizationOverview: build.query<ApiSuccess<ApiRecord>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/overview`,
      }),
      providesTags: (_r, _e, organizationId) => [{ type: "Organization", id: organizationId }],
    }),
    organizationUsers: build.query<
      ApiSuccess<ApiRecord[]>,
      { organizationId: string } & ListQuery
    >({
      query: ({ organizationId, ...params }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/users`,
        params,
      }),
      providesTags: (_r, _e, { organizationId }) => [
        { type: "Organization", id: organizationId },
      ],
    }),
    organizationRoles: build.query<ApiSuccess<ApiRecord[]>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/roles`,
      }),
      providesTags: (_r, _e, organizationId) => [
        { type: "Organization", id: organizationId },
      ],
    }),
    createOrganizationOrgUser: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/users`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { organizationId }) => [
        "Organization",
        { type: "Organization", id: organizationId },
      ],
    }),
    setOrganizationUserPassword: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; userId: string; password: string }
    >({
      query: ({ organizationId, userId, password }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/users/${encodeURIComponent(userId)}/password`,
        method: "PUT",
        body: { password },
      }),
    }),
    organizationActivity: build.query<
      ApiSuccess<ApiRecord[]>,
      { organizationId: string } & ListQuery
    >({
      query: ({ organizationId, ...params }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/activity`,
        params,
      }),
      providesTags: (_r, _e, { organizationId }) => [
        { type: "Organization", id: organizationId },
      ],
    }),
    organizationHealth: build.query<ApiSuccess<ApiRecord>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/health`,
      }),
      providesTags: (_r, _e, organizationId) => [{ type: "Organization", id: organizationId }],
    }),
    provisionOrganization: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body?: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/provision`,
        method: "POST",
        body: body ?? {},
      }),
      invalidatesTags: (_r, _e, { organizationId }) => [
        { type: "Organization", id: organizationId },
      ],
    }),
    organizationProvisioningStatus: build.query<ApiSuccess<ApiRecord>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/provisioning-status`,
      }),
      providesTags: (_r, _e, organizationId) => [{ type: "Organization", id: organizationId }],
    }),
    createOrganizationImpersonationSession: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/impersonation-sessions`,
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useListOrganizationsQuery,
  useCreateOrganizationMutation,
  useGetOrganizationQuery,
  useUpdateOrganizationMutation,
  useActivateOrganizationMutation,
  useSuspendOrganizationMutation,
  useReactivateOrganizationMutation,
  useArchiveOrganizationMutation,
  useOrganizationOverviewQuery,
  useOrganizationUsersQuery,
  useOrganizationRolesQuery,
  useCreateOrganizationOrgUserMutation,
  useSetOrganizationUserPasswordMutation,
  useOrganizationActivityQuery,
  useOrganizationHealthQuery,
  useProvisionOrganizationMutation,
  useOrganizationProvisioningStatusQuery,
  useCreateOrganizationImpersonationSessionMutation,
} = organizationsApi;
