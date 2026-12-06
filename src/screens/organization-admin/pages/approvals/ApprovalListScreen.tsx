import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Clock, CheckCircle2, X } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useListApprovalRequestQuery,
  useDecideApprovalRequestMutation,
  type ApprovalRequest,
} from "@services/organizationadmin";

const APPROVAL_TYPE_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  change: "info",
  CHANGE: "info",
  request: "success",
  REQUEST: "success",
  major_incident: "warning",
  MAJOR_INCIDENT: "warning",
  budget: "danger",
  BUDGET: "danger",
  vendor: "muted",
  VENDOR: "muted",
};

const APPROVAL_STATUS: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "muted",
  DELEGATED: "info",
  ESCALATED: "danger",
};

export function ApprovalListScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useListApprovalRequestQuery({
    search: search || undefined,
    status: statusFilter || undefined,
    limit: 50,
  });

  const [decideApproval, { isLoading: isDeciding }] =
    useDecideApprovalRequestMutation();

  const approvals = (data?.data ?? []) as ApprovalRequest[];

  const filtered = approvals.filter((a) => {
    const matchesSearch =
      !search ||
      a.id.toLowerCase().includes(search.toLowerCase()) ||
      a.actionKey?.toLowerCase().includes(search.toLowerCase()) ||
      a.resourceType?.toLowerCase().includes(search.toLowerCase()) ||
      a.reason?.toLowerCase().includes(search.toLowerCase());
    const matchesType =
      !typeFilter ||
      a.resourceType?.toUpperCase() === typeFilter.toUpperCase();
    const matchesStatus =
      !statusFilter || a.status?.toUpperCase() === statusFilter.toUpperCase();
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleQuickDecide = async (
    id: string,
    decision: "APPROVED" | "REJECTED",
  ) => {
    setActionError(null);
    try {
      await decideApproval({
        id,
        body: {
          decision,
          reason:
            decision === "APPROVED"
              ? "Approved from approval inbox"
              : "Rejected from approval inbox",
        } as unknown as Partial<ApprovalRequest>,
      }).unwrap();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to record decision",
      );
    }
  };

  return (
    <BaseScreen
      title="Approvals"
      description="Review and decide on change, request and major incident approvals"
      breadcrumbs={[{ label: "Service Delivery" }, { label: "Approvals" }]}
      backTo="/organization"
      backLabel="Back to Home"
      primaryAction={{
        label: statusFilter === "PENDING" ? "Show All" : "Pending Only",
        onClick: () =>
          setStatusFilter((prev) => (prev === "PENDING" ? "" : "PENDING")),
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Approval Inbox
              </h2>
              <p className="text-sm text-slate-500">
                Review and act on approvals assigned in your organization
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
            >
              Refresh
            </Button>
          </div>

          {actionError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {actionError}
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <input
                  type="text"
                  placeholder="Search approvals…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="">All Types</option>
                <option value="CHANGE">Change</option>
                <option value="REQUEST">Request</option>
                <option value="MAJOR_INCIDENT">Major Incident</option>
                <option value="BUDGET">Budget</option>
                <option value="VENDOR">Vendor</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Action / Reason
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Record
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Due
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500 text-sm"
                      >
                        Loading approvals…
                      </td>
                    </tr>
                  ) : isError ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-red-600 text-sm"
                      >
                        Unable to load approvals. Please try again.
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500 text-sm"
                      >
                        No approval requests found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50 cursor-pointer"
                        onClick={() =>
                          navigate(`/organization/approvals/all-approvals/${item.id}`)
                        }
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {item.actionKey}
                          </div>
                          {item.reason && (
                            <div className="text-xs text-slate-500 truncate max-w-xs">
                              {item.reason}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              APPROVAL_TYPE_VARIANT[item.resourceType] ||
                              "default"
                            }
                          >
                            {item.resourceType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-600 font-mono text-xs">
                          {item.resourceId ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              APPROVAL_STATUS[item.status?.toUpperCase()] ||
                              "default"
                            }
                          >
                            {item.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">
                          {item.expiresAt
                            ? new Date(item.expiresAt).toLocaleDateString()
                            : "—"}
                        </td>
                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            {item.status?.toUpperCase() === "PENDING" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isDeciding}
                                  onClick={() =>
                                    handleQuickDecide(item.id, "APPROVED")
                                  }
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isDeciding}
                                  onClick={() =>
                                    handleQuickDecide(item.id, "REJECTED")
                                  }
                                >
                                  <X className="h-3.5 w-3.5 text-red-600" />
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                navigate(
                                  `/organization/approvals/all-approvals/${item.id}`,
                                )
                              }
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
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
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Inbox Summary
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Total</div>
                <div className="text-xl font-semibold text-slate-900">
                  {approvals.length}
                </div>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <div className="text-xs text-amber-700">Pending</div>
                <div className="text-xl font-semibold text-amber-900">
                  {
                    approvals.filter(
                      (a) => a.status?.toUpperCase() === "PENDING",
                    ).length
                  }
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Approval Policies
            </h3>
            <p className="text-xs text-slate-600 mb-3">
              Configure approval rules, quorum requirements, and escalation
              policies for your organization.
            </p>
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() =>
                navigate("/organization/workflow-automation/approval-workflows")
              }
            >
              Manage Approval Policies
              <Clock className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default ApprovalListScreen;
