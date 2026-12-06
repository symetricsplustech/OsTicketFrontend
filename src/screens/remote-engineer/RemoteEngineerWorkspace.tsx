import { useState } from "react";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import {
  useListIncidentQuery,
  useListIncidentCommentsQuery,
  useCreateIncidentCommentMutation,
  useResolveIncidentMutation,
  useEscalateIncidentMutation,
} from "@services/organizationadmin";
import { Button, Field, Textarea } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { LifeBuoy, Clock, MessageCircle, AlertTriangle, FileText } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface RemoteTicket {
  id: string;
  number: string;
  title: string;
  description: string | null;
  statusKey: string;
  priorityKey: string;
  impact: string | null;
  urgency: string | null;
  customerId: string | null;
  assigneeId: string | null;
  teamId: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: { displayName: string; email: string } | null;
  customer?: { name: string } | null;
  category?: { name: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  "in-progress": "In Progress",
  assigned: "Assigned",
  pending: "Pending Customer",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

export function RemoteEngineerWorkspace() {
  const auth = useAppSelector(selectAuth);
  const engineerId = auth.user?.id ?? "";
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [commentForm, setCommentForm] = useState({ body: "" });

  const {
    data: incidentsData,
    isLoading: incidentsLoading,
  } = useListIncidentQuery({
    assigneeId: engineerId,
    limit: 100,
  } as unknown as { assigneeId?: string; limit?: number });

  const tickets = (incidentsData?.data ?? []) as RemoteTicket[];

  const activeTickets = tickets.filter(
    (t) => t.statusKey === "ASSIGNED" || t.statusKey === "IN_PROGRESS",
  );
  const pendingCustomer = tickets.filter((t) => t.statusKey === "PENDING");
  const resolvedPending = tickets.filter(
    (t) => t.statusKey === "RESOLUTION_PENDING_VERIFICATION",
  );

  const activeTicket = activeTicketId
    ? tickets.find((t) => t.id === activeTicketId)
    : activeTickets[0] ?? null;

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListIncidentCommentsQuery(
    { incidentId: activeTicket?.id ?? "" },
    { skip: !activeTicket?.id },
  );

  const workLogs = (commentsData?.data ?? []) as Array<{
    id: string;
    body: string;
    isInternal: boolean;
    authorId: string | null;
    createdAt: string;
    author?: { firstName: string; lastName: string; email: string } | null;
  }>;

  const [triggerResolve] = useResolveIncidentMutation();
  const [triggerEscalate] = useEscalateIncidentMutation();
  const [triggerComment] = useCreateIncidentCommentMutation();

  const handleResolve = async () => {
    if (!activeTicket) return;
    try {
      await triggerResolve({
        id: activeTicket.id,
        body: { resolutionCode: "RESOLVED_REMOTELY", resolutionNotes: "Issue resolved via remote troubleshooting" },
      }).unwrap();
      toast.success("Resolution submitted for review");
      setActiveTicketId(null);
    } catch (cause) {
      toast.error("Failed to submit resolution");
    }
  };

  const handleEscalate = async () => {
    if (!activeTicket) return;
    try {
      await triggerEscalate({
        id: activeTicket.id,
        body: { priorityKey: activeTicket.priorityKey, reason: "Remote escalation" },
      }).unwrap();
      toast.success("Ticket escalated");
    } catch (cause) {
      toast.error("Failed to escalate");
    }
  };

  const handleAddComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentForm.body.trim() || !activeTicket) return;
    try {
      await triggerComment({
        incidentId: activeTicket.id,
        body: { body: commentForm.body.trim(), isInternal: true },
      }).unwrap();
      setCommentForm({ body: "" });
      toast.success("Comment added");
    } catch (cause) {
      toast.error("Failed to add comment");
    }
  };

  const statusColor = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case "assigned":
        return "bg-amber-50 text-amber-700 ring-amber-200";
      case "in-progress":
        return "bg-blue-50 text-blue-700 ring-blue-200";
      case "pending":
        return "bg-amber-50 text-amber-700 ring-amber-200";
      case "resolved":
      case "closed":
        return "bg-emerald-50 text-emerald-700 ring-emerald-200";
      default:
        return "bg-slate-100 text-slate-600 ring-slate-200";
    }
  };

  if (incidentsLoading) {
    return <div className="p-6 text-slate-500">Loading assigned work…</div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1400px] px-4 py-3 md:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[hsl(var(--foreground))]">Remote Engineer Workspace</h1>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              {auth.user?.name ?? "Engineer"} — Remote Troubleshooting
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/login"}>
              Sign out
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Active Tickets</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{activeTickets.length}</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Pending Customer</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{pendingCustomer.length}</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Awaiting Verification</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{resolvedPending.length}</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Work Logs</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{workLogs.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Assigned tickets list */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-2">
              My Assigned Work
            </h2>
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
              {activeTickets.length === 0 && pendingCustomer.length === 0 ? (
                <div className="p-6 text-center text-[hsl(var(--muted-foreground))]">
                  No assigned tickets. You are all caught up.
                </div>
              ) : (
                <div className="divide-y divide-[hsl(var(--border))]">
                  {[...activeTickets, ...pendingCustomer].map((ticket) => (
                    <div
                      key={ticket.id}
                      className={cn(
                        "p-4 hover:bg-[hsl(var(--accent))] cursor-pointer transition-colors",
                        activeTicket?.id === ticket.id
                          ? "bg-[hsl(var(--primary))/0.05] border-[hsl(var(--primary))]/30"
                          : "",
                      )}
                      onClick={() => setActiveTicketId(ticket.id)}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-700">{ticket.number}</span>
                        <Badge variant={ticket.priorityKey?.toLowerCase() === "critical" ? "danger" : "default"}>
                          {ticket.priorityKey?.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="mb-1">
                        <p className="text-sm font-medium text-[hsl(var(--foreground))] truncate">{ticket.title}</p>
                        <p className="text-xs text-[hsl(var(--muted-foreground))]">
                          {STATUS_LABELS[ticket.statusKey] ?? ticket.statusKey}
                          {ticket.customer?.name ? ` · ${ticket.customer.name}` : ""}
                        </p>
                        {ticket.category && (
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">
                            {ticket.category.name}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <span className="text-xs text-[hsl(var(--muted-foreground))]">
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active ticket detail */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-2">
              Ticket Detail
            </h2>
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4 h-full flex flex-col">
              {activeTicket ? (
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-bold text-slate-700">{activeTicket.number}</span>
                    <StatusBadge status={activeTicket.statusKey} />
                  </div>
                  <p className="text-sm font-medium text-[hsl(var(--foreground))] mb-2">{activeTicket.title}</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mb-3">
                    {activeTicket.description || "No description"}
                  </p>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Priority</span>
                      <Badge variant="default">{activeTicket.priorityKey?.toUpperCase()}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Impact</span>
                      <span className="text-xs text-[hsl(var(--foreground))]">{activeTicket.impact ?? "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Urgency</span>
                      <span className="text-xs text-[hsl(var(--foreground))]">{activeTicket.urgency ?? "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-3 w-3 text-[hsl(var(--muted-foreground))]" />
                      <span className="text-xs text-[hsl(var(--foreground))]">
                        {activeTicket.assignee?.displayName ?? "You"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-auto pt-4 border-t border-[hsl(var(--border))]">
                    {activeTicket.statusKey === "ASSIGNED" || activeTicket.statusKey === "IN_PROGRESS" ? (
                      <Button
                        onClick={handleResolve}
                        variant="primary"
                        className="w-full"
                        disabled={
                          (activeTicket.statusKey as string) !== "IN_PROGRESS" &&
                          (activeTicket.statusKey as string) !== "PENDING"
                        }
                      >
                        <Clock className="h-4 w-4 mr-2" />
                        Submit Resolution
                      </Button>
                    ) : activeTicket.statusKey === "RESOLUTION_PENDING_VERIFICATION" ? (
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">Waiting for verification</p>
                    ) : (
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">No actions available</p>
                    )}
                    <Button
                      onClick={handleEscalate}
                      variant="outline"
                      size="sm"
                      className="w-full mt-2"
                    >
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Escalate
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">Select a ticket to view details</p>
                </div>
              )}
            </div>

            {/* Comments / Work logs */}
            {activeTicket && (
              <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
                <div className="border-b border-[hsl(var(--border))] px-3 py-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Work Logs & Comments</h3>
                </div>
                <div className="p-3">
                  {workLogs.length === 0 ? (
                    <p className="text-xs text-[hsl(var(--muted-foreground))] text-center py-4">No work logs yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {workLogs.map((log) => (
                        <div key={log.id} className="p-2 rounded bg-[hsl(var(--muted))/0.3] text-sm">
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-[10px] font-bold text-[hsl(var(--muted-foreground))]">
                              {log.author?.firstName ?? "Engineer"}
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
                  <form onSubmit={handleAddComment} className="mt-3 space-y-2">
                    <Field label="Work Log Entry" htmlFor="remoteWorkLog">
                      <Textarea
                        id="remoteWorkLog"
                        value={commentForm.body}
                        onChange={(e) => setCommentForm({ ...commentForm, body: e.target.value })}
                        rows={2}
                        placeholder="Record diagnostics, steps taken, findings…"
                      />
                    </Field>
                    <Button type="submit" variant="primary" size="sm" className="w-auto disabled:opacity-60" disabled={!commentForm.body.trim() || !activeTicket}>
                      <FileText className="h-3 w-3 mr-1" />
                      Add Entry
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
