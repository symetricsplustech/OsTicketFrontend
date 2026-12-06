import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { ChevronRight, FileText, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { ConfirmDialog } from "@components/common/ConfirmDialog";
import { PermissionGate } from "@components/common/PermissionGate";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useGetSlaPolicyQuery,
  useUpdateSlaPolicyMutation,
  useActivateSlaPolicyMutation,
  useDeactivateSlaPolicyMutation,
} from "@services/organizationadmin/slaApi";
import type { SlaPolicy } from "@services/organizationadmin/slaApi";

type SlaPolicyForm = {
  name: string;
  description: string;
  serviceLevels: string;
  settings: string;
  isDefault: boolean;
};

const STATUS_VARIANT: Record<string, VariantType> = {
  DRAFT: "draft",
  ACTIVE: "info",
  ARCHIVED: "muted",
};

type VariantType =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted"
  | "outline"
  | "active"
  | "pending"
  | "suspended"
  | "archived"
  | "inactive"
  | "draft"
  | "published"
  | "disabled"
  | "enabled";

export function SlaDetailScreen() {
  const { id } = useParams();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [form, setForm] = useState<SlaPolicyForm | null>(null);

  const {
    data: slaData,
    isLoading: slaLoading,
    error: slaError,
    refetch: refetchSla,
  } = useGetSlaPolicyQuery(id ?? "");
  const [updateSlaPolicy] = useUpdateSlaPolicyMutation();
  const [activateSlaPolicy] = useActivateSlaPolicyMutation();
  const [deactivateSlaPolicy] = useDeactivateSlaPolicyMutation();

  const sla: SlaPolicy | undefined = slaData?.data;

  const startEditing = () => {
    if (!sla) return;
    setForm({
      name: sla.name,
      description: sla.description ?? "",
      serviceLevels: JSON.stringify(sla.serviceLevels ?? [], null, 2),
      settings: JSON.stringify(sla.settings ?? {}, null, 2),
      isDefault: sla.isDefault,
    });
    setIsEditing(true);
  };

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sla || !form) return;

    let serviceLevels: Record<string, unknown>[];
    let settings: Record<string, unknown>;
    try {
      const parsedLevels: unknown = JSON.parse(form.serviceLevels || "[]");
      if (
        !Array.isArray(parsedLevels) ||
        parsedLevels.some(
          (level) =>
            typeof level !== "object" || level === null || Array.isArray(level),
        )
      ) {
        throw new Error("Service levels must be a JSON array of objects.");
      }
      serviceLevels = parsedLevels as Record<string, unknown>[];

      const parsedSettings: unknown = JSON.parse(form.settings || "{}");
      if (
        typeof parsedSettings !== "object" ||
        parsedSettings === null ||
        Array.isArray(parsedSettings)
      ) {
        throw new Error("Settings must be a JSON object.");
      }
      settings = parsedSettings as Record<string, unknown>;
    } catch (cause) {
      toast.error(
        cause instanceof Error &&
          (cause.message === "Service levels must be a JSON array of objects." ||
            cause.message === "Settings must be a JSON object.")
          ? cause.message
          : "Service levels and settings must contain valid JSON.",
      );
      return;
    }

    setIsSaving(true);
    try {
      await updateSlaPolicy({
        id: sla.id,
        body: {
          name: form.name.trim(),
          description: form.description.trim(),
          serviceLevels,
          settings,
          isDefault: form.isDefault,
        },
      }).unwrap();
      toast.success("SLA policy updated.");
      setIsEditing(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivate = async () => {
    if (!sla) return;
    setIsTransitioning(true);
    try {
      await activateSlaPolicy({ id: sla.id, body: {} }).unwrap();
      toast.success("SLA policy activated.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleDeactivate = async () => {
    if (!sla || sla.status !== "ACTIVE") return;
    setIsTransitioning(true);
    try {
      await deactivateSlaPolicy({ id: sla.id, body: {} }).unwrap();
      toast.success("SLA policy deactivated.");
      setIsDeactivateOpen(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsTransitioning(false);
    }
  };

  if (slaError) {
    return (
      <BaseScreen
        title="SLA Policy"
        errorState={{
          title: "Failed to load SLA Policy",
          message: apiErrorMessage(slaError),
          onRetry: refetchSla,
        }}
      >
        <div>Error loading SLA Policy</div>
      </BaseScreen>
    );
  }

  if (slaLoading || !sla) {
    return (
      <BaseScreen title="SLA Policy" description="Loading SLA Policy details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`SLA ${sla.name}`}
      description={sla.description || "SLA Policy details"}
      breadcrumbs={[
        { label: "SLA & Service Performance" },
        { label: "SLA Policies" },
        { label: sla.name },
      ]}
      backTo="/organization/sla-service-performance/sla-policies"
      backLabel="Back to SLAs"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[sla.status || "DRAFT"] || "default"}>
                  {sla.status || "—"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {sla.name}
              </h2>
              <p className="text-sm text-slate-500">
                {sla.description || "No description provided"}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            {isEditing && form ? (
              <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="sla-name" className="text-xs font-semibold text-slate-500 uppercase">Policy name</label>
                  <input id="sla-name" value={form.name} required maxLength={200} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="flex items-center gap-2">
                  <input id="sla-default" type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} />
                  <label htmlFor="sla-default" className="text-sm text-slate-700">Default policy</label>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="sla-description" className="text-xs font-semibold text-slate-500 uppercase">Description</label>
                  <textarea id="sla-description" value={form.description} maxLength={5000} rows={3} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="sla-service-levels" className="text-xs font-semibold text-slate-500 uppercase">Service levels (JSON array)</label>
                  <textarea id="sla-service-levels" value={form.serviceLevels} rows={6} onChange={(event) => setForm({ ...form, serviceLevels: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs" />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="sla-settings" className="text-xs font-semibold text-slate-500 uppercase">Policy settings (JSON object)</label>
                  <textarea id="sla-settings" value={form.settings} rows={5} onChange={(event) => setForm({ ...form, settings: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs" />
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <Button type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save changes"}</Button>
                  <Button type="button" variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                </div>
              </form>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">SLA ID</div>
                <div className="text-sm text-slate-600">{sla.id}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Status</div>
                <div className="text-sm text-slate-600">{sla.status || "—"}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Type</div>
                <div className="text-sm text-slate-600">{sla.isDefault ? "Default" : "Custom"}</div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Service Levels</div>
                <div className="text-sm text-slate-600">
                  {sla.serviceLevels?.length ?? 0}
                </div>
              </div>
            </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">SLA Policies</h3>
            <div className="space-y-3">
              {sla.serviceLevels && sla.serviceLevels.length > 0 ? (
                sla.serviceLevels.map((level, index) => {
                  const serviceLevel =
                    typeof level === "object" && level !== null && !Array.isArray(level)
                      ? (level as Record<string, unknown>)
                      : {};
                  const levelName =
                    typeof serviceLevel.name === "string" ? serviceLevel.name : "Untitled";
                  const responseTime =
                    typeof serviceLevel.responseTimeMinutes === "number"
                      ? serviceLevel.responseTimeMinutes
                      : null;
                  const resolutionTime =
                    typeof serviceLevel.resolutionTimeMinutes === "number"
                      ? serviceLevel.resolutionTimeMinutes
                      : null;
                  const levelId =
                    typeof serviceLevel.id === "string" ? serviceLevel.id : index;
                  return (
                  <div key={levelId} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{levelName}</Badge>
                        <Badge variant="default">
                          {responseTime !== null ? `${responseTime}m` : "—"}
                        </Badge>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-slate-600">{responseTime !== null ? `${responseTime} min response` : "—"}</div>
                        <div className="text-xs text-slate-600">{resolutionTime !== null ? `${resolutionTime} min resolution` : "—"}</div>
                      </div>
                    </div>
                  </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-500 italic">No service levels defined</div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {!isEditing && (
                <PermissionGate permissions="sla.manage">
                  <Button className="w-full text-left justify-between" variant="outline" onClick={startEditing}>
                    Edit SLA Policy <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              {sla.status === "ACTIVE" ? (
                <PermissionGate permissions="sla.manage">
                  <Button
                    className="w-full text-left justify-between"
                    variant="danger"
                    onClick={() => setIsDeactivateOpen(true)}
                  >
                    Deactivate <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              ) : (
                <PermissionGate permissions="sla.manage">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    disabled={isTransitioning}
                    onClick={() => void handleActivate()}
                  >
                    {isTransitioning ? "Activating…" : "Activate"} <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">{sla.id}</div>
                  <div className="text-xs text-slate-500">SLA Policy ID</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(sla.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {sla.isDefault ? "Default" : "Custom"}
                  </div>
                  <div className="text-xs text-slate-500">Policy Type</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={isDeactivateOpen}
        onClose={() => setIsDeactivateOpen(false)}
        onConfirm={() => void handleDeactivate()}
        title="Deactivate SLA policy"
        message={`Deactivate “${sla.name}”? Existing SLA records will not be changed.`}
        confirmLabel="Deactivate"
        loading={isTransitioning}
      />
    </BaseScreen>
  );
}

export default SlaDetailScreen;
