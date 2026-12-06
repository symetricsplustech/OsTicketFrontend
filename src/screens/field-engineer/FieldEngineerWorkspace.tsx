import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import {
  useListIncidentQuery,
  useListIncidentCommentsQuery,
  useCreateIncidentCommentMutation,
  useResolveIncidentMutation,
  useEscalateIncidentMutation,
} from "@services/organizationadmin";
import { Button, Field, Input, Textarea } from "@components/common/ui";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Badge } from "@components/common/Badge";
import { Clock, MapPin, User, FileText, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@utils/cn";

interface FieldJob {
  id: string;
  number: string;
  title: string;
  description: string | null;
  statusKey: string;
  priorityKey: string;
  impact: string | null;
  urgency: string | null;
  customerId: string | null;
  locationId: string | null;
  assigneeId: string | null;
  teamId: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: { displayName: string; email: string } | null;
  customer?: { name: string; code: string | null } | null;
  location?: { name: string; addressLine1: string | null; city: string | null } | null;
}

interface FieldWorkLog {
  id: string;
  body: string;
  isInternal: boolean;
  authorId: string | null;
  createdAt: string;
  author?: { firstName: string; lastName: string; email: string } | null;
}

export function FieldEngineerWorkspace() {
  const auth = useAppSelector(selectAuth);
  const navigate = useNavigate();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [commentForm, setCommentForm] = useState({ body: "" });

  const engineerId = auth.user?.id ?? "";

  const {
    data: incidentsData,
    isLoading: incidentsLoading,
  } = useListIncidentQuery({
    assigneeId: engineerId,
    limit: 100,
  } as unknown as { assigneeId?: string; limit?: number });

  const fieldJobs = (incidentsData?.data ?? []) as FieldJob[];

  const today = new Date().toISOString().split("T")[0];
  const todayJobs = fieldJobs.filter((j) => j.createdAt.startsWith(today));
  const upcomingJobs = fieldJobs.filter(
    (j) => j.statusKey === "ASSIGNED" && !j.createdAt.startsWith(today),
  );
  const activeJobs = fieldJobs.filter(
    (j) => j.statusKey === "IN_PROGRESS" || j.statusKey === "FIELD_IN_PROGRESS",
  );

  const activeJob = activeJobId
    ? fieldJobs.find((j) => j.id === activeJobId)
    : activeJobs[0] ?? null;

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListIncidentCommentsQuery(
    { incidentId: activeJob?.id ?? "" },
    { skip: !activeJob?.id },
  );

  const workLogs = (commentsData?.data ?? []) as FieldWorkLog[];

  const [triggerResolve] = useResolveIncidentMutation();
  const [triggerEscalate] = useEscalateIncidentMutation();
  const [triggerComment] = useCreateIncidentCommentMutation();

  const handleCheckIn = async (job: FieldJob) => {
    setActiveJobId(job.id);
    toast.success(`Checked in to ${job.number} at ${job.location?.name ?? "site"}`);
  };

  const handleCheckOut = async () => {
    if (!activeJob) return;
    try {
      await triggerResolve({
        id: activeJob.id,
        body: { resolutionCode: "FIELD_COMPLETED", resolutionNotes: "Field work completed" },
      }).unwrap();
      toast.success(`Checked out from ${activeJob.number}`);
      setActiveJobId(null);
    } catch (cause) {
      toast.error("Failed to check out");
    }
  };

  const handleEscalate = async () => {
    if (!activeJob) return;
    try {
      await triggerEscalate({
        id: activeJob.id,
        body: { priorityKey: activeJob.priorityKey, reason: "Field escalation" },
      }).unwrap();
      toast.success("Escalated");
    } catch (cause) {
      toast.error("Failed to escalate");
    }
  };

  const handleAddWorkLog = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentForm.body.trim() || !activeJob) return;
    try {
      await triggerComment({
        incidentId: activeJob.id,
        body: { body: commentForm.body.trim(), isInternal: true },
      }).unwrap();
      setCommentForm({ body: "" });
      toast.success("Work log added");
    } catch (cause) {
      toast.error("Failed to add work log");
    }
  };

  const statusColor = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case "assigned":
        return "bg-amber-50 text-amber-700 ring-amber-200";
      case "in-progress":
      case "field_in_progress":
        return "bg-blue-50 text-blue-700 ring-blue-200";
      case "resolved":
      case "closed":
        return "bg-emerald-50 text-emerald-700 ring-emerald-200";
      default:
        return "bg-slate-100 text-slate-600 ring-slate-200";
    }
  };

  if (incidentsLoading) {
    return (
      <div className="p-6 text-slate-500">Loading field jobs…</div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1400px] px-4 py-3 md:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[hsl(var(--foreground))]">Field Engineer Workspace</h1>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              {auth.user?.name ?? "Engineer"} — {auth.role ?? "field-engineer"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/login", { replace: true })}>
              Sign out
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className={cn("rounded-xl border p-4", statusColor("assigned"))}>
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Today's Visits</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{todayJobs.length}</p>
          </div>
          <div className={cn("rounded-xl border p-4", statusColor("in-progress"))}>
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Active Jobs</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{activeJobs.length}</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Upcoming</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{upcomingJobs.length}</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Work Logs Today</p>
            <p className="text-2xl font-bold text-[hsl(var(--foreground))]">{workLogs.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's visits */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-2">
              Today's Field Visits
            </h2>
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
              {todayJobs.length === 0 ? (
                <div className="p-6 text-center text-[hsl(var(--muted-foreground))]">
                  No scheduled visits for today.
                </div>
              ) : (
                <div className="divide-y divide-[hsl(var(--border))]">
                  {todayJobs.map((job) => (
                    <div key={job.id} className="p-4 hover:bg-[hsl(var(--accent))] cursor-pointer transition-colors" onClick={() => handleCheckIn(job)}>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-700">{job.number}</span>
                        <Badge variant={job.priorityKey?.toLowerCase() === "critical" ? "danger" : "default"}>{job.priorityKey}</Badge>
                      </div>
                      <div className="mb-1">
                        <p className="text-sm font-medium text-[hsl(var(--foreground))] truncate">{job.title}</p>
                        <p className="text-xs text-[hsl(var(--muted-foreground))]">
                          <MapPin className="h-3 w-3 mr-1 inline" />
                          {job.location?.name ?? "Site location"}
                        </p>
                        {job.customer?.name && (
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">
                            {job.customer.name}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); handleCheckIn(job); }}>
                          <Clock className="h-3 w-3 mr-1" />
                          Check In
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active job detail */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] uppercase tracking-wider mb-2">
              Active Job
            </h2>
            <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-4 h-full flex flex-col">
              {activeJob ? (
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-bold text-slate-700">{activeJob.number}</span>
                    <Badge variant="default">{activeJob.statusKey}</Badge>
                  </div>
                  <p className="text-sm font-medium text-[hsl(var(--foreground))] mb-2">{activeJob.title}</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mb-4">
                    {activeJob.location?.name ?? "No site assigned"}
                  </p>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2">
                      <User className="h-3 w-3 text-[hsl(var(--muted-foreground))]" />
                      <span className="text-xs text-[hsl(var(--muted-foreground))]">
                        {activeJob.assignee?.displayName ?? "You"}
                      </span>
                    </div>
                    {activeJob.customer && (
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] text-[10px] flex items-center justify-center">
                          {activeJob.customer.name.charAt(0)}
                        </div>
                        <span className="text-xs text-[hsl(var(--muted-foreground))]">{activeJob.customer.name}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-auto pt-4 border-t border-[hsl(var(--border))]">
                    {activeJob.statusKey === "ASSIGNED" ? (
                      <Button
                        onClick={() => handleCheckIn(activeJob)}
                        variant="primary"
                        className="w-full"
                      >
                        <Clock className="h-4 w-4 mr-2" />
                        Check In to Site
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button onClick={handleCheckOut} variant="danger" size="sm" className="flex-1">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Check Out
                        </Button>
                        <Button onClick={handleEscalate} variant="outline" size="sm">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Escalate
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">No active field job</p>
                  <Button variant="outline" size="sm" onClick={() => setActiveJobId(null)}>
                    Select a job
                  </Button>
                </div>
              )}
            </div>

            {/* Work logs */}
            {activeJob && (
              <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
                <div className="border-b border-[hsl(var(--border))] px-3 py-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Work Logs</h3>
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
                  <form onSubmit={handleAddWorkLog} className="mt-3 space-y-2">
                    <Field label="Work Log Entry" htmlFor="workLogEntry">
                      <Textarea
                        id="workLogEntry"
                        value={commentForm.body}
                        onChange={(e) => setCommentForm({ ...commentForm, body: e.target.value })}
                        rows={2}
                        placeholder="Record work performed, parts used, findings…"
                      />
                    </Field>
                    <Button type="submit" variant="primary" size="sm" className="w-auto disabled:opacity-60" disabled={!commentForm.body.trim() || !activeJob}>
                      <FileText className="h-3 w-3 mr-1" />
                      Add Log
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
