import { useState } from "react";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import {
  useGetProblemQuery,
  useAssignProblemMutation,
  useResolveProblemMutation,
  useListProblemCommentsQuery,
  useCreateProblemCommentMutation,
} from "@services/organizationadmin";
import { Button, Field, Textarea } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { AlertTriangle, CheckCircle, Flag, FileText, User } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface ProblemDetail {
  id: string;
  number: string;
  title: string;
  description: string | null;
  statusKey: string;
  priorityKey: string;
  impact: string | null;
  categoryId: string | null;
  assigneeId: string | null;
  teamId: string | null;
  rootCause: string | null;
  workaround: string | null;
  isKnownError: boolean;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: { displayName: string; email: string } | null;
  category?: { name: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  assigned: "Assigned",
  "in-progress": "In Progress",
  pending: "Pending Customer",
  "known-error": "Known Error",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-slate-100 text-slate-600",
  assigned: "bg-amber-100 text-amber-700",
  "in-progress": "bg-blue-100 text-blue-700",
  pending: "bg-amber-100 text-amber-700",
  "known-error": "bg-emerald-100 text-emerald-700",
  resolved: "bg-emerald-100 text-emerald-700",
  closed: "bg-emerald-100 text-emerald-700",
  reopened: "bg-amber-100 text-amber-700",
};

export function ProblemDetailScreen({ params }: { params: { id: string } }) {
  const auth = useAppSelector(selectAuth);
  const problemId = params.id;
  const [activeTab, setActiveTab] = useState<"details" | "comments">("details");
  const [commentForm, setCommentForm] = useState({ body: "" });

  const {
    data: problemData,
    isLoading: problemLoading,
  } = useGetProblemQuery(problemId);

  const problem: ProblemDetail = (problemData?.data ?? {}) as ProblemDetail;

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListProblemCommentsQuery({ problemId }, { skip: !problemId });

  const workLogs = (commentsData?.data ?? []) as Array<{
    id: string;
    body: string;
    isInternal: boolean;
    authorId: string | null;
    createdAt: string;
    author?: { firstName: string; lastName: string; email: string } | null;
  }>;

  const [triggerAssign] = useAssignProblemMutation();
  const [triggerResolve] = useResolveProblemMutation();
  const [triggerComment] = useCreateProblemCommentMutation();

  const handleAssign = async () => {
    if (!problem.id) return;
    try {
      await triggerAssign({ id: problem.id, body: {} }).unwrap();
      toast.success("Problem assigned");
    } catch (cause) {
      toast.error("Failed to assign problem");
    }
  };

  const handleResolve = async () => {
    if (!problem.id) return;
    try {
      await triggerResolve({ id: problem.id, body: {} }).unwrap();
      toast.success("Problem resolved");
    } catch (cause) {
      toast.error("Failed to resolve problem");
    }
  };

  const handleAddComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentForm.body.trim() || !problemId) return;
    try {
      await triggerComment({
        problemId,
        body: { body: commentForm.body.trim(), isInternal: true },
      }).unwrap();
      setCommentForm({ body: "" });
      toast.success("Comment added");
    } catch (cause) {
      toast.error("Failed to add comment");
    }
  };

  if (problemLoading) {
    return <div className="p-6 text-slate-500">Loading problem details…</div>;
  }

  const statusLabel = STATUS_LABELS[problem.statusKey] ?? problem.statusKey;
  const statusClass = STATUS_COLORS[problem.statusKey] ?? "bg-slate-100 text-slate-600";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1400px] px-4 py-3 md:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[hsl(var(--foreground))]">
              Problem #{problem.number}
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
          {/* Problem details pane */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
              <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-4">
                Problem Information
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Title</p>
                  <p className="text-[hsl(var(--foreground))] font-medium">{problem.title || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Status</p>
                  <span className={cn("px-2 py-1 rounded text-xs font-medium", statusClass)}>
                    {statusLabel}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Priority</p>
                  <Badge variant="default">{problem.priorityKey?.toUpperCase()}</Badge>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Impact</p>
                  <span className="text-[hsl(var(--foreground))]">{problem.impact || "—"}</span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Category</p>
                  {problem.category?.name && (
                    <p className="text-[hsl(var(--foreground))]">{problem.category.name}</p>
                  )}
                  {(!problem.category || problem.category.name === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Assignee</p>
                  {problem.assignee?.displayName && (
                    <p className="text-[hsl(var(--foreground))]">{problem.assignee.displayName}</p>
                  )}
                  {(!problem.assignee || problem.assignee.displayName === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">Unassigned</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Root Cause</p>
                  {problem.rootCause && (
                    <p className="text-sm text-[hsl(var(--foreground))]">{problem.rootCause}</p>
                  )}
                  {(!problem.rootCause || problem.rootCause === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Workaround</p>
                  {problem.workaround && (
                    <p className="text-sm text-[hsl(var(--foreground))]">{problem.workaround}</p>
                  )}
                  {(!problem.workaround || problem.workaround === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Known Error</p>
                  {problem.isKnownError ? (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-emerald-100 text-emerald-700">
                      Yes
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-slate-100 text-slate-600">
                      No
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Resolved At</p>
                  {problem.resolvedAt && (
                    <p className="text-sm text-[hsl(var(--foreground))]">{new Date(problem.resolvedAt).toLocaleString()}</p>
                  )}
                  {(!problem.resolvedAt || problem.resolvedAt === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
              </div>

              {/* Lifecycle Actions */}
              {problem.statusKey !== "CLOSED" && problem.statusKey !== "RESOLVED" && problem.statusKey !== "CLOSED" ? (
                <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: "hsl(var(--primary))/50" }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-3">Lifecycle Actions</h3>
                  <div className="space-y-2">
                    {problem.statusKey !== "KNOWN_ERROR" && problem.statusKey !== "RESOLVED" && problem.statusKey !== "CLOSED" ? (
                      <Button
                        onClick={handleAssign}
                        variant="outline"
                        className="w-full"
                      >
                        <User className="h-3.5 w-3.5 mr-2" />
                        Assign
                      </Button>
                    )}
                    {problem.statusKey === "IN_PROGRESS" || problem.statusKey === "ASSIGNED" || problem.statusKey === "PENDING" ? (
                      <Button
                        onClick={handleResolve}
                        variant="primary"
                        className="w-full"
                      >
                        <CheckCircle className="h-3.5 w-3.5 mr-1" />
                        Resolve
                      </Button>
                    )}
                  )}
                </div>
              ) : problem.statusKey === "RESOLVED" || problem.statusKey === "CLOSED" ? (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Problem is resolved/closed</p>
              ) : (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">No actions available for current status</p>
              )}
            </div>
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
                    <Field label="Add Comment" htmlFor="problemComment">
                      <Textarea
                        id="problemComment"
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
                      disabled={!commentForm.body.trim() || !problemId}
                    >
                      <FileText className="h-3 w-3 mr-1" />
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