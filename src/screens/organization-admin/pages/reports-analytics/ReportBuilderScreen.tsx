import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, ArrowLeft, FileText, BarChart3, Filter, Clock, Download, Save } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

const REPORT_TYPE_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  INCIDENT: "info",
  PROBLEM: "warning",
  CHANGE: "success",
  REQUEST: "danger",
  SLA: "muted",
  ASSET: "info",
  CUSTOM: "success",
};

const EXPORT_FORMAT_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  CSV: "info",
  PDF: "success",
  XLSX: "warning",
};

export function ReportBuilderScreen() {
  const navigate = useNavigate();
  const [reportName, setReportName] = useState("");
  const [dataSource, setDataSource] = useState("");
  const [reportType, setReportType] = useState("");
  const [exportFormat, setExportFormat] = useState("CSV");
  const [schedule, setSchedule] = useState("");

  const handleBack = () => navigate("/organization/reports-analytics/reports");

  return (
    <BaseScreen
      title="Report Builder"
      description="Create custom reports with filters, grouping and export options"
      breadcrumbs={[{ label: "Reports & Analytics" }, { label: "Report Builder" }]}
      backTo="/organization/reports-analytics/reports"
      backLabel="Back to Reports"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Report Builder</h2>
              <p className="text-sm text-slate-500">
                Design and configure custom reports for your organization
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Report Configuration</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Report Name</div>
                  <input
                    type="text"
                    placeholder="Enter report name…"
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Data Source</div>
                  <select
                    value={dataSource}
                    onChange={(e) => setDataSource(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                  >
                    <option value="">Select data source…</option>
                    <option value="INCIDENTS">Incidents</option>
                    <option value="PROBLEMS">Problems</option>
                    <option value="CHANGES">Changes</option>
                    <option value="REQUESTS">Service Requests</option>
                    <option value="SLA">SLA Policies</option>
                    <option value="ASSETS">Assets</option>
                    <option value="CATALOG">Catalog Items</option>
                    <option value="KNOWLEDGE">Knowledge Articles</option>
                    <option value="CUSTOM">Custom</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Report Type</div>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                >
                  <option value="">Select report type…</option>
                  <option value="LIST">List Report</option>
                  <option value="CHART">Chart Report</option>
                  <option value="PIVOT">Pivot Report</option>
                  <option value="SUMMARY">Summary Report</option>
                  <option value="TIMESERIES">Time Series</option>
                </select>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Export Format</div>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                >
                  <option value="CSV">CSV</option>
                  <option value="PDF">PDF</option>
                  <option value="XLSX">Excel (XLSX)</option>
                </select>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Schedule</div>
                <select
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                >
                  <option value="">No schedule</option>
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                </select>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Filters & Conditions</h3>
              <div className="flex items-start gap-3 p-3 rounded border border-slate-100 bg-slate-50">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                  +
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Add Filter Condition</div>
                  <div className="text-xs text-slate-600">Filter records by field, operator and value</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded border border-slate-100 bg-slate-50 mt-2">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                  G
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Add Group By</div>
                  <div className="text-xs text-slate-600">Group results by selected fields</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded border border-slate-100 bg-slate-50 mt-2">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                  A
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">Add Aggregate</div>
                  <div className="text-xs text-slate-600">Count, sum, average, min, max</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              <Button

                disabled
                className="w-full text-left justify-between" title="Not yet available">
                <Save className="h-4 w-4 mr-2" />
                Save Report
              </Button>
              <Button

                disabled
                className="w-full text-left justify-between variant-outline" title="Not yet available">
                <BarChart3 className="h-4 w-4 mr-2" />
                Preview Report
              </Button>
              <Button

                disabled
                className="w-full text-left justify-between variant-outline" title="Not yet available">
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
              <Button

                disabled
                className="w-full text-left justify-between variant-outline" title="Not yet available">
                <Clock className="h-4 w-4 mr-2" />
                Schedule Report
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Export Options</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant={EXPORT_FORMAT_VARIANT["CSV"] || "default"}>CSV</Badge>
                <span className="text-xs text-slate-600">Comma-separated values</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={EXPORT_FORMAT_VARIANT["PDF"] || "default"}>PDF</Badge>
                <span className="text-xs text-slate-600">Portable document format</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={EXPORT_FORMAT_VARIANT["XLSX"] || "default"}>XLSX</Badge>
                <span className="text-xs text-slate-600">Excel spreadsheet</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Chart Types</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant="info">List</Badge>
                <span className="text-xs text-slate-600">Tabular data view</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info">Bar</Badge>
                <span className="text-xs text-slate-600">Bar chart visualization</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info">Line</Badge>
                <span className="text-xs text-slate-600">Time series line chart</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info">Pie</Badge>
                <span className="text-xs text-slate-600">Pie chart distribution</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info">Heatmap</Badge>
                <span className="text-xs text-slate-600">Heatmap visualization</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default ReportBuilderScreen;
