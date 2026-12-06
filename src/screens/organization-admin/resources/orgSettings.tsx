import type { ResourceListConfig, ConfigPanelConfig, ResourceQueryResult } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useGetOrganizationQuery,
  useUpdateOrganizationMutation,
  useGetOrganizationBrandingQuery,
  useUpdateOrganizationBrandingMutation,
  useGetOrganizationLocalizationQuery,
  useUpdateOrganizationLocalizationMutation,
  useGetOrganizationBusinessHoursQuery,
  useUpdateOrganizationBusinessHoursMutation,
} from "@services/organizationadmin";
import { useListSettingsQuery, usePutSettingMutation } from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const PROFILE_PATH = "/organization/organization-settings/organization-profile";
const BRANDING_PATH = "/organization/organization-settings/branding-and-logo";
const CONTACT_PATH = "/organization/organization-settings/organization-contact-details";
const LOCALE_PATH = "/organization/organization-settings/locale-and-language";
const TIMEZONE_PATH = "/organization/organization-settings/timezone-and-date-format";
const WORKING_HOURS_PATH = "/organization/organization-settings/working-days-and-hours";
const HOLIDAYS_PATH = "/organization/organization-settings/holiday-calendars";
const UPLOAD_PATH = "/organization/organization-settings/allowed-file-types-and-upload-limits";
const RETENTION_PATH = "/organization/organization-settings/data-retention-settings";
const FEATURES_PATH = "/organization/organization-settings/feature-availability";

const profileColumns: Column<any>[] = [
  { key: "field", header: "Field", render: (row: any) => row.field },
  { key: "value", header: "Value", render: (row: any) => row.value },
];

const brandingColumns: Column<any>[] = [
  { key: "field", header: "Setting", render: (row: any) => row.field },
  { key: "value", header: "Value", render: (row: any) => row.value },
];

