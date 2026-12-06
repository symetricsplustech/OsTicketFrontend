import { useState } from "react";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import {
  useGetChangeQuery,
  useAssignChangeMutation,
  useDecideChangeMutation,
  useImplementChangeMutation,
  useCompleteChangeMutation,
  useRollbackChangeMutation,
  useListChangeCommentsQuery,
  useCreateChangeCommentMutation,
} from "@services/organizationadmin";
import { Button, Field, Textarea } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { AlertTriangle, CheckCircle, RefreshCcw, Plug, History, Shield, Folder, Layers, User } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface ChangeDetail {
  id: string;
  number: string;
  title: string;
  description: string | null;
  statusKey: string;
  priorityKey: string;
  changeTypeKey: string | null;
  riskKey: string | null;
  impact: string | null;
  categoryId: string | null;
  assigneeId: string | null;
  teamId: string | null;
  requestedById: string | null;
  approvalStatus: string | null;
  implementationPlan: string | null;
  rollbackPlan: string | null;
  testPlan: string | null;
  plannedStartAt: string | null;
  plannedEndAt: string | null;
  actualStartAt: string | null;
  actualEndAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: { displayName: string; email: string } | null;
  category?: { name: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
  drafted: "Draft",
  "submitted": "Submitted",
  "awaiting-approval": "Awaiting Approval",
  approved: "Approved",
  "awaiting-implementation": "Awaiting Implementation",
  "in-implementation": "In Implementation",
  "awaiting-verification": "Awaiting Verification",
  verified: "Verified",
  "awaiting-closure": "Awaiting Closure",
  closed: "Closed",
  cancelled: "Cancelled",
};

const STATUS_COLORS: Record<string, string> = {
  drafted: "bg-slate-100 text-slate-600",
  "submitted": "bg-slate-100 text-slate-600",
  "awaiting-approval": "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  "awaiting-implementation": "bg-amber-100 text-amber-700",
  "in-implementation": "bg-blue-100 text-blue-700",
  "awaiting-verification": "bg-amber-100 text-amber-700",
  verified: "bg-emerald-100 text-emerald-700",
  "awaiting-closure": "bg-amber-100 text-amber-700",
  closed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-600",
};

export function ChangeDetailScreen({ params }: { params: { id: string } }) {
  const auth = useAppSelector(selectAuth);
  const changeId = params.id;
  const [activeTab, setActiveTab] = useState<"details" | "comments">("details");
  const [commentForm, setCommentForm] = useState({ body: "" });

  const {
    data: changeData,
    isLoading: changeLoading,
  } = useGetChangeQuery(changeId);

  const change: ChangeDetail = (changeData?.data ?? {}) as ChangeDetail;

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListChangeCommentsQuery({ changeId }, { skip: !changeId });

  const workLogs = (commentsData?.data ?? []) as Array<{
    id: string;
    body: string;
    isInternal: boolean;
    authorId: string | null;
    createdAt: string;
    author?: { firstName: string; lastName: string; email: string } | null;
  }>;

  const [triggerAssign] = useAssignChangeMutation();
  const [triggerDecide] = useDecideChangeMutation();
  const [triggerImplement] = useImplementChangeMutation();
  const [triggerComplete] = useCompleteChangeMutation();
  const [triggerRollback] = useRollbackChangeMutation();
  const [triggerComment] = useCreateChangeCommentMutation();

  const handleAssign = async () => {
    if (!change.id) return;
    try {
      await triggerAssign({ id: change.id, body: {} }).unwrap();
      toast.success("Change assigned");
    } catch (cause) {
      toast.error("Failed to assign change");
    }
  };

  const handleDecide = async () => {
    if (!change.id) return;
    try {
      await triggerDecide({ id: change.id, body: {} }).unwrap();
      toast.success("Change decision submitted");
    } catch (cause) {
      toast.error("Failed to submit change decision");
    }
  };

  const handleImplement = async () => {
    if (!change.id) return;
    try {
      await triggerImplement({ id: change.id, body: {} }).unwrap();
      toast.success("Change implementation started");
    } catch (cause) {
      toast.error("Failed to start implementation");
    }
  };

  const handleComplete = async () => {
    if (!change.id) return;
    try {
      await triggerComplete({ id: change.id, body: {} }).unwrap();
      toast.success("Change completed");
    } catch (cause) {
      toast.error("Failed to complete change");
    }
  };

  const handleRollback = async () => {
    if (!change.id) return;
    try {
      await triggerRollback({ id: change.id, body: {} }).unwrap();
      toast.success("Change rolled back");
    } catch (cause) {
      toast.error("Failed to roll back change");
    }
  };

  const handleAddComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentForm.body.trim() || !changeId) return;
    try {
      await triggerComment({
        changeId,
        body: { body: commentForm.body.trim(), isInternal: true },
      }).unwrap();
      setCommentForm({ body: "" });
      toast.success("Comment added");
    } catch (cause) {
      toast.error("Failed to add comment");
    }
  };

  if (changeLoading) {
    return <div className="p-6 text-slate-500">Loading change details…</div>;
  }

  const statusLabel = STATUS_LABELS[change.statusKey] ?? change.statusKey;
  const statusClass = STATUS_COLORS[change.statusKey] ?? "bg-slate-100 text-slate-600";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1400px] px-4 py-3 md:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[hsl(var(--foreground))]">
              Change #{change.number}
            </h1>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              {statusLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setActiveTab("details")}>
              Details
            </Button>
            <Button variant="outline" size="sm" onClick={() => setActiveTab("comments")}>
              Comments
            </Button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Change details pane */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
              <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-4">
                Change Information
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Title</p>
                  <p className="text-[hsl(var(--foreground))] font-medium">{change.title || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Status</p>
                  <span className={cn("px-2 py-1 rounded text-xs font-medium", statusClass)}>
                    {statusLabel}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Priority</p>
                  <Badge variant="default">{change.priorityKey?.toUpperCase()}</Badge>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Change Type</p>
                  {change.changeTypeKey && (
                    <p className="text-[hsl(var(--foreground))]">{change.changeTypeKey}</p>
                  )}
                  {(!change.changeTypeKey || change.changeTypeKey === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Impact</p>
                  <span className="text-[hsl(var(--foreground))]">{change.impact || "—"}</span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Risk Level</p>
                  {change.riskKey && (
                    <p className="text-[hsl(var(--foreground))]">{change.riskKey}</p>
                  )}
                  {(!change.riskKey || change.riskKey === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Category</p>
                  {change.category?.name && (
                    <p className="text-[hsl(var(--foreground))]">{change.category.name}</p>
                  )}
                  {(!change.category || change.category.name === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Assignee</p>
                  {change.assignee?.displayName && (
                    <p className="text-[hsl(var(--foreground))]">{change.assignee.displayName}</p>
                  )}
                  {(!change.assignee || change.assignee.displayName === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">Unassigned</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Requested By</p>
                  {change.requestedById && (
                    <p className="text-[hsl(var(--muted-foreground))]">Requestor ID: {change.requestedById}</p>
                  )}
                  {(!change.requestedById || change.requestedById === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
              </div>
            </div>

            {/* Lifecycle Actions */}
            {change.statusKey !== "CLOSED" && change.statusKey !== "CANCELLED" ? (
              <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: "hsl(var(--primary))/50" }}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-3">Lifecycle Actions</h3>
                <div className="space-y-2">
                  {change.statusKey !== "VERIFIED" && change.statusKey !== "APPROVED" && change.statusKey !== "CLOSED" && change.statusKey !== "CANCELLED" && (
                    <Button
                      onClick={handleAssign}
                      variant="outline"
                      className="w-full"
                    >
                      <User className="h-3.5 w-3.5 mr-2" />
                      Assign
                    </Button>
                  )}
                  {change.statusKey === "SUBMITTED" || change.statusKey === "AWAITING_APPROVAL" || change.statusKey === "AWAITING_IMPLEMENTATION" ? (
                    <Button
                      onClick={handleDecide}
                      variant="outline"
                      className="w-full"
                    >
                      <History className="h-3.5 w-3.5 mr-1" />
                      Decide
                    </Button>
                  )}
                  {change.statusKey === "AWAITING_IMPLEMENTATION" || change.statusKey === "IN_IMPLEMENTATION" ? (
                    <Button
                      onClick={handleImplement}
                      variant="outline"
                      className="w-full"
                    >
                      <Plug className="h-3.5 w-3.5 mr-1" />
                      Implement
                    </Button>
                  )}
                  {change.statusKey === "IN_IMPLEMENTATION" || change.statusKey === "AWAITING_VERIFICATION" ? (
                    <Button
                      onClick={handleComplete}
                      variant="primary"
                      className="w-full"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1" />
                      Complete
                    </Button>
                  )}
                  {change.statusKey === "AWAITING_VERIFICATION" || change.statusKey === "VERIFIED" ? (
                    <Button
                      onClick={handleRollback}
                      variant="danger"
                      className="w-full"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                      Rollback
                    </Button>
                  )}
                </div>
              </div>
            ) : change.statusKey === "CLOSED" || change.statusKey === "CANCELLED" ? (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Change is closed/cancelled</p>
            ) : (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">No actions available for current status</p>
            )}
          </div>

          {/* Comments / Work logs pane */}
          <div>
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
              <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-3">
                {activeTab === "comments" ? "Comments & Work Logs" : "Details"}
              </h2>
              {activeTab === "comments" && (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {workLogs.length === 0 ? (
                    <p className="text-xs text-[hsl(var(--muted-foreground))] text-center py-4">
                      No comments or work logs yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {workLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-2 rounded bg-[hsl(var(--muted))/0.3] text-sm"
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-[10px] font-bold text-[hsl(var(--muted-foreground))]">
                              {log.author?.firstName ?? "Unknown"}
                            </span>
                            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-xs text-[hsl(var(--foreground))]">{log.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <form
                    onSubmit={handleAddComment}
                    className="mt-3 space-y-2"
                  >
                    <Field label="Add Comment" htmlFor="changeComment">
                      <Textarea
                        id="changeComment"
                        value={commentForm.body}
                        onChange={(e) =>
                          setCommentForm({ ...commentForm, body: e.target.value })
                        }
                        rows={2}
                        placeholder="Add a comment or work log entry…"
                      />
                    </Field>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      className="w-auto disabled:opacity-60"
                      disabled={!commentForm.body.trim() || !changeId}
                    >
                      <Folder className="h-3 w-3 mr-1" />
                      Add Entry
                    </Button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}