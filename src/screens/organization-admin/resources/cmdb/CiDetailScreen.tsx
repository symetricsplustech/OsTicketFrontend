import { useState } from "react";
import {
  useGetCiItemQuery,
  useListCiRelationshipQuery,
  useListUsersQuery,
  useUpdateCiItemMutation,
} from "@services/organizationadmin";
import { Button } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { AlertTriangle, History, Link, User, Shield, Clock } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface CiDetail {
  id: string;
  name: string;
  ciTypeKey: string | null;
  status: string;
  criticality: string;
  environment: string | null;
  ownerId: string | null;
  supportTeamId: string | null;
  serialNumber: string | null;
  assetTag: string | null;
  ipAddress: string | null;
  hostname: string | null;
  locationId: string | null;
  attributes: Record<string, unknown> | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  assignedTo?: { displayName: string; email: string } | null;
  supportTeam?: { name: string } | null;
  ciRelationships?: Array<{ id: string; typeKey: string | null; description: string | null; source?: { name: string } | null; target?: { name: string } | null }>;
}

const CI_TYPES: Record<string, string> = {
  server: "Server",
  workstation: "Workstation",
  network: "Network",
  application: "Application",
  database: "Database",
  storage: "Storage",
  mobile: "Mobile",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  "at-risk": "At Risk",
  offline: "Offline",
  decommissioned: "Decommissioned",
};

const STATUS_COLORS: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700",
  "at-risk": "bg-amber-100 text-amber-700",
  offline: "bg-red-100 text-red-600",
  decommissioned: "bg-slate-100 text-slate-600",
};

