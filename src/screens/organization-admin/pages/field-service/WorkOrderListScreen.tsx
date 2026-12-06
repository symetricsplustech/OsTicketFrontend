import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Clock, Wrench, MapPin, User, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useListServiceRequestQuery,
  useAssignIncidentMutation,
} from "@services/organizationadmin";

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  OPEN: "info",
  ASSIGNED: "warning",
  IN_PROGRESS: "warning",
  RESOLVED: "success",
  CLOSED: "muted",
  CANCELLED: "danger",
};

export function WorkOrderListScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const {
    data: workOrdersData,
    isLoading: workOrdersLoading,
  } = useListServiceRequestQuery({
    search: search || undefined,
    status: statusFilter || undefined,
    limit: 50,
  });

  const workOrders = (workOrdersData?.data ?? []) as any[];

  const filtered = workOrders.filter((wo) => {
    const matchesSearch =
      !search ||
      wo.number?.toLowerCase().includes(search.toLowerCase()) ||
      wo.title?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || wo.statusKey === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleBack = () => navigate("/organization/service-desk/all-service-desk-tickets");

  const [triggerAssign] = useAssignIncidentMutation();

  const handleAssign = async (wo: any, engineerId: string) => {
    try {
      await triggerAssign({ id: wo.id, body: { assigneeId: engineerId } }).unwrap();
    } catch {
      // Error handled by toast
    }
  };

  if (workOrdersLoading) {
    return (
      <BaseScreen title="Field Work Orders" description="Loading work orders…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title="Field Work Orders"
      description="Dispatch, track and manage field service work orders"
      breadcrumbs={[{ label: "Field Service" }, { label: "Work Orders" }]}
      backTo="/organization/service-desk/all-service-desk-tickets"
      backLabel="Back to Service Desk"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Field Work Orders
              </h2>
              <p className="text-sm text-slate-500">
                Manage field service dispatches, appointments and work orders
              </p>
            </div>
            <Button  className="w-full lg:w-auto" disabled title="Not yet available">
              Create Work Order <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search work orders…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="">All Status</option>
                <option value="OPEN">Open</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Work Order
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Title
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Priority
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Assigned To
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Created
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-sm">
                        No field work orders found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((wo) => (
                      <tr key={wo.id} className="hover:bg-slate-50 cursor-pointer group">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Wrench className="h-4 w-4 text-slate-400" />
                            <span className="font-mono font-semibold text-slate-700">
                              {wo.number}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{wo.title}</div>
                          <div className="text-xs text-slate-500">
                            {wo.description || "No description"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={STATUS_VARIANT[wo.statusKey || "OPEN"] || "default"}>
                            {wo.statusKey || "—"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="info">{wo.priorityKey || "Medium"}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3 text-slate-400" />
                            <span className="text-sm text-slate-600">
                              {wo.assignee?.displayName || "Unassigned"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-slate-600">
                            {wo.createdAt ? new Date(wo.createdAt).toLocaleDateString() : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            onClick={() => navigate(`/organization/cmdb-assets/asset-management/all-assets/${wo.id}`)}
                            size="sm"
                            variant="outline"
                          >
                            View <ChevronRight className="h-3 w-3 ml-1" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Quick Stats
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded border border-slate-100">
                <span className="text-xs text-slate-500">Total Work Orders</span>
                <span className="text-sm font-semibold text-slate-900">{filtered.length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded border border-slate-100">
                <span className="text-xs text-slate-500">Open</span>
                <span className="text-sm font-semibold text-slate-900">
                  {filtered.filter((w) => w.statusKey === "OPEN").length}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded border border-slate-100">
                <span className="text-xs text-slate-500">Assigned</span>
                <span className="text-sm font-semibold text-slate-900">
                  {filtered.filter((w) => w.statusKey === "ASSIGNED").length}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded border border-slate-100">
                <span className="text-xs text-slate-500">In Progress</span>
                <span className="text-sm font-semibold text-slate-900">
                  {filtered.filter((w) => w.statusKey === "IN_PROGRESS").length}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Quick Actions
            </h3>
            <div className="space-y-2">
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Create Work Order <ChevronRight className="h-4 w-4" />
              </Button>
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                View Dispatch Board <MapPin className="h-4 w-4" />
              </Button>
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Schedule Appointment <Clock className="h-4 w-4" />
              </Button>
              <Button  className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                Field Engineer Workspace <User className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Status Legend
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="info">Open</Badge>
                <span className="text-xs text-slate-600">New work order</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="warning">Assigned</Badge>
                <span className="text-xs text-slate-600">Assigned to engineer</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="warning">In Progress</Badge>
                <span className="text-xs text-slate-600">Work in progress</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success">Resolved</Badge>
                <span className="text-xs text-slate-600">Work completed</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default WorkOrderListScreen;
