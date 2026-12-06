import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Clock,
  CheckCircle2,
  X,
  FileText,
  Ban,
} from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useGetApprovalRequestQuery,
  useListApprovalRequestDecisionsQuery,
  useDecideApprovalRequestMutation,
  useCancelApprovalRequestMutation,
  type ApprovalDecision,
  type ApprovalRequest,
} from "@services/organizationadmin";

const APPROVAL_TYPE_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  change: "info",
  CHANGE: "info",
  request: "success",
  REQUEST: "success",
  major_incident: "warning",
  MAJOR_INCIDENT: "warning",
  budget: "danger",
  BUDGET: "danger",
  vendor: "muted",
  VENDOR: "muted",
};

const APPROVAL_STATUS: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "muted",
  DELEGATED: "info",
  ESCALATED: "danger",
};

export function ApprovalDetailScreen() {
  const { approvalId } = useParams();
  const navigate = useNavigate();
  const [decisionReason, setDecisionReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: approvalRes,
    isLoading,
    isError,
  } = useGetApprovalRequestQuery(approvalId ?? "", { skip: !approvalId });

  const { data: decisionsRes } = useListApprovalRequestDecisionsQuery(
    { requestId: approvalId ?? "" },
    { skip: !approvalId },
  );

  const [decideApproval, { isLoading: isDeciding }] =
    useDecideApprovalRequestMutation();
  const [cancelApproval, { isLoading: isCancelling }] =
    useCancelApprovalRequestMutation();

  const approval = approvalRes?.data as ApprovalRequest | undefined;
  const decisions = (decisionsRes?.data ?? []) as ApprovalDecision[];

  if (!approvalId) {
    return (
      <BaseScreen
        title="Approval"
        errorState={{
          title: "Approval not found",
          message: "Invalid approval ID",
        }}
      >
        <div>Approval not found</div>
      </BaseScreen>
    );
  }

  const handleDecide = async (decision: "APPROVED" | "REJECTED") => {
    setActionError(null);
    try {
      await decideApproval({
        id: approvalId,
        body: {
          decision,
          reason: decisionReason.trim() || undefined,
        } as unknown as Partial<ApprovalRequest>,
      }).unwrap();
      setDecisionReason("");
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to submit decision",
      );
    }
  };

  const handleCancel = async () => {
    setActionError(null);
    try {
      await cancelApproval({ id: approvalId }).unwrap();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to cancel approval",
      );
    }
  };

  const statusUpper = approval?.status?.toUpperCase() ?? "PENDING";
  const isPending = statusUpper === "PENDING";

  return (
    <BaseScreen
      title={approval ? `Approval: ${approval.actionKey}` : `Approval ${approvalId}`}
      description="Approval request details and decision history"
      breadcrumbs={[
        { label: "Service Delivery" },
        { label: "Approvals", href: "/organization/approvals/all-approvals" },
        { label: approvalId },
      ]}
      backTo="/organization/approvals/all-approvals"
      backLabel="Back to Approvals"
      loading={isLoading}
      errorState={
        isError
          ? {
              title: "Unable to load approval",
              message: "The approval request could not be retrieved.",
            }
          : undefined
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {actionError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {actionError}
            </div>
          )}

          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    APPROVAL_TYPE_VARIANT[approval?.resourceType ?? ""] ||
                    "default"
                  }
                >
                  {approval?.resourceType ?? "Record"}
                </Badge>
                <Badge variant={APPROVAL_STATUS[statusUpper] || "default"}>
                  {approval?.status ?? "PENDING"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {approval?.actionKey ?? approvalId}
              </h2>
              <p className="text-sm text-slate-500">
                {approval?.reason || "Approval request requiring authorization"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Requested</div>
              <div className="text-sm font-semibold text-slate-900">
                {approval?.createdAt
                  ? new Date(approval.createdAt).toLocaleDateString()
                  : "—"}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">
                  Approval ID
                </div>
                <div className="text-sm text-slate-600 font-mono">
                  {approvalId}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">
                  Resource Type
                </div>
                <div className="text-sm text-slate-600">
                  {approval?.resourceType ?? "—"}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">
                  Resource ID
                </div>
                <div className="text-sm text-slate-600 font-mono">
                  {approval?.resourceId ?? "—"}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">
                  Policy ID
                </div>
                <div className="text-sm text-slate-600 font-mono">
                  {approval?.policyId ?? "—"}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">
                  Requested By
                </div>
                <div className="text-sm text-slate-600 font-mono">
                  {approval?.requestedById ?? "—"}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">
                  Expires At
                </div>
                <div className="text-sm text-slate-600">
                  {approval?.expiresAt
                    ? new Date(approval.expiresAt).toLocaleString()
                    : "—"}
                </div>
              </div>
            </div>
          </div>

          {approval?.payload && Object.keys(approval.payload).length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-3">
                Request Payload
              </h3>
              <pre className="text-xs bg-slate-50 p-3 rounded border border-slate-100 overflow-x-auto text-slate-700">
                {JSON.stringify(approval.payload, null, 2)}
              </pre>
            </div>
          )}

          {isPending && (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
                Record Decision
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Decision Reason
                  </label>
                  <textarea
                    value={decisionReason}
                    onChange={(e) => setDecisionReason(e.target.value)}
                    placeholder="Decision reason (required for reject, recommended for approve)…"
                    rows={3}
                    className="w-full p-3 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleDecide("APPROVED")}
                    disabled={isDeciding}
                    className="flex-1 bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-emerald-700 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={() => handleDecide("REJECTED")}
                    disabled={!decisionReason.trim() || isDeciding}
                    className="flex-1 bg-red-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-red-700 transition-colors"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-3">
              Decision Audit Trail
            </h3>
            {decisions.length === 0 ? (
              <p className="text-sm text-slate-500">
                No decisions recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {decisions.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-start justify-between rounded border border-slate-100 bg-slate-50 p-3 text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {d.decision}
                      </div>
                      {d.reason && (
                        <div className="text-xs text-slate-600 mt-0.5">
                          {d.reason}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {new Date(d.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Actions
            </h3>
            <div className="space-y-2">
              {isPending && (
                <Button
                  variant="outline"
                  disabled={isCancelling}
                  onClick={handleCancel}
                  className="w-full justify-between text-red-600"
                >
                  Cancel Request <Ban className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() =>
                  navigate("/organization/security-audit/organization-audit-logs")
                }
                className="w-full justify-between"
              >
                View Audit Logs <Clock className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  navigate("/organization/workflow-automation/approval-workflows")
                }
                className="w-full justify-between"
              >
                Approval Policies <FileText className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default ApprovalDetailScreen;
