import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, FileText, BarChart3, Clock, Download, Filter } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

const REPORT_TYPE_VARIANT: Record<string, string> = {
  INCIDENT: "info",
  PROBLEM: "warning",
  CHANGE: "success",
  REQUEST: "danger",
  SLA: "muted",
  ASSET: "info",
  CUSTOM: "success",
};

const EXPORT_FORMAT_VARIANT: Record<string, string> = {
  CSV: "info",
  PDF: "success",
  XLSX: "warning",
};

export function ReportListScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const handleBack = () => navigate("/organization");

  return (
    <BaseScreen
      title="Reports & Analytics"
      description="Create, run, schedule and export organization reports"
      breadcrumbs={[{ label: "Reports & Analytics" }]}
      backTo="/organization"
      backLabel="Back to Home"
      primaryAction={{
        label: "Create Report",
        onClick: () => {},
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Reports</h2>
              <p className="text-sm text-slate-500">
                View, run and manage scheduled and ad-hoc reports
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search reports…"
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
                <option value="INCIDENT">Incident Reports</option>
                <option value="PROBLEM">Problem Reports</option>
                <option value="CHANGE">Change Reports</option>
                <option value="REQUEST">Request Reports</option>
                <option value="SLA">SLA Reports</option>
                <option value="ASSET">Asset Reports</option>
                <option value="CUSTOM">Custom Reports</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Report
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Schedule
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Last Run
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500 text-sm">
                      No reports found
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Report Types
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                  I
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Incident Reports</div>
                  <div className="text-xs text-slate-500">
                    Volume, MTTR, reopen rate, SLA attainment
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs font-bold">
                  P
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Problem Reports</div>
                  <div className="text-xs text-slate-500">
                    Recurrence, RCA completion, known error effectiveness
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  C
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Change Reports</div>
                  <div className="text-xs text-slate-500">
                    Success rate, failure rate, emergency ratio, lead time
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold">
                  R
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Request Reports</div>
                  <div className="text-xs text-slate-500">
                    Fulfillment time, catalog deflection, satisfaction
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  S
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">SLA Reports</div>
                  <div className="text-xs text-slate-500">
                    Attainment, breach rate, response vs resolution
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  A
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Asset Reports</div>
                  <div className="text-xs text-slate-500">
                    Utilization, lifecycle, cost, disposal
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Export Formats
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant="info">CSV</Badge>
                <span className="text-xs text-slate-600">Comma-separated values</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="success">PDF</Badge>
                <span className="text-xs text-slate-600">Portable document format</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="warning">XLSX</Badge>
                <span className="text-xs text-slate-600">Excel spreadsheet</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Quick Actions
            </h3>
            <div className="space-y-2">
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <BarChart3 className="h-4 w-4 mr-2" />
                Custom Report Builder
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <Download className="h-4 w-4 mr-2" />
                Export History
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <Filter className="h-4 w-4 mr-2" />
                Saved Filters
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <Clock className="h-4 w-4 mr-2" />
                Scheduled Reports
              </Button>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default ReportListScreen;
