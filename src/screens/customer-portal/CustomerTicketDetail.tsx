import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  useCreateCustomerPortalTicketCommentMutation,
  useGetCustomerPortalTicketQuery,
  useListCustomerPortalTicketCommentsQuery,
  useReopenCustomerPortalTicketMutation,
} from "@services/organizationadmin";
import { ArrowLeft, User, MessageCircle, RefreshCw } from "lucide-react";
import { Button, Field, Textarea } from "@components/common/ui";
import { toast } from "react-hot-toast";
import { CustomerPortalShell } from "./CustomerPortalShell";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { formatDate } from "@/screens/saas-admin/components/resource/helpers";
import { apiErrorMessage } from "@services/http";

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  "in-progress": "In Progress",
  assigned: "Assigned",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

export function CustomerTicketDetail() {
  const { incidentId } = useParams<{ incidentId: string }>();
  const navigate = useNavigate();
  const [commentBody, setCommentBody] = useState("");

  const {
    data: incidentData,
    isLoading: incidentLoading,
    isError: incidentError,
  } = useGetCustomerPortalTicketQuery(incidentId ?? "", { skip: !incidentId });
  const {
    data: commentsData,
    isLoading: commentsLoading,
    isError: commentsError,
  } = useListCustomerPortalTicketCommentsQuery(
    { incidentId: incidentId ?? "" },
    { skip: !incidentId },
  );
  const [addComment, { isLoading: commentSubmitting }] =
    useCreateCustomerPortalTicketCommentMutation();
  const [reopenTicket, { isLoading: isReopening }] =
    useReopenCustomerPortalTicketMutation();

  const incident = incidentData?.data;
  const comments = commentsData?.data ?? [];
  if (incidentLoading) {
    return (
      <CustomerPortalShell>
        <div className="p-6 text-slate-500">Loading ticket…</div>
      </CustomerPortalShell>
    );
  }
  if (incidentError || !incident || !incidentId) {
    return (
      <CustomerPortalShell>
        <div className="max-w-3xl space-y-4">
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            This ticket could not be found or you do not have access to it.
          </div>
          <Button onClick={() => navigate("/portal/tickets", { replace: true })}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to My Tickets
          </Button>
        </div>
      </CustomerPortalShell>
    );
  }

  const statusLabel = STATUS_LABELS[incident.statusKey] ?? incident.statusKey;
  const canReopen = ["resolved", "closed"].includes(
    incident.statusKey.toLowerCase(),
  );

  return (
    <CustomerPortalShell>
      <div className="max-w-3xl">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <button
              onClick={() => navigate("/portal/tickets", { replace: true })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]/80"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to My Tickets
            </button>
            <h1 className="mt-1 text-2xl font-bold text-[hsl(var(--foreground))] tracking-tight">
              Ticket {incident.number}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={incident.statusKey} />
            {canReopen ? (
              <Button
                variant="outline"
                disabled={isReopening}
                onClick={async () => {
                  try {
                    await reopenTicket(incident.id).unwrap();
                    toast.success("Ticket reopened");
                  } catch (cause) {
                    toast.error(apiErrorMessage(cause));
                  }
                }}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Reopen ticket
              </Button>
            ) : null}
          </div>
        </header>

        <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-6">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
              Ticket Number
            </span>
            <span className="text-lg font-mono font-bold text-[hsl(var(--foreground))]">
              {incident.number}
            </span>
            <Badge variant="default">{incident.priorityKey?.toUpperCase() ?? "—"}</Badge>
            <span className="ml-auto text-xs font-semibold text-[hsl(var(--muted-foreground))]">
              {incident.source ?? "PORTAL"}
            </span>
          </div>

          <h2 className="text-xl font-bold text-[hsl(var(--foreground))] mb-2">
            {incident.title}
          </h2>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mb-4">
            {incident.description || "No description provided."}
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                Status
              </dt>
              <dd className="mt-1">{statusLabel}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                Priority
              </dt>
              <dd className="mt-1">{incident.priorityKey?.toUpperCase() ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                Impact
              </dt>
              <dd className="mt-1">{incident.impact ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                Urgency
              </dt>
              <dd className="mt-1">{incident.urgency ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                Assignee
              </dt>
              <dd className="mt-1">
                {incident.assignee ? (
                  <>
                    {incident.assignee.firstName} {incident.assignee.lastName} ({incident.assignee.email})
                  </>
                ) : (
                  <span className="text-[hsl(var(--muted-foreground))]">Unassigned</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                Created
              </dt>
              <dd className="mt-1">{formatDate(incident.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 rounded-xl border border-[hsl(var(--border))] bg-card">
          <div className="border-b border-[hsl(var(--border))] px-4 py-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
              Customer Comments
            </h3>
          </div>
          <div className="p-4">
            {commentsLoading ? (
              <p className="mb-4 text-sm text-[hsl(var(--muted-foreground))]">
                Loading comments…
              </p>
            ) : null}
            {commentsError ? (
              <p role="alert" className="mb-4 text-sm text-red-700">
                Comments could not be loaded.
              </p>
            ) : null}
            {comments.map((comment) => (
              <article
                key={comment.id}
                className="mb-4 rounded-lg border border-[hsl(var(--border))] p-3"
              >
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[hsl(var(--muted-foreground))]">
                  <User className="h-4 w-4" />
                  <span>
                    {comment.author
                      ? `${comment.author.firstName} ${comment.author.lastName}`
                      : "Support"}
                  </span>
                  <time className="ml-auto">{formatDate(comment.createdAt)}</time>
                </div>
                <p className="whitespace-pre-wrap text-sm text-[hsl(var(--foreground))]">
                  {comment.body}
                </p>
              </article>
            ))}
            <div className="mb-3 flex items-center gap-2">
              <User className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
              <span className="text-xs font-medium text-[hsl(var(--foreground))]">
                Add a comment
              </span>
            </div>
            <Field label="Your message" htmlFor="customerComment">
              <Textarea
                id="customerComment"
                rows={3}
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                placeholder="Type your response here…"
              />
            </Field>
            <Button
              type="button"
              disabled={!commentBody.trim() || commentSubmitting}
              onClick={async () => {
                try {
                  await addComment({
                    incidentId,
                    body: commentBody.trim(),
                  }).unwrap();
                  setCommentBody("");
                  toast.success("Comment added");
                } catch (cause) {
                  toast.error(apiErrorMessage(cause));
                }
              }}
              className="w-auto"
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Send
            </Button>
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
