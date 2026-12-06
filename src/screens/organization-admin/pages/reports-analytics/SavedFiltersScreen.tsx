import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Filter, ExternalLink } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

interface SavedFilter {
  id: string;
  name: string;
  entity: "incidents" | "changes" | "problems" | "requests";
  query: string;
  createdAt: string;
}

const STORAGE_KEY = "itsm.saved_filters.v1";

const ENTITY_ROUTES: Record<SavedFilter["entity"], string> = {
  incidents: "/organization/incident-management/all-incidents",
  changes: "/organization/change-management/all-change-requests",
  problems: "/organization/problem-management/all-problems",
  requests: "/organization/request-management/all-service-requests",
};

function loadFilters(): SavedFilter[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedFilter[]) : [];
  } catch {
    return [];
  }
}

export function SavedFiltersScreen() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<SavedFilter[]>(loadFilters);
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [name, setName] = useState("");
  const [entity, setEntity] = useState<SavedFilter["entity"]>("incidents");
  const [query, setQuery] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // ignore storage quota errors
    }
  }, [filters]);

  const filtered = filters.filter((f) => {
    const matchesSearch =
      !search ||
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.query.toLowerCase().includes(search.toLowerCase());
    const matchesEntity = !entityFilter || f.entity === entityFilter;
    return matchesSearch && matchesEntity;
  });

  const handleCreate = () => {
    if (!name.trim()) return;
    const next: SavedFilter = {
      id: `flt-${Date.now()}`,
      name: name.trim(),
      entity,
      query: query.trim(),
      createdAt: new Date().toISOString(),
    };
    setFilters((prev) => [next, ...prev]);
    setName("");
    setQuery("");
  };

  const handleDelete = (id: string) => {
    setFilters((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <BaseScreen
      title="Saved Filters"
      description="Create and manage reusable search and filter presets"
      breadcrumbs={[{ label: "Reports & Analytics" }, { label: "Saved Filters" }]}
      backTo="/organization/reports-analytics/reports"
      backLabel="Back to Reports"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <input
                  type="text"
                  placeholder="Search saved filters…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">All Entities</option>
                <option value="incidents">Incidents</option>
                <option value="changes">Changes</option>
                <option value="problems">Problems</option>
                <option value="requests">Requests</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Filter Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Entity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Condition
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
                        No saved filters yet. Create one using the panel on the
                        right.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <div className="flex items-center gap-2">
                            <Filter className="h-3.5 w-3.5 text-slate-400" />
                            {f.name}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="info">{f.entity}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {f.query || "All records"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(ENTITY_ROUTES[f.entity])}
                            >
                              Open <ExternalLink className="h-3.5 w-3.5 ml-1" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(f.id)}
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
              Save New Filter
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. High Priority Open Incidents"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Entity
                </label>
                <select
                  value={entity}
                  onChange={(e) =>
                    setEntity(e.target.value as SavedFilter["entity"])
                  }
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="incidents">Incidents</option>
                  <option value="changes">Changes</option>
                  <option value="problems">Problems</option>
                  <option value="requests">Service Requests</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Filter Query
                </label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. status=OPEN&priority=P1"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <Button
                className="w-full justify-center"
                disabled={!name.trim()}
                onClick={handleCreate}
              >
                <Plus className="h-4 w-4 mr-2" />
                Save Filter
              </Button>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default SavedFiltersScreen;
