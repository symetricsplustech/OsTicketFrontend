import { useEffect, useState, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { ConfirmDialog } from "@components/common/ConfirmDialog";
import { PermissionGate } from "@components/common/PermissionGate";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useGetRoleQuery,
  useGetRoleMembersQuery,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
} from "@services/organizationadmin/rolesApi";
import type { OrganizationRole } from "@services/organizationadmin/rolesApi";

export function RoleDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [form, setForm] = useState({ key: "", name: "", description: "" });

  const {
    data: roleData,
    isLoading: roleLoading,
    error: roleError,
    refetch: refetchRole,
  } = useGetRoleQuery(id ?? "");
  const membersQuery = useGetRoleMembersQuery(
    { roleId: id ?? "", limit: 10 },
    { skip: !id },
  );
  const [updateRole] = useUpdateRoleMutation();
  const [deleteRole] = useDeleteRoleMutation();

  const role: OrganizationRole | undefined = roleData?.data;
  const members = membersQuery.data?.data ?? [];

  useEffect(() => {
    if (!role) return;
    setForm({
      key: role.key,
      name: role.name,
      description: role.description ?? "",
    });
  }, [role?.id, role?.key, role?.name, role?.description]);

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!role) return;

    setIsSaving(true);
    try {
      await updateRole({
        roleId: role.id,
        body: {
          ...(role.isSystem ? {} : { key: form.key.trim() }),
          name: form.name.trim(),
          description: form.description.trim() || null,
        },
      }).unwrap();
      toast.success("Role details updated.");
      setIsEditing(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!role || role.isSystem || role.memberCount !== 0) return;
    setIsDeleting(true);
    try {
      await deleteRole(role.id).unwrap();
      toast.success("Role deleted.");
      navigate("/organization/roles-access-control/roles/all-roles");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsDeleting(false);
    }
  };

  if (roleError) {
    return (
      <BaseScreen
        title="Role"
        errorState={{
          title: "Failed to load role",
          message: roleError instanceof Error ? roleError.message : "Unknown error",
          onRetry: refetchRole,
        }}
      >
        <div>Error loading role</div>
      </BaseScreen>
    );
  }

  if (roleLoading || !role) {
    return (
      <BaseScreen title="Role" description="Loading role details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Role ${role.name}`}
      description={role.description || "Role details"}
      breadcrumbs={[
        { label: "Roles & Access Control" },
        { label: "Roles" },
        { label: role.name },
      ]}
      backTo="/organization/roles-access-control/roles/all-roles"
      backLabel="Back to Roles"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={role.isSystem ? "default" : "info"}>
                  {role.isSystem ? "System" : "Custom"}
                </Badge>
                <Badge variant="info">{role.key}</Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {role.name}
              </h2>
              <p className="text-sm text-slate-500">
                {role.description || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Created</div>
              <div className="text-sm font-semibold text-slate-900">
                {new Date(role.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isEditing ? (
                <form
                  onSubmit={handleUpdate}
                  className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  {!role.isSystem && (
                    <div className="space-y-1">
                      <label
                        htmlFor="role-key"
                        className="text-xs font-semibold text-slate-500 uppercase"
                      >
                        Role key
                      </label>
                      <input
                        id="role-key"
                        value={form.key}
                        required
                        pattern="[a-z0-9](-?[a-z0-9])*"
                        maxLength={63}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, key: event.target.value }))
                        }
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <label
                      htmlFor="role-name"
                      className="text-xs font-semibold text-slate-500 uppercase"
                    >
                      Name
                    </label>
                    <input
                      id="role-name"
                      value={form.name}
                      required
                      minLength={2}
                      maxLength={120}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, name: event.target.value }))
                      }
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label
                      htmlFor="role-description"
                      className="text-xs font-semibold text-slate-500 uppercase"
                    >
                      Description
                    </label>
                    <textarea
                      id="role-description"
                      value={form.description}
                      maxLength={1000}
                      rows={3}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          description: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-2 flex gap-2">
                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? "Saving…" : "Save changes"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEditing(false)}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  {[
                    ["Role Key", role.key],
                    ["Description", role.description],
                    ["System Role", role.isSystem ? "Yes" : "No"],
                    ["Status", role.status || "Active"],
                  ].map(([label, value]) => (
                    <div key={label} className="space-y-2">
                      <div className="text-xs font-semibold text-slate-500 uppercase">
                        {label}
                      </div>
                      <div className="text-sm text-slate-600">{value || "—"}</div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Permissions</h3>
            {role.permissions?.length ? (
              <ul className="space-y-2">
                {role.permissions.map((permission) => (
                  <li
                    key={permission.code}
                    className="rounded-md border border-slate-200 px-3 py-2"
                  >
                    <span className="block text-sm font-medium text-slate-800">
                      {permission.name}
                    </span>
                    <span className="block break-all text-xs text-slate-500">
                      {permission.code}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-slate-500 text-sm">
                No permissions are assigned to this role.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {!isEditing && (
                <PermissionGate permissions="roles.update">
                  <Button
                    onClick={() => setIsEditing(true)}
                    className="w-full text-left justify-between"
                    variant="outline"
                  >
                    Edit Role <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              <PermissionGate permissions="roles.permissions.manage">
                <Button
                  onClick={() =>
                    navigate(
                      `/organization/roles-access-control/roles/role-permission-matrix?roleId=${encodeURIComponent(role.id)}`,
                    )
                  }
                  className="w-full text-left justify-between"
                  variant="outline"
                >
                  Edit Permissions <ChevronRight className="h-4 w-4" />
                </Button>
              </PermissionGate>
              {!role.isSystem && (
                <PermissionGate permissions="roles.delete">
                  <>
                    <Button
                      className="w-full text-left justify-between"
                      variant="danger"
                      disabled={role.memberCount !== 0}
                      title={
                        role.memberCount !== 0
                          ? "Remove all role members before deleting this role."
                          : undefined
                      }
                      onClick={() => setIsDeleteOpen(true)}
                    >
                      Delete Role <ChevronRight className="h-4 w-4" />
                    </Button>
                    {role.memberCount !== 0 && (
                      <p className="text-xs text-slate-500">
                        Remove all members before deleting this role.
                      </p>
                    )}
                  </>
                </PermissionGate>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Members</h3>
            {membersQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading members…</p>
            ) : membersQuery.error ? (
              <p className="text-sm text-red-600">
                {apiErrorMessage(
                  (membersQuery.error as { data?: unknown }).data ??
                    membersQuery.error,
                )}
              </p>
            ) : members.length > 0 ? (
              <ul className="space-y-2">
                {members.map((member) => (
                  <li
                    key={member.membershipId}
                    className="rounded-md border border-slate-200 px-3 py-2"
                  >
                    <span className="block text-sm font-medium text-slate-800">
                      {member.displayName ||
                        `${member.firstName} ${member.lastName}`.trim()}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {member.email} · {member.status}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-slate-500 text-sm">
                No role members assigned.
              </p>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
        title="Delete role"
        message={`Delete “${role.name}”? This cannot be undone.`}
        confirmLabel="Delete role"
        loading={isDeleting}
      />
    </BaseScreen>
  );
}

export default RoleDetailScreen;
