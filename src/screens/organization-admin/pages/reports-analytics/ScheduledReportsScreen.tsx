import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Ban, FileText, Download } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useListReportCatalogQuery,
  useListReportRunsQuery,
  useRunReportMutation,
  useCancelReportRunMutation,
  type ReportCatalogEntry,
  type ReportRun,
} from "@services/organizationadmin";

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  COMPLETED: "success",
  PENDING: "warning",
  RUNNING: "info",
  FAILED: "danger",
  CANCELLED: "muted",
};

export function ScheduledReportsScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedReportKey, setSelectedReportKey] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("JSON");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: catalogRes } = useListReportCatalogQuery();
  const {
    data: runsRes,
    isLoading,
    isError,
    refetch,
  } = useListReportRunsQuery({
    search: search || undefined,
    status: statusFilter || undefined,
    limit: 50,
  });

  const [runReport, { isLoading: isRunning }] = useRunReportMutation();
  const [cancelRun, { isLoading: isCancelling }] = useCancelReportRunMutation();

  const catalog = (catalogRes?.data ?? []) as ReportCatalogEntry[];
  const runs = (runsRes?.data ?? []) as ReportRun[];

  const activeReportKey = selectedReportKey || catalog[0]?.key || "incident_summary";

  const filtered = runs.filter((r) => {
    const matchesSearch =
      !search ||
      r.reportKey?.toLowerCase().includes(search.toLowerCase()) ||
      r.kind?.toLowerCase().includes(search.toLowerCase()) ||
      r.format?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      !statusFilter || r.status?.toUpperCase() === statusFilter.toUpperCase();
    return matchesSearch && matchesStatus;
  });

  const handleRunReport = async () => {
    setActionError(null);
    try {
      await runReport({
        reportKey: activeReportKey,
        format: selectedFormat,
      }).unwrap();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to run report",
      );
    }
  };

  const handleCancelRun = async (runId: string) => {
    setActionError(null);
    try {
      await cancelRun(runId).unwrap();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to cancel report run",
      );
    }
  };

  return (
    <BaseScreen
      title="Report Runs & Schedules"
      description="Execute catalog reports and inspect report run history"
      breadcrumbs={[{ label: "Reports & Analytics" }, { label: "Scheduled Reports" }]}
      backTo="/organization/reports-analytics/reports"
      backLabel="Back to Reports"
      primaryAction={{
        label: isRunning ? "Running…" : "Run Report",
        onClick: handleRunReport,
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Report Execution History
              </h2>
              <p className="text-sm text-slate-500">
                View completed, running, and queued report jobs
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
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
                  placeholder="Search report runs…"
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
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="RUNNING">Running</option>
                <option value="FAILED">Failed</option>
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
                      Report Key
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Format
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Status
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
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Loading report runs…
                      </td>
                    </tr>
                  ) : isError ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-red-600"
                      >
                        Unable to load report runs.
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No report runs found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((run) => {
                      const statusUpper = run.status?.toUpperCase() ?? "PENDING";
                      const canCancel =
                        statusUpper === "PENDING" || statusUpper === "RUNNING";
                      return (
                        <tr key={run.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {run.reportKey}
                            </div>
                            <div className="text-xs text-slate-500">
                              {run.kind}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {run.format}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                STATUS_VARIANT[statusUpper] || "default"
                              }
                            >
                              {run.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs">
                            {new Date(run.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canCancel ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isCancelling}
                                onClick={() => handleCancelRun(run.id)}
                              >
                                <Ban className="h-3.5 w-3.5 mr-1" />
                                Cancel
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {run.completedAt
                                  ? new Date(run.completedAt).toLocaleTimeString()
                                  : "—"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase">
              Run Catalog Report
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Report
                </label>
                <select
                  value={activeReportKey}
                  onChange={(e) => setSelectedReportKey(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                >
                  {catalog.length === 0 ? (
                    <option value="incident_summary">Incident Summary</option>
                  ) : (
                    catalog.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Format
                </label>
                <select
                  value={selectedFormat}
                  onChange={(e) => setSelectedFormat(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="JSON">JSON</option>
                  <option value="CSV">CSV</option>
                  <option value="PDF">PDF</option>
                </select>
              </div>
              <Button
                className="w-full justify-center"
                disabled={isRunning}
                onClick={handleRunReport}
              >
                <Play className="h-4 w-4 mr-2" />
                {isRunning ? "Running…" : "Execute Report"}
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
              Quick Links
            </h3>
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() => navigate("/organization/reports-analytics/reports")}
            >
              Report Catalog <FileText className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() =>
                navigate("/organization/reports-analytics/export-history")
              }
            >
              Export History <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default ScheduledReportsScreen;
