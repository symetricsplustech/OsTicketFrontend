import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, LayoutGrid, ExternalLink } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

interface SavedView {
  id: string;
  name: string;
  workspace: string;
  route: string;
  columns: string;
  createdAt: string;
}

const STORAGE_KEY = "itsm.saved_views.v1";

const WORKSPACE_ROUTES: Record<string, string> = {
  "Service Desk": "/organization/service-desk/all-service-desk-tickets",
  Incidents: "/organization/incident-management/all-incidents",
  Changes: "/organization/change-management/all-change-requests",
  Problems: "/organization/problem-management/all-problems",
  Requests: "/organization/request-management/all-service-requests",
  Approvals: "/organization/approvals/all-approvals",
};

function loadViews(): SavedView[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedView[]) : [];
  } catch {
    return [];
  }
}

export function SavedViewsScreen() {
  const navigate = useNavigate();
  const [views, setViews] = useState<SavedView[]>(loadViews);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [workspace, setWorkspace] = useState("Incidents");
  const [columns, setColumns] = useState("number, title, priority, status, assignee");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
    } catch {
      // ignore storage errors
    }
  }, [views]);

  const filtered = views.filter(
    (v) =>
      !search ||
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.workspace.toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreate = () => {
    if (!name.trim()) return;
    const next: SavedView = {
      id: `view-${Date.now()}`,
      name: name.trim(),
      workspace,
      route: WORKSPACE_ROUTES[workspace] || "/organization",
      columns: columns.trim(),
      createdAt: new Date().toISOString(),
    };
    setViews((prev) => [next, ...prev]);
    setName("");
  };

  const handleDelete = (id: string) => {
    setViews((prev) => prev.filter((v) => v.id !== id));
  };

  return (
    <BaseScreen
      title="Saved Views"
      description="Manage custom column layouts and workspace views"
      breadcrumbs={[{ label: "Reports & Analytics" }, { label: "Saved Views" }]}
      backTo="/organization/reports-analytics/reports"
      backLabel="Back to Reports"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <input
              type="text"
              placeholder="Search saved views…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      View Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Workspace
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Columns
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No saved views yet. Create a custom view on the right.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <div className="flex items-center gap-2">
                            <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
                            {v.name}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="info">{v.workspace}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {v.columns}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(v.route)}
                            >
                              Open <ExternalLink className="h-3.5 w-3.5 ml-1" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(v.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-500" />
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
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase">
              Create Saved View
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  View Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Triage Queue Columns"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Workspace
                </label>
                <select
                  value={workspace}
                  onChange={(e) => setWorkspace(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                >
                  {Object.keys(WORKSPACE_ROUTES).map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Visible Columns
                </label>
                <input
                  type="text"
                  value={columns}
                  onChange={(e) => setColumns(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <Button
                className="w-full justify-center"
                disabled={!name.trim()}
                onClick={handleCreate}
              >
                <Plus className="h-4 w-4 mr-2" />
                Save View
              </Button>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default SavedViewsScreen;
