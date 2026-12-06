import { useState } from "react";
import { useParams } from "react-router-dom";
import { ChevronRight, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useGetMajorIncidentQuery,
  useInvestigateMajorIncidentMutation,
  useMonitorMajorIncidentMutation,
  useResolveMajorIncidentMutation,
  useCloseMajorIncidentMutation,
} from "@services/organizationadmin/incidentsApi";
import type { MajorIncident } from "@services/organizationadmin/incidentsApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  CANDIDATE: "info",
  DECLARED: "active",
  INVESTIGATING: "active",
  MONITORING: "pending",
  RESOLVED: "success",
  CLOSED: "muted",
};

const SEVERITY_VARIANT: Record<string, VariantType> = {
  CRITICAL: "default",
  HIGH: "warning",
  MEDIUM: "warning",
  LOW: "info",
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

export function MajorIncidentDetailScreen() {
  const { id } = useParams();
  const [isTransitioning, setIsTransitioning] = useState(false);

  const {
    data: incidentData,
    isLoading: incidentLoading,
    error: incidentError,
    refetch: refetchIncident,
  } = useGetMajorIncidentQuery(id ?? "");

  const incident: MajorIncident | undefined = incidentData?.data;

  const [investigate] = useInvestigateMajorIncidentMutation();
  const [monitor] = useMonitorMajorIncidentMutation();
  const [resolve] = useResolveMajorIncidentMutation();
  const [close] = useCloseMajorIncidentMutation();

  const runTransition = async (
    transition: () => Promise<unknown>,
    successMessage: string,
  ) => {
    setIsTransitioning(true);
    try {
      await transition();
      toast.success(successMessage);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsTransitioning(false);
    }
  };

  if (incidentError) {
    return (
      <BaseScreen
        title="Major Incident"
        errorState={{
          title: "Failed to load major incident",
          message: incidentError instanceof Error ? incidentError.message : "Unknown error",
          onRetry: refetchIncident,
        }}
      >
        <div>Error loading major incident</div>
      </BaseScreen>
    );
  }

  if (incidentLoading || !incident) {
    return (
      <BaseScreen title="Major Incident" description="Loading major incident details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Major Incident ${incident.number || incident.id}`}
      description={incident.title}
      breadcrumbs={[
        { label: "Service Delivery" },
        { label: "Major Incidents" },
        { label: incident.number || incident.id },
      ]}
      backTo="/organization/incident-management/major-incident-management"
      backLabel="Back to Major Incidents"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[incident.status || "CANDIDATE"] || "default"}>
                  {incident.status || "—"}
                </Badge>
                <Badge variant={SEVERITY_VARIANT[incident.severity || "LOW"] || "default"}>
                  {incident.severity || "—"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {incident.title}
              </h2>
              <p className="text-sm text-slate-500">
                {incident.description || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Declared</div>
              <div className="text-sm font-medium text-slate-900">
                {new Date(incident.createdAt).toLocaleDateString()}
              </div>
              {incident.resolvedAt && (
                <div className="text-xs text-slate-500">Resolved</div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Incident Commander</div>
                <div className="text-sm text-slate-600">
                  {incident.commanderId || "Unassigned"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Incident ID</div>
                <div className="text-sm text-slate-600">
                  {incident.incidentId || "—"}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Description</h3>
            <div className="whitespace-pre-wrap text-sm text-slate-600">
              {incident.description || "No description provided"}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="text-xs font-semibold text-slate-500 uppercase">Impact Summary</span>
                <div className="text-sm text-slate-600">
                  {incident.impactSummary || "—"}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-xs font-semibold text-slate-500 uppercase">Communication Plan</span>
                <div className="text-sm text-slate-600">
                  {incident.communicationPlan || "—"}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tags</span>
                <div className="text-sm text-slate-600">
                  {incident.tags?.join(", ") || "—"}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {(incident.status === "CANDIDATE" || incident.status === "DECLARED") && (
                <Button
                  className="w-full text-left justify-between"
                  variant="outline"
                  disabled={isTransitioning}
                  onClick={() =>
                    void runTransition(
                      () => investigate({ id: incident.id, body: {} }).unwrap(),
                      "Major incident investigation started.",
                    )
                  }
                >
                  Investigate <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {incident.status === "INVESTIGATING" && (
                <Button
                  className="w-full text-left justify-between"
                  variant="outline"
                  disabled={isTransitioning}
                  onClick={() =>
                    void runTransition(
                      () => monitor({ id: incident.id, body: {} }).unwrap(),
                      "Major incident monitoring started.",
                    )
                  }
                >
                  Start Monitoring <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {incident.status === "MONITORING" && (
                <Button
                  className="w-full text-left justify-between"
                  variant="outline"
                  disabled={isTransitioning}
                  onClick={() =>
                    void runTransition(
                      () => resolve({ id: incident.id, body: {} }).unwrap(),
                      "Major incident resolved.",
                    )
                  }
                >
                  Resolve <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {incident.status === "RESOLVED" && (
                <Button
                  className="w-full text-left justify-between"
                  variant="outline"
                  disabled={isTransitioning}
                  onClick={() =>
                    void runTransition(
                      () => close({ id: incident.id, body: {} }).unwrap(),
                      "Major incident closed.",
                    )
                  }
                >
                  Close <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {incident.number || incident.id}
                  </div>
                  <div className="text-xs text-slate-500">Incident Number</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(incident.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Declared At</div>
                </div>
              </div>
              {incident.resolvedAt && (
                <div className="flex items-start gap-3">
                  <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {new Date(incident.resolvedAt).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-slate-500">Resolved At</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default MajorIncidentDetailScreen;
