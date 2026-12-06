import { organizationadminApi } from "./base";
import {
  qs,
  resourceUrl,
  type ListArgs,
  type ListResponse,
} from "./crudFactory";
import type { ApiSuccess, PaginationMeta } from "@services/http";

export type OrganizationUserStatus = "ACTIVE" | "INVITED" | "SUSPENDED" | "INACTIVE";
export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface OrganizationRoleRef {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  status: string;
}

export interface OrganizationUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string | null;
  jobTitle: string | null;
  phone: string | null;
  avatarUrl: string | null;
  userType: string;
  status: OrganizationUserStatus;
  timezone: string | null;
  locale: string | null;
  lastLoginAt: string | null;
  emailVerifiedAt: string | null;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  membershipStatus: string | null;
  invitedAt: string | null;
  joinedAt: string | null;
  roles?: OrganizationRoleRef[];
  roleIds?: string[];
  membershipId?: string;
  _count?: { roleAssignments: number };
}

export interface OrganizationInvitation {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: InvitationStatus;
  expiresAt: string | null;
  createdAt: string;
  invitedById: string | null;
}

export interface UserActivityEntry {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  outcome: string;
  createdAt: string;
}

export interface UserListArgs extends ListArgs {
  status?: OrganizationUserStatus | "";
  roleId?: string;
}

export interface UserRolesArgs {
  roleIds: string[];
}

export const usersApi = organizationadminApi.injectEndpoints({
  endpoints: (build) => ({
    listUsers: build.query<ListResponse<OrganizationUser>, UserListArgs | void>({
      query: (args) => ({
        url: `/organization-admin/users${qs({
          search: args?.search,
          status: args?.status,
          roleId: args?.roleId,
          page: args?.page,
          limit: args?.limit ?? 50,
        })}`,
      }),
      providesTags: ["OrganizationUser"],
    }),
    inviteUser: build.mutation<ApiSuccess<OrganizationUser>, Record<string, unknown>>(
      {
        query: (body) => ({
          url: "/organization-admin/users/invite",
          method: "POST",
          body,
        }),
        invalidatesTags: ["OrganizationUser", "Invitation"],
      },
    ),
    importUsers: build.mutation<
      ApiSuccess<{ imported: number }>,
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/organization-admin/users/import",
        method: "POST",
        body,
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    listInvitations: build.query<
      ListResponse<OrganizationInvitation>,
      ListArgs | void
    >({
      query: (args) => ({ url: `/organization-admin/users/invitations${qs(args)}` }),
      providesTags: ["Invitation"],
    }),
    revokeInvitation: build.mutation<ApiSuccess<unknown>, string>({
      query: (invitationId) => ({
        url: `/organization-admin/users/invitations/${encodeURIComponent(invitationId)}/revoke`,
        method: "POST",
      }),
      invalidatesTags: ["Invitation", "OrganizationUser"],
    }),
    getUser: build.query<ApiSuccess<OrganizationUser>, string>({
      query: (userId) => ({ url: resourceUrl("/organization-admin/users", userId) }),
      providesTags: (_r, _e, userId) => [{ type: "OrganizationUser", id: userId }],
    }),
    updateUser: build.mutation<
      ApiSuccess<OrganizationUser>,
      { userId: string; body: Record<string, unknown> }
    >({
      query: ({ userId, body }) => ({
        url: resourceUrl("/organization-admin/users", userId),
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, args) => [
        { type: "OrganizationUser", id: args.userId },
        "OrganizationUser",
      ],
    }),
    activateUser: build.mutation<ApiSuccess<OrganizationUser>, string>({
      query: (userId) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/activate`,
        method: "POST",
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    suspendUser: build.mutation<
      ApiSuccess<OrganizationUser>,
      { userId: string; body?: Record<string, unknown> }
    >({
      query: ({ userId, body }) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/suspend`,
        method: "POST",
        body: body ?? {},
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    deactivateUser: build.mutation<
      ApiSuccess<OrganizationUser>,
      { userId: string; body?: Record<string, unknown> }
    >({
      query: ({ userId, body }) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/deactivate`,
        method: "POST",
        body: body ?? {},
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    resetUserPassword: build.mutation<ApiSuccess<unknown>, string>({
      query: (userId) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/reset-password`,
        method: "POST",
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    revokeUserSessions: build.mutation<ApiSuccess<unknown>, string>({
      query: (userId) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/revoke-sessions`,
        method: "POST",
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    getUserRoles: build.query<ApiSuccess<OrganizationRoleRef[]>, string>({
      query: (userId) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/roles`,
      }),
      providesTags: (_r, _e, userId) => [{ type: "OrganizationUser", id: userId }],
    }),
    setUserRoles: build.mutation<
      ApiSuccess<OrganizationRoleRef[]>,
      { userId: string; body: UserRolesArgs }
    >({
      query: ({ userId, body }) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/roles`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["OrganizationUser"],
    }),
    getUserActivity: build.query<
      ApiSuccess<UserActivityEntry[]> & { meta?: PaginationMeta },
      { userId: string } & ListArgs
    >({
      query: ({ userId, ...args }) => ({
        url: `${resourceUrl("/organization-admin/users", userId)}/activity${qs(args)}`,
      }),
      providesTags: (_r, _e, args) => [{ type: "OrganizationUser", id: args.userId }],
    }),
  }),
});

export const {
  useListUsersQuery,
  useInviteUserMutation,
  useImportUsersMutation,
  useListInvitationsQuery,
  useRevokeInvitationMutation,
  useGetUserQuery,
  useUpdateUserMutation,
  useActivateUserMutation,
  useSuspendUserMutation,
  useDeactivateUserMutation,
  useResetUserPasswordMutation,
  useRevokeUserSessionsMutation,
  useGetUserRolesQuery,
  useSetUserRolesMutation,
  useGetUserActivityQuery,
} = usersApi;
