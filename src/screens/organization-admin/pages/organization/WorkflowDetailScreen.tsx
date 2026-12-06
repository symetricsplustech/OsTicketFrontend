import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronRight, ArrowLeft, MessageCircle, FileText, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useGetWorkflowQuery,
  useListWorkflowVersionsQuery,
} from "@services/organizationadmin/workflowsApi";
import type { Workflow } from "@services/organizationadmin/workflowsApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  DRAFT: "draft",
  ACTIVE: "info",
  PUBLISHED: "success",
  RETIRED: "muted",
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

export function WorkflowDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    data: workflowData,
    isLoading: workflowLoading,
    error: workflowError,
    refetch: refetchWorkflow,
  } = useGetWorkflowQuery(id ?? "");

  const {
    data: versionsData,
  } = useListWorkflowVersionsQuery({ workflowId: id ?? "", page: 1, limit: 10 }, { skip: !id });

  const workflow: Workflow | undefined = workflowData?.data;
  const versions: any[] = versionsData?.data ?? [];

  const handleBack = () => navigate("/organization/workflow-automation/workflow-definitions");

  if (workflowError) {
    return (
      <BaseScreen
        title="Workflow"
        errorState={{
          title: "Failed to load workflow",
          message: workflowError instanceof Error ? workflowError.message : "Unknown error",
          onRetry: refetchWorkflow,
        }}
      >
        <div>Error loading workflow</div>
      </BaseScreen>
    );
  }

  if (workflowLoading || !workflow) {
    return (
      <BaseScreen title="Workflow" description="Loading workflow details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Workflow ${workflow.id}`}
      description={workflow.name}
      breadcrumbs={[
        { label: "Workflow & Automation" },
        { label: "Workflows" },
        { label: workflow.name },
      ]}
      backTo="/organization/workflow-automation/workflow-definitions"
      backLabel="Back to Workflows"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[workflow.status || "DRAFT"] || "default"}>
                  {workflow.status || "—"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {workflow.name}
              </h2>
              <p className="text-sm text-slate-500">
                {workflow.description || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Created</div>
              <div className="text-sm font-medium text-slate-900">
                {new Date(workflow.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Version</div>
                <div className="text-sm text-slate-600">
                  {workflow.currentVersion || 1}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Module</div>
                <div className="text-sm text-slate-600">
                  {workflow.moduleKey || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Trigger</div>
                <div className="text-sm text-slate-600">
                  {workflow.trigger || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Run Count</div>
                <div className="text-sm text-slate-600">
                  {workflow.runCount || 0}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <MessageCircle className="h-4 w-4" /> Versions
              </h3>
            </div>

            <div className="space-y-2">
              {versions.length === 0 ? (
                <div className="px-4 py-8 text-center text-slate-500 text-sm">
                  No versions yet
                </div>
              ) : (
                versions.map((v: any) => (
                  <div key={v.id} className="border-b border-slate-100 py-3 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium">
                        {v.version}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-700">v{v.version}</span>
                          <Badge variant="info">{v.publishedAt ? "Published" : "Draft"}</Badge>
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          {new Date(v.publishedAt || v.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {workflow.id}
                  </div>
                  <div className="text-xs text-slate-500">Workflow ID</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(workflow.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default WorkflowDetailScreen;
