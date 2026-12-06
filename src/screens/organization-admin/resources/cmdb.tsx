import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListCiItemQuery,
  useListCiRelationshipQuery,
  useListAssetLicenseQuery,
  useListAssetMaintenanceQuery,
  useCreateAssetMaintenanceMutation,
  useListDiscoveryRunQuery,
  useCreateCiItemMutation,
  useCreateCiRelationshipMutation,
  useCreateAssetLicenseMutation,
  useCreateDiscoveryRunMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const CI_PATH = "/organization/cmdb-assets/cmdb/configuration-items";
const REL_PATH = "/organization/cmdb-assets/cmdb/ci-relationships";
const LICENSE_PATH = "/organization/cmdb-assets/asset-management/license-records";
const MAINTENANCE_PATH = "/organization/cmdb-assets/asset-management/maintenance-schedules";
const DISCOVERY_PATH = "/organization/cmdb-assets/discovery/discovery-configuration";

const ciColumns: Column<any>[] = [
  { key: "name", header: "CI Name", render: (row: any) => row.name },
  { key: "ciType", header: "Type", render: (row: any) => row.ciType?.name || "-" },
  { key: "environment", header: "Environment", render: (row: any) => row.environment || "-" },
  { key: "owner", header: "Owner", render: (row: any) => row.owner?.displayName || "-" },
  statusColumn<any>("status"),
];

const relColumns: Column<any>[] = [
  { key: "source", header: "Source CI", render: (row: any) => row.sourceCi?.name || "-" },
  { key: "target", header: "Target CI", render: (row: any) => row.targetCi?.name || "-" },
  { key: "type", header: "Relationship", render: (row: any) => row.relationshipType },
  statusColumn<any>("status"),
];

const licenseColumns: Column<any>[] = [
  { key: "name", header: "License", render: (row: any) => row.name },
  { key: "vendor", header: "Vendor", render: (row: any) => row.vendor },
  { key: "licenseKey", header: "License key", render: (row: any) => row.licenseKey || "-" },
  { key: "seats", header: "Seats", render: (row: any) => row.seats },
  { key: "used", header: "Used", render: (row: any) => row.usedSeats },
  statusColumn<any>("status"),
];

const maintenanceColumns: Column<any>[] = [
  { key: "summary", header: "Maintenance", render: (row: any) => row.summary },
  { key: "kind", header: "Type", render: (row: any) => row.kind || "-" },
  { key: "assetId", header: "Asset", render: (row: any) => row.assetId || "-" },
  { key: "scheduledAt", header: "Scheduled", render: (row: any) => row.scheduledAt ? new Date(row.scheduledAt).toLocaleString() : "-" },
  { key: "completedAt", header: "Completed", render: (row: any) => row.completedAt ? new Date(row.completedAt).toLocaleString() : "-" },
  statusColumn<any>("status"),
];

const discoveryColumns: Column<any>[] = [
  { key: "name", header: "Discovery Run", render: (row: any) => row.name },
  { key: "mode", header: "Source", render: (row: any) => row.mode },
  { key: "startedAt", header: "Started", render: (row: any) => row.startedAt ? new Date(row.startedAt).toLocaleString() : "-" },
  { key: "found", header: "Found", render: (row: any) => row.foundCount ?? 0 },
  statusColumn<any>("status"),
];

