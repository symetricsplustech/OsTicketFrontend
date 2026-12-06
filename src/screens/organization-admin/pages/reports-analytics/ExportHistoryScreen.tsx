import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileText, Clock, Ban, Plus } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useListExportJobQuery,
  useCreateExportJobMutation,
  useCancelExportJobMutation,
  type ExportJob,
} from "@services/organizationadmin";

const EXPORT_STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  COMPLETED: "success",
  PENDING: "warning",
  FAILED: "danger",
  PROCESSING: "info",
  RUNNING: "info",
  CANCELLED: "muted",
};

const EXPORT_FORMAT_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  CSV: "info",
  PDF: "success",
  XLSX: "warning",
  JSON: "muted",
};

export function ExportHistoryScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [resourceKey, setResourceKey] = useState("incidents");
  const [format, setFormat] = useState("CSV");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useListExportJobQuery({
    search: search || undefined,
    status: statusFilter || undefined,
    limit: 50,
  });

  const [createExportJob, { isLoading: isCreating }] =
    useCreateExportJobMutation();
  const [cancelExportJob, { isLoading: isCancelling }] =
    useCancelExportJobMutation();

  const exportsList = (data?.data ?? []) as ExportJob[];

  const filtered = exportsList.filter((e) => {
    const matchesSearch =
      !search ||
      e.resourceKey?.toLowerCase().includes(search.toLowerCase()) ||
      e.fileName?.toLowerCase().includes(search.toLowerCase()) ||
      e.format?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      !statusFilter || e.status?.toUpperCase() === statusFilter.toUpperCase();
    return matchesSearch && matchesStatus;
  });

  const handleRunExport = async () => {
    setActionError(null);
    try {
      await createExportJob({
        resourceKey,
        format,
      } as unknown as Partial<ExportJob>).unwrap();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to start export job",
      );
    }
  };

  const handleCancel = async (id: string) => {
    setActionError(null);
    try {
      await cancelExportJob({ id }).unwrap();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to cancel export job",
      );
    }
  };

  return (
    <BaseScreen
      title="Export History"
      description="View and manage report export jobs and downloads"
      breadcrumbs={[{ label: "Reports & Analytics" }, { label: "Export History" }]}
      backTo="/organization/reports-analytics/reports"
      backLabel="Back to Reports"
      primaryAction={{
        label: isCreating ? "Starting…" : "New Export",
        onClick: handleRunExport,
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Export History
              </h2>
              <p className="text-sm text-slate-500">
                Track data export jobs across incidents, changes, assets and reports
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
                  placeholder="Search export jobs…"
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
                      Resource / File
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Format
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Rows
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
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Loading export jobs…
                      </td>
                    </tr>
                  ) : isError ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-red-600"
                      >
                        Unable to load export history.
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No export jobs found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((job) => {
                      const statusUpper = job.status?.toUpperCase() ?? "PENDING";
                      const canCancel =
                        statusUpper === "PENDING" || statusUpper === "RUNNING";
                      return (
                        <tr key={job.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {job.fileName || job.resourceKey}
                            </div>
                            <div className="text-xs text-slate-500">
                              {job.resourceKey}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                EXPORT_FORMAT_VARIANT[
                                  job.format?.toUpperCase()
                                ] || "default"
                              }
                            >
                              {job.format}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                EXPORT_STATUS_VARIANT[statusUpper] || "default"
                              }
                            >
                              {job.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {job.rowCount ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs">
                            {new Date(job.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canCancel ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isCancelling}
                                onClick={() => handleCancel(job.id)}
                              >
                                <Ban className="h-3.5 w-3.5 mr-1" />
                                Cancel
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {job.completedAt ? "Ready" : "—"}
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
              Run New Export
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Resource
                </label>
                <select
                  value={resourceKey}
                  onChange={(e) => setResourceKey(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="incidents">Incidents</option>
                  <option value="problems">Problems</option>
                  <option value="changes">Changes</option>
                  <option value="requests">Service Requests</option>
                  <option value="assets">Assets</option>
                  <option value="cmdb">CMDB Items</option>
                  <option value="audit">Audit Events</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="CSV">CSV</option>
                  <option value="JSON">JSON</option>
                  <option value="XLSX">XLSX</option>
                  <option value="PDF">PDF</option>
                </select>
              </div>
              <Button
                className="w-full justify-center"
                disabled={isCreating}
                onClick={handleRunExport}
              >
                <Plus className="h-4 w-4 mr-2" />
                {isCreating ? "Creating Export…" : "Start Export Job"}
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
                navigate("/organization/reports-analytics/scheduled-reports")
              }
            >
              Report Runs <Clock className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="w-full justify-between"
              onClick={() =>
                navigate("/organization/reports-analytics/report-builder")
              }
            >
              Report Builder <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default ExportHistoryScreen;