export const orgSettingsConfigs: ResourceListConfig[] = [
  {
    path: PROFILE_PATH,
    title: "Organization Profile",
    description: "Basic organization information",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "field",
    columns: profileColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data;
        if (!data) return [];
        return [
          { field: "Name", value: data.name },
          { field: "Industry", value: data.industry || "-" },
          { field: "Website", value: data.website || "-" },
          { field: "Notes", value: data.notes || "-" },
          { field: "Primary Contact", value: data.primaryContactName || "-" },
          { field: "Contact Email", value: data.primaryContactEmail || "-" },
          { field: "Timezone", value: data.timezone || "-" },
          { field: "Locale", value: data.locale || "-" },
        ];
      },
    },
    pageSize: 20,
    create: {
      title: "Update Profile",
      description: "Update organization profile",
      permission: "organization.update",
      fields: [
        { key: "name", label: "Organization Name", type: "text" },
        { key: "industry", label: "Industry", type: "text" },
        { key: "website", label: "Website", type: "text" },
        { key: "notes", label: "Notes", type: "textarea" },
        { key: "primaryContactName", label: "Primary Contact Name", type: "text" },
        { key: "primaryContactEmail", label: "Contact Email", type: "text" },
        { key: "timezone", label: "Timezone", type: "text" },
        { key: "locale", label: "Locale", type: "text" },
      ],
      useCreate: asMutationHook(useUpdateOrganizationMutation),
      buildBody: (values: Record<string, unknown>) => values,
      successMessage: "Profile updated",
    },
  },
  {
    path: BRANDING_PATH,
    title: "Branding and Logo",
    description: "Organization branding and logo",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "field",
    columns: brandingColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationBrandingQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data;
        if (!data) return [];
        return [
          { field: "Logo", value: data.logoUrl ? "Uploaded" : "Not set" },
          { field: "Favicon", value: data.faviconUrl ? "Uploaded" : "Not set" },
          { field: "Primary Color", value: data.primaryColor || "#0066CC" },
          { field: "Secondary Color", value: data.secondaryColor || "#00AA55" },
          { field: "Accent Color", value: data.accentColor || "Not set" },
          { field: "Support URL", value: data.supportUrl || "Not set" },
        ];
      },
    },
    pageSize: 20,
    create: {
      title: "Update Branding",
      description: "Update branding and logo",
      permission: "organization.branding.manage",
      fields: [
        { key: "logoUrl", label: "Logo URL", type: "text" },
        { key: "faviconUrl", label: "Favicon URL", type: "text" },
        { key: "primaryColor", label: "Primary Color", type: "text" },
        { key: "secondaryColor", label: "Secondary Color", type: "text" },
        { key: "accentColor", label: "Accent Color", type: "text" },
        { key: "supportUrl", label: "Support URL", type: "text" },
      ],
      useCreate: asMutationHook(useUpdateOrganizationBrandingMutation),
      buildBody: (values: Record<string, unknown>) => values,
      successMessage: "Branding updated",
    },
  },
  {
    path: CONTACT_PATH,
    title: "Organization Contact Details",
    description: "Contact information for the organization",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "field",
    columns: profileColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data;
        if (!data) return [];
        return [
          { field: "Primary Contact", value: data.primaryContactName || "-" },
          { field: "Contact Email", value: data.primaryContactEmail || "-" },
        ];
      },
    },
    pageSize: 20,
    create: {
      title: "Update Contact Details",
      description: "Update contact information",
      permission: "organization.update",
      fields: [
        { key: "primaryContactName", label: "Primary Contact Name", type: "text" },
        { key: "primaryContactEmail", label: "Contact Email", type: "text" },
      ],
      useCreate: asMutationHook(useUpdateOrganizationMutation),
      buildBody: (values: Record<string, unknown>) => values,
      successMessage: "Contact details updated",
    },
  },
  {
    path: LOCALE_PATH,
    title: "Locale and Language",
    description: "Default locale and language settings",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "field",
    columns: profileColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationLocalizationQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data;
        if (!data) return [];
        return [
          { field: "Default Locale", value: data.defaultLocale || "en" },
          { field: "Supported Locales", value: data.supportedLocales?.join(", ") || "en" },
          { field: "Date Format", value: data.dateFormat || "MM/DD/YYYY" },
          { field: "Time Format", value: data.timeFormat || "12h" },
          { field: "Number Format", value: data.numberFormat || "1,234.56" },
        ];
      },
    },
    pageSize: 20,
    create: {
      title: "Update Localization",
      description: "Update locale and language settings",
      permission: "organization.localization.manage",
      fields: [
        { key: "defaultLocale", label: "Default Locale", type: "text", placeholder: "e.g. en-US" },
        { key: "supportedLocales", label: "Supported Locales", type: "text", placeholder: "Comma-separated" },
        { key: "dateFormat", label: "Date Format", type: "text" },
        { key: "timeFormat", label: "Time Format", type: "select", options: [
          { label: "12-hour", value: "12h" },
          { label: "24-hour", value: "24h" },
        ]},
        { key: "numberFormat", label: "Number Format", type: "text" },
      ],
      useCreate: asMutationHook(useUpdateOrganizationLocalizationMutation),
      buildBody: (values: Record<string, unknown>) => {
        const supportedLocales = String(values.supportedLocales ?? "")
          .split(",")
          .map((locale) => locale.trim())
          .filter(Boolean);
        return {
          defaultLocale: values.defaultLocale,
          supportedLocales: supportedLocales.length ? supportedLocales : undefined,
          dateFormat: values.dateFormat,
          timeFormat: values.timeFormat,
          numberFormat: values.numberFormat,
        };
      },
      successMessage: "Localization updated",
    },
  },
  {
    path: TIMEZONE_PATH,
    title: "Timezone and Date Format",
    description: "Timezone and date/time format settings",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "field",
    columns: profileColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationLocalizationQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data;
        if (!data) return [];
        return [
          { field: "Timezone", value: data.defaultTimezone || "UTC" },
          { field: "Date Format", value: data.dateFormat || "MM/DD/YYYY" },
          { field: "Time Format", value: data.timeFormat || "12h" },
        ];
      },
    },
    pageSize: 20,
    create: {
      title: "Update Timezone Settings",
      description: "Update timezone and date format",
      permission: "organization.localization.manage",
      fields: [
        { key: "defaultTimezone", label: "Timezone", type: "text", placeholder: "e.g. America/New_York" },
        { key: "dateFormat", label: "Date Format", type: "text" },
        { key: "timeFormat", label: "Time Format", type: "select", options: [
          { label: "12-hour", value: "12h" },
          { label: "24-hour", value: "24h" },
        ]},
      ],
      useCreate: asMutationHook(useUpdateOrganizationLocalizationMutation),
      buildBody: (values: Record<string, unknown>) => values,
      successMessage: "Timezone settings updated",
    },
  },
  {
    path: WORKING_HOURS_PATH,
    title: "Working Days and Hours",
    description: "Business hours and working days",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "day",
    columns: [
      { key: "day", header: "Day", render: (row: any) => row.day },
      { key: "start", header: "Start", render: (row: any) => row.start || "Closed" },
      { key: "end", header: "End", render: (row: any) => row.end || "Closed" },
      { key: "isWorking", header: "Working Day", render: (row: any) => row.isWorking ? "Yes" : "No" },
    ],
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationBusinessHoursQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const schedule = payload?.data?.schedule;
        if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) {
          return [];
        }
        return Object.entries(schedule).map(([day, hours]) => {
          const value =
            hours && typeof hours === "object"
              ? (hours as Record<string, unknown>)
              : {};
          return {
            day,
            start: value.start,
            end: value.end,
            isWorking: value.enabled === true,
          };
        });
      },
    },
    pageSize: 20,
    create: {
      title: "Update Business Hours",
      description: "Update working days and hours",
      permission: "organization.business_hours.manage",
      fields: [
        { key: "timezone", label: "Timezone", type: "text" },
        {
          key: "schedule",
          label: "Schedule (JSON object)",
          type: "textarea",
          required: true,
          placeholder: '{"monday":{"enabled":true,"start":"09:00","end":"17:00"}}',
        },
      ],
      useCreate: asMutationHook(useUpdateOrganizationBusinessHoursMutation),
      buildBody: (values: Record<string, unknown>) => {
        let schedule: unknown;
        try {
          schedule = JSON.parse(String(values.schedule ?? ""));
        } catch {
          throw new Error("Business-hours schedule must be valid JSON.");
        }
        if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) {
          throw new Error("Business-hours schedule must be a JSON object.");
        }
        return { timezone: values.timezone, schedule };
      },
      successMessage: "Business hours updated",
    },
  },
  {
    path: HOLIDAYS_PATH,
    title: "Holiday Calendars",
    description: "Organization holiday calendars",
    readPermission: "organization.read",
    sectionLabel: "Organization Settings",
    rowId: "id",
    columns: [
      { key: "name", header: "Holiday", render: (row: any) => row.name },
      { key: "date", header: "Date", render: (row: any) => row.date ? new Date(row.date).toLocaleDateString() : "-" },
      { key: "recurring", header: "Recurring", render: (row: any) => row.recurring ? "Yes" : "No" },
      statusColumn<any>("status"),
    ],
    source: {
      kind: "api",
      useList: asQueryHook(useGetOrganizationBusinessHoursQuery),
      serverPagination: true,
      extractRows: (payload: any) => payload?.data?.holidays ?? [],
      extractTotal: (payload: any) => payload?.meta?.total,
    },
    pageSize: 20,
  },
];

