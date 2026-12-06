import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  Field,
  Input,
  Select,
  Textarea,
} from "@components/common/ui";
import { SaasAdminScreen } from "@/screens/saas-admin/components/SaasAdminScreen";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import { apiErrorMessage } from "@services/http";
import { useCan } from "@services/authorization/permissions";
import {
  useCancelPlatformAccessReviewMutation,
  useCompletePlatformAccessReviewMutation,
  useCreatePlatformAccessReviewItemMutation,
  useCreatePlatformAccessReviewMutation,
  useDecidePlatformAccessReviewItemMutation,
  useDeletePlatformAccessReviewItemMutation,
  useGetPlatformAccessReviewQuery,
  useListPlatformAccessReviewItemsQuery,
  useListPlatformAccessReviewsQuery,
  useStartPlatformAccessReviewMutation,
  useListStaffQuery,
} from "@services/saasadmin";
import type { ApiRecord } from "@services/saasadmin";

const ACCESS_REVIEWS_PATH = "/saas-admin/staff-management/access-reviews";

function staffLabel(staff: ApiRecord): string {
  const fullName = [staff.firstName, staff.lastName].filter(Boolean).join(" ");
  return String(staff.displayName || fullName || staff.email || staff.id);
}

function roleAssignmentOptions(staffRows: ApiRecord[]) {
  return staffRows.flatMap((staff) => {
    const assignments = Array.isArray(staff.roleAssignments)
      ? (staff.roleAssignments as ApiRecord[])
      : [];
    return assignments
      .filter((assignment) => assignment.isActive === true)
      .map((assignment) => {
        const role =
          typeof assignment.role === "object" && assignment.role !== null
            ? (assignment.role as ApiRecord)
            : {};
        return {
          id: String(assignment.id ?? ""),
          label: `${staffLabel(staff)} — ${String(role.name ?? role.key ?? "Role")}`,
        };
      })
      .filter((item) => item.id);
  });
}

