import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@store/hooks";
import { selectPermissions } from "@services/auth/authSlice";
import {
  useListIncidentQuery,
  useListAssetQuery,
  useListUsersQuery,
  useListTeamQuery,
  useListVendorQuery,
  useAssignIncidentMutation,
} from "@services/organizationadmin";
import { Button, Field, Input, Select } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { ScreenFrame } from "@components/common/ScreenFrame";
import { MapPin, Wrench, User, Clock } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface FieldJobCandidate {
  id: string;
  number: string;
  title: string;
  statusKey: string;
  priorityKey: string;
  impact: string | null;
  urgency: string | null;
  assigneeId: string | null;
  teamId: string | null;
  customerId: string | null;
  locationId: string | null;
  categoryId: string | null;
  createdAt: string;
  assignee?: { displayName: string; email: string } | null;
}

interface FieldEngineer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string | null;
  status: string;
}

interface FieldAsset {
  id: string;
  name: string;
  status: string;
  locationId: string | null;
  assignedToId: string | null;
}

export function FieldServiceDispatchBoard() {
  const navigate = useNavigate();
  const [view, setView] = useState<"dispatch" | "jobs" | "engineers">("dispatch");
  const [selectedIncident, setSelectedIncident] = useState<FieldJobCandidate | null>(null);
  const [dispatchForm, setDispatchForm] = useState({ engineerId: "", vendorId: "" });

  const {
    data: incidentsData,
    isLoading: incidentsLoading,
  } = useListIncidentQuery({ status: "ASSIGNED", limit: 100 });
  const {
    data: assetsData,
    isLoading: assetsLoading,
  } = useListAssetQuery({ limit: 100 });
  const {
    data: usersData,
    isLoading: usersLoading,
  } = useListUsersQuery({ limit: 100 });
  const {
    data: teamsData,
    isLoading: teamsLoading,
  } = useListTeamQuery({ limit: 100 });
  const {
    data: vendorsData,
    isLoading: vendorsLoading,
  } = useListVendorQuery({ limit: 50 });

  const [triggerAssign] = useAssignIncidentMutation();

  const permissions = useAppSelector(selectPermissions);

  const incidents = (incidentsData?.data ?? []) as FieldJobCandidate[];
  const engineers = (usersData?.data ?? []) as FieldEngineer[];
  const assets = (assetsData?.data ?? []) as FieldAsset[];
  const teams = (teamsData?.data ?? []) as any[];
  const vendors = (vendorsData?.data ?? []) as any[];

  const fieldEngineers = engineers.filter((e) => e.status === "ACTIVE");

  const unassignedIncidents = incidents.filter((i) => !i.assigneeId);
  const assignedIncidents = incidents.filter((i) => i.assigneeId);

  const handleDispatch = async (
    incident: FieldJobCandidate,
    engineerId: string,
  ) => {
    try {
      await triggerAssign({
        id: incident.id,
        body: { assigneeId: engineerId },
      }).unwrap();
      toast.success(`Dispatched ${incident.number} to field engineer`);
      setSelectedIncident(null);
      setDispatchForm({ engineerId: "", vendorId: "" });
    } catch (cause) {
      toast.error(
        "Failed to dispatch: " +
          (cause as { data?: { message?: string } } | undefined)?.data?.message,
      );
    }
  };

  const statusColor = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case "open":
      case "new":
        return "bg-blue-50 text-blue-700 ring-blue-200";
      case "in-progress":
      case "assigned":
        return "bg-amber-50 text-amber-700 ring-amber-200";
      case "resolved":
      case "closed":
        return "bg-emerald-50 text-emerald-700 ring-emerald-200";
      default:
        return "bg-slate-100 text-slate-600 ring-slate-200";
    }
  };

  if (incidentsLoading || assetsLoading || usersLoading || teamsLoading) {
    return (
      <div className="p-6 text-slate-500">Loading dispatch board…</div>
    );
  }

  return (
    <ScreenFrame
      title="Field Service Dispatch Board"
      description="Dispatch field engineers to customer sites and track active field jobs"
      breadcrumbs={[
        { label: "Service Desk", href: "/organization" },
        { label: "Field Service Dispatch" },
      ]}
      backTo="/organization/service-desk/all-service-desk-tickets"
      backLabel="Back to tickets"
      actions={
        <div className="flex gap-2">
          <Button
            onClick={() => setView("dispatch")}
            variant={view === "dispatch" ? "primary" : "outline"}
            size="sm"
          >
            <MapPin className="h-4 w-4 mr-1" />
            Dispatch
          </Button>
          <Button
            onClick={() => setView("jobs")}
            variant={view === "jobs" ? "primary" : "outline"}
            size="sm"
          >
            <Wrench className="h-4 w-4 mr-1" />
            Active Jobs
          </Button>
          <Button
            onClick={() => setView("engineers")}
            variant={view === "engineers" ? "primary" : "outline"}
            size="sm"
          >
            <User className="h-4 w-4 mr-1" />
            Engineers
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left panel: Unassigned field work */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Unassigned Field Work
            </h2>
            <Badge variant="default">{unassignedIncidents.length}</Badge>
          </div>
          <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
            <div className="p-4">
              {unassignedIncidents.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">
                  No unassigned field work.
                </p>
              ) : (
                <div className="space-y-2">
                  {unassignedIncidents.map((inc) => (
                    <div
                      key={inc.id}
                      className={cn(
                        "p-3 rounded-lg border border-[hsl(var(--border))] bg-white cursor-pointer hover:bg-[hsl(var(--accent))] transition-colors",
                        inc.priorityKey?.toLowerCase() === "critical"
                          ? "border-red-200 bg-red-50"
                          : inc.priorityKey?.toLowerCase() === "high"
                            ? "border-amber-200 bg-amber-50"
                            : "",
                      )}
                      onClick={() => setSelectedIncident(inc)}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-700">
                          {inc.number}
                        </span>
                        <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded", statusColor(inc.statusKey))}>
                          {inc.statusKey}
                        </span>
                      </div>
                      <div className="mb-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {inc.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          Impact: {inc.impact} · Urgency: {inc.urgency}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <span className="text-xs text-slate-500">
                          Unassigned · {new Date(inc.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center panel: Dispatch assignment */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wider">
              Dispatch Engineer
            </h2>
            {unassignedIncidents.length === 0 ? (
              <p className="text-sm text-slate-500">
                Select an incident from the left panel to dispatch.
              </p>
            ) : (
              <div className="space-y-4">
                <Field label="Incident">
                  <Select
                    value={String(selectedIncident?.id ?? "")}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedIncident(
                        unassignedIncidents.find((i) => i.id === id) ?? null,
                      );
                    }}
                  >
                    <option value="">Select incident…</option>
                    {unassignedIncidents.map((inc) => (
                      <option key={inc.id} value={inc.id}>
                        {inc.number} — {inc.title}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Field Engineer">
                  <Select
                    value={String(dispatchForm.engineerId ?? "")}
                    onChange={(e) =>
                      setDispatchForm({ ...dispatchForm, engineerId: e.target.value })
                    }
                  >
                    <option value="">Select engineer…</option>
                    {fieldEngineers.map((eng) => (
                      <option key={eng.id} value={eng.id}>
                        {eng.displayName ?? eng.email}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Vendor (optional)">
                  <Select
                    value={String(dispatchForm.vendorId ?? "")}
                    onChange={(e) =>
                      setDispatchForm({ ...dispatchForm, vendorId: e.target.value })
                    }
                  >
                    <option value="">No vendor</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  onClick={() => {
                    if (!selectedIncident || !dispatchForm.engineerId) {
                      toast.error("Please select an incident and engineer");
                      return;
                    }
                    handleDispatch(selectedIncident, dispatchForm.engineerId);
                  }}
                  disabled={!selectedIncident || !dispatchForm.engineerId}
                  className="w-full"
                >
                  Dispatch Engineer
                </Button>
              </div>
            )}
          </div>

          {/* Asset quick reference */}
          <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wider">
              Site Assets
            </h2>
            <div className="space-y-2">
              {assets.slice(0, 8).map((a) => (
                <div key={a.id} className="flex items-center justify-between p-2 rounded border border-[hsl(var(--border))]/50 text-sm">
                  <div>
                    <div className="font-medium text-slate-900 truncate w-32">
                      {a.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {a.assignedToId ? "Assigned" : "Unassigned"}
                    </div>
                  </div>
                  <Badge variant="default">{a.status}</Badge>
                </div>
              ))}
              {assets.length > 8 && (
                <p className="text-xs text-slate-500 text-center py-2">
                  +{assets.length - 8} more assets
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right panel: Active field jobs */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Active Field Jobs
            </h2>
            <Badge variant="default">{assignedIncidents.length}</Badge>
          </div>
          <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
            <div className="p-4">
              {assignedIncidents.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">
                  No active field jobs.
                </p>
              ) : (
                <div className="space-y-2">
                  {assignedIncidents.map((inc) => (
                    <div key={inc.id} className="p-3 rounded-lg border border-[hsl(var(--border))] bg-white">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-700">
                          {inc.number}
                        </span>
                        <Badge variant="default">{inc.priorityKey}</Badge>
                      </div>
                      <div className="mb-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {inc.title}
                        </p>
                        {inc.assignee ? (
                          <div className="flex items-center gap-1.5 mt-1">
                            <User className="h-3 w-3 text-slate-500" />
                            <span className="text-xs text-slate-600 truncate w-32">
                              {inc.assignee.displayName}
                            </span>
                          </div>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/organization/service-desk/all-service-desk-tickets/${inc.id}`)}
                        >
                          <Clock className="h-3 w-3 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}
