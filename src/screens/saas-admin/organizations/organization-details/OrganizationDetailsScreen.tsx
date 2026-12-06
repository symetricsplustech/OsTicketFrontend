import { useState, type FormEvent } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  Edit,
  Settings,
  FileText,
  Users,
  ShieldCheck,
  Link as LinkIcon,
  Activity,
  PauseCircle,
  PlayCircle,
  Globe,
  Clock,
  RefreshCw,
  Plus,
  Check,
  Ban,
  Trash2,
  KeyRound,
} from "lucide-react";
import { SaasAdminScreen } from "@/screens/saas-admin/components/SaasAdminScreen";
import { Button, ErrorState, Input } from "@components/common/ui";
import { Modal } from "@components/common/Modal";
import { PasswordInput } from "@components/common/PasswordInput";
import {
  StatusBadge,
  StatCard,
  DataTable,
  ConfirmDialog,
} from "@/screens/saas-admin/components/ui";
import type { StatusVariant } from "@/screens/saas-admin/components/ui";
import { cn } from "@utils/cn";
import {
  useGetOrganizationQuery,
  useOrganizationOverviewQuery,
  useOrganizationUsersQuery,
  useOrganizationHealthQuery,
  useOrganizationActivityQuery,
  useOrganizationRolesQuery,
  useCreateOrganizationOrgUserMutation,
  useSuspendOrganizationMutation,
  useReactivateOrganizationMutation,
  useListOrganizationDomainsQuery,
  useCreateOrganizationDomainMutation,
  useVerifyOrganizationDomainMutation,
  useActivateOrganizationDomainMutation,
  useDisableOrganizationDomainMutation,
  useDeleteOrganizationDomainMutation,
  useOrganizationProvisioningStatusQuery,
  useProvisionOrganizationMutation,
  useSetOrganizationUserPasswordMutation,
  apiErrorMessage,
} from "@services/saasadmin";
import type { ApiRecord } from "@services/saasadmin";
import { useCan } from "@services/authorization/permissions";

