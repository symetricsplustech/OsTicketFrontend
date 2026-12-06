import { useState, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronRight, FileText, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { PermissionGate } from "@components/common/PermissionGate";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useListDepartmentQuery,
  useGetDepartmentQuery,
  useUpdateDepartmentMutation,
} from "@services/organizationadmin/structureApi";
import type { Department } from "@services/organizationadmin/structureApi";
import { useListUsersQuery } from "@services/organizationadmin/usersApi";

const DEPARTMENTS_PATH =
  "/organization/organization-users/organization-structure/departments";
const TEAMS_PATH = "/organization/teams-on-call/all-teams";

export function DepartmentDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    code: "",
    description: "",
    parentId: "",
    managerId: "",
  });

  const {
    data: deptData,
    isLoading: deptLoading,
    error: deptError,
    refetch: refetchDept,
  } = useGetDepartmentQuery(id ?? "");
  const departmentsQuery = useListDepartmentQuery({ limit: 100 });
  const usersQuery = useListUsersQuery({ limit: 100, status: "ACTIVE" });
  const [updateDepartment] = useUpdateDepartmentMutation();

  const department: Department | undefined = deptData?.data;

  const departments = departmentsQuery.data?.data ?? [];
  const managers = usersQuery.data?.data ?? [];

  const startEditing = () => {
    if (!department) return;
    setForm({
      name: department.name,
      code: department.code ?? "",
      description: department.description ?? "",
      parentId: department.parentId ?? "",
      managerId: department.managerId ?? "",
    });
    setIsEditing(true);
  };

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!department) return;

    setIsSaving(true);
    try {
      await updateDepartment({
        id: department.id,
        body: {
          name: form.name.trim(),
          ...(form.code.trim() ? { code: form.code.trim() } : {}),
          description: form.description.trim(),
          parentId: form.parentId || null,
          managerId: form.managerId || null,
        },
      }).unwrap();
      toast.success("Department updated.");
      setIsEditing(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  };

  if (deptError) {
    return (
      <BaseScreen
        title="Department"
        errorState={{
          title: "Failed to load department",
          message: apiErrorMessage(deptError),
          onRetry: refetchDept,
        }}
      >
        <div>Error loading department</div>
      </BaseScreen>
    );
  }

  if (deptLoading || !department) {
    return (
      <BaseScreen title="Department" description="Loading department details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={department.name}
      description={department.description || "Department details"}
      breadcrumbs={[
        { label: "Organization & Users" },
        { label: "Organization Structure" },
        { label: "Departments" },
        { label: department.name },
      ]}
      backTo={DEPARTMENTS_PATH}
      backLabel="Back to Departments"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="info">{department.code || "CI"}</Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {department.name}
              </h2>
              <p className="text-sm text-slate-500">
                {department.description || "No description provided"}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            {isEditing ? (
              <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="department-name" className="text-xs font-semibold text-slate-500 uppercase">Department name</label>
                  <input id="department-name" value={form.name} required maxLength={160} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="department-code" className="text-xs font-semibold text-slate-500 uppercase">Code</label>
                  <input id="department-code" value={form.code} maxLength={40} pattern="[A-Za-z0-9._-]*" onChange={(event) => setForm({ ...form, code: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="department-parent" className="text-xs font-semibold text-slate-500 uppercase">Parent department</label>
                  <select id="department-parent" value={form.parentId} disabled={Boolean(departmentsQuery.error)} onChange={(event) => setForm({ ...form, parentId: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="">No parent</option>
                    {form.parentId && !departments.some((entry) => entry.id === form.parentId) && <option value={form.parentId}>{form.parentId}</option>}
                    {departments.filter((entry) => entry.id !== department.id).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="department-manager" className="text-xs font-semibold text-slate-500 uppercase">Manager</label>
                  <select id="department-manager" value={form.managerId} disabled={Boolean(usersQuery.error)} onChange={(event) => setForm({ ...form, managerId: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="">No manager</option>
                    {form.managerId && !managers.some((manager) => manager.id === form.managerId) && <option value={form.managerId}>{form.managerId}</option>}
                    {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.displayName || `${manager.firstName} ${manager.lastName}`.trim() || manager.email}</option>)}
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="department-description" className="text-xs font-semibold text-slate-500 uppercase">Description</label>
                  <textarea id="department-description" value={form.description} maxLength={1000} rows={4} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                {(departmentsQuery.error || usersQuery.error) && (
                  <p className="md:col-span-2 text-sm text-red-600" role="alert">
                    {apiErrorMessage(departmentsQuery.error ?? usersQuery.error)}
                  </p>
                )}
                <div className="md:col-span-2 flex gap-2">
                  <Button type="submit" disabled={isSaving || departmentsQuery.isLoading || usersQuery.isLoading}>{isSaving ? "Saving…" : "Save changes"}</Button>
                  <Button type="button" variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Department ID</div>
                <div className="text-sm text-slate-600">{department.id}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Department Code</div>
                <div className="text-sm text-slate-600">{department.code || "—"}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Parent Department</div>
                <div className="text-sm text-slate-600">{departments.find((entry) => entry.id === department.parentId)?.name || department.parentId || "—"}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Manager</div>
                <div className="text-sm text-slate-600">{managers.find((manager) => manager.id === department.managerId)?.displayName || department.managerId || "—"}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Created</div>
                <div className="text-sm text-slate-600">{new Date(department.createdAt).toLocaleDateString()}</div>
              </div>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {!isEditing && (
                <PermissionGate permissions="departments.manage">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    onClick={startEditing}
                  >
                    Edit Department <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              <PermissionGate permissions="teams.read">
                <Button
                  className="w-full text-left justify-between"
                  variant="outline"
                  onClick={() => navigate(TEAMS_PATH)}
                >
                  Open Team Directory <ChevronRight className="h-4 w-4" />
                </Button>
              </PermissionGate>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div className="text-xs font-semibold text-slate-900">{department.id}</div>
                <div className="text-xs text-slate-500">Department ID</div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(department.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">{department.description || "No description"}</div>
                  <div className="text-xs text-slate-500">Description</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Teams</h3>
            <div className="px-4 py-8 text-center text-slate-500 text-sm">
              {department._count?.teams ?? 0} team(s) in this department
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default DepartmentDetailScreen;