export function CiDetailScreen({ params }: { params: { id: string } }) {
  const ciId = params.id;
  const [activeTab, setActiveTab] = useState<"details" | "relationships">("details");
  const [commentForm, setCommentForm] = useState({ body: "" });
  const [selectedOwnerId, setSelectedOwnerId] = useState("");

  const {
    data: ciData,
    isLoading: ciLoading,
  } = useGetCiItemQuery(ciId);

  const ci: CiDetail = (ciData?.data ?? {}) as CiDetail;

  const {
    data: relationshipsData,
    isLoading: relationshipsLoading,
  } = useListCiRelationshipQuery({ ciId });

  const relationships = (relationshipsData?.data ?? []) as Array<{
    id: string;
    typeKey: string | null;
    description: string | null;
    source?: { name: string } | null;
    target?: { name: string } | null;
  }>;

  const { data: usersData, isLoading: usersLoading, error: usersError } =
    useListUsersQuery({ status: "ACTIVE", limit: 100 });
  const [triggerUpdate, { isLoading: isUpdating }] = useUpdateCiItemMutation();
  const users = usersData?.data ?? [];

  const handleAssign = async () => {
    if (!ci.id || !selectedOwnerId) return;
    try {
      await triggerUpdate({
        id: ci.id,
        body: { ownerId: selectedOwnerId },
      }).unwrap();
      toast.success("CI owner updated");
    } catch (cause) {
      toast.error("Failed to update CI owner");
    }
  };

  const handleAddComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentForm.body.trim() || !ciId) return;
    // Note: CiItem doesn't have comments endpoint in the same way, skip
    setCommentForm({ body: "" });
  };

  if (ciLoading) {
    return <div className="p-6 text-slate-500">Loading CI details…</div>;
  }

  const statusLabel = STATUS_LABELS[ci.status] ?? ci.status;
  const statusClass = STATUS_COLORS[ci.status] ?? "bg-slate-100 text-slate-600";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1400px] px-4 py-3 md:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[hsl(var(--foreground))]">
              CI: {ci.name}
            </h1>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              {statusLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setActiveTab("details")}>
              Details
            </Button>
            <Button variant="outline" size="sm" onClick={() => setActiveTab("relationships")}>
              Relationships
            </Button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* CI details pane */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
              <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-4">
                CI Information
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Name</p>
                  <p className="text-[hsl(var(--foreground))] font-medium">{ci.name}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Type</p>
                  {ci.ciTypeKey && (
                    <Badge variant="default">{CI_TYPES[ci.ciTypeKey]}</Badge>
                  )}
                  {(!ci.ciTypeKey || ci.ciTypeKey === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Status</p>
                  <span className={cn("px-2 py-1 rounded text-xs font-medium", statusClass)}>
                    {statusLabel}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Criticality</p>
                  <span className="text-[hsl(var(--foreground))]">{ci.criticality}</span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Environment</p>
                  {ci.environment && (
                    <p className="text-[hsl(var(--foreground))]">{ci.environment}</p>
                  )}
                  {(!ci.environment || ci.environment === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Assignee</p>
                  {ci.assignedTo?.displayName && (
                    <p className="text-[hsl(var(--foreground))]">{ci.assignedTo.displayName}</p>
                  )}
                  {(!ci.assignedTo || ci.assignedTo.displayName === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">Unassigned</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Support Team</p>
                  {ci.supportTeam?.name && (
                    <p className="text-[hsl(var(--foreground))]">{ci.supportTeam.name}</p>
                  )}
                  {(!ci.supportTeam || ci.supportTeam.name === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Serial Number</p>
                  {ci.serialNumber && (
                    <p className="text-[hsl(var(--foreground))]">{ci.serialNumber}</p>
                  )}
                  {(!ci.serialNumber || ci.serialNumber === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Asset Tag</p>
                  {ci.assetTag && (
                    <p className="text-[hsl(var(--foreground))]">{ci.assetTag}</p>
                  )}
                  {(!ci.assetTag || ci.assetTag === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">IP Address</p>
                  {ci.ipAddress && (
                    <p className="text-[hsl(var(--foreground))]">{ci.ipAddress}</p>
                  )}
                  {(!ci.ipAddress || ci.ipAddress === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Hostname</p>
                  {ci.hostname && (
                    <p className="text-[hsl(var(--foreground))]">{ci.hostname}</p>
                  )}
                  {(!ci.hostname || ci.hostname === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Location</p>
                  {ci.locationId && (
                    <p className="text-[hsl(var(--muted-foreground))]">Location ID: {ci.locationId}</p>
                  )}
                  {(!ci.locationId || ci.locationId === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
              </div>

              {/* Lifecycle Actions */}
              {ci.status !== "DECOMMISSIONED" ? (
                <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: "hsl(var(--primary))/50" }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-3">Actions</h3>
                  <div className="space-y-2">
                    {usersError && (
                      <p className="text-xs text-red-600">
                        Unable to load organization users for assignment.
                      </p>
                    )}
                    <select
                      aria-label="Assign CI owner"
                      value={selectedOwnerId || ci.ownerId || ""}
                      onChange={(event) => setSelectedOwnerId(event.target.value)}
                      disabled={usersLoading || Boolean(usersError)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select an owner</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.displayName ||
                            `${user.firstName} ${user.lastName}`.trim() ||
                            user.email}
                        </option>
                      ))}
                    </select>
                    <Button
                      onClick={handleAssign}
                      variant="outline"
                      className="w-full"
                      disabled={!selectedOwnerId || isUpdating || usersLoading || Boolean(usersError)}
                    >
                      <User className="h-3.5 w-3.5 mr-2" />
                      {isUpdating ? "Updating…" : ci.ownerId ? "Reassign" : "Assign"}
                    </Button>
                    {ci.status === "AT_RISK" ? (
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">CI at risk - review recommended</p>
                    ) : ci.status === "OFFLINE" ? (
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">CI offline</p>
                    ) : (
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">No actions for current status</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">CI is decommissioned</p>
              )}
            </div>
          </div>

          {/* Relationships pane */}
          <div>
            {activeTab === "relationships" && (
              <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
                <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-3">
                  CI Relationships
                </h2>
                {relationships.length === 0 ? (
                  <p className="text-xs text-[hsl(var(--muted-foreground))] text-center py-4">
                    No relationships defined.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {relationships.map((rel) => (
                      <div
                        key={rel.id}
                        className="p-2 rounded bg-[hsl(var(--muted))/0.3] text-sm"
                      >
                        <div className="flex items-center gap-1 mb-1">
                          <span className="text-[10px] font-semibold text-[hsl(var(--foreground))]">
                            {rel.typeKey || "—"}
                          </span>
                          <span className="text-[10px] text-[hsl(var(--muted-foreground))]">
                            {rel.description || "—"}
                          </span>
                        </div>
                        {rel.source?.name && (
                          <div className="text-xs">
                            <span className="text-[10px] font-medium text-[hsl(var(--muted-foreground))]">
                              → {rel.source.name}
                            </span>
                          </div>
                        )}
                        {rel.target?.name && (
                          <div className="text-xs">
                            <span className="text-[10px] font-medium text-[hsl(var(--muted-foreground))]">
                              {rel.target.name} ←
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}