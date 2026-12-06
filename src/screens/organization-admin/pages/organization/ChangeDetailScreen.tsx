import { useState } from "react";
import { useParams } from "react-router-dom";
import { ChevronRight, MessageCircle, FileText, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { PermissionGate } from "@components/common/PermissionGate";
import { PromptDialog, type PromptOptions } from "@components/common/PromptDialog";
import { Badge } from "@components/common/Badge";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useGetChangeQuery,
  useListChangeCommentsQuery,
  useCreateChangeCommentMutation,
  useAssignChangeMutation,
  useDecideChangeMutation,
  useImplementChangeMutation,
  useCompleteChangeMutation,
  useRollbackChangeMutation,
} from "@services/organizationadmin/changesApi";
import type { Change } from "@services/organizationadmin/changesApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  new: "draft",
  drafted: "draft",
  submitted: "info",
  "awaiting-approval": "pending",
  approved: "success",
  implementing: "pending",
  completed: "success",
  closed: "muted",
  rejected: "danger",
  rolled_back: "warning",
};

const PRIORITY_VARIANT: Record<string, VariantType> = {
  critical: "default",
  high: "warning",
  medium: "warning",
  low: "info",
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

export function ChangeDetailScreen() {
  const { id } = useParams();
  const auth = useAppSelector(selectAuth);
  const [commentBody, setCommentBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [prompt, setPrompt] = useState<{
    title: string;
    options: PromptOptions;
    onConfirm: (value: string) => Promise<void>;
  } | null>(null);

  const {
    data: changeData,
    isLoading: changeLoading,
    error: changeError,
    refetch: refetchChange,
  } = useGetChangeQuery(id ?? "");

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListChangeCommentsQuery(
    { changeId: id ?? "", page: 1, limit: 50 },
    { skip: !id }
  );

  const [createComment] = useCreateChangeCommentMutation();
  const [assignChange] = useAssignChangeMutation();
  const [decideChange] = useDecideChangeMutation();
  const [implementChange] = useImplementChangeMutation();
  const [completeChange] = useCompleteChangeMutation();
  const [rollbackChange] = useRollbackChangeMutation();

  const change: Change | undefined = changeData?.data;
  const comments: any[] = commentsData?.data ?? [];

  const handleAddComment = async () => {
    if (!commentBody.trim() || !id) return;
    try {
      await createComment({
        changeId: id,
        body: { body: commentBody, isInternal },
      }).unwrap();
      setCommentBody("");
      setIsInternal(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleAssign = async () => {
    const assigneeId = auth.user?._id;
    if (!id || !assigneeId) {
      toast.error("Your session is missing the user identity required for assignment.");
      return;
    }
    try {
      await assignChange({ id, body: { assigneeId } }).unwrap();
      await refetchChange();
      toast.success("Change assigned to you.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleDecide = async (value: string) => {
    if (!id || (value !== "APPROVED" && value !== "REJECTED")) return;
    try {
      await decideChange({ id, body: { decision: value } }).unwrap();
      setPrompt(null);
      await refetchChange();
      toast.success(`Change ${value.toLowerCase()}.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleImplement = async () => {
    if (!id) return;
    try {
      await implementChange({ id, body: {} }).unwrap();
      await refetchChange();
      toast.success("Change implementation started.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    try {
      await completeChange({ id, body: {} }).unwrap();
      await refetchChange();
      toast.success("Change completed.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleRollback = async (reason: string) => {
    if (!id) return;
    try {
      await rollbackChange({ id, body: { reason } }).unwrap();
      setPrompt(null);
      await refetchChange();
      toast.success("Change rolled back.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  if (changeError) {
    return (
      <BaseScreen
        title="Change Request"
        errorState={{
          title: "Failed to load change request",
          message: changeError instanceof Error ? changeError.message : "Unknown error",
          onRetry: refetchChange,
        }}
      >
        <div>Error loading change request</div>
      </BaseScreen>
    );
  }

  if (changeLoading || !change) {
    return (
      <BaseScreen title="Change Request" description="Loading change details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  const statusKey = change.statusKey.toLowerCase();
  const canAssign = ["new", "drafted", "submitted", "awaiting-approval"].includes(statusKey);
  const canDecide = ["new", "submitted", "awaiting-approval"].includes(statusKey);
  const canImplement = statusKey === "approved";
  const canComplete = statusKey === "implementing";
  const canRollback = ["completed", "closed"].includes(statusKey);

  return (
    <BaseScreen
      title={`Change ${change.number}`}
      description={change.title}
      breadcrumbs={[
        { label: "Service Delivery" },
        { label: "Changes" },
        { label: change.number },
      ]}
      backTo="/organization/change-management/all-change-requests"
      backLabel="Back to Changes"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[statusKey] || "default"}>
                  {statusKey.replaceAll("-", " ").replaceAll("_", " ") || "—"}
                </Badge>
                <Badge variant={PRIORITY_VARIANT[change.priorityKey.toLowerCase()] || "default"}>
                  {change.priorityKey || "—"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {change.title}
              </h2>
              <p className="text-sm text-slate-500">
                {change.description || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Created</div>
              <div className="text-sm font-medium text-slate-900">
                {new Date(change.createdAt).toLocaleDateString()}
              </div>
              {change.plannedStartAt && (
                <div className="text-xs text-slate-500">Planned Start</div>
              )}
              {change.plannedEndAt && (
                <div className="text-xs text-slate-500">Planned End</div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Change Type</div>
                <div className="text-sm text-slate-600">
                  {change.changeTypeKey || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Assignee</div>
                <div className="text-sm text-slate-600">
                  {change.assignee
                    ? `${change.assignee.firstName} ${change.assignee.lastName}`
                    : "Unassigned"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Risk</div>
                <div className="text-sm text-slate-600">
                  {change.riskKey || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">CAB Approval</div>
                <div className="text-sm text-slate-600">
                  {change.approvalStatus || "—"}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <MessageCircle className="h-4 w-4" /> Activity &amp; Notes
              </h3>
            </div>

            <div className="space-y-4">
              {commentsLoading ? (
                <div className="px-4 py-8 text-center text-slate-500 text-sm">
                  Loading activity…
                </div>
              ) : comments.length === 0 ? (
                <div className="px-4 py-8 text-center text-slate-500 text-sm">
                  No activity yet
                </div>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={`flex gap-3 py-3 border-b border-slate-50 ${
                      comment.isInternal ? "bg-slate-50" : ""
                    }`}
                  >
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium">
                      {comment.author
                        ? comment.author.firstName.charAt(0) +
                          comment.author.lastName.charAt(0)
                        : "?"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          {comment.author
                            ? `${comment.author.firstName} ${comment.author.lastName}`
                            : "Unknown"}
                        </span>
                        {comment.isInternal && (
                          <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 rounded">
                            Internal
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1 text-sm text-slate-600 whitespace-pre-wrap">
                        {comment.body}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <PermissionGate permissions="changes.update">
            <div className="mt-6 pt-6 border-t border-slate-200">
              <div className="flex items-start gap-3">
                <textarea
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Add a comment or work note…"
                  rows={3}
                  className="flex-1 w-full min-h-[80px] p-3 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
                />
                <button
                  onClick={handleAddComment}
                  disabled={!commentBody.trim()}
                  className="px-4 py-3 bg-brand-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-brand-700 transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked ?? false)}
                  className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <label className="text-xs text-slate-600 cursor-pointer">
                  Internal note (not visible to customer)
                </label>
              </div>
            </div>
            </PermissionGate>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              <PermissionGate permissions="changes.update">
                {canAssign && !change.assigneeId && (
                <Button
                  onClick={handleAssign}
                  className="w-full text-left justify-between"
                >
                  Assign to me <ChevronRight className="h-4 w-4" />
                </Button>
                )}
              </PermissionGate>
              <PermissionGate permissions="changes.approve">
                {canDecide && (
                <Button
                  onClick={() =>
                    setPrompt({
                      title: "Record change decision",
                      options: {
                        label: "Decision",
                        required: true,
                        defaultValue: "APPROVED",
                        choices: [
                          { label: "Approve", value: "APPROVED" },
                          { label: "Reject", value: "REJECTED" },
                        ],
                      },
                      onConfirm: handleDecide,
                    })
                  }
                  className="w-full text-left justify-between"
                  variant="outline"
                >
                  Review change <ChevronRight className="h-4 w-4" />
                </Button>
                )}
              </PermissionGate>
              <PermissionGate permissions="changes.implement">
                {canImplement && (
                <Button
                  onClick={handleImplement}
                  className="w-full text-left justify-between"
                  variant="outline"
                >
                  Implement change <ChevronRight className="h-4 w-4" />
                </Button>
                )}
                {canComplete && (
                <Button
                  onClick={handleComplete}
                  className="w-full text-left justify-between"
                  variant="outline"
                >
                  Complete change <ChevronRight className="h-4 w-4" />
                </Button>
                )}
                {canRollback && (
                <Button
                  onClick={() =>
                    setPrompt({
                      title: "Roll back change",
                      options: {
                        label: "Rollback reason",
                        required: true,
                        minLength: 3,
                      },
                      onConfirm: handleRollback,
                    })
                  }
                  className="w-full text-left justify-between variant"
                  variant="outline"
                >
                  Rollback change <ChevronRight className="h-4 w-4" />
                </Button>
                )}
              </PermissionGate>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {change.number}
                  </div>
                  <div className="text-xs text-slate-500">Change Number</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(change.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {change.implementationPlan ? "Has Plan" : "No Plan"}
                  </div>
                  <div className="text-xs text-slate-500">Implementation Plan</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <PromptDialog
        isOpen={prompt !== null}
        title={prompt?.title ?? ""}
        options={prompt?.options ?? null}
        onCancel={() => setPrompt(null)}
        onConfirm={(value) => prompt?.onConfirm(value)}
      />
    </BaseScreen>
  );
}

export default ChangeDetailScreen;
