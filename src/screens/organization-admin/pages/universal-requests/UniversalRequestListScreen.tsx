import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Clock, Share2, ArrowRight } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

const ROUTING_VARIANT: Record<string, string> = {
  IT: "info",
  HR: "success",
  Facilities: "warning",
  Finance: "danger",
  "Customer Service": "muted",
};

export function UniversalRequestListScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const handleBack = () => navigate("/organization");

  return (
    <BaseScreen
      title="Universal Requests"
      description="Single intake for IT, HR, Facilities, Finance and Customer Service requests"
      breadcrumbs={[{ label: "Service Delivery" }, { label: "Universal Requests" }]}
      backTo="/organization"
      backLabel="Back to Home"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Universal Requests
              </h2>
              <p className="text-sm text-slate-500">
                Route requests to the right department with one intake form
              </p>
            </div>
            <Button  className="w-full lg:w-auto" disabled title="Not yet available">
              New Request <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search requests…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="">All Departments</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="Facilities">Facilities</option>
                <option value="Finance">Finance</option>
                <option value="Customer Service">Customer Service</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Request
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Topic
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Department
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Requester
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 text-sm">
                      No universal requests found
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
              How It Works
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center text-xs font-bold">
                  1
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Submit Request</div>
                  <div className="text-xs text-slate-500">
                    Single intake form for any department
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center text-xs font-bold">
                  2
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Automatic Routing</div>
                  <div className="text-xs text-slate-500">
                    Request routed based on topic and department
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center text-xs font-bold">
                  3
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Fulfillment</div>
                  <div className="text-xs text-slate-500">
                    Assigned team works and closes the request
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Supported Departments
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant="info">IT</Badge>
                <span className="text-sm text-slate-600">Technology requests</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="success">HR</Badge>
                <span className="text-sm text-slate-600">Human resources</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="warning">Facilities</Badge>
                <span className="text-sm text-slate-600">Building &amp; maintenance</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="danger">Finance</Badge>
                <span className="text-sm text-slate-600">Financial services</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="muted">Customer Service</Badge>
                <span className="text-sm text-slate-600">Customer support</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default UniversalRequestListScreen;
