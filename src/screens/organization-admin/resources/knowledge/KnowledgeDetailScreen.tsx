import { useState } from "react";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import {
  useGetKnowledgeArticleQuery,
  useSubmitKnowledgeArticleMutation,
  usePublishKnowledgeArticleMutation,
  useArchiveKnowledgeArticleMutation,
  useListKnowledgeArticleCommentsQuery,
  useCreateKnowledgeArticleCommentMutation,
} from "@services/organizationadmin";
import { Button, Field, Textarea } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { AlertTriangle, CheckCircle, Folder, FileText, User, Clock } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface KnowledgeArticleDetail {
  id: string;
  number: string;
  title: string;
  summary: string | null;
  body: string | null;
  categoryId: string | null;
  status: string;
  visibility: string;
  tags: string[];
  authorId: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category?: { name: string } | null;
  author?: { firstName: string; lastName: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  published: "Published",
  archived: "Archived",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  submitted: "bg-amber-100 text-amber-700",
  published: "bg-emerald-100 text-emerald-700",
  archived: "bg-red-100 text-red-600",
};

export function KnowledgeDetailScreen({ params }: { params: { id: string } }) {
  const auth = useAppSelector(selectAuth);
  const articleId = params.id;
  const [activeTab, setActiveTab] = useState<"details" | "comments">("details");
  const [commentForm, setCommentForm] = useState({ body: "" });

  const {
    data: articleData,
    isLoading: articleLoading,
  } = useGetKnowledgeArticleQuery(articleId);

  const article: KnowledgeArticleDetail = (articleData?.data ?? {}) as KnowledgeArticleDetail;

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListKnowledgeArticleCommentsQuery({ articleId }, { skip: !articleId });

  const workLogs = (commentsData?.data ?? []) as Array<{
    id: string;
    body: string;
    isInternal: boolean;
    authorId: string | null;
    createdAt: string;
    author?: { firstName: string; lastName: string; email: string } | null;
  }>;

  const [triggerSubmit] = useSubmitKnowledgeArticleMutation();
  const [triggerPublish] = usePublishKnowledgeArticleMutation();
  const [triggerArchive] = useArchiveKnowledgeArticleMutation();
  const [triggerComment] = useCreateKnowledgeArticleCommentMutation();

  const handleSubmit = async () => {
    if (!article.id) return;
    try {
      await triggerSubmit({ id: article.id, body: {} }).unwrap();
      toast.success("Article submitted for review");
    } catch (cause) {
      toast.error("Failed to submit article");
    }
  };

  const handlePublish = async () => {
    if (!article.id) return;
    try {
      await triggerPublish({ id: article.id, body: {} }).unwrap();
      toast.success("Article published");
    } catch (cause) {
      toast.error("Failed to publish article");
    }
  };

  const handleArchive = async () => {
    if (!article.id) return;
    try {
      await triggerArchive({ id: article.id, body: {} }).unwrap();
      toast.success("Article archived");
    } catch (cause) {
      toast.error("Failed to archive article");
    }
  };

  const handleAddComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentForm.body.trim() || !articleId) return;
    try {
      await triggerComment({
        articleId,
        body: { body: commentForm.body.trim(), isInternal: true },
      }).unwrap();
      setCommentForm({ body: "" });
      toast.success("Comment added");
    } catch (cause) {
      toast.error("Failed to add comment");
    }
  };

  if (articleLoading) {
    return <div className="p-6 text-slate-500">Loading article details…</div>;
  }

  const statusLabel = STATUS_LABELS[article.status] ?? article.status;
  const statusClass = STATUS_COLORS[article.status] ?? "bg-slate-100 text-slate-600";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1400px] px-4 py-3 md:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[hsl(var(--foreground))]">
              Knowledge #{article.number}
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
          {/* Knowledge article details pane */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
              <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-4">
                Article Information
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Title</p>
                  <p className="text-[hsl(var(--foreground))] font-medium">{article.title || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Status</p>
                  <span className={cn("px-2 py-1 rounded text-xs font-medium", statusClass)}>
                    {statusLabel}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Visibility</p>
                  <Badge variant="default">{article.visibility}</Badge>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Category</p>
                  {article.category?.name && (
                    <p className="text-[hsl(var(--foreground))]">{article.category.name}</p>
                  )}
                  {(!article.category || article.category.name === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Tags</p>
                  {article.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 rounded text-xs font-semibold bg-[hsl(var(--primary))/10] text-[hsl(var(--primary))]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Author</p>
                  {article.author?.firstName && (
                    <p className="text-[hsl(var(--foreground))]">
                      by {article.author.firstName}{article.author.lastName ? ` ${article.author.lastName}` : ""}
                    </p>
                  )}
                  {(!article.author || article.author.firstName === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Published</p>
                  {article.publishedAt && (
                    <p className="text-sm text-[hsl(var(--foreground))]">
                      {new Date(article.publishedAt).toLocaleDateString()}
                    </p>
                  )}
                  {(!article.publishedAt || article.publishedAt === "null") && (
                    <p className="text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Created</p>
                  <p className="text-sm text-[hsl(var(--foreground))]">{new Date(article.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Lifecycle Actions */}
              {article.status === "DRAFT" ? (
                <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: "hsl(var(--primary))/50" }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-3">Article Actions</h3>
                  <div className="space-y-2">
                    {article.visibility !== "internal" && (
                      <Button
                        onClick={handleSubmit}
                        variant="outline"
                        className="w-full"
                      >
                        <Clock className="h-3.5 w-3.5 mr-1" />
                        Submit for Review
                      </Button>
                    )}
                  </div>
                </div>
              ) : article.status === "SUBMITTED" ? (
                <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: "hsl(var(--primary))/50" }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-3">Article Actions</h3>
                  <Button onClick={handlePublish} variant="primary" className="w-full">
                    <CheckCircle className="h-3.5 w-3.5 mr-1" />
                    Publish
                  </Button>
                </div>
              ) : article.status === "PUBLISHED" ? (
                <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: "hsl(var(--primary))/50" }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] mb-3">Article Actions</h3>
                  <Button onClick={handleArchive} variant="danger" className="w-full">
                    <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                    Archive
                  </Button>
                </div>
              ) : article.status === "ARCHIVED" ? (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Article is archived</p>
              ) : (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">No actions available for current status</p>
              )}
            </div>
          </div>

          {/* Body / Content pane */}
          <div>
            {article.body && (
              <div className="prose lg:prose-xl max-w-none">
                <p dangerouslySetInnerHTML={{ __html: article.body }} />
              </div>
            )}
          </div>

          {/* Comments / Work logs pane */}
          <div>
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4">
              <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-3">
                {activeTab === "comments" ? "Comments & Discussions" : "Article"}
              </h2>
              {activeTab === "comments" && (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {workLogs.length === 0 ? (
                    <p className="text-xs text-[hsl(var(--muted-foreground))] text-center py-4">
                      No comments yet.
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
                    <Field label="Add Comment" htmlFor="knowledgeComment">
                      <Textarea
                        id="knowledgeComment"
                        value={commentForm.body}
                        onChange={(e) =>
                          setCommentForm({ ...commentForm, body: e.target.value })
                        }
                        rows={2}
                        placeholder="Add a comment or feedback…"
                      />
                    </Field>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      className="w-auto disabled:opacity-60"
                      disabled={!commentForm.body.trim() || !articleId}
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