export const cmdbConfigs: ResourceListConfig[] = [
  {
    path: CI_PATH,
    title: "Configuration Items",
    description: "CMDB configuration items and relationships",
    readPermission: "cmdb.read",
    sectionLabel: "CMDB & Assets",
    rowId: "id",
    columns: ciColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListCiItemQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.ciType?.name || ""}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "In Service", value: "IN_SERVICE" },
          { label: "In Stock", value: "IN_STOCK" },
          { label: "In Repair", value: "IN_REPAIR" },
          { label: "Retired", value: "RETIRED" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${CI_PATH}/${row.id}`,
    create: {
      title: "Create CI",
      description: "Create a new configuration item.",
      permission: "cmdb.manage",
      fields: [
        { key: "name", label: "CI name", type: "text", required: true },
        { key: "ciTypeKey", label: "CI type key", type: "text" },
        { key: "status", label: "Status", type: "text" },
        { key: "criticality", label: "Criticality (LOW / MEDIUM / HIGH / CRITICAL)", type: "text" },
        { key: "environment", label: "Environment", type: "text" },
        { key: "ownerId", label: "Owner ID", type: "text" },
      ],
      useCreate: asMutationHook(useCreateCiItemMutation),
      buildBody: (values: Record<string, unknown>) => ({ name: values.name, ciTypeKey: values.ciTypeKey, status: values.status, criticality: values.criticality, environment: values.environment, ownerId: values.ownerId }),
      successMessage: "CI created",
    },
  },
  {
    path: REL_PATH,
    title: "CI Relationships",
    description: "Dependencies and relationships between CIs",
    readPermission: "cmdb.read",
    sectionLabel: "CMDB & Assets",
    rowId: "id",
    columns: relColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListCiRelationshipQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.sourceCi?.name || ""} ${row.targetCi?.name || ""}`,
    pageSize: 20,
    detailPath: (row: any) => `${REL_PATH}/${row.id}`,
    create: {
      title: "Create Relationship",
      description: "Create a new CI relationship.",
      permission: "cmdb.manage",
      fields: [
        { key: "sourceCiId", label: "Source CI ID", type: "text", required: true },
        { key: "targetCiId", label: "Target CI ID", type: "text", required: true },
        { key: "typeKey", label: "Relationship type key", type: "text" },
        { key: "description", label: "Description", type: "textarea" },
      ],
      useCreate: asMutationHook(useCreateCiRelationshipMutation),
      buildBody: (values: Record<string, unknown>) => ({ sourceCiId: values.sourceCiId, targetCiId: values.targetCiId, typeKey: values.typeKey, description: values.description }),
      successMessage: "Relationship created",
    },
  },
  {
    path: LICENSE_PATH,
    title: "License Records",
    description: "Software license tracking and compliance",
    readPermission: "asset_configuration.read",
    sectionLabel: "CMDB & Assets",
    rowId: "id",
    columns: licenseColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListAssetLicenseQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.vendor}`,
    pageSize: 20,
    detailPath: (row: any) => `${LICENSE_PATH}/${row.id}`,
    create: {
      title: "Create License",
      description: "Create a new license record.",
      permission: "asset_configuration.manage",
      fields: [
        { key: "name", label: "License name", type: "text", required: true },
        { key: "vendor", label: "Vendor", type: "text" },
        { key: "licenseKey", label: "License key", type: "text" },
        { key: "seats", label: "Total seats", type: "number" },
      ],
      useCreate: asMutationHook(useCreateAssetLicenseMutation),
      buildBody: (values: Record<string, unknown>) => ({ name: values.name, vendor: values.vendor, licenseKey: values.licenseKey, seats: values.seats === "" ? undefined : Number(values.seats) }),
      successMessage: "License created",
    },
  },
  {
    path: MAINTENANCE_PATH,
    title: "Maintenance Schedules",
    description: "Asset maintenance schedules and completion tracking",
    readPermission: "assets.read",
    sectionLabel: "CMDB & Assets",
    rowId: "id",
    columns: maintenanceColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListAssetMaintenanceQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.summary} ${row.kind || ""}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "Scheduled", value: "SCHEDULED" },
          { label: "Completed", value: "COMPLETED" },
          { label: "Cancelled", value: "CANCELLED" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${MAINTENANCE_PATH}/${row.id}`,
    create: {
      title: "Schedule Maintenance",
      description: "Schedule a new asset maintenance record.",
      permission: "assets.manage",
      fields: [
        { key: "summary", label: "Summary", type: "text", required: true },
        { key: "kind", label: "Type", type: "text" },
        { key: "status", label: "Status", type: "text" },
        { key: "scheduledAt", label: "Scheduled at", type: "text" },
        { key: "description", label: "Description", type: "textarea" },
      ],
      useCreate: asMutationHook(useCreateAssetMaintenanceMutation),
      buildBody: (values: Record<string, unknown>) => ({ summary: values.summary, kind: values.kind, status: values.status, scheduledAt: values.scheduledAt, description: values.description }),
      successMessage: "Maintenance scheduled",
    },
  },
  {
    path: DISCOVERY_PATH,
    title: "Discovery Configuration",
    description: "Automated discovery schedules and results",
    readPermission: "discovery.read",
    sectionLabel: "CMDB & Assets",
    rowId: "id",
    columns: discoveryColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListDiscoveryRunQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name}`,
    pageSize: 20,
    detailPath: (row: any) => `${DISCOVERY_PATH}/${row.id}`,
    create: {
      title: "Start Discovery Run",
      description: "Start a new automated discovery run.",
      permission: "discovery.manage",
      fields: [
        { key: "name", label: "Run name", type: "text", required: true },
        { key: "profileKey", label: "Profile key", type: "text" },
        { key: "mode", label: "Mode (AGENTLESS / AGENT_BASED / MANUAL)", type: "text" },
      ],
      useCreate: asMutationHook(useCreateDiscoveryRunMutation),
      buildBody: (values: Record<string, unknown>) => ({ name: values.name, profileKey: values.profileKey, mode: values.mode }),
      successMessage: "Discovery run started",
    },
  },
];