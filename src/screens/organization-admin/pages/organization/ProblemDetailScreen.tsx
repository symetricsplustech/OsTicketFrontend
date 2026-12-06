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
  useGetProblemQuery,
  useListProblemCommentsQuery,
  useCreateProblemCommentMutation,
  useAssignProblemMutation,
  useResolveProblemMutation,
} from "@services/organizationadmin/problemsApi";
import type { Problem } from "@services/organizationadmin/problemsApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  new: "info",
  assigned: "active",
  "in-progress": "active",
  pending: "pending",
  "known-error": "warning",
  resolved: "success",
  closed: "muted",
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

export function ProblemDetailScreen() {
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
    data: problemData,
    isLoading: problemLoading,
    error: problemError,
    refetch: refetchProblem,
  } = useGetProblemQuery(id ?? "");

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListProblemCommentsQuery(
    { problemId: id ?? "", page: 1, limit: 50 },
    { skip: !id }
  );

  const [createComment] = useCreateProblemCommentMutation();
  const [assignProblem] = useAssignProblemMutation();
  const [resolveProblem] = useResolveProblemMutation();

  const problem: Problem | undefined = problemData?.data;
  const comments: any[] = commentsData?.data ?? [];

  const handleAddComment = async () => {
    if (!commentBody.trim() || !id) return;
    try {
      await createComment({
        problemId: id,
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
      await assignProblem({ id, body: { assigneeId } }).unwrap();
      await refetchProblem();
      toast.success("Problem assigned to you.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleResolve = async (resolutionNotes: string) => {
    if (!id) return;
    try {
      await resolveProblem({
        id,
        body: { resolutionNotes },
      }).unwrap();
      setPrompt(null);
      await refetchProblem();
      toast.success("Problem resolved.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  if (problemError) {
    return (
      <BaseScreen
        title="Problem"
        errorState={{
          title: "Failed to load problem",
          message: problemError instanceof Error ? problemError.message : "Unknown error",
          onRetry: refetchProblem,
        }}
      >
        <div>Error loading problem</div>
      </BaseScreen>
    );
  }

  if (problemLoading || !problem) {
    return (
      <BaseScreen title="Problem" description="Loading problem details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  const statusKey = problem.statusKey.toLowerCase();
  const canAssign = ["new", "assigned", "in-progress", "pending"].includes(statusKey);
  const canResolve = ["assigned", "in-progress", "pending"].includes(statusKey);

  return (
    <BaseScreen
      title={`Problem ${problem.number}`}
      description={problem.title}
      breadcrumbs={[
        { label: "Service Delivery" },
        { label: "Problems" },
        { label: problem.number },
      ]}
      backTo="/organization/incident-management/all-problems"
      backLabel="Back to Problems"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[statusKey] || "default"}>
                  {statusKey.replaceAll("-", " ") || "—"}
                </Badge>
                <Badge
                  variant={PRIORITY_VARIANT[problem.priorityKey.toLowerCase()] || "default"}
                >
                  {problem.priorityKey || "—"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {problem.title}
              </h2>
              <p className="text-sm text-slate-500">
                {problem.description || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Opened</div>
              <div className="text-sm font-medium text-slate-900">
                {new Date(problem.createdAt).toLocaleDateString()}
              </div>
              {problem.resolvedAt && (
                <>
                  <div className="text-xs text-slate-500">Resolved</div>
                  <div className="text-sm font-medium text-slate-900">
                    {new Date(problem.resolvedAt).toLocaleDateString()}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Category</div>
                <div className="text-sm text-slate-600">
                  {problem.categoryId || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Assignee</div>
                <div className="text-sm text-slate-600">
                  {problem.assignee
                    ? `${problem.assignee.firstName} ${problem.assignee.lastName}`
                    : "Unassigned"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Root Cause</div>
                <div className="text-sm text-slate-600">
                  {problem.rootCause || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Channel</div>
                <div className="text-sm text-slate-600">
                  {problem.description ? "Manual Entry" : "—"}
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

            <PermissionGate permissions="problems.update">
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
              <PermissionGate permissions="problems.update">
                {canAssign && !problem.assigneeId && (
                <Button
                  onClick={handleAssign}
                  className="w-full text-left justify-between"
                >
                  Assign to me <ChevronRight className="h-4 w-4" />
                </Button>
                )}
              </PermissionGate>
              <PermissionGate permissions="problems.resolve">
                {canResolve && (
                <Button
                  onClick={() =>
                    setPrompt({
                      title: "Resolve problem",
                      options: {
                        label: "Resolution notes",
                        required: true,
                        minLength: 3,
                      },
                      onConfirm: handleResolve,
                    })
                  }
                  className="w-full text-left justify-between"
                  variant="outline"
                >
                  Resolve problem <ChevronRight className="h-4 w-4" />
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
                    {problem.number}
                  </div>
                  <div className="text-xs text-slate-500">Problem Number</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(problem.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {problem.isKnownError ? "Known Error" : "Regular Problem"}
                  </div>
                  <div className="text-xs text-slate-500">Problem Type</div>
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

export default ProblemDetailScreen;
