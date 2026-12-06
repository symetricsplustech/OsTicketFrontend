import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import { safeJsonParse } from "@/utils/format";
import {
  useListCustomFieldQuery,
  useListPortalFormsQuery,
  useCreateCustomFieldMutation,
  useGetPortalConfigQuery,
  usePutPortalFormMutation,
} from "@services/organizationadmin";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const SETTINGS_PATH = "/organization/organization-settings/custom-fields";
const FIELDS_PATH = "/organization/organization-settings/form-configuration";
const PORTAL_PATH = "/organization/organization-settings/organization-portal-configuration";

const fieldsColumns: Column<any>[] = [
  { key: "name", header: "Field Name", render: (row: any) => row.name },
  { key: "key", header: "Key", render: (row: any) => row.key },
  { key: "fieldType", header: "Type", render: (row: any) => row.fieldType },
  { key: "resourceType", header: "Entity", render: (row: any) => row.resourceType },
  { key: "status", header: "Status", render: (row: any) => row.isActive ? "Active" : "Inactive" },
];

const portalColumns: Column<any>[] = [
  { key: "name", header: "Form", render: (row: any) => row.name },
  { key: "entity", header: "Entity", render: (row: any) => row.entityType },
  { key: "isDefault", header: "Default", render: (row: any) => row.isDefault ? "Yes" : "No" },
  { key: "updatedAt", header: "Updated", render: (row: any) => row.updatedAt ? new Date(row.updatedAt).toLocaleString() : "-" },
];

const portalSettingsColumns: Column<any>[] = [
  { key: "key", header: "Setting", render: (row: any) => row.key },
  { key: "value", header: "Value", render: (row: any) => typeof row.value === "string" ? row.value : JSON.stringify(row.value) },
];

export const settingsConfigs: ResourceListConfig[] = [
  {
    path: SETTINGS_PATH,
    title: "Custom Fields",
    description: "Custom fields for tickets, assets, CIs and more",
    readPermission: "settings.read",
    sectionLabel: "Organization Settings",
    rowId: "id",
    columns: fieldsColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListCustomFieldQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.key}`,
    pageSize: 20,
    detailPath: (row: any) => `${SETTINGS_PATH}/${row.id}`,
    create: {
      title: "Create Custom Field",
      description: "Create a new custom field.",
      permission: "organization.custom_fields.manage",
      fields: [
        { key: "name", label: "Field name", type: "text", required: true },
        { key: "key", label: "Field key", type: "text", required: true },
        { key: "resourceType", label: "Resource type", type: "text", required: true },
        {
          key: "fieldType",
          label: "Field type",
          type: "select",
          required: true,
          options: [
            { label: "Text", value: "TEXT" },
            { label: "Long text", value: "TEXTAREA" },
            { label: "Number", value: "NUMBER" },
            { label: "Date", value: "DATE" },
            { label: "Boolean", value: "BOOLEAN" },
            { label: "Select", value: "SELECT" },
            { label: "Multi-select", value: "MULTISELECT" },
            { label: "User", value: "USER" },
            { label: "URL", value: "URL" },
            { label: "Email", value: "EMAIL" },
          ],
        },
        { key: "options", label: "Options (JSON array)", type: "textarea" },
        { key: "isRequired", label: "Required", type: "boolean" },
      ],
      useCreate: asMutationHook(useCreateCustomFieldMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        key: values.key,
        resourceType: values.resourceType,
        fieldType: values.fieldType,
        options: values.options ? safeJsonParse<unknown[]>(values.options, []) : undefined,
        isRequired: values.isRequired === true,
      }),
      successMessage: "Custom field created",
    },
  },
  {
    path: FIELDS_PATH,
    title: "Form Configuration",
    description: "Form layouts and field configurations",
    readPermission: "portal.read",
    sectionLabel: "Organization Settings",
    rowId: "id",
    columns: portalColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListPortalFormsQuery),
      serverPagination: false,
      extractRows: (p: any) => (p?.data ?? []).map((form: any) => ({
        id: form.id,
        key: form.key,
        name: form.value?.name ?? form.key,
        entityType: form.value?.entityType ?? "-",
        isDefault: form.value?.isDefault === true,
        updatedAt: form.updatedAt,
      })),
    },
    searchable: (row: any) => `${row.name} ${row.entityType}`,
    pageSize: 20,
    detailPath: (row: any) => `${FIELDS_PATH}/${row.id}`,
    create: {
      title: "Create Form",
      description: "Create a new form configuration.",
      fields: [
        { key: "formKey", label: "Form key", type: "text", required: true },
        { key: "name", label: "Form name", type: "text", required: true },
        { key: "entityType", label: "Entity type", type: "text", required: true },
        { key: "isDefault", label: "Default form", type: "boolean" },
      ],
      permission: "portal.manage",
      useCreate: asMutationHook(usePutPortalFormMutation),
      buildBody: (values: Record<string, unknown>) => ({
        formKey: values.formKey,
        body: {
          form: {
            name: values.name,
            entityType: values.entityType,
            isDefault: values.isDefault === true,
          },
        },
      }),
      successMessage: "Form created",
    },
  },
  {
    path: PORTAL_PATH,
    title: "Organization Portal Configuration",
    description: "Employee center and portal settings",
    readPermission: "portal.read",
    sectionLabel: "Organization Settings",
    rowId: "key",
    columns: portalSettingsColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetPortalConfigQuery),
      serverPagination: false,
      extractRows: (p: any) => {
        const value = p?.data?.value;
        if (!value || typeof value !== "object" || Array.isArray(value)) return [];
        return Object.entries(value).map(([key, setting]) => ({ key, value: setting }));
      },
    },
    searchable: (row: any) => `${row.key}`,
    pageSize: 20,
    detailPath: (row: any) => `${PORTAL_PATH}/${row.key}`,
  },
];