export function PlatformAccessReviewsScreen() {
  const canRead = useCan("admin.access-reviews.read");
  const canManage = useCan("admin.access-reviews.manage");
  const auth = useAppSelector(selectAuth);
  const reviewsQuery = useListPlatformAccessReviewsQuery(
    { page: 1, limit: 100 },
    { skip: !canRead },
  );
  const staffQuery = useListStaffQuery(
    { page: 1, limit: 100 },
    { skip: !canManage },
  );
  const [createReview, createState] = useCreatePlatformAccessReviewMutation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [reviewerId, setReviewerId] = useState("");
  const [dueAt, setDueAt] = useState("");

  const staffRows = staffQuery.data?.data ?? [];
  const availableReviewers = staffRows.filter(
    (staff) =>
      staff.status === "ACTIVE" && String(staff.id) !== auth.user?._id,
  );
  const reviews = reviewsQuery.data?.data ?? [];

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await createReview({
        name: name.trim(),
        description: description.trim() || undefined,
        scope: "ALL_STAFF",
        reviewerId,
        dueAt: dueAt ? `${dueAt}T00:00:00.000Z` : undefined,
      }).unwrap();
      setName("");
      setDescription("");
      setReviewerId("");
      setDueAt("");
      toast.success("Platform access review created.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  if (!canRead) {
    return (
      <SaasAdminScreen title="Platform Access Reviews">
        <ErrorState message="You do not have permission to view platform access reviews." />
      </SaasAdminScreen>
    );
  }

  if (reviewsQuery.isError) {
    return (
      <SaasAdminScreen title="Platform Access Reviews">
        <ErrorState message={apiErrorMessage(reviewsQuery.error)} />
      </SaasAdminScreen>
    );
  }

  return (
    <SaasAdminScreen
      title="Platform Access Reviews"
      description="Certify staff accounts and role assignments with reviewer separation and an auditable decision history."
      breadcrumbs={[
        { label: "SaaS Admin" },
        { label: "Staff & Access" },
        { label: "Access Reviews" },
      ]}
    >
      <div className="space-y-6">
        {canManage ? (
          <Card>
            <CardHeader
              title="Create campaign"
              description="Assign an active platform staff reviewer. Campaign creators cannot review their own account."
            />
            <CardBody>
              {staffQuery.isError ? (
                <p role="alert" className="mb-4 text-sm text-red-700">
                  Could not load reviewers: {apiErrorMessage(staffQuery.error)}
                </p>
              ) : null}
              <form className="grid gap-4 md:grid-cols-2" onSubmit={submitReview}>
                <Field label="Campaign name" htmlFor="platform-review-name" required>
                  <Input
                    id="platform-review-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    maxLength={200}
                  />
                </Field>
                <Field label="Reviewer" htmlFor="platform-review-reviewer" required>
                  <Select
                    id="platform-review-reviewer"
                    value={reviewerId}
                    onChange={(event) => setReviewerId(event.target.value)}
                    required
                    disabled={staffQuery.isLoading || staffQuery.isError}
                  >
                    <option value="">Select an active staff reviewer</option>
                    {availableReviewers.map((staff) => (
                      <option key={String(staff.id)} value={String(staff.id)}>
                        {staffLabel(staff)} — {String(staff.email)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Due date" htmlFor="platform-review-due-date">
                  <Input
                    id="platform-review-due-date"
                    type="date"
                    value={dueAt}
                    onChange={(event) => setDueAt(event.target.value)}
                  />
                </Field>
                <Field label="Description" htmlFor="platform-review-description">
                  <Textarea
                    id="platform-review-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={2}
                    maxLength={5000}
                  />
                </Field>
                <div className="md:col-span-2">
                  <Button
                    type="submit"
                    loading={createState.isLoading}
                    disabled={!availableReviewers.length || staffQuery.isError}
                  >
                    Create review campaign
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Campaigns"
            description={`${reviews.length} campaign${reviews.length === 1 ? "" : "s"}`}
          />
          <CardBody className="overflow-x-auto">
            {reviewsQuery.isLoading ? (
              <p className="py-6 text-sm text-slate-500">Loading campaigns…</p>
            ) : reviews.length === 0 ? (
              <div className="flex items-center gap-3 py-8 text-sm text-slate-500">
                <ClipboardCheck className="h-5 w-5" />
                No platform access review campaigns yet.
              </div>
            ) : (
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="px-3 py-2">Campaign</th>
                    <th className="px-3 py-2">Reviewer</th>
                    <th className="px-3 py-2">Due</th>
                    <th className="px-3 py-2">Items</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((review) => (
                    <tr key={review.id}>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-900">{review.name}</p>
                        {review.description ? (
                          <p className="mt-1 max-w-md truncate text-xs text-slate-500">
                            {review.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {String(review.reviewer?.email ?? "—")}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {review.dueAt
                          ? new Date(review.dueAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {review._count?.items ?? 0}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={review.status.toLowerCase()} />
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          className="inline-flex min-h-11 items-center font-medium text-brand-700 hover:underline"
                          to={`${ACCESS_REVIEWS_PATH}/${review.id}`}
                        >
                          View campaign
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </SaasAdminScreen>
  );
}

export function PlatformAccessReviewDetailScreen() {
  const { reviewId = "" } = useParams();
  const canRead = useCan("admin.access-reviews.read");
  const canManage = useCan("admin.access-reviews.manage");
  const canDecide = useCan("admin.access-reviews.decide");
  const auth = useAppSelector(selectAuth);
  const reviewQuery = useGetPlatformAccessReviewQuery(reviewId, {
    skip: !canRead || !reviewId,
  });
  const itemsQuery = useListPlatformAccessReviewItemsQuery(
    { reviewId, page: 1, limit: 200 },
    { skip: !canRead || !reviewId },
  );
  const staffQuery = useListStaffQuery(
    { page: 1, limit: 100 },
    { skip: !canRead || !reviewId },
  );
  const [startReview, startState] = useStartPlatformAccessReviewMutation();
  const [completeReview, completeState] = useCompletePlatformAccessReviewMutation();
  const [cancelReview, cancelState] = useCancelPlatformAccessReviewMutation();
  const [createItem, createItemState] = useCreatePlatformAccessReviewItemMutation();
  const [decideItem] = useDecidePlatformAccessReviewItemMutation();
  const [deleteItem] = useDeletePlatformAccessReviewItemMutation();
  const [subjectType, setSubjectType] = useState<"USER" | "ROLE_ASSIGNMENT">("USER");
  const [subjectId, setSubjectId] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyItem, setBusyItem] = useState<string | null>(null);

  const review = reviewQuery.data?.data;
  const items = itemsQuery.data?.data ?? [];
  const staffRows = staffQuery.data?.data ?? [];
  const users = staffRows.map((staff) => ({
    id: String(staff.id ?? ""),
    label: `${staffLabel(staff)} — ${String(staff.email ?? "")}`,
  }));
  const assignments = roleAssignmentOptions(staffRows);
  const subjectOptions = subjectType === "USER" ? users : assignments;
  const staffNameById = new Map(
    staffRows.map((staff) => [String(staff.id), staffLabel(staff)]),
  );
  const assignmentLabelById = new Map(
    assignments.map((assignment) => [assignment.id, assignment.label]),
  );
  const pendingCount = items.filter((item) => item.decision === "PENDING").length;
  const isTransitioning =
    startState.isLoading || completeState.isLoading || cancelState.isLoading;
  const isAssignedReviewer = review?.reviewerId === auth.user?._id;

  const transition = async (action: "start" | "complete" | "cancel") => {
    const message = {
      start: "Start this access review campaign?",
      complete: "Complete this access review campaign?",
      cancel: "Cancel this access review campaign?",
    }[action];
    if (!window.confirm(message)) return;
    try {
      if (action === "start") await startReview({ reviewId }).unwrap();
      if (action === "complete") await completeReview({ reviewId }).unwrap();
      if (action === "cancel") await cancelReview({ reviewId }).unwrap();
      toast.success(`Campaign ${action === "start" ? "started" : action === "complete" ? "completed" : "cancelled"}.`);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const addItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await createItem({
        reviewId,
        body: { subjectType, subjectId },
      }).unwrap();
      setSubjectId("");
      toast.success("Review item added.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const decide = async (
    itemId: string,
    decision: "APPROVED" | "REVOKED",
  ) => {
    setBusyItem(itemId);
    try {
      await decideItem({
        reviewId,
        itemId,
        body: { decision, notes: notes[itemId]?.trim() || undefined },
      }).unwrap();
      toast.success(`Access ${decision === "APPROVED" ? "approved" : "revoked"}.`);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusyItem(null);
    }
  };

  const removeItem = async (itemId: string) => {
    if (!window.confirm("Remove this item from the draft campaign?")) return;
    setBusyItem(itemId);
    try {
      await deleteItem({ reviewId, itemId }).unwrap();
      toast.success("Review item removed.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusyItem(null);
    }
  };

  if (!canRead) {
    return (
      <SaasAdminScreen title="Access Review">
        <ErrorState message="You do not have permission to view platform access reviews." />
      </SaasAdminScreen>
    );
  }
  if (reviewQuery.isError || itemsQuery.isError) {
    return (
      <SaasAdminScreen title="Access Review">
        <ErrorState
          message={apiErrorMessage(reviewQuery.error ?? itemsQuery.error)}
        />
      </SaasAdminScreen>
    );
  }
  if (reviewQuery.isLoading || itemsQuery.isLoading || !review) {
    return (
      <SaasAdminScreen title="Access Review">
        <p className="py-10 text-sm text-slate-500">Loading access review…</p>
      </SaasAdminScreen>
    );
  }

  return (
    <SaasAdminScreen
      title={review.name}
      description={review.description || "Platform staff access certification"}
      breadcrumbs={[
        { label: "SaaS Admin" },
        { label: "Staff & Access" },
        { label: "Access Reviews", href: ACCESS_REVIEWS_PATH },
        { label: review.name },
      ]}
      actions={
        <Link
          to={ACCESS_REVIEWS_PATH}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          All campaigns
        </Link>
      }
    >
      <div className="space-y-6">
        <Card>
          <CardBody>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Status</dt>
                <dd className="mt-1"><StatusBadge status={review.status.toLowerCase()} /></dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Assigned reviewer</dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {String(review.reviewer?.email ?? "—")}
                  {isAssignedReviewer ? " (you)" : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Due</dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {review.dueAt ? new Date(review.dueAt).toLocaleDateString() : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Pending items</dt>
                <dd className="mt-1 text-sm text-slate-800">{pendingCount}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>

        {canManage ? (
          <div className="flex flex-wrap gap-2">
            {review.status === "DRAFT" ? (
              <Button
                type="button"
                disabled={isTransitioning}
                onClick={() => void transition("start")}
              >
                Start campaign
              </Button>
            ) : null}
            {review.status === "ACTIVE" ? (
              <Button
                type="button"
                disabled={isTransitioning || pendingCount > 0}
                onClick={() => void transition("complete")}
              >
                Complete campaign
              </Button>
            ) : null}
            {review.status === "DRAFT" || review.status === "ACTIVE" ? (
              <Button
                type="button"
                variant="danger"
                disabled={isTransitioning}
                onClick={() => void transition("cancel")}
              >
                Cancel campaign
              </Button>
            ) : null}
          </div>
        ) : null}

        {canManage && review.status === "DRAFT" ? (
          <Card>
            <CardHeader
              title="Add staff access to review"
              description="Choose a staff account or one active role assignment. The assigned reviewer cannot review their own access."
            />
            <CardBody>
              {staffQuery.isError ? (
                <p role="alert" className="mb-3 text-sm text-red-700">
                  Could not load staff and assignments: {apiErrorMessage(staffQuery.error)}
                </p>
              ) : null}
              <form className="grid gap-4 md:grid-cols-3" onSubmit={addItem}>
                <Field label="Review subject" htmlFor="platform-review-subject-type">
                  <Select
                    id="platform-review-subject-type"
                    value={subjectType}
                    onChange={(event) => {
                      setSubjectType(event.target.value as "USER" | "ROLE_ASSIGNMENT");
                      setSubjectId("");
                    }}
                  >
                    <option value="USER">Staff account</option>
                    <option value="ROLE_ASSIGNMENT">Role assignment</option>
                  </Select>
                </Field>
                <Field
                  label={subjectType === "USER" ? "Staff member" : "Role assignment"}
                  htmlFor="platform-review-subject"
                >
                  <Select
                    id="platform-review-subject"
                    value={subjectId}
                    onChange={(event) => setSubjectId(event.target.value)}
                    required
                    disabled={staffQuery.isLoading || staffQuery.isError}
                  >
                    <option value="">Select a subject</option>
                    {subjectOptions.map((option) => (
                      <option key={option.id} value={option.id}>{option.label}</option>
                    ))}
                  </Select>
                </Field>
                <div className="flex items-end">
                  <Button
                    type="submit"
                    disabled={
                      !subjectId ||
                      createItemState.isLoading ||
                      staffQuery.isError
                    }
                    loading={createItemState.isLoading}
                  >
                    Add review item
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Review items"
            description={`${items.length} staff access item${items.length === 1 ? "" : "s"}`}
          />
          <CardBody className="overflow-x-auto">
            {items.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">
                No staff or role assignments have been added to this campaign.
              </p>
            ) : (
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="px-3 py-2">Access subject</th>
                    <th className="px-3 py-2">Decision</th>
                    <th className="px-3 py-2">Notes</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const subjectLabel =
                      item.subjectType === "USER"
                        ? staffNameById.get(item.subjectId) ?? item.subjectId
                        : assignmentLabelById.get(item.subjectId) ?? item.subjectId;
                    return (
                      <tr key={item.id}>
                        <td className="px-3 py-3">
                          <p className="font-medium text-slate-800">{subjectLabel}</p>
                          <p className="text-xs text-slate-500">
                            {item.subjectType === "USER" ? "Staff account" : "Role assignment"}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={item.decision.toLowerCase()} />
                        </td>
                        <td className="max-w-sm whitespace-pre-wrap px-3 py-3 text-slate-600">
                          {item.notes || "—"}
                        </td>
                        <td className="px-3 py-3">
                          {canManage && review.status === "DRAFT" ? (
                            <Button
                              type="button"
                              variant="danger"
                              disabled={busyItem === item.id}
                              onClick={() => void removeItem(item.id)}
                            >
                              Remove
                            </Button>
                          ) : canDecide &&
                            isAssignedReviewer &&
                            review.status === "ACTIVE" &&
                            item.decision === "PENDING" ? (
                            <div className="flex min-w-64 flex-wrap gap-2">
                              <Textarea
                                aria-label={`Decision notes for ${subjectLabel}`}
                                rows={1}
                                value={notes[item.id] ?? ""}
                                onChange={(event) =>
                                  setNotes((current) => ({
                                    ...current,
                                    [item.id]: event.target.value,
                                  }))
                                }
                                placeholder="Decision notes"
                                className="min-w-40 flex-1"
                              />
                              <Button
                                type="button"
                                disabled={busyItem === item.id}
                                onClick={() => void decide(item.id, "APPROVED")}
                              >
                                Approve
                              </Button>
                              <Button
                                type="button"
                                variant="danger"
                                disabled={busyItem === item.id}
                                onClick={() => void decide(item.id, "REVOKED")}
                              >
                                Revoke
                              </Button>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </SaasAdminScreen>
  );
}
