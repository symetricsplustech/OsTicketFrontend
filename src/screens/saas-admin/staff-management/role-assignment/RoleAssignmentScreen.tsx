import { useEffect, useMemo, useState } from "react";
import { Check, Search, Shield, X } from "lucide-react";
import { SaasAdminScreen } from "@/screens/saas-admin/components/SaasAdminScreen";
import { Button, ErrorState, Field, Input } from "@components/common/ui";
import { useUnsavedChanges } from "@hooks/useUnsavedChanges";
import {
  useListStaffQuery,
  useListRolesQuery,
  useSetStaffRolesMutation,
} from "@services/saasadmin";
import { apiErrorMessage } from "@services/http";
import type { ApiRecord } from "@services/saasadmin";
import { useCan } from "@services/authorization/permissions";

interface StaffOption {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  roleAssignments: Array<{
    roleId: string;
    expiresAt: string | null;
    reason: string | null;
    isActive: boolean;
  }>;
}

interface RoleOption {
  id: string;
  key: string;
  name: string;
  description: string;
}

function mapStaff(row: ApiRecord): StaffOption {
  const name =
    (typeof row.displayName === "string" && row.displayName) ||
    [row.firstName, row.lastName].filter(Boolean).join(" ") ||
    String(row.email ?? "Unknown");
  return {
    id: String(row.id),
    name,
    email: String(row.email ?? ""),
    roleIds: Array.isArray(row.roleIds)
      ? (row.roleIds as unknown[]).map(String)
      : [],
    roleAssignments: Array.isArray(row.roleAssignments)
      ? row.roleAssignments.map((assignment) => {
          const item = assignment as ApiRecord;
          return {
            roleId: String(item.roleId ?? ""),
            expiresAt: typeof item.expiresAt === "string" ? item.expiresAt : null,
            reason: typeof item.reason === "string" ? item.reason : null,
            isActive: item.isActive === true,
          };
        })
      : [],
  };
}

function mapRole(row: ApiRecord): RoleOption {
  return {
    id: String(row.id),
    key: String(row.key ?? ""),
    name: String(row.name ?? row.key ?? "Untitled role"),
    description: typeof row.description === "string" ? row.description : "",
  };
}

