import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListAssetQuery,
  useCreateAssetMutation,
  useReturnAssetMutation,
  useRetireAssetMutation,
  useListAssetModelQuery,
  useCreateAssetModelMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const ASSETS_PATH = "/organization/cmdb-assets/asset-management/all-assets";
const MODEL_PATH = "/organization/cmdb-assets/asset-management/asset-models";

const assetColumns: Column<any>[] = [
  { key: "id", header: "ID", render: (row: any) => row.id },
  { key: "name", header: "Name", render: (row: any) => row.name },
  { key: "categoryKey", header: "Category", render: (row: any) => row.categoryKey || "-" },
  { key: "model", header: "Model", render: (row: any) => row.model || "-" },
  statusColumn<any>("status"),
  { key: "assignedTo", header: "Assigned To", render: (row: any) => row.assignedTo ? `${row.assignedTo.firstName} ${row.assignedTo.lastName}`.trim() : "Unassigned" },
  { key: "locationId", header: "Location", render: (row: any) => row.locationId || "—" },
  { key: "purchaseDate", header: "Purchase Date", render: (row: any) => row.purchaseDate ? new Date(row.purchaseDate).toLocaleDateString() : "-" },
];

const modelColumns: Column<any>[] = [
  { key: "name", header: "Name", render: (row: any) => row.name },
  { key: "manufacturer", header: "Manufacturer", render: (row: any) => row.manufacturer || "-" },
  { key: "category", header: "Category", render: (row: any) => row.category?.name || "-" },
  statusColumn<any>("isActive"),
];

export const assetsConfigs: ResourceListConfig[] = [
  {
    path: ASSETS_PATH,
    title: "All Assets",
    description: "Asset list and lifecycle management",
    readPermission: "assets.read",
    sectionLabel: "Asset Management",
    rowId: "id",
    columns: assetColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListAssetQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.id} ${row.name} ${row.categoryKey || ""}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "In Stock", value: "IN_STOCK" },
          { label: "Assigned", value: "ASSIGNED" },
          { label: "In Repair", value: "IN_REPAIR" },
          { label: "Retired", value: "RETIRED" },
          { label: "Lost", value: "LOST" },
          { label: "Disposed", value: "DISPOSED" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${ASSETS_PATH}/${row.id}`,
    actions: [
      {
        label: "Return",
        permission: "assets.manage",
        useAction: asMutationHook(useReturnAssetMutation),
        buildArg: (row: any) => ({ id: row.id, body: {} }),
        show: (row: any) => row.status === "ASSIGNED",
        successMessage: "Asset returned",
      },
      {
        label: "Retire",
        permission: "assets.manage",
        useAction: asMutationHook(useRetireAssetMutation),
        buildArg: (row: any) => ({ id: row.id, body: {} }),
        variant: "danger",
        show: (row: any) => row.status !== "RETIRED" && row.status !== "DISPOSED",
        confirm: (row: any) => `Retire asset ${row.id}?`,
        successMessage: "Asset retired",
      },
    ],
    create: {
      title: "Create Asset",
      description: "Create a new asset.",
      permission: "assets.manage",
      fields: [
        { key: "name", label: "Asset Name", type: "text", required: true },
        { key: "assetTag", label: "Asset Tag", type: "text", required: true },
        { key: "model", label: "Model", type: "text" },
        { key: "serialNumber", label: "Serial Number", type: "text" },
        { key: "categoryKey", label: "Category", type: "text" },
        { key: "manufacturer", label: "Manufacturer", type: "text" },
        { key: "condition", label: "Condition", type: "text" },
        {
          key: "status",
          label: "Status",
          type: "select",
          options: [
            { label: "In Stock", value: "IN_STOCK" },
            { label: "Assigned", value: "ASSIGNED" },
            { label: "In Repair", value: "IN_REPAIR" },
            { label: "Retired", value: "RETIRED" },
            { label: "Lost", value: "LOST" },
            { label: "Disposed", value: "DISPOSED" },
          ],
        },
        { key: "purchaseDate", label: "Purchase Date", type: "date" },
        { key: "purchasePrice", label: "Purchase Price", type: "number" },
        { key: "warrantyExpiry", label: "Warranty Expiry", type: "date" },
        { key: "currency", label: "Currency (ISO 4217)", type: "text" },
        { key: "locationId", label: "Location ID", type: "text" },
        { key: "vendorId", label: "Vendor ID", type: "text" },
        { key: "ciId", label: "Configuration Item ID", type: "text" },
        { key: "notes", label: "Notes", type: "textarea" },
      ],
      useCreate: asMutationHook(useCreateAssetMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        assetTag: values.assetTag,
        model: values.model,
        serialNumber: values.serialNumber,
        categoryKey: values.categoryKey,
        manufacturer: values.manufacturer,
        condition: values.condition,
        status: values.status,
        purchaseDate: values.purchaseDate || null,
        warrantyExpiry: values.warrantyExpiry || null,
        cost: values.purchasePrice === "" ? undefined : Number(values.purchasePrice),
        currency: values.currency,
        locationId: values.locationId,
        vendorId: values.vendorId,
        ciId: values.ciId,
        notes: values.notes,
      }),
      successMessage: "Asset created",
    },
  },
  {
    path: MODEL_PATH,
    title: "Asset Models",
    description: "Asset model catalog",
    readPermission: "asset_configuration.read",
    sectionLabel: "Asset Management",
    rowId: "id",
    columns: modelColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListAssetModelQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.manufacturer || ""}`,
    pageSize: 20,
    detailPath: (row: any) => `${MODEL_PATH}/${row.id}`,
    create: {
      title: "Create Asset Model",
      description: "Create a new asset model.",
      permission: "asset_configuration.manage",
      fields: [
        { key: "name", label: "Model Name", type: "text", required: true },
        { key: "manufacturer", label: "Manufacturer", type: "text", required: true },
        { key: "isActive", label: "Active", type: "boolean" },
      ],
      useCreate: asMutationHook(useCreateAssetModelMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        manufacturer: values.manufacturer,
        isActive: values.isActive !== undefined ? values.isActive : true,
      }),
      successMessage: "Asset model created",
    },
  },
];
