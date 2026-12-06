import { useState } from "react";
import { useParams } from "react-router-dom";
import { ChevronRight, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useAssignAssetMutation,
  useGetAssetQuery,
  useRetireAssetMutation,
  useReturnAssetMutation,
} from "@services/organizationadmin/cmdbApi";
import { useListUsersQuery } from "@services/organizationadmin/usersApi";
import type { Asset } from "@services/organizationadmin/cmdbApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  ASSIGNED: "info",
  IN_STOCK: "success",
  IN_REPAIR: "warning",
  RETIRED: "muted",
  LOST: "danger",
  DISPOSED: "danger",
};

const TYPE_VARIANT: Record<string, VariantType> = {
  HARDWARE: "default",
  SOFTWARE: "info",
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

export function AssetDetailScreen() {
  const { id } = useParams();
  const auth = useAppSelector(selectAuth);
  const [selectedOwnerId, setSelectedOwnerId] = useState("");

  const {
    data: assetData,
    isLoading: assetLoading,
    error: assetError,
    refetch: refetchAsset,
  } = useGetAssetQuery(id ?? "");
  const { data: usersData, isLoading: usersLoading, error: usersError } =
    useListUsersQuery({ status: "ACTIVE", limit: 100 });
  const [assignAsset, { isLoading: isAssigning }] = useAssignAssetMutation();
  const [returnAsset, { isLoading: isReturning }] = useReturnAssetMutation();
  const [retireAsset, { isLoading: isRetiring }] = useRetireAssetMutation();

  const asset: Asset | undefined = assetData?.data;
  const users = usersData?.data ?? [];
  const isActionPending = isAssigning || isReturning || isRetiring;

  const handleAssignToMe = async () => {
    if (!asset || !auth.user?._id) {
      toast.error("Your session is missing the user identity required for assignment.");
      return;
    }

    try {
      await assignAsset({
        id: asset.id,
        body: { userId: auth.user._id },
      }).unwrap();
      toast.success("Asset assigned to you.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleTransfer = async () => {
    if (!asset || !selectedOwnerId) return;

    try {
      await assignAsset({
        id: asset.id,
        body: { userId: selectedOwnerId },
      }).unwrap();
      toast.success("Asset assignment updated.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleReturn = async () => {
    if (!asset) return;

    try {
      await returnAsset({ id: asset.id, body: {} }).unwrap();
      toast.success("Asset returned to stock.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  const handleRetire = async () => {
    if (!asset || !window.confirm(`Retire asset ${asset.assetTag || asset.id}?`)) {
      return;
    }

    try {
      await retireAsset({ id: asset.id, body: {} }).unwrap();
      toast.success("Asset retired.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    }
  };

  if (assetError) {
    return (
      <BaseScreen
        title="Asset"
        errorState={{
          title: "Failed to load asset",
          message: assetError instanceof Error ? assetError.message : "Unknown error",
          onRetry: refetchAsset,
        }}
      >
        <div>Error loading asset</div>
      </BaseScreen>
    );
  }

  if (assetLoading || !asset) {
    return (
      <BaseScreen title="Asset" description="Loading asset details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Asset ${asset.assetTag || asset.id}`}
      description={asset.name}
      breadcrumbs={[
        { label: "Configuration & Assets" },
        { label: "Assets" },
        { label: asset.name },
      ]}
      backTo="/organization/cmdb-assets/asset-management/all-assets"
      backLabel="Back to Assets"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[asset.status || "IN_STOCK"] || "default"}>
                  {asset.status || "—"}
                </Badge>
                <Badge variant={TYPE_VARIANT[asset.categoryKey === "SOFTWARE" ? "SOFTWARE" : "HARDWARE"] || "default"}>
                  {asset.categoryKey || "Hardware"}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {asset.name}
              </h2>
              <p className="text-sm text-slate-500">
                {asset.notes || "No description provided"}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">Created</div>
              <div className="text-sm font-medium text-slate-900">
                {new Date(asset.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Model</div>
                <div className="text-sm text-slate-600">
                  {asset.model || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Serial Number</div>
                <div className="text-sm text-slate-600">
                  {asset.serialNumber || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Asset Tag</div>
                <div className="text-sm text-slate-600">
                  {asset.assetTag || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Location</div>
                <div className="text-sm text-slate-600">
                  {asset.locationId || "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Assigned To</div>
                <div className="text-sm text-slate-600">
                  {asset.assignedTo
                    ? `${asset.assignedTo.firstName} ${asset.assignedTo.lastName}`
                    : "Unassigned"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Purchase Date</div>
                <div className="text-sm text-slate-600">
                  {asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : "—"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase">Purchase Price</div>
                <div className="text-sm text-slate-600">
                  {asset.cost ? `$${asset.cost}` : "—"}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {!asset.assignedToId && asset.status === "IN_STOCK" && (
                <Button
                  className="w-full text-left justify-between"
                  onClick={() => void handleAssignToMe()}
                  disabled={isActionPending}
                >
                  {isAssigning ? "Assigning…" : "Assign to me"}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {(asset.status === "ASSIGNED" || asset.status === "IN_STOCK") && (
                <div className="space-y-2">
                  <label
                    htmlFor="asset-owner"
                    className="block text-xs font-medium text-slate-700"
                  >
                    {asset.assignedToId ? "Transfer to" : "Assign to"}
                  </label>
                  {usersError ? (
                    <p role="alert" className="text-xs text-red-700">
                      Could not load organization users: {apiErrorMessage(usersError)}
                    </p>
                  ) : (
                    <>
                      <select
                        id="asset-owner"
                        value={selectedOwnerId || asset.assignedToId || ""}
                        onChange={(event) => setSelectedOwnerId(event.target.value)}
                        disabled={usersLoading || isActionPending}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Select an organization user</option>
                        {users.map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.displayName ||
                              `${user.firstName} ${user.lastName}`.trim() ||
                              user.email}
                          </option>
                        ))}
                      </select>
                      <Button
                        className="w-full text-left justify-between"
                        variant="outline"
                        onClick={() => void handleTransfer()}
                        disabled={!selectedOwnerId || usersLoading || isActionPending}
                      >
                        {isAssigning ? "Updating assignment…" : "Update assignment"}
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              )}
              {asset.status === "ASSIGNED" && (
                <Button
                  className="w-full text-left justify-between"
                  variant="outline"
                  onClick={() => void handleReturn()}
                  disabled={isActionPending}
                >
                  {isReturning ? "Returning…" : "Return to stock"}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {asset.status !== "RETIRED" && asset.status !== "DISPOSED" && (
                <Button
                  className="w-full text-left justify-between variant"
                  variant="outline"
                  onClick={() => void handleRetire()}
                  disabled={isActionPending}
                >
                  {isRetiring ? "Retiring…" : "Retire"}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {asset.assetTag || asset.id}
                  </div>
                  <div className="text-xs text-slate-500">Asset Tag</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(asset.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default AssetDetailScreen;
