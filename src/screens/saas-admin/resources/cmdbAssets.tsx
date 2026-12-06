import { Settings, Boxes, Package, RefreshCw } from "lucide-react";
import { asQueryHook, asMutationHook } from "../components/resource/types";
import type { ResourceListConfig } from "../components/resource/types";
import { textCol } from "./columns";
import {
  useListCiTypesQuery,
  useCreateCiTypeMutation,
  useListAssetCategoriesQuery,
  useCreateAssetCategoryMutation,
  useListRelationshipTypesQuery,
  useCreateRelationshipTypeMutation,
  useListDiscoveryProfilesQuery,
  useCreateDiscoveryProfileMutation,
} from "@services/saasadmin";

const SECTION = "Platform CMDB & Asset Rules";

export const CMDB_ASSET_MANAGEMENT_LISTS: ResourceListConfig[] = [
  {
    path: "/saas-admin/cmdb-asset-management/cmdb-config",
    title: "CMDB Configuration",
    description:
      "Discovery profiles that define how configuration items are discovered and synced.",
    sectionLabel: SECTION,
    rowId: "profileId",
    source: {
      kind: "api",
      useList: asQueryHook(useListDiscoveryProfilesQuery),
    },
    columns: [
      {
        key: "key",
        header: "Key",
        render: (r) => (
          <span className="font-mono text-xs">{String(r.key ?? "—")}</span>
        ),
      },
      textCol("name", "Profile"),
      textCol("mode", "Mode"),
      textCol("schedule", "Schedule"),
      textCol("isEnabled", "Enabled"),
    ],
    searchable: (r) => `${r.name} ${r.key} ${r.mode}`,
    create: {
      title: "Create Discovery Profile",
      fields: [
        { key: "key", label: "Key", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        {
          key: "mode",
          label: "Discovery Mode",
          type: "select",
          required: true,
          options: [
            { value: "AGENT", label: "Agent" },
            { value: "AGENTLESS", label: "Agentless" },
            { value: "NETWORK_SCAN", label: "Network Scan" },
          ],
        },
        { key: "schedule", label: "Schedule", type: "text" },
        {
          key: "credentialsRef",
          label: "Credentials Reference",
          type: "text",
          help: "Reference a secret stored by the backend; do not enter credentials here.",
        },
        {
          key: "settings",
          label: "Settings (JSON)",
          type: "json",
          jsonShape: "object",
          allowEmptyJson: true,
        },
        {
          key: "isEnabled",
          label: "Enabled",
          type: "boolean",
          defaultValue: true,
        },
      ],
      useCreate: asMutationHook(useCreateDiscoveryProfileMutation),
      buildBody: (values) => ({
        ...values,
        ...(typeof values.settings === "string" && values.settings.trim()
          ? { settings: JSON.parse(values.settings) }
          : {}),
      }),
    },
    stats: [
      {
        key: "total",
        label: "Profiles",
        compute: (rows) => rows.length,
        icon: <Settings className="h-5 w-5" />,
      },
      {
        key: "enabled",
        label: "Enabled",
        compute: (rows) => rows.filter((r) => r.isEnabled).length,
        color: "success",
        icon: <Settings className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/cmdb-asset-management/ci-types",
    title: "CI Types",
    description: "Configuration item types that define the CMDB schema.",
    sectionLabel: SECTION,
    rowId: "typeId",
    source: { kind: "api", useList: asQueryHook(useListCiTypesQuery) },
    columns: [
      {
        key: "key",
        header: "Key",
        render: (r) => (
          <span className="font-mono text-xs">{String(r.key ?? "—")}</span>
        ),
      },
      textCol("name", "Type"),
      textCol("description", "Description"),
      textCol("fields", "Fields"),
      textCol("isActive", "Active"),
    ],
    searchable: (r) => `${r.name} ${r.key}`,
    create: {
      title: "Create CI Type",
      fields: [
        { key: "key", label: "Key", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "icon", label: "Icon", type: "text" },
        {
          key: "fields",
          label: "CI Fields (JSON array)",
          type: "json",
          jsonShape: "array",
          required: true,
          placeholder:
            '[{"key":"hostname","label":"Hostname","type":"string","required":true}]',
          help:
            "Each field needs a unique key, label and type. Enum fields need options; reference fields need referenceType.",
        },
      ],
      useCreate: asMutationHook(useCreateCiTypeMutation),
      buildBody: (values) => ({
        ...values,
        fields: JSON.parse(String(values.fields)),
      }),
    },
    stats: [
      {
        key: "total",
        label: "CI Types",
        compute: (rows) => rows.length,
        icon: <Boxes className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/cmdb-asset-management/asset-categories",
    title: "Asset Categories",
    description: "Categories used to classify assets with depreciation rules.",
    sectionLabel: SECTION,
    rowId: "categoryId",
    source: { kind: "api", useList: asQueryHook(useListAssetCategoriesQuery) },
    columns: [
      {
        key: "key",
        header: "Key",
        render: (r) => (
          <span className="font-mono text-xs">{String(r.key ?? "—")}</span>
        ),
      },
      textCol("name", "Category"),
      textCol("parent.name", "Parent"),
      textCol("depreciation", "Depreciation"),
      textCol("isActive", "Active"),
      textCol("_count.children", "Children"),
    ],
    searchable: (r) => `${r.name} ${r.key}`,
    create: {
      title: "Create Asset Category",
      fields: [
        { key: "key", label: "Key", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        {
          key: "parentId",
          label: "Parent Category",
          type: "select",
          optionsSource: "asset-categories",
        },
        { key: "depreciation", label: "Depreciation Rule", type: "text" },
      ],
      useCreate: asMutationHook(useCreateAssetCategoryMutation),
    },
    stats: [
      {
        key: "total",
        label: "Categories",
        compute: (rows) => rows.length,
        icon: <Package className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/cmdb-asset-management/lifecycle-rules",
    title: "Asset Lifecycle Rules",
    description:
      "Relationship types that encode asset lifecycle and inter-CI dependencies.",
    sectionLabel: SECTION,
    rowId: "relationshipTypeId",
    source: {
      kind: "api",
      useList: asQueryHook(useListRelationshipTypesQuery),
    },
    columns: [
      {
        key: "key",
        header: "Key",
        render: (r) => (
          <span className="font-mono text-xs">{String(r.key ?? "—")}</span>
        ),
      },
      textCol("name", "Relationship"),
      textCol("sourceTypeKey", "Source Type"),
      textCol("targetTypeKey", "Target Type"),
      textCol("isDirectional", "Directional"),
      textCol("isActive", "Active"),
    ],
    searchable: (r) => `${r.name} ${r.key}`,
    create: {
      title: "Create Relationship Type",
      fields: [
        { key: "key", label: "Key", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        {
          key: "sourceTypeKey",
          label: "Source CI Type",
          type: "select",
          optionsSource: "ci-types",
          optionValueField: "key",
        },
        {
          key: "targetTypeKey",
          label: "Target CI Type",
          type: "select",
          optionsSource: "ci-types",
          optionValueField: "key",
        },
        {
          key: "isDirectional",
          label: "Directional",
          type: "boolean",
          defaultValue: true,
        },
      ],
      useCreate: asMutationHook(useCreateRelationshipTypeMutation),
    },
    stats: [
      {
        key: "total",
        label: "Relationships",
        compute: (rows) => rows.length,
        icon: <RefreshCw className="h-5 w-5" />,
      },
    ],
  },
];
