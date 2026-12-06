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
  useGetServiceRequestQuery,
  useListServiceRequestCommentsQuery,
  useCreateServiceRequestCommentMutation,
  useAssignServiceRequestMutation,
  useDecideServiceRequestMutation,
  useFulfillServiceRequestMutation,
  useCancelServiceRequestMutation,
} from "@services/organizationadmin/requestsApi";
import type { ServiceRequest } from "@services/organizationadmin/requestsApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  new: "info",
  assigned: "active",
  "in-progress": "active",
  pending: "pending",
  approved: "success",
  rejected: "danger",
  fulfilled: "success",
  cancelled: "muted",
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

export function ServiceRequestDetailScreen() {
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
    data: requestData,
    isLoading: requestLoading,
    error: requestError,
    refetch: refetchRequest,
  } = useGetServiceRequestQuery(id ?? "");

  const {
    data: commentsData,
    isLoading: commentsLoading,
  } = useListServiceRequestCommentsQuery(
    { requestId: id ?? "", page: 1, limit: 50 },
    { skip: !id }
  );

  const [createComment] = useCreateServiceRequestCommentMutation();
  const [assignRequest] = useAssignServiceRequestMutation();
  const [decideRequest] = useDecideServiceRequestMutation();
  const [fulfillRequest] = useFulfillServiceRequestMutation();
  const [cancelRequest] = useCancelServiceRequestMutation();

  const request: ServiceRequest | undefined = requestData?.data;
  const comments: any[] = commentsData?.data ?? [];

  const handleAddComment = async () => {
    if (!commentBody.trim() || !id) return;
    try {
      await createComment({
        requestId: id,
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
      await assignRequest({ id, body: { assigneeId } }).unwrap();
      await refetchRequest();
      toast.success("Request assigned to you.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleDecide = async (value: string) => {
    if (!id || (value !== "APPROVED" && value !== "REJECTED")) return;
    try {
      await decideRequest({ id, body: { decision: value } }).unwrap();
      setPrompt(null);
      await refetchRequest();
      toast.success(`Request ${value.toLowerCase()}.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleFulfill = async () => {
    if (!id) return;
    try {
      await fulfillRequest({ id, body: {} }).unwrap();
      await refetchRequest();
      toast.success("Request fulfilled.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleCancel = async (reason: string) => {
    if (!id) return;
    try {
      await cancelRequest({ id, body: { reason } }).unwrap();
      setPrompt(null);
      await refetchRequest();
      toast.success("Request cancelled.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  if (requestError) {
    return (
      <BaseScreen
        title="Service Request"
        errorState={{
          title: "Failed to load service request",
          message: requestError instanceof Error ? requestError.message : "Unknown error",
          onRetry: refetchRequest,
        }}
      >
        <div>Error loading service request</div>
      </BaseScreen>
    );
  }

  if (requestLoading || !request) {
    return (
      <BaseScreen title="Service Request" description="Loading request details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  const statusKey = request.statusKey.toLowerCase();
  const canAssign = ["new", "assigned", "in-progress", "pending"].includes(statusKey);
  const canDecide = ["new", "assigned", "in-progress", "pending"].includes(statusKey);
  const canFulfill = statusKey === "approved";
  const canCancel = !["cancelled", "fulfilled", "rejected"].includes(statusKey);

  return (
    <BaseScreen
      title={`Request ${request.number}`}
      description={request.title}
      breadcrumbs={[
        { label: "Service Delivery" },
        { label: "Requests" },
        { label: request.number },
      ]}
      backTo="/organization/request-management/all-service-requests"
      backLabel="Back to Requests"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[statusKey] || "default"}>
                  {statusKey.replaceAll("-", " ") || "—"}
                </Badge>
                <Badge variant={PRIORITY_VARIANT[request.priorityKey.toLowerCase()] || "default"}>
                  {request.priorityKey || "—"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {request.title}
              </h2>
              <p className="text-sm text-slate-500">
                {request.description || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Created</div>
              <div className="text-sm font-medium text-slate-900">
                {new Date(request.createdAt).toLocaleDateString()}
              </div>
              {request.closedAt && (
                <div className="text-xs text-slate-500">Closed</div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Catalog Item</div>
                <div className="text-sm text-slate-600">
                  {request.catalogItemId || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Assignee</div>
                <div className="text-sm text-slate-600">
                  {request.assignee
                    ? `${request.assignee.firstName} ${request.assignee.lastName}`
                    : "Unassigned"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Requested For</div>
                <div className="text-sm text-slate-600">
                  {request.requestedForId || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Approval Status</div>
                <div className="text-sm text-slate-600">
                  {request.approvalStatus || "—"}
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

            <PermissionGate permissions="requests.update">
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
              <PermissionGate permissions="requests.update">
                {canAssign && !request.assigneeId && (
                <Button
                  onClick={handleAssign}
                  className="w-full text-left justify-between"
                >
                  Assign to me <ChevronRight className="h-4 w-4" />
                </Button>
                )}
              </PermissionGate>
              <PermissionGate permissions="requests.approve">
                {canDecide && (
                <Button
                  onClick={() =>
                    setPrompt({
                      title: "Record request decision",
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
                  Decide request <ChevronRight className="h-4 w-4" />
                </Button>
                )}
              </PermissionGate>
              <PermissionGate permissions="requests.fulfill">
                {canFulfill && (
                <Button
                  onClick={handleFulfill}
                  className="w-full text-left justify-between"
                  variant="outline"
                >
                  Fulfill request <ChevronRight className="h-4 w-4" />
                </Button>
                )}
                {canCancel && (
                <Button
                  onClick={() =>
                    setPrompt({
                      title: "Cancel service request",
                      options: {
                        label: "Cancellation reason",
                        required: true,
                        minLength: 3,
                      },
                      onConfirm: handleCancel,
                    })
                  }
                  className="w-full text-left justify-between variant"
                  variant="outline"
                >
                  Cancel request <ChevronRight className="h-4 w-4" />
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
                    {request.number}
                  </div>
                  <div className="text-xs text-slate-500">Request Number</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(request.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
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

export default ServiceRequestDetailScreen;