const TABS = [
  { key: "overview", label: "Overview", icon: Activity },
  { key: "users", label: "Users", icon: Users },
  { key: "domains", label: "Domains", icon: Globe },
  { key: "health", label: "Health", icon: ShieldCheck },
  { key: "lifecycle", label: "Lifecycle", icon: Clock },
  { key: "activity", label: "Activity", icon: FileText },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const statusVariant: Record<string, StatusVariant> = {
  ACTIVE: "active",
  PROVISIONING: "pending",
  SUSPENDED: "suspended",
  ARCHIVED: "archived",
  FAILED: "disabled",
};

function countOf(record: ApiRecord | undefined, key: string): number {
  const counts = (record?._count ?? {}) as ApiRecord;
  return Number(counts[key] ?? 0);
}

function fmt(value: unknown): string {
  return value ? new Date(String(value)).toLocaleString() : "—";
}

export function OrganizationDetailsScreen() {
  const { organizationId } = useParams<{ organizationId: string }>();
  const navigate = useNavigate();
  const canManageOrganization = useCan("admin.organizations.update");
  const canProvision = useCan("admin.organizations.provision");
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [dialog, setDialog] = useState<"suspend" | "reactivate" | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendReasonError, setSuspendReasonError] = useState("");
  const [passwordTarget, setPasswordTarget] = useState<{
    userId: string;
    name: string;
    email: string;
  } | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteForm, setInviteForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
  });
  const [inviteRoleKeys, setInviteRoleKeys] = useState<string[]>([]);

  const closeDialog = () => {
    setDialog(null);
    setSuspendReason("");
    setSuspendReasonError("");
  };

  const organizationQuery = useGetOrganizationQuery(organizationId ?? "", { skip: !organizationId });
  const overviewQuery = useOrganizationOverviewQuery(organizationId ?? "", {
    skip: !organizationId,
  });
  const usersQuery = useOrganizationUsersQuery(
    { organizationId: organizationId ?? "", limit: 100 },
    {
      skip:
        !organizationId ||
        (activeTab !== "users" && activeTab !== "overview"),
    },
  );
  const organizationRolesQuery = useOrganizationRolesQuery(
    organizationId ?? "",
    { skip: !organizationId || activeTab !== "users" || !inviteOpen },
  );
  const [createOrganizationOrgUser] =
    useCreateOrganizationOrgUserMutation();
  const healthQuery = useOrganizationHealthQuery(organizationId ?? "", {
    skip: !organizationId || activeTab !== "health",
  });
  const activityQuery = useOrganizationActivityQuery(
    { organizationId: organizationId ?? "", limit: 50 },
    { skip: !organizationId || activeTab !== "activity" },
  );
  const [suspendOrganization] = useSuspendOrganizationMutation();
  const [reactivateOrganization] = useReactivateOrganizationMutation();
  const domainsQuery = useListOrganizationDomainsQuery(organizationId ?? "", {
    skip: !organizationId || activeTab !== "domains",
  });
  const [createDomain] = useCreateOrganizationDomainMutation();
  const [verifyDomain] = useVerifyOrganizationDomainMutation();
  const [activateDomain] = useActivateOrganizationDomainMutation();
  const [disableDomain] = useDisableOrganizationDomainMutation();
  const [deleteDomain] = useDeleteOrganizationDomainMutation();
  const provisioningQuery = useOrganizationProvisioningStatusQuery(organizationId ?? "", {
    skip: !organizationId || activeTab !== "lifecycle",
  });
  const [provisionOrganization] = useProvisionOrganizationMutation();
  const [setOrganizationUserPassword, setPasswordState] =
    useSetOrganizationUserPasswordMutation();

  const [newDomain, setNewDomain] = useState("");
  const [domainBusy, setDomainBusy] = useState(false);
  const [domainDialog, setDomainDialog] = useState<{
    id: string;
    domain: string;
    action: "disable" | "delete";
  } | null>(null);
  const [provisionBusy, setProvisionBusy] = useState(false);

  const organization = organizationQuery.data?.data as ApiRecord | undefined;
  const overview = overviewQuery.data?.data as ApiRecord | undefined;
  const status = String(organization?.status ?? "");

  if (organizationQuery.isLoading) {
    return (
      <SaasAdminScreen
        title="Organization"
        description="Loading organization…"
        backTo="/saas-admin/organizations/all-organizations"
        backLabel="Back to All Organizations"
        breadcrumbs={[
          { label: "SaaS Admin" },
          { label: "Organization Management" },
          { label: "All Organizations", href: "/saas-admin/organizations/all-organizations" },
          { label: "Organization" },
        ]}
      >
        <p className="text-sm text-slate-500">Loading organization…</p>
      </SaasAdminScreen>
    );
  }

  if (organizationQuery.isError || !organization) {
    return (
      <SaasAdminScreen
        title="Organization"
        description="Organization details"
        backTo="/saas-admin/organizations/all-organizations"
        backLabel="Back to All Organizations"
        breadcrumbs={[
          { label: "SaaS Admin" },
          { label: "Organization Management" },
          { label: "All Organizations", href: "/saas-admin/organizations/all-organizations" },
          { label: "Organization" },
        ]}
      >
        <ErrorState message="Could not load this organization." />
      </SaasAdminScreen>
    );
  }

  const name = String(organization.name ?? "Organization");

  const handleConfirm = async () => {
    if (!organizationId) return;
    if (dialog === "suspend") {
      const reason = suspendReason.trim();
      if (reason.length < 4) {
        setSuspendReasonError("Provide a reason of at least 4 characters.");
        return;
      }
      setSuspendReasonError("");
      setDialogBusy(true);
      try {
        await suspendOrganization({
          organizationId,
          body: { reason },
        }).unwrap();
        toast.success(`Organization "${name}" suspended.`);
        closeDialog();
      } catch (cause) {
        toast.error(apiErrorMessage(cause));
      } finally {
        setDialogBusy(false);
      }
    } else if (dialog === "reactivate") {
      setDialogBusy(true);
      try {
        await reactivateOrganization(organizationId).unwrap();
        toast.success(`Organization "${name}" reactivated.`);
        closeDialog();
      } catch (cause) {
        toast.error(apiErrorMessage(cause));
      } finally {
        setDialogBusy(false);
      }
    }
  };

  const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!organizationId) return;
    if (inviteRoleKeys.length === 0) {
      setInviteError("Select at least one active organization role.");
      return;
    }

    setInviteBusy(true);
    setInviteError("");
    try {
      await createOrganizationOrgUser({
        organizationId,
        body: {
          email: inviteForm.email.trim(),
          firstName: inviteForm.firstName.trim(),
          lastName: inviteForm.lastName.trim(),
          roleKeys: inviteRoleKeys,
        },
      }).unwrap();
      toast.success("Invitation sent. The user must accept it before signing in.");
      setInviteOpen(false);
      setInviteForm({ email: "", firstName: "", lastName: "" });
      setInviteRoleKeys([]);
    } catch (cause) {
      setInviteError(apiErrorMessage(cause));
    } finally {
      setInviteBusy(false);
    }
  };

  const handleAddDomain = async () => {
    if (!organizationId) return;
    const domain = newDomain.trim().toLowerCase();
    if (!domain) return;
    setDomainBusy(true);
    try {
      await createDomain({ organizationId, body: { domain } }).unwrap();
      toast.success("Domain added. Complete DNS verification to activate it.");
      setNewDomain("");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setDomainBusy(false);
    }
  };

  const handleDomainAction = async (
    domainId: string,
    action: "verify" | "activate",
  ) => {
    if (!organizationId) return;
    setDomainBusy(true);
    try {
      if (action === "verify")
        await verifyDomain({ organizationId, domainId }).unwrap();
      else await activateDomain({ organizationId, domainId }).unwrap();
      toast.success(
        action === "verify" ? "Verification requested." : "Domain activated.",
      );
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setDomainBusy(false);
    }
  };

  const handleDomainConfirm = async () => {
    if (!organizationId || !domainDialog) return;
    setDomainBusy(true);
    try {
      if (domainDialog.action === "disable")
        await disableDomain({ organizationId, domainId: domainDialog.id }).unwrap();
      else await deleteDomain({ organizationId, domainId: domainDialog.id }).unwrap();
      toast.success(
        domainDialog.action === "disable"
          ? "Domain disabled."
          : "Domain removed.",
      );
      setDomainDialog(null);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setDomainBusy(false);
    }
  };

  const handleProvision = async () => {
    if (!organizationId) return;
    setProvisionBusy(true);
    try {
      await provisionOrganization({ organizationId }).unwrap();
      toast.success("Provisioning run started.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setProvisionBusy(false);
    }
  };

  const renderOverview = () => {
    const enabledServices = Number(
      (overview?.operational as ApiRecord | undefined)?.enabledServices ?? 0,
    );
    const recentEvents = Number(
      (overview?.operational as ApiRecord | undefined)?.recentActivityEvents ??
        0,
    );
    const organizationUsers = (usersQuery.data?.data ?? [])
      .map((membership) => {
        const row = membership as ApiRecord;
        const user = (row.user ?? {}) as ApiRecord;
        const assignments = (row.roleAssignments ?? []) as ApiRecord[];
        const isOrganizationAdmin =
          String(row.roleKey ?? "") === "org-admin" ||
          assignments.some(
            (assignment) =>
              (assignment.role as ApiRecord | undefined)?.key === "org-admin",
          );
        return {
          userId: String(user.id ?? ""),
          email: String(user.email ?? ""),
          name: String(
            user.displayName ??
              [user.firstName, user.lastName].filter(Boolean).join(" ") ??
              user.email ??
              "Organization User",
          ),
          isOrganizationAdmin,
          isActive:
            String(user.status ?? "").toUpperCase() === "ACTIVE" &&
            String(row.status ?? "").toUpperCase() === "ACTIVE",
        };
      });
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Users"
            value={countOf(organization, "memberships")}
            icon={<Users className="h-6 w-6" />}
            color="info"
          />
          <StatCard
            label="Domains"
            value={countOf(organization, "domains")}
            icon={<LinkIcon className="h-6 w-6" />}
            color="info"
          />
          <StatCard
            label="Enabled Services"
            value={enabledServices}
            icon={<ShieldCheck className="h-6 w-6" />}
            color="success"
          />
          <StatCard
            label="Activity (7d)"
            value={recentEvents}
            icon={<Activity className="h-6 w-6" />}
            color="warning"
          />
        </div>

        <section
          aria-labelledby="organization-user-passwords-title"
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3
                id="organization-user-passwords-title"
                className="text-lg font-semibold text-slate-900"
              >
                Organization User Passwords
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Set a new password directly for an active organization
                account. The user will be signed out of active sessions.
              </p>
              {!canManageOrganization ? (
                <p className="mt-2 text-sm text-amber-700">
                  Your SaaS Admin role does not have permission to change
                  organization passwords.
                </p>
              ) : null}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTab("users")}
            >
              View organization users
            </Button>
          </div>
          {usersQuery.isLoading ? (
            <p className="mt-4 text-sm text-slate-500">
              Loading organization accounts…
            </p>
          ) : usersQuery.isError ? (
            <p className="mt-4 text-sm text-red-600">
              Could not load organization accounts.
            </p>
          ) : organizationUsers.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No organization user accounts were found.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {organizationUsers.map((user) => (
                <li
                  key={user.userId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {user.name}
                      {user.isOrganizationAdmin ? (
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          Organization Admin
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-sm text-slate-600">
                      {user.email}
                    </p>
                  </div>
                  {canManageOrganization && user.isActive && user.userId ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openPasswordDialog(user)}
                    >
                      <KeyRound className="mr-2 h-4 w-4" />
                      Change password
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Organization
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Slug</dt>
                <dd className="font-mono">{String(organization.slug ?? "—")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <StatusBadge
                    status={status}
                    variant={statusVariant[status] ?? "default"}
                  />
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Provisioning</dt>
                <dd className="font-medium">
                  {String(organization.provisioningStatus ?? "—")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Industry</dt>
                <dd className="font-medium">
                  {String(organization.industry ?? "—")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Timezone</dt>
                <dd className="font-medium">
                  {String(organization.timezone ?? "—")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Locale</dt>
                <dd className="font-medium">{String(organization.locale ?? "—")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Created</dt>
                <dd className="font-medium">{fmt(organization.createdAt)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Updated</dt>
                <dd className="font-medium">{fmt(organization.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Primary Contact
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-medium">
                  {String(organization.primaryContactName ?? "—")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium">
                  {String(organization.primaryContactEmail ?? "—")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Website</dt>
                <dd className="font-medium">{String(organization.website ?? "—")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Notes</dt>
                <dd className="font-medium max-w-xs text-right">
                  {String(organization.notes ?? "—")}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Quick Actions
          </h3>
          <div className="flex flex-wrap gap-2">
            <Link to={`/saas-admin/organizations/configuration/${organizationId}`}>
              <Button variant="outline" className="gap-2">
                <Settings className="h-4 w-4" /> Configure Organization
              </Button>
            </Link>
            {status === "ACTIVE" && (
              <Button
                variant="outline"
                className="gap-2 text-red-600 hover:bg-red-50"
                onClick={() => setDialog("suspend")}
              >
                <PauseCircle className="h-4 w-4" /> Suspend Organization
              </Button>
            )}
            {status === "SUSPENDED" && (
              <Button
                variant="outline"
                className="gap-2 text-emerald-600 hover:bg-emerald-50"
                onClick={() => setDialog("reactivate")}
              >
                <PlayCircle className="h-4 w-4" /> Reactivate Organization
              </Button>
            )}
          </div>
        </section>
      </div>
    );
  };

  const openPasswordDialog = (user: {
    userId: string;
    name: string;
    email: string;
  }) => {
    setPasswordTarget(user);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
  };

  const closePasswordDialog = () => {
    if (setPasswordState.isLoading) return;
    setPasswordTarget(null);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
  };

  const handleSetOrganizationUserPassword = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!organizationId || !passwordTarget || setPasswordState.isLoading) return;
    if (newPassword !== confirmPassword) {
      setPasswordError("The passwords do not match.");
      return;
    }
    if (
      newPassword.length < 12 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/\d/.test(newPassword) ||
      !/[^A-Za-z0-9]/.test(newPassword)
    ) {
      setPasswordError(
        "Use at least 12 characters with uppercase and lowercase letters, a number, and a symbol.",
      );
      return;
    }
    try {
      await setOrganizationUserPassword({
        organizationId,
        userId: passwordTarget.userId,
        password: newPassword,
      }).unwrap();
      toast.success(`Password updated for ${passwordTarget.email}.`);
      setPasswordTarget(null);
      setNewPassword("");
      setConfirmPassword("");
      setPasswordError("");
    } catch (cause) {
      setPasswordError(apiErrorMessage(cause));
    }
  };

  const renderUsers = () => {
    const payload = (usersQuery.data?.data ?? []) as ApiRecord[];
    const rows = payload.map((row) => {
      const user = (row.user ?? {}) as ApiRecord;
      const assignments = (row.roleAssignments ?? []) as ApiRecord[];
      return {
        id: String(row.id),
        userId: String(user.id ?? ""),
        roleKey: String(row.roleKey ?? ""),
        name: String(
          user.displayName ??
            [user.firstName, user.lastName].filter(Boolean).join(" ") ??
            user.email ??
            "—",
        ),
        email: String(user.email ?? ""),
        status: String(user.status ?? ""),
        membershipStatus: String(row.status ?? ""),
        isOrganizationAdmin: assignments.some(
          (assignment) =>
            (assignment.role as ApiRecord | undefined)?.key === "org-admin",
        ) || String(row.roleKey ?? "") === "org-admin",
        mfaEnabled: Boolean(user.mfaEnabled),
        lastLoginAt: user.lastLoginAt ? String(user.lastLoginAt) : "",
      };
    });
    const columns = [
      {
        key: "name",
        header: "Name",
        render: (r: (typeof rows)[number]) => (
          <div className="space-y-2">
            <span className="block font-medium text-slate-900">
              {r.name}
              {r.isOrganizationAdmin ? (
                <span className="ml-2 text-xs font-normal text-slate-500">
                  Organization Admin
                </span>
              ) : null}
            </span>
            {canManageOrganization &&
            r.status.toUpperCase() === "ACTIVE" &&
            r.membershipStatus.toUpperCase() === "ACTIVE" &&
            r.userId ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  openPasswordDialog({
                    userId: r.userId,
                    name: r.name,
                    email: r.email,
                  })
                }
              >
                <KeyRound className="mr-2 h-4 w-4" />
                Change password
              </Button>
            ) : null}
          </div>
        ),
      },
      {
        key: "email",
        header: "Email",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">{r.email}</span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (r: (typeof rows)[number]) => (
          <StatusBadge
            status={r.status.toLowerCase()}
            variant={r.status.toUpperCase() === "ACTIVE" ? "active" : "pending"}
            size="sm"
          />
        ),
      },
      {
        key: "mfaEnabled",
        header: "MFA",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">
            {r.mfaEnabled ? "Enabled" : "Disabled"}
          </span>
        ),
      },
      {
        key: "lastLoginAt",
        header: "Last Login",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">
            {r.lastLoginAt ? new Date(r.lastLoginAt).toLocaleString() : "Never"}
          </span>
        ),
      },
    ];
    return usersQuery.isError ? (
      <ErrorState message="Could not load organization users." />
    ) : (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div>
            <h3 className="font-semibold text-slate-900">
              Organization users
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Invite users with active roles from this organization. They set
              their own password after accepting the email invitation.
            </p>
          </div>
          <Button
            type="button"
            disabled={!canManageOrganization}
            onClick={() => {
              setInviteError("");
              setInviteOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Invite user
          </Button>
        </div>
        {!canManageOrganization ? (
          <p className="text-sm text-amber-700">
            Your SaaS Admin role does not have permission to invite organization users.
          </p>
        ) : null}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          loading={usersQuery.isLoading}
          emptyTitle="No users"
          emptyDescription="This organization has no members."
        />
      </div>
    );
  };

  const renderDomains = () => {
    const payload = (domainsQuery.data?.data ?? []) as ApiRecord[];
    const variantFor = (s: string): StatusVariant => {
      switch (s.toUpperCase()) {
        case "ACTIVE":
          return "active";
        case "VERIFIED":
          return "enabled";
        case "PENDING_VERIFICATION":
          return "pending";
        case "DISABLED":
          return "suspended";
        case "FAILED":
          return "disabled";
        default:
          return "default";
      }
    };
    const rows = payload.map((row) => ({
      id: String(row.id),
      domain: String(row.domain ?? ""),
      type: String(row.type ?? ""),
      status: String(row.status ?? ""),
      verifiedAt: row.verifiedAt ? String(row.verifiedAt) : "",
      lastError: row.lastError ? String(row.lastError) : "",
    }));
    const columns = [
      {
        key: "domain",
        header: "Domain",
        render: (r: (typeof rows)[number]) => (
          <span className="font-mono text-sm text-slate-900">{r.domain}</span>
        ),
      },
      {
        key: "type",
        header: "Type",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">{r.type || "—"}</span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (r: (typeof rows)[number]) => (
          <StatusBadge
            status={r.status.replace(/_/g, " ").toLowerCase()}
            variant={variantFor(r.status)}
            size="sm"
          />
        ),
        sortable: true,
      },
      {
        key: "verifiedAt",
        header: "Verified",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">
            {r.verifiedAt ? new Date(r.verifiedAt).toLocaleDateString() : "—"}
          </span>
        ),
      },
    ];
    const actions = [
      {
        label: "Verify",
        icon: <RefreshCw className="h-3.5 w-3.5" />,
        show: (r: (typeof rows)[number]) => r.status === "PENDING_VERIFICATION",
        onClick: (r: (typeof rows)[number]) =>
          handleDomainAction(r.id, "verify"),
      },
      {
        label: "Activate",
        icon: <Check className="h-3.5 w-3.5" />,
        show: (r: (typeof rows)[number]) => r.status === "VERIFIED",
        onClick: (r: (typeof rows)[number]) =>
          handleDomainAction(r.id, "activate"),
      },
      {
        label: "Disable",
        icon: <Ban className="h-3.5 w-3.5" />,
        variant: "danger" as const,
        show: (r: (typeof rows)[number]) => r.status === "ACTIVE",
        onClick: (r: (typeof rows)[number]) =>
          setDomainDialog({ id: r.id, domain: r.domain, action: "disable" }),
      },
      {
        label: "Delete",
        icon: <Trash2 className="h-3.5 w-3.5" />,
        variant: "danger" as const,
        onClick: (r: (typeof rows)[number]) =>
          setDomainDialog({ id: r.id, domain: r.domain, action: "delete" }),
      },
    ];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <label className="flex-1 text-sm">
            <span className="mb-1 block font-medium text-slate-700">
              Add custom domain
            </span>
            <Input
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value.toLowerCase())}
              placeholder="portal.acme.com"
            />
          </label>
          <Button
            onClick={handleAddDomain}
            loading={domainBusy}
            disabled={!newDomain.trim()}
          >
            <Plus className="h-4 w-4 mr-1" /> Add Domain
          </Button>
        </div>
        {domainsQuery.isError ? (
          <ErrorState message="Could not load organization domains." />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            loading={domainsQuery.isLoading}
            actions={actions}
            emptyTitle="No domains"
            emptyDescription="No custom domains configured for this organization."
          />
        )}
      </div>
    );
  };

  const renderLifecycle = () => {
    if (provisioningQuery.isError)
      return <ErrorState message="Could not load provisioning status." />;
    if (provisioningQuery.isLoading)
      return (
        <p className="text-sm text-slate-500">Loading provisioning status…</p>
      );
    const payload = provisioningQuery.data?.data as ApiRecord | undefined;
    const organizationInfo = (payload?.organization ?? {}) as ApiRecord;
    const latest = (payload?.latestRun ?? undefined) as ApiRecord | undefined;
    const jobs = (payload?.recentJobs ?? []) as ApiRecord[];
    const steps = (latest?.steps ?? []) as ApiRecord[];
    const provisioningStatus = String(
      organizationInfo.provisioningStatus ??
        organization?.provisioningStatus ??
        "NOT_STARTED",
    );
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Provisioning"
            value={provisioningStatus}
            color={
              provisioningStatus === "COMPLETED"
                ? "success"
                : provisioningStatus === "FAILED"
                  ? "danger"
                  : "warning"
            }
          />
          <StatCard
            label="Attempts"
            value={Number(organizationInfo.provisionAttempts ?? 0)}
          />
          <StatCard
            label="Provisioned"
            value={
              organizationInfo.provisionedAt
                ? new Date(
                    String(organizationInfo.provisionedAt),
                  ).toLocaleDateString()
                : "—"
            }
          />
          <StatCard label="Current Status" value={status || "—"} />
        </div>

        {organizationInfo.provisionError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Last error: {String(organizationInfo.provisionError)}
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <Button
            onClick={handleProvision}
            loading={provisionBusy}
            disabled={
              !canProvision ||
              provisionBusy ||
              provisioningStatus === "IN_PROGRESS"
            }
          >
            <RefreshCw className="h-4 w-4 mr-1" />{" "}
            {provisioningStatus === "COMPLETED"
              ? "Re-run provisioning"
              : "Run / retry provisioning"}
          </Button>
          {!canProvision ? (
            <p className="text-sm text-amber-700">
              Your SaaS Admin role cannot manage organization provisioning.
            </p>
          ) : null}
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            Latest run steps
          </h3>
          {steps.length === 0 ? (
            <p className="text-sm text-slate-500">
              No provisioning steps recorded yet.
            </p>
          ) : (
            <ol className="space-y-2 text-sm">
              {steps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
                >
                  <span className="font-medium capitalize text-slate-800">
                    {String(step.step ?? "step")}
                  </span>
                  <span className="flex items-center gap-2 text-slate-500">
                    {step.detail ? String(step.detail) : null}
                    <StatusBadge
                      status={String(step.status ?? "")}
                      variant={
                        String(step.status) === "ok" ? "active" : "disabled"
                      }
                      size="sm"
                    />
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            Provisioning jobs
          </h3>
          {jobs.length === 0 ? (
            <p className="text-sm text-slate-500">
              No provisioning jobs recorded.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {jobs.map((job) => (
                <li
                  key={String(job.id)}
                  className="flex items-center justify-between py-2"
                >
                  <span className="font-mono text-xs text-slate-600">
                    {String(job.id)}
                  </span>
                  <span className="flex items-center gap-3 text-slate-500">
                    <span>attempts: {Number(job.attempts ?? 0)}</span>
                    <StatusBadge
                      status={String(job.status ?? "")}
                      variant={
                        String(job.status) === "COMPLETED"
                          ? "active"
                          : String(job.status) === "FAILED"
                            ? "disabled"
                            : "pending"
                      }
                      size="sm"
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  };

  const renderHealth = () => {
    if (healthQuery.isError)
      return <ErrorState message="Could not load organization health." />;
    const health = healthQuery.data?.data as ApiRecord | undefined;
    const checks = (health?.checks ?? []) as ApiRecord[];
    if (healthQuery.isLoading)
      return <p className="text-sm text-slate-500">Loading health…</p>;
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">Overall</span>
          <StatusBadge
            status={String(health?.status ?? "unknown")}
            variant={
              String(health?.status) === "healthy" ? "active" : "pending"
            }
          />
        </div>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {checks.map((check) => (
            <li
              key={String(check.name)}
              className="flex items-center justify-between px-4 py-3"
            >
              <span className="text-sm font-medium text-slate-800 capitalize">
                {String(check.name)}
              </span>
              <span className="flex items-center gap-3 text-sm text-slate-500">
                {String(check.detail ?? "")}
                <StatusBadge
                  status={String(check.status)}
                  variant={String(check.status) === "ok" ? "active" : "pending"}
                  size="sm"
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  const renderActivity = () => {
    const payload = (activityQuery.data?.data ?? []) as ApiRecord[];
    const rows = payload.map((row) => ({
      id: String(row.id),
      createdAt: row.createdAt ? String(row.createdAt) : "",
      actorEmail: String(row.actorEmail ?? ""),
      action: String(row.action ?? ""),
      resourceType: String(row.resourceType ?? ""),
      outcome: String(row.outcome ?? "").toLowerCase(),
    }));
    const columns = [
      {
        key: "createdAt",
        header: "Timestamp",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm font-mono">
            {r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}
          </span>
        ),
      },
      {
        key: "action",
        header: "Action",
        render: (r: (typeof rows)[number]) => (
          <StatusBadge status={r.action || "—"} variant="default" size="sm" />
        ),
      },
      {
        key: "resourceType",
        header: "Resource",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">
            {r.resourceType || "—"}
          </span>
        ),
      },
      {
        key: "actorEmail",
        header: "Actor",
        render: (r: (typeof rows)[number]) => (
          <span className="text-sm text-slate-700">
            {r.actorEmail || "system"}
          </span>
        ),
      },
      {
        key: "outcome",
        header: "Outcome",
        render: (r: (typeof rows)[number]) => (
          <StatusBadge
            status={r.outcome}
            variant={r.outcome === "success" ? "active" : "default"}
            size="sm"
          />
        ),
      },
    ];
    return activityQuery.isError ? (
      <ErrorState message="Could not load organization activity." />
    ) : (
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={activityQuery.isLoading}
        emptyTitle="No activity"
        emptyDescription="No audit events recorded for this organization."
      />
    );
  };

  return (
    <SaasAdminScreen
      title={name}
      description={`Status: ${status || "unknown"}`}
      backTo="/saas-admin/organizations/all-organizations"
      backLabel="Back to All Organizations"
      breadcrumbs={[
        { label: "SaaS Admin" },
        { label: "Organization Management" },
        { label: "All Organizations", href: "/saas-admin/organizations/all-organizations" },
        { label: name },
      ]}
      actions={
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() =>
              navigate(`/saas-admin/organizations/configuration/${organizationId}`)
            }
          >
            <Edit className="h-4 w-4 mr-2" /> Configure
          </Button>
          {status === "ACTIVE" && (
            <Button
              variant="outline"
              onClick={() => setDialog("suspend")}
              className="text-red-600 hover:bg-red-50"
            >
              <PauseCircle className="h-4 w-4 mr-2" /> Suspend
            </Button>
          )}
          {status === "SUSPENDED" && (
            <Button
              variant="outline"
              onClick={() => setDialog("reactivate")}
              className="text-emerald-600 hover:bg-emerald-50"
            >
              <PlayCircle className="h-4 w-4 mr-2" /> Reactivate
            </Button>
          )}
        </div>
      }
    >
      <nav aria-label="Organization tabs" className="mb-6 border-b border-slate-200">
        <ul className="flex flex-wrap gap-1 -mb-px">
          {TABS.map((tab) => (
            <li key={tab.key}>
              <button
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors",
                  activeTab === tab.key
                    ? "border-brand-600 text-brand-600"
                    : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50",
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {activeTab === "overview" ? renderOverview() : null}
      {activeTab === "users" ? renderUsers() : null}
      {activeTab === "domains" ? renderDomains() : null}
      {activeTab === "health" ? renderHealth() : null}
      {activeTab === "lifecycle" ? renderLifecycle() : null}
      {activeTab === "activity" ? renderActivity() : null}

      <Modal
        isOpen={inviteOpen}
        onClose={() => {
          if (!inviteBusy) setInviteOpen(false);
        }}
        title="Invite organization user"
        description="An invitation email lets the user create their own password. Select the least-privilege active roles they need."
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setInviteOpen(false)}
              disabled={inviteBusy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="organization-user-invite-form"
              loading={inviteBusy}
              disabled={
                inviteBusy ||
                organizationRolesQuery.isLoading ||
                organizationRolesQuery.isError
              }
            >
              Send invitation
            </Button>
          </>
        }
      >
        <form
          id="organization-user-invite-form"
          onSubmit={handleInviteSubmit}
          className="space-y-4"
        >
          {inviteError ? (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {inviteError}
            </p>
          ) : null}
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Email</span>
            <Input
              type="email"
              autoComplete="email"
              required
              maxLength={320}
              value={inviteForm.email}
              onChange={(event) =>
                setInviteForm((current) => ({
                  ...current,
                  email: event.target.value,
                }))
              }
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">
                First name
              </span>
              <Input
                autoComplete="given-name"
                required
                maxLength={120}
                value={inviteForm.firstName}
                onChange={(event) =>
                  setInviteForm((current) => ({
                    ...current,
                    firstName: event.target.value,
                  }))
                }
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">
                Last name
              </span>
              <Input
                autoComplete="family-name"
                required
                maxLength={120}
                value={inviteForm.lastName}
                onChange={(event) =>
                  setInviteForm((current) => ({
                    ...current,
                    lastName: event.target.value,
                  }))
                }
              />
            </label>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">
              Active organization roles
            </legend>
            {organizationRolesQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading available roles…</p>
            ) : organizationRolesQuery.isError ? (
              <p role="alert" className="text-sm text-red-600">
                Could not load organization roles.
              </p>
            ) : (
              <>
                {((organizationRolesQuery.data?.data ?? []) as ApiRecord[])
                  .length === 0 ? (
                  <p className="text-sm text-amber-700">
                    No active organization roles are available. Create or
                    activate a role before inviting users.
                  </p>
                ) : (
                  <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
                    {((organizationRolesQuery.data?.data ?? []) as ApiRecord[]).map(
                      (role) => {
                        const key = String(role.key);
                        return (
                          <label
                            key={String(role.id)}
                            className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-2 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={inviteRoleKeys.includes(key)}
                              onChange={(event) =>
                                setInviteRoleKeys((current) =>
                                  event.target.checked
                                    ? [...current, key]
                                    : current.filter((value) => value !== key),
                                )
                              }
                              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                            />
                            <span>
                              <span className="block font-medium">
                                {String(role.name ?? key)}
                              </span>
                              {role.description ? (
                                <span className="block text-xs text-slate-500">
                                  {String(role.description)}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        );
                      },
                    )}
                  </div>
                )}
              </>
            )}
          </fieldset>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(passwordTarget)}
        onClose={closePasswordDialog}
        title="Change organization user password"
        description={
          passwordTarget
            ? `Set a new password for ${passwordTarget.name} (${passwordTarget.email}). Their active sessions will be revoked.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={closePasswordDialog}
              disabled={setPasswordState.isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="organization-user-password-form"
              loading={setPasswordState.isLoading}
              disabled={
                !newPassword ||
                newPassword !== confirmPassword ||
                setPasswordState.isLoading
              }
            >
              Set password
            </Button>
          </>
        }
      >
        <form
          id="organization-user-password-form"
          onSubmit={handleSetOrganizationUserPassword}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="organization-user-new-password"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              New password
            </label>
            <PasswordInput
              id="organization-user-new-password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={newPassword}
              aria-describedby="organization-user-password-policy"
              onChange={(event) => {
                setNewPassword(event.target.value);
                setPasswordError("");
              }}
            />
            <p
              id="organization-user-password-policy"
              className="mt-1 text-xs text-slate-500"
            >
              At least 12 characters, including uppercase and lowercase
              letters, a number, and a symbol.
            </p>
          </div>
          <div>
            <label
              htmlFor="organization-user-confirm-password"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Confirm new password
            </label>
            <PasswordInput
              id="organization-user-confirm-password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={confirmPassword}
              aria-invalid={
                confirmPassword.length > 0 && newPassword !== confirmPassword
              }
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setPasswordError("");
              }}
            />
            {confirmPassword && newPassword !== confirmPassword ? (
              <p className="mt-1 text-xs text-red-600">
                The passwords do not match.
              </p>
            ) : null}
          </div>
          {passwordError ? (
            <p role="alert" className="text-sm text-red-700">
              {passwordError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!dialog}
        onClose={closeDialog}
        onConfirm={handleConfirm}
        loading={dialogBusy}
        title={dialog === "suspend" ? "Suspend Organization" : "Reactivate Organization"}
        message={
          dialog === "suspend"
            ? `Are you sure you want to suspend "${name}"? This will block user sign-in and new work creation for this organization.`
            : `Are you sure you want to reactivate "${name}"? This will restore organization capabilities per platform policy.`
        }
        confirmLabel={dialog === "suspend" ? "Suspend" : "Reactivate"}
        variant={dialog === "suspend" ? "danger" : "info"}
      >
        {dialog === "suspend" ? (
          <div className="mt-4">
            <label
              htmlFor="suspend-reason"
              className="block text-sm font-medium text-slate-700"
            >
              Reason
            </label>
            <textarea
              id="suspend-reason"
              rows={3}
              value={suspendReason}
              onChange={(event) => {
                setSuspendReason(event.target.value);
                setSuspendReasonError("");
              }}
              aria-invalid={suspendReasonError ? true : undefined}
              aria-describedby={
                suspendReasonError ? "suspend-reason-error" : undefined
              }
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-400 ${
                suspendReasonError ? "border-red-400" : "border-slate-300"
              }`}
            />
            {suspendReasonError ? (
              <p
                id="suspend-reason-error"
                role="alert"
                className="mt-1 text-xs text-red-600"
              >
                {suspendReasonError}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Required for the audit trail — at least 4 characters.
              </p>
            )}
          </div>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={!!domainDialog}
        onClose={() => setDomainDialog(null)}
        onConfirm={handleDomainConfirm}
        loading={domainBusy}
        title={
          domainDialog?.action === "delete" ? "Delete Domain" : "Disable Domain"
        }
        message={
          domainDialog?.action === "delete"
            ? `Permanently remove "${domainDialog?.domain}"? Users will no longer be able to reach the organization through this domain.`
            : `Disable "${domainDialog?.domain}"? It will stop resolving until re-activated.`
        }
        confirmLabel={domainDialog?.action === "delete" ? "Delete" : "Disable"}
        variant="danger"
      />
    </SaasAdminScreen>
  );
}
