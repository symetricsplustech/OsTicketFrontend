import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { ChevronRight, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { PermissionGate } from "@components/common/PermissionGate";
import { PromptDialog, type PromptOptions } from "@components/common/PromptDialog";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useGetUserQuery,
  useUpdateUserMutation,
  useSuspendUserMutation,
  useActivateUserMutation,
  useDeactivateUserMutation,
} from "@services/organizationadmin/usersApi";
import type { OrganizationUser } from "@services/organizationadmin/usersApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  ACTIVE: "info",
  INACTIVE: "muted",
  INVITED: "warning",
  SUSPENDED: "danger",
};

type VariantType =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted"
  | "outline"
  | "active"
  | "pending"
  | "suspended"
  | "archived"
  | "inactive"
  | "draft"
  | "published"
  | "disabled"
  | "enabled";

export function UserDetailScreen() {
  const { id } = useParams();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusAction, setStatusAction] = useState<"suspend" | "deactivate" | null>(
    null,
  );
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    jobTitle: "",
    phone: "",
    timezone: "",
    locale: "",
  });

  const {
    data: userData,
    isLoading: userLoading,
    error: userError,
    refetch: refetchUser,
  } = useGetUserQuery(id ?? "");
  const [updateUser] = useUpdateUserMutation();
  const [suspendUser] = useSuspendUserMutation();
  const [activateUser] = useActivateUserMutation();
  const [deactivateUser] = useDeactivateUserMutation();

  const user: OrganizationUser | undefined = userData?.data;

  useEffect(() => {
    if (!user) return;
    setForm({
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      jobTitle: user.jobTitle ?? "",
      phone: user.phone ?? "",
      timezone: user.timezone ?? "",
      locale: user.locale ?? "",
    });
  }, [
    user?.id,
    user?.firstName,
    user?.lastName,
    user?.jobTitle,
    user?.phone,
    user?.timezone,
    user?.locale,
  ]);

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      await updateUser({
        userId: user.id,
        body: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          jobTitle: form.jobTitle.trim() || null,
          phone: form.phone.trim() || null,
          timezone: form.timezone.trim(),
          locale: form.locale.trim(),
        },
      }).unwrap();
      toast.success("User details updated.");
      setIsEditing(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivate = async () => {
    if (!user) return;
    try {
      await activateUser(user.id).unwrap();
      toast.success("User activated.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleStatusAction = async (reason: string) => {
    if (!user || !statusAction) return;
    try {
      if (statusAction === "suspend") {
        await suspendUser({ userId: user.id, body: { reason } }).unwrap();
        toast.success("User suspended.");
      } else {
        await deactivateUser({ userId: user.id, body: { reason } }).unwrap();
        toast.success("User deactivated.");
      }
      setStatusAction(null);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const statusPromptOptions: PromptOptions = {
    label: "Reason (optional)",
  };

  if (userError) {
    return (
      <BaseScreen
        title="User"
        errorState={{
          title: "Failed to load user",
          message: userError instanceof Error ? userError.message : "Unknown error",
          onRetry: refetchUser,
        }}
      >
        <div>Error loading user</div>
      </BaseScreen>
    );
  }

  if (userLoading || !user) {
    return (
      <BaseScreen title="User" description="Loading user details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`User ${user.firstName || user.email}`}
      description={user.email || "User details"}
      breadcrumbs={[
        { label: "Organization & Users" },
        { label: "User Management" },
        { label: user.email || user.id },
      ]}
      backTo="/organization/organization-users/user-management/all-users"
      backLabel="Back to Users"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[user.status || "ACTIVE"] || "default"}>
                  {user.status || "—"}
                </Badge>
                <Badge variant="info">{user.userType || "—"}</Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {user.firstName || user.email}
              </h2>
              <p className="text-sm text-slate-500">
                {user.email || "No email provided"}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isEditing ? (
                <form
                  onSubmit={handleUpdate}
                  className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  {(
                    [
                      ["firstName", "First name"],
                      ["lastName", "Last name"],
                      ["jobTitle", "Job title"],
                      ["phone", "Phone"],
                      ["timezone", "Timezone"],
                      ["locale", "Locale"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="space-y-1">
                      <label
                        htmlFor={`user-${key}`}
                        className="text-xs font-semibold text-slate-500 uppercase"
                      >
                        {label}
                      </label>
                      <input
                        id={`user-${key}`}
                        value={form[key]}
                        required={key === "firstName" || key === "lastName"}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  ))}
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
                    ["User ID", user.id],
                    ["First Name", user.firstName],
                    ["Last Name", user.lastName],
                    ["Email", user.email],
                    ["Phone", user.phone],
                    ["Job Title", user.jobTitle],
                    ["User Type", user.userType],
                    ["Timezone", user.timezone],
                    ["Locale", user.locale],
                    ["Status", user.status],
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
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {!isEditing && (
                <PermissionGate permissions="users.update">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit User <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              {(user.status === "ACTIVE" || user.status === "INVITED") && (
                <PermissionGate permissions="users.suspend">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    onClick={() => setStatusAction("suspend")}
                  >
                    Suspend User <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              {(user.status === "SUSPENDED" || user.status === "INACTIVE") && (
                <PermissionGate permissions="users.activate">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    onClick={() => void handleActivate()}
                  >
                    Activate User <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              {(user.status === "ACTIVE" || user.status === "SUSPENDED") && (
                <PermissionGate permissions="users.deactivate">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    onClick={() => setStatusAction("deactivate")}
                  >
                    Deactivate User <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">{user.id}</div>
                  <div className="text-xs text-slate-500">User ID</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Roles</h3>
            <div className="space-y-3">
              {user.roles && user.roles.length > 0 ? (
                user.roles.map((role: any) => (
                  <div key={role.id} className="flex items-start gap-3">
                    <div className="text-xs font-semibold text-slate-500">{role.name}</div>
                    <div className="text-xs text-slate-600">{role.key || "—"}</div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 italic">No roles assigned</div>
              )}
            </div>
          </div>
        </div>
      </div>
      <PromptDialog
        isOpen={statusAction !== null}
        title={statusAction === "suspend" ? "Suspend user" : "Deactivate user"}
        options={statusPromptOptions}
        onCancel={() => setStatusAction(null)}
        onConfirm={(reason) => void handleStatusAction(reason)}
      />
    </BaseScreen>
  );
}

export default UserDetailScreen;
