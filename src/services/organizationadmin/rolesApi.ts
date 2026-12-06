import { organizationadminApi } from "./base";
import {
  qs,
  resourceUrl,
  type ListArgs,
  type ListResponse,
} from "./crudFactory";
import type { ApiSuccess } from "@services/http";

export interface OrganizationRole {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  memberCount?: number;
  permissionCount?: number;
  permissionCodes?: string[];
  permissions?: OrganizationRolePermissions["permissions"];
}

export interface OrganizationPermission {
  id: string;
  code: string;
  name: string;
  module: string;
  description: string;
  isSystem: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrganizationRolePermissions {
  roleId: string;
  roleKey: string;
  roleName: string;
  permissionCodes: string[];
  permissions: Array<{
    id: string;
    code: string;
    name: string;
    module: string;
    description: string | null;
  }>;
}

export interface OrganizationPermissionCatalogGroup {
  module: string;
  count: number;
  items: Array<{
    code: string;
    name: string;
    module: string;
    description: string;
  }>;
}

export interface RoleMember {
  assignmentId: string;
  assignedAt: string;
  membershipId: string;
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string | null;
  jobTitle: string | null;
  status: string;
  lastLoginAt: string | null;
  mfaEnabled: boolean;
}

export const rolesApi = organizationadminApi.injectEndpoints({
  endpoints: (build) => ({
    listRoles: build.query<ListResponse<OrganizationRole>, ListArgs | void>({
      query: (args) => ({ url: `/organization-admin/roles${qs(args)}` }),
      providesTags: ["OrganizationRole"],
    }),
    createRole: build.mutation<ApiSuccess<OrganizationRole>, Record<string, unknown>>(
      {
        query: (body) => ({ url: "/organization-admin/roles", method: "POST", body }),
        invalidatesTags: ["OrganizationRole"],
      },
    ),
    getPermissionCatalog: build.query<
      ApiSuccess<OrganizationPermissionCatalogGroup[]>,
      ListArgs | void
    >({
      query: (args) => ({
        url: `/organization-admin/roles/permission-catalog${qs(args)}`,
      }),
      providesTags: ["OrganizationPermission"],
    }),
    getRole: build.query<ApiSuccess<OrganizationRole>, string>({
      query: (roleId) => ({ url: resourceUrl("/organization-admin/roles", roleId) }),
      providesTags: (_r, _e, roleId) => [{ type: "OrganizationRole", id: roleId }],
    }),
    updateRole: build.mutation<
      ApiSuccess<OrganizationRole>,
      { roleId: string; body: Record<string, unknown> }
    >({
      query: ({ roleId, body }) => ({
        url: resourceUrl("/organization-admin/roles", roleId),
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, args) => [
        { type: "OrganizationRole", id: args.roleId },
        "OrganizationRole",
      ],
    }),
    deleteRole: build.mutation<void, string>({
      query: (roleId) => ({
        url: resourceUrl("/organization-admin/roles", roleId),
        method: "DELETE",
      }),
      invalidatesTags: ["OrganizationRole"],
    }),
    getRolePermissions: build.query<ApiSuccess<OrganizationRolePermissions>, string>({
      query: (roleId) => ({
        url: `${resourceUrl("/organization-admin/roles", roleId)}/permissions`,
      }),
      providesTags: (_r, _e, roleId) => [{ type: "OrganizationRole", id: roleId }],
    }),
    setRolePermissions: build.mutation<
      ApiSuccess<OrganizationRolePermissions>,
      { roleId: string; body: { permissionCodes: string[] } }
    >({
      query: ({ roleId, body }) => ({
        url: `${resourceUrl("/organization-admin/roles", roleId)}/permissions`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["OrganizationRole"],
    }),
    getRoleMembers: build.query<
      ListResponse<RoleMember>,
      { roleId: string } & ListArgs
    >({
      query: ({ roleId, ...args }) => ({
        url: `${resourceUrl("/organization-admin/roles", roleId)}/members${qs(args)}`,
      }),
      providesTags: (_r, _e, args) => [{ type: "OrganizationRole", id: args.roleId }],
    }),
    addRoleMembers: build.mutation<
      ApiSuccess<unknown>,
      { roleId: string; body: { userIds?: string[]; membershipIds?: string[] } }
    >({
      query: ({ roleId, body }) => ({
        url: `${resourceUrl("/organization-admin/roles", roleId)}/members`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["OrganizationRole", "OrganizationUser"],
    }),
    removeRoleMember: build.mutation<
      ApiSuccess<unknown>,
      { roleId: string; membershipId: string }
    >({
      query: ({ roleId, membershipId }) => ({
        url: `${resourceUrl("/organization-admin/roles", roleId)}/members/${encodeURIComponent(membershipId)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["OrganizationRole", "OrganizationUser"],
    }),
  }),
});

export const {
  useListRolesQuery,
  useCreateRoleMutation,
  useGetPermissionCatalogQuery,
  useGetRoleQuery,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useGetRolePermissionsQuery,
  useSetRolePermissionsMutation,
  useGetRoleMembersQuery,
  useAddRoleMembersMutation,
  useRemoveRoleMemberMutation,
} = rolesApi;

export const permissionsApi = organizationadminApi.injectEndpoints({
  endpoints: (build) => ({
    listOrganizationPermissions: build.query<
      ListResponse<OrganizationPermission>,
      ListArgs | void
    >({
      query: (args) => ({ url: `/organization-admin/permissions${qs(args)}` }),
      providesTags: ["OrganizationPermission"],
    }),
    listOrganizationPermissionGroups: build.query<
      ApiSuccess<Record<string, OrganizationPermission[]>>,
      void
    >({
      query: () => ({ url: "/organization-admin/permissions/groups" }),
      providesTags: ["OrganizationPermission"],
    }),
    getOrganizationPermission: build.query<ApiSuccess<OrganizationPermission>, string>({
      query: (permissionId) => ({
        url: resourceUrl("/organization-admin/permissions", permissionId),
      }),
      providesTags: ["OrganizationPermission"],
    }),
  }),
});

export const {
  useListOrganizationPermissionsQuery,
  useListOrganizationPermissionGroupsQuery,
  useGetOrganizationPermissionQuery,
} = permissionsApi;
