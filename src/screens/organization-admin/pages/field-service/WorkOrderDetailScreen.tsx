import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronRight, ArrowLeft, Wrench, Clock, MapPin, User, Tag, FileText } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  OPEN: "info",
  ASSIGNED: "warning",
  IN_PROGRESS: "warning",
  RESOLVED: "success",
  CLOSED: "muted",
  CANCELLED: "danger",
};

export function WorkOrderDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [partsUsed, setPartsUsed] = useState("");
  const [laborHours, setLaborHours] = useState("");

  const handleBack = () => navigate("/organization/field-service/work-orders");

  if (!id) {
    return (
      <BaseScreen title="Work Order" errorState={{ title: "Work order not found", message: "Invalid work order ID" }}>
        <div>Work order not found</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Work Order ${id}`}
      description="Field service work order details"
      breadcrumbs={[{ label: "Field Service" }, { label: "Work Orders" }, { label: id }]}
      backTo="/organization/field-service/work-orders"
      backLabel="Back to Work Orders"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT["IN_PROGRESS"] || "default"}>
                  In Progress
                </Badge>
                <Badge variant="info">Field Service</Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">Work Order {id}</h2>
              <p className="text-sm text-slate-500">
                Field service dispatch and work tracking
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Opened</div>
              <div className="text-sm font-semibold text-slate-900">
                {new Date().toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Work Order ID</div>
                <div className="text-sm text-slate-600">{id}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Status</div>
                <div className="text-sm text-slate-600">In Progress</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Priority</div>
                <div className="text-sm text-slate-600">High</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Assigned Engineer</div>
                <div className="text-sm text-slate-600">Unassigned</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Site Location</div>
                <div className="text-sm text-slate-600">—</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Scheduled Start</div>
                <div className="text-sm text-slate-600">—</div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Work Notes</h3>
            <div className="space-y-3">
              <div className="px-4 py-8 text-center text-slate-500 text-sm">
                No work notes yet
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200">
              <div className="flex items-start gap-3">
                <textarea
                  value={""}
                  onChange={(e) => setPartsUsed(e.target.value)}
                  placeholder="Add work notes…"
                  rows={3}
                  className="flex-1 w-full min-h-[80px] p-3 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
                />
                <Button

                  disabled
                  className="px-4 py-3 bg-brand-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed" title="Not yet available">
                  Add Note
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Assign Engineer <User className="h-4 w-4" />
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Schedule Appointment <Clock className="h-4 w-4" />
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Check In <MapPin className="h-4 w-4" />
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Complete Work <Wrench className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Parts & Materials</h3>
            <div className="space-y-3">
              <div className="px-4 py-8 text-center text-slate-500 text-sm">
                No parts recorded
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Time Tracking</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={laborHours}
                  onChange={(e) => setLaborHours(e.target.value)}
                  placeholder="0.0"
                  className="w-20 p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
                <span className="text-xs text-slate-500">Labor hours</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default WorkOrderDetailScreen;