export function RoleAssignmentScreen() {
  const canManageStaff = useCan("admin.staff.manage");
  const canAssignPrivilegedRole = useCan("admin.staff.privileged");
  const staffQuery = useListStaffQuery({ limit: 100 });
  const rolesQuery = useListRolesQuery({ limit: 100 });
  const [setStaffRoles, { isLoading: saving }] = useSetStaffRolesMutation();

  const staff = useMemo(
    () => (staffQuery.data?.data ?? []).map(mapStaff),
    [staffQuery.data],
  );
  const roles = useMemo(
    () => (rolesQuery.data?.data ?? []).map(mapRole),
    [rolesQuery.data],
  );

  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [staffSearch, setStaffSearch] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [pendingRoleIds, setPendingRoleIds] = useState<string[]>([]);
  const [expiresOn, setExpiresOn] = useState("");
  const [assignmentReason, setAssignmentReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedStaff =
    staff.find((member) => member.id === selectedStaffId) ?? null;

  useEffect(() => {
    if (!selectedStaffId && staff.length > 0) setSelectedStaffId(staff[0].id);
  }, [staff, selectedStaffId]);

  useEffect(() => {
    if (selectedStaff) {
      setPendingRoleIds(selectedStaff.roleIds);
      setExpiresOn("");
      setAssignmentReason("");
    }
  }, [selectedStaff]);

  const filteredStaff = staff.filter(
    (member) =>
      member.name.toLowerCase().includes(staffSearch.toLowerCase()) ||
      member.email.toLowerCase().includes(staffSearch.toLowerCase()),
  );

  const currentRoles = roles.filter((role) => pendingRoleIds.includes(role.id));
  const assignmentByRole = new Map(
    selectedStaff?.roleAssignments.map((assignment) => [
      assignment.roleId,
      assignment,
    ]) ?? [],
  );
  const expiredRoleIds = new Set(
    selectedStaff?.roleAssignments
      .filter((assignment) => !assignment.isActive)
      .map((assignment) => assignment.roleId) ?? [],
  );
  const expiredRoles = roles.filter((role) => expiredRoleIds.has(role.id));
  const availableRoles = roles.filter(
    (role) =>
      !pendingRoleIds.includes(role.id) &&
      role.name.toLowerCase().includes(roleSearch.toLowerCase()),
  );

  const dirty = selectedStaff
    ? [...pendingRoleIds].sort().join(",") !==
      [...selectedStaff.roleIds].sort().join(",")
    : false;

  useUnsavedChanges(dirty && !saving);

  const addRole = (roleId: string) => {
    setMessage(null);
    setPendingRoleIds((prev) =>
      prev.includes(roleId) ? prev : [...prev, roleId],
    );
  };

  const removeRole = (roleId: string) => {
    setMessage(null);
    setPendingRoleIds((prev) => prev.filter((id) => id !== roleId));
  };

  const handleSave = async () => {
    if (!selectedStaff || !canManageStaff) return;
    setError(null);
    setMessage(null);
    if (dirty && !assignmentReason.trim()) {
      setError("Enter a reason for changing this staff member's roles.");
      return;
    }
    try {
      await setStaffRoles({
        staffId: selectedStaff.id,
        body: {
          roleIds: pendingRoleIds,
          reason: assignmentReason.trim() || undefined,
          expiresAt: expiresOn
            ? `${expiresOn}T00:00:00.000Z`
            : undefined,
        },
      }).unwrap();
      setMessage("Role assignments saved.");
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  if (staffQuery.isError || rolesQuery.isError) {
    return (
      <SaasAdminScreen
        title="Staff Role Assignment"
        description="Search and select a staff member to manage their role assignments."
        breadcrumbs={[
          { label: "SaaS Admin" },
          { label: "Staff & Access" },
          { label: "Role Assignment" },
        ]}
      >
        <ErrorState message="Could not load staff or roles." />
      </SaasAdminScreen>
    );
  }

  return (
    <SaasAdminScreen
      title="Staff Role Assignment"
      description="Search and select a staff member to manage their role assignments."
      breadcrumbs={[
        { label: "SaaS Admin" },
        { label: "Staff & Access" },
        { label: "Role Assignment" },
      ]}
      actions={
        <Button
          onClick={handleSave}
          loading={saving}
          disabled={!dirty || !canManageStaff}
        >
          <Check className="h-4 w-4 mr-2" /> Save Assignments
        </Button>
      }
    >
      {message ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}
      {!canManageStaff ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          You have read-only access to staff role assignments.
        </div>
      ) : null}
      {canManageStaff ? (
        <div className="mb-6 grid gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <Field label="Expiry date for newly added roles" htmlFor="role-expiry">
            <Input
              id="role-expiry"
              type="date"
              value={expiresOn}
              onChange={(event) => setExpiresOn(event.target.value)}
            />
          </Field>
          <Field
            label="Reason for role changes"
            htmlFor="role-assignment-reason"
            required={dirty}
          >
            <Input
              id="role-assignment-reason"
              value={assignmentReason}
              onChange={(event) => setAssignmentReason(event.target.value)}
              placeholder="Business justification"
              maxLength={500}
            />
          </Field>
          <p className="text-xs text-slate-500 sm:col-span-2">
            Expiry applies to newly added roles. Expired assignments remain visible but no longer grant permissions.
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-1">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Select Staff Member
          </h3>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search staff..."
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {staffQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading staff…</p>
            ) : filteredStaff.length === 0 ? (
              <p className="text-sm text-slate-500">No staff found.</p>
            ) : (
              filteredStaff.map((member) => (
                <button
                  key={member.id}
                  onClick={() => {
                    setSelectedStaffId(member.id);
                    setMessage(null);
                    setError(null);
                  }}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${member.id === selectedStaffId ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:bg-slate-50"}`}
                >
                  <p className="font-medium text-slate-900">{member.name}</p>
                  <p className="text-sm text-slate-500">{member.email}</p>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="lg:col-span-1">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Assigned Roles
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto border border-slate-200 rounded-lg p-3">
            {currentRoles.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                No roles assigned
              </p>
            ) : (
              currentRoles.map((role) => {
                const assignment = assignmentByRole.get(role.id);
                return (
                  <div
                    key={role.id}
                    className="flex items-center justify-between p-2 bg-slate-50 rounded"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{role.name}</p>
                      <p className="text-xs text-slate-500">
                        {assignment?.expiresAt
                          ? `Expires ${new Date(assignment.expiresAt).toLocaleDateString()}`
                          : "No expiry"}
                        {assignment?.reason ? ` · ${assignment.reason}` : ""}
                      </p>
                    </div>
                    <button
                      disabled={
                        !canManageStaff ||
                        (role.key === "platform-owner" &&
                          !canAssignPrivilegedRole)
                      }
                      onClick={() => removeRole(role.id)}
                      className="flex min-h-11 min-w-11 items-center justify-center text-red-600 hover:text-red-800"
                      aria-label={`Remove ${role.name}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
          {expiredRoles.length > 0 ? (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase text-amber-800">
                Expired assignments
              </p>
              <ul className="space-y-2">
                {expiredRoles.map((role) => {
                  const assignment = assignmentByRole.get(role.id);
                  return (
                    <li key={role.id} className="text-sm text-amber-900">
                      {role.name}
                      {assignment?.expiresAt
                        ? ` · expired ${new Date(assignment.expiresAt).toLocaleDateString()}`
                        : ""}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </section>

        <section className="lg:col-span-1">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Available Roles
          </h3>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search roles..."
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto border border-slate-200 rounded-lg p-3">
            {rolesQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading roles…</p>
            ) : availableRoles.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                No roles available
              </p>
            ) : (
              availableRoles.map((role) => (
                <button
                  key={role.id}
                  disabled={
                    !canManageStaff ||
                    (role.key === "platform-owner" && !canAssignPrivilegedRole)
                  }
                  onClick={() => addRole(role.id)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <p className="font-medium text-slate-900 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-slate-400" />
                    {role.name}
                  </p>
                  {role.description ? (
                    <p className="text-xs text-slate-500 mt-1">
                      {role.description}
                    </p>
                  ) : null}
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </SaasAdminScreen>
  );
}
