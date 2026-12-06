import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronRight, ArrowLeft, Phone, Mail, MessageCircle, Clock, User, Tag, FileText } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

const CHANNEL_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  PHONE: "info",
  EMAIL: "success",
  CHAT: "warning",
  WALKUP: "muted",
  PORTAL: "info",
};

const INTERACTION_STATUS: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  OPEN: "info",
  IN_PROGRESS: "warning",
  RESOLVED: "success",
  CLOSED: "muted",
  TRANSFERRED: "danger",
};

export function InteractionDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [summary, setSummary] = useState("");
  const [outcome, setOutcome] = useState("");

  const handleBack = () => navigate("/organization/service-delivery/interactions");

  if (!id) {
    return (
      <BaseScreen title="Interaction" errorState={{ title: "Interaction not found", message: "Invalid interaction ID" }}>
        <div>Interaction not found</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Interaction ${id}`}
      description="Interaction details and resolution"
      breadcrumbs={[{ label: "Service Delivery" }, { label: "Interactions" }, { label: id }]}
      backTo="/organization/service-delivery/interactions"
      backLabel="Back to Interactions"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={CHANNEL_VARIANT["PHONE"] || "default"}>Phone</Badge>
                <Badge variant={INTERACTION_STATUS["IN_PROGRESS"] || "default"}>In Progress</Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">Interaction {id}</h2>
              <p className="text-sm text-slate-500">
                Customer interaction record and resolution tracking
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Created</div>
              <div className="text-sm font-semibold text-slate-900">{new Date().toLocaleString()}</div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Interaction ID</div>
                <div className="text-sm text-slate-600">{id}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Channel</div>
                <div className="text-sm text-slate-600">Phone</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Status</div>
                <div className="text-sm text-slate-600">In Progress</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Caller</div>
                <div className="text-sm text-slate-600">—</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Affected User</div>
                <div className="text-sm text-slate-600">—</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Customer</div>
                <div className="text-sm text-slate-600">—</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Site</div>
                <div className="text-sm text-slate-600">—</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Channel</div>
                <div className="text-sm text-slate-600">Phone</div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Summary</h3>
            <div className="space-y-3">
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Interaction summary…"
                rows={4}
                className="w-full p-3 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Outcome & Disposition</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="text-xs font-semibold text-slate-500">Outcome</div>
                <select
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  className="flex-1 p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                >
                  <option value="">Select outcome…</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="INCIDENT_CREATED">Incident Created</option>
                  <option value="REQUEST_CREATED">Request Created</option>
                  <option value="TRANSFERRED">Transferred</option>
                  <option value="CALLBACK_SCHEDULED">Callback Scheduled</option>
                </select>
              </div>
              <div className="flex items-start gap-3">
                <div className="text-xs font-semibold text-slate-500">Resolution</div>
                <textarea
                  value=""
                  onChange={() => {}}
                  placeholder="Resolution notes…"
                  rows={3}
                  className="flex-1 w-full min-h-[80px] p-3 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Create Incident <FileText className="h-4 w-4" />
              </Button>
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Create Request <FileText className="h-4 w-4" />
              </Button>
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Transfer to Queue <User className="h-4 w-4" />
              </Button>
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Schedule Callback <Clock className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Interaction Timeline</h3>
            <div className="space-y-3">
              <div className="px-4 py-8 text-center text-slate-500 text-sm">
                No timeline events yet
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Related Records</h3>
            <div className="space-y-3">
              <div className="px-4 py-8 text-center text-slate-500 text-sm">
                No related records
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default InteractionDetailScreen;
