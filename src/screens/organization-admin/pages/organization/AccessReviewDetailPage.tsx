import { useMemo, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Select,
  Textarea,
} from "@components/common/ui";
import { ScreenFrame } from "@components/common/ScreenFrame";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { selectPermissions } from "@services/auth/authSlice";
import { apiErrorMessage } from "@services/http";
import { matchesPermissions } from "@services/authorization/permissions";
import {
  useCancelAccessReviewMutation,
  useCompleteAccessReviewMutation,
  useCreateAccessReviewItemMutation,
  useDecideAccessReviewItemMutation,
  useDeleteAccessReviewItemMutation,
  useGetAccessReviewQuery,
  useListAccessReviewItemsQuery,
  useStartAccessReviewMutation,
  useListUsersQuery,
  useListRolesQuery,
} from "@services/organizationadmin";
import { useAppSelector } from "@store/hooks";
import { toast } from "react-hot-toast";

const REVIEW_LIST_PATH =
  "/organization/roles-access-control/access-governance/access-review-campaigns";

export function AccessReviewDetailPage() {
  const { reviewId = "" } = useParams();
  const permissions = useAppSelector(selectPermissions);
  const hasPermission = (permission: string) =>
    matchesPermissions(permissions, permission);
  const canRead = hasPermission("access_reviews.read");
  const canManage = hasPermission("access_reviews.manage");
  const canReadUsers = hasPermission("users.read");
  const canReadRoles = hasPermission("roles.read");

  const {
    data: reviewResponse,
    isLoading: isReviewLoading,
    isError: isReviewError,
    error: reviewError,
  } = useGetAccessReviewQuery(reviewId, { skip: !reviewId || !canRead });
  const {
    data: itemsResponse,
    isLoading: areItemsLoading,
    isError: areItemsError,
    error: itemsError,
  } = useListAccessReviewItemsQuery(
    { reviewId, limit: 200 },
    { skip: !reviewId || !canRead },
  );
  const {
    data: usersResponse,
    error: usersError,
    isError: isUsersError,
  } = useListUsersQuery({ limit: 50 }, { skip: !canReadUsers });
  const {
    data: rolesResponse,
    error: rolesError,
    isError: isRolesError,
  } = useListRolesQuery({ limit: 50 }, { skip: !canReadRoles });

  const [startReview, startState] = useStartAccessReviewMutation();
  const [completeReview, completeState] = useCompleteAccessReviewMutation();
  const [cancelReview, cancelState] = useCancelAccessReviewMutation();
  const [createItem, createItemState] = useCreateAccessReviewItemMutation();
  const [decideItem] = useDecideAccessReviewItemMutation();
  const [deleteItem] = useDeleteAccessReviewItemMutation();
  const [subjectType, setSubjectType] = useState("USER");
  const [subjectId, setSubjectId] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const review = reviewResponse?.data;
  const items = itemsResponse?.data ?? [];
  const users = usersResponse?.data ?? [];
  const roles = rolesResponse?.data ?? [];
  const isTransitioning =
    startState.isLoading || completeState.isLoading || cancelState.isLoading;
  const subjectOptions =
    subjectType === "USER"
      ? users.map((user) => ({
          id: user.id,
          label: user.displayName || user.email,
        }))
      : roles.map((role) => ({ id: role.id, label: role.name }));
  const subjectNameById = useMemo(() => {
    const labels = new Map<string, string>();
    for (const user of users) {
      labels.set(user.id, user.displayName || user.email);
    }
    for (const role of roles) labels.set(role.id, role.name);
    return labels;
  }, [roles, users]);

  const runTransition = async (
    action: "start" | "complete" | "cancel",
  ) => {
    try {
      if (action === "start") await startReview({ id: reviewId }).unwrap();
      if (action === "complete") await completeReview({ id: reviewId }).unwrap();
      if (action === "cancel") await cancelReview({ id: reviewId }).unwrap();
      const completedAction = {
        start: "started",
        complete: "completed",
        cancel: "cancelled",
      }[action];
      toast.success(`Access review ${completedAction}.`);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const handleAddItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subjectId.trim()) return;
    try {
      await createItem({
        reviewId,
        body: { subjectType, subjectId: subjectId.trim() },
      }).unwrap();
      setSubjectId("");
      toast.success("Review item added.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const handleDecision = async (
    itemId: string,
    decision: "APPROVED" | "REVOKED",
  ) => {
    setBusyItemId(itemId);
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
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!window.confirm("Remove this subject from the access review?")) return;
    setBusyItemId(itemId);
    try {
      await deleteItem({ reviewId, itemId }).unwrap();
      toast.success("Review item removed.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusyItemId(null);
    }
  };

  if (!canRead) {
    return (
      <ScreenFrame title="Access Review" backTo={REVIEW_LIST_PATH}>
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          You do not have permission to view access reviews.
        </p>
      </ScreenFrame>
    );
  }

  if (isReviewLoading) {
    return (
      <ScreenFrame title="Access Review" backTo={REVIEW_LIST_PATH}>
        <p className="py-10 text-sm text-slate-500">Loading access review…</p>
      </ScreenFrame>
    );
  }

  if (isReviewError || !review) {
    return (
      <ScreenFrame title="Access Review" backTo={REVIEW_LIST_PATH}>
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {isReviewError ? apiErrorMessage(reviewError) : "Access review not found."}
        </p>
      </ScreenFrame>
    );
  }

  const pendingCount = items.filter(
    (item) => !item.decision || item.decision === "PENDING",
  ).length;

  return (
    <ScreenFrame
      title={review.name}
      description={review.description || "Access review campaign"}
      backTo={REVIEW_LIST_PATH}
      backLabel="Access reviews"
      actions={
        canManage ? (
          <div className="flex flex-wrap gap-2">
            {review.status === "DRAFT" ? (
              <Button
                type="button"
                disabled={isTransitioning}
                onClick={() => void runTransition("start")}
              >
                Start review
              </Button>
            ) : null}
            {review.status === "ACTIVE" ? (
              <Button
                type="button"
                disabled={
                  isTransitioning ||
                  areItemsLoading ||
                  areItemsError ||
                  pendingCount > 0
                }
                onClick={() => void runTransition("complete")}
              >
                Complete review
              </Button>
            ) : null}
            {review.status === "DRAFT" || review.status === "ACTIVE" ? (
              <Button
                type="button"
                variant="danger"
                disabled={isTransitioning}
                onClick={() => void runTransition("cancel")}
              >
                Cancel review
              </Button>
            ) : null}
          </div>
        ) : null
      }
    >
      <div className="space-y-6">
        <Card>
          <CardBody>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Status</dt>
                <dd className="mt-1"><StatusBadge status={review.status} /></dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Scope</dt>
                <dd className="mt-1 text-sm text-slate-800">{review.scope || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Due date</dt>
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

        {canManage && review.status === "DRAFT" ? (
          <Card>
            <CardHeader
              title="Add review subject"
              description="Add an organization user or role to certify. You can only change items while the campaign is a draft."
            />
            <CardBody>
              <form className="grid gap-4 md:grid-cols-3" onSubmit={handleAddItem}>
                <Field label="Subject type" htmlFor="review-subject-type">
                  <Select
                    id="review-subject-type"
                    value={subjectType}
                    onChange={(event) => {
                      setSubjectType(event.target.value);
                      setSubjectId("");
                    }}
                  >
                    <option value="USER">User</option>
                    <option value="ROLE">Role</option>
                  </Select>
                </Field>
                <Field
                  label={subjectOptions.length ? "Subject" : `${subjectType === "USER" ? "User" : "Role"} ID`}
                  htmlFor="review-subject-id"
                  className="md:col-span-1"
                >
                  {subjectOptions.length ? (
                    <Select
                      id="review-subject-id"
                      value={subjectId}
                      required
                      onChange={(event) => setSubjectId(event.target.value)}
                    >
                      <option value="">Select a {subjectType === "USER" ? "user" : "role"}</option>
                      {subjectOptions.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      id="review-subject-id"
                      value={subjectId}
                      required
                      onChange={(event) => setSubjectId(event.target.value)}
                      placeholder="Enter the subject ID"
                    />
                  )}
                </Field>
                {(subjectType === "USER" && isUsersError) ||
                (subjectType === "ROLE" && isRolesError) ? (
                  <p role="alert" className="text-sm text-red-700 md:col-span-2">
                    {apiErrorMessage(subjectType === "USER" ? usersError : rolesError)}
                    {" "}Enter the subject ID manually or try again later.
                  </p>
                ) : null}
                <div className="flex items-end">
                  <Button type="submit" disabled={createItemState.isLoading}>
                    {createItemState.isLoading ? "Adding…" : "Add subject"}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Review items"
            description={`${items.length} subject${items.length === 1 ? "" : "s"} in this campaign`}
          />
          <CardBody className="overflow-x-auto">
            {areItemsLoading ? (
              <p className="py-6 text-sm text-slate-500">Loading review items…</p>
            ) : areItemsError ? (
              <p role="alert" className="py-4 text-sm text-red-700">{apiErrorMessage(itemsError)}</p>
            ) : items.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">No subjects have been added to this review.</p>
            ) : (
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="px-3 py-2">Subject</th>
                    <th className="px-3 py-2">Decision</th>
                    <th className="px-3 py-2">Notes</th>
                    {canManage ? <th className="px-3 py-2">Actions</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const itemPending = !item.decision || item.decision === "PENDING";
                    const name = subjectNameById.get(item.subjectId) ?? item.subjectId;
                    return (
                      <tr key={item.id}>
                        <td className="px-3 py-3">
                          <span className="font-medium text-slate-800">{name}</span>
                          <span className="ml-2 text-xs text-slate-500">{item.subjectType}</span>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={item.decision || "PENDING"} />
                        </td>
                        <td className="max-w-xs whitespace-pre-wrap px-3 py-3 text-slate-600">
                          {item.notes || "—"}
                        </td>
                        {canManage ? (
                          <td className="px-3 py-3">
                            {review.status === "DRAFT" ? (
                              <Button
                                type="button"
                                variant="danger"
                                disabled={busyItemId === item.id}
                                onClick={() => void handleRemoveItem(item.id)}
                              >
                                Remove
                              </Button>
                            ) : review.status === "ACTIVE" && itemPending ? (
                              <div className="flex min-w-64 flex-wrap items-center gap-2">
                                <Textarea
                                  aria-label={`Notes for ${name}`}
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
                                  disabled={busyItemId === item.id}
                                  onClick={() => void handleDecision(item.id, "APPROVED")}
                                >
                                  Approve
                                </Button>
                                <Button
                                  type="button"
                                  variant="danger"
                                  disabled={busyItemId === item.id}
                                  onClick={() => void handleDecision(item.id, "REVOKED")}
                                >
                                  Revoke
                                </Button>
                              </div>
                            ) : null}
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </ScreenFrame>
  );
}
