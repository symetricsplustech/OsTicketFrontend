import { saasadminApi } from "./base";
import type { ApiSuccess, ApiRecord, ListQuery } from "./types";

/**
 * Organization custom domains — mounted at
 * `/admin/organizations/:organizationId/domains`.
 *
 * Every endpoint is scoped by `organizationId`, so it is part of each argument.
 */
export const organizationDomainsApi = saasadminApi.injectEndpoints({
  endpoints: (build) => ({
    listAllOrganizationDomains: build.query<
      ApiSuccess<ApiRecord[]>,
      ListQuery | void
    >({
      query: (params) => ({
        url: "/admin/organizations/domains",
        params: params ?? undefined,
      }),
      providesTags: ["OrganizationDomain"],
    }),
    listOrganizationDomains: build.query<ApiSuccess<ApiRecord[]>, string>({
      query: (organizationId) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains`,
      }),
      providesTags: (_r, _e, organizationId) => [
        { type: "OrganizationDomain", id: organizationId },
      ],
    }),
    createOrganizationDomain: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; body: ApiRecord }
    >({
      query: ({ organizationId, body }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { organizationId }) => [
        "OrganizationDomain",
        { type: "OrganizationDomain", id: organizationId },
      ],
    }),
    getOrganizationDomain: build.query<
      ApiSuccess<ApiRecord>,
      { organizationId: string; domainId: string }
    >({
      query: ({ organizationId, domainId }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains/${encodeURIComponent(domainId)}`,
      }),
      providesTags: ["OrganizationDomain"],
    }),
    verifyOrganizationDomain: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; domainId: string }
    >({
      query: ({ organizationId, domainId }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains/${encodeURIComponent(domainId)}/verify`,
        method: "POST",
      }),
      invalidatesTags: ["OrganizationDomain"],
    }),
    activateOrganizationDomain: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; domainId: string }
    >({
      query: ({ organizationId, domainId }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains/${encodeURIComponent(domainId)}/activate`,
        method: "POST",
      }),
      invalidatesTags: ["OrganizationDomain"],
    }),
    disableOrganizationDomain: build.mutation<
      ApiSuccess<ApiRecord>,
      { organizationId: string; domainId: string }
    >({
      query: ({ organizationId, domainId }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains/${encodeURIComponent(domainId)}/disable`,
        method: "POST",
      }),
      invalidatesTags: ["OrganizationDomain"],
    }),
    deleteOrganizationDomain: build.mutation<
      null,
      { organizationId: string; domainId: string }
    >({
      query: ({ organizationId, domainId }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains/${encodeURIComponent(domainId)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["OrganizationDomain"],
    }),
    organizationDomainVerificationStatus: build.query<
      ApiSuccess<ApiRecord>,
      { organizationId: string; domainId: string }
    >({
      query: ({ organizationId, domainId }) => ({
        url: `/admin/organizations/${encodeURIComponent(organizationId)}/domains/${encodeURIComponent(domainId)}/verification-status`,
      }),
      providesTags: ["OrganizationDomain"],
    }),
  }),
});

export const {
  useListAllOrganizationDomainsQuery,
  useListOrganizationDomainsQuery,
  useCreateOrganizationDomainMutation,
  useGetOrganizationDomainQuery,
  useVerifyOrganizationDomainMutation,
  useActivateOrganizationDomainMutation,
  useDisableOrganizationDomainMutation,
  useDeleteOrganizationDomainMutation,
  useOrganizationDomainVerificationStatusQuery,
} = organizationDomainsApi;