function settingsValuePanel(key: string) {
  return {
    useGet: (): ResourceQueryResult => {
      const result = useListSettingsQuery({ prefix: key, limit: 200 });
      const rows = (
        result.data as
          | { data?: Array<{ key: string; value: unknown }> }
          | undefined
      )?.data;
      const row = rows?.find((entry) => entry.key === key);
      return {
        data: row ? { data: row.value } : undefined,
        isLoading: result.isLoading,
        error: result.error,
        refetch: result.refetch,
      };
    },
    getValues: (payload: unknown): Record<string, unknown> =>
      payload && typeof payload === "object"
        ? (payload as Record<string, unknown>)
        : {},
    buildBody: (values: Record<string, unknown>) => ({ key, value: values }),
  };
}

export const orgSettingsPanelConfigs: ConfigPanelConfig[] = [
  {
    path: UPLOAD_PATH,
    title: "Allowed File Types and Upload Limits",
    description: "Configure file upload restrictions",
    readPermission: "settings.read",
    updatePermission: "settings.manage",
    sectionLabel: "Organization Settings",
    fields: [
      { key: "allowedTypes", label: "Allowed Types", type: "text", placeholder: "Comma-separated MIME types" },
      { key: "maxFileSize", label: "Max File Size (MB)", type: "number" },
      { key: "maxFiles", label: "Max Files per Upload", type: "number" },
    ],
    ...settingsValuePanel("fileUpload"),
    useUpdate: asMutationHook(usePutSettingMutation),
    saveLabel: "Save Upload Settings",
    savedMessage: "Upload settings saved",
  },
  {
    path: RETENTION_PATH,
    title: "Data Retention Settings",
    description: "Configure data retention policies",
    readPermission: "settings.read",
    updatePermission: "settings.manage",
    sectionLabel: "Organization Settings",
    fields: [
      { key: "ticketRetentionDays", label: "Ticket Retention (days)", type: "number" },
      { key: "auditRetentionDays", label: "Audit Log Retention (days)", type: "number" },
      { key: "attachmentRetentionDays", label: "Attachment Retention (days)", type: "number" },
      { key: "autoDelete", label: "Auto-delete Expired", type: "boolean" },
    ],
    ...settingsValuePanel("dataRetention"),
    useUpdate: asMutationHook(usePutSettingMutation),
    saveLabel: "Save Retention",
    savedMessage: "Retention settings saved",
  },
  {
    path: FEATURES_PATH,
    title: "Feature Availability",
    description: "Enable/disable features for your organization",
    readPermission: "settings.read",
    updatePermission: "settings.manage",
    sectionLabel: "Organization Settings",
    fields: [
      { key: "incidentManagement", label: "Incident Management", type: "boolean" },
      { key: "problemManagement", label: "Problem Management", type: "boolean" },
      { key: "changeManagement", label: "Change Management", type: "boolean" },
      { key: "requestManagement", label: "Request Management", type: "boolean" },
      { key: "knowledgeManagement", label: "Knowledge Management", type: "boolean" },
      { key: "assetManagement", label: "Asset Management", type: "boolean" },
      { key: "serviceCatalog", label: "Service Catalog", type: "boolean" },
      { key: "workflowAutomation", label: "Workflow Automation", type: "boolean" },
      { key: "slaManagement", label: "SLA Management", type: "boolean" },
      { key: "reporting", label: "Reporting & Analytics", type: "boolean" },
    ],
    ...settingsValuePanel("featureAvailability"),
    useUpdate: asMutationHook(usePutSettingMutation),
    saveLabel: "Save Features",
    savedMessage: "Feature settings saved",
  },
];

