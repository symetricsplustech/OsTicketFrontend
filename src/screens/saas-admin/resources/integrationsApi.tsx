import {
  Network,
  Globe,
  ClipboardList,
  RotateCw,
  Power,
  PowerOff,
  Send,
} from "lucide-react";
import {
  asQueryHook,
  asMutationHook,
  VARIANT_FROM_STATUS,
} from "../components/resource/types";
import type {
  ResourceListConfig,
  ConfigPanelConfig,
  RevealPayload,
} from "../components/resource/types";
import { mutationBody } from "../components/resource/helpers";
import { textCol, statusCol, dateCol } from "./columns";
import {
  useListIntegrationsQuery,
  useCreateIntegrationMutation,
  useTestIntegrationMutation,
  useEnableIntegrationMutation,
  useDisableIntegrationMutation,
  useListWebhooksQuery,
  useCreateWebhookMutation,
  useEnableWebhookMutation,
  useDisableWebhookMutation,
  useTestWebhookMutation,
  useRotateWebhookSecretMutation,
  useGetSecuritySettingsQuery,
  useUpdateSecuritySettingsMutation,
} from "@services/saasadmin";

function secretReveal(
  title: string,
  label: string,
): (result: unknown) => RevealPayload | null {
  return (result) => {
    const body = mutationBody(result);
    const secret = String(body.secret ?? "");
    if (!secret) return null;
    return {
      title,
      fields: [{ label, value: secret, masked: true }],
      warning: "Copy this value now — it will not be shown again.",
    };
  };
}

const SECTION = "Integrations & API";

export const INTEGRATIONS_API_LISTS: ResourceListConfig[] = [
  {
    path: "/saas-admin/integrations-api/directory",
    title: "Integration Directory",
    description: "Third-party integrations available on the platform.",
    sectionLabel: SECTION,
    rowId: "integrationId",
    source: { kind: "api", useList: asQueryHook(useListIntegrationsQuery) },
    columns: [
      {
        key: "key",
        header: "Key",
        render: (r) => (
          <span className="font-mono text-xs">
            {String(r.key ?? r.id ?? "—")}
          </span>
        ),
      },
      textCol("name", "Integration"),
      textCol("provider", "Provider"),
      textCol("category", "Category"),
      statusCol("status", "Status", (r) =>
        VARIANT_FROM_STATUS(String(r.status)),
      ),
      textCol("configured", "Configured"),
    ],
    searchable: (r) => `${r.name} ${r.key} ${r.provider} ${r.category}`,
    actions: [
      {
        label: "Test",
        icon: <Send className="h-3.5 w-3.5" />,
        useAction: asMutationHook(useTestIntegrationMutation),
        buildArg: (row) => String(row.integrationId ?? row.id),
        successMessage: "Connection test completed.",
      },
      {
        label: "Enable",
        icon: <Power className="h-3.5 w-3.5" />,
        useAction: asMutationHook(useEnableIntegrationMutation),
        buildArg: (row) => String(row.integrationId ?? row.id),
        successMessage: "Integration enabled.",
        show: (row) =>
          String(row.status ?? "").toUpperCase() === "DISABLED" &&
          !row.isEnabled,
      },
      {
        label: "Disable",
        icon: <PowerOff className="h-3.5 w-3.5" />,
        variant: "danger",
        useAction: asMutationHook(useDisableIntegrationMutation),
        buildArg: (row) => String(row.integrationId ?? row.id),
        confirm: (row) =>
          `Disable the integration "${row.name}"? Connected features will stop syncing.`,
        successMessage: "Integration disabled.",
        show: (row) => row.status === "ENABLED" || Boolean(row.isEnabled),
      },
    ],
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { value: "ENABLED", label: "Enabled" },
          { value: "DISABLED", label: "Disabled" },
          { value: "UNCONFIGURED", label: "Unconfigured" },
        ],
        placeholder: "All statuses",
      },
    ],
    create: {
      title: "Add Integration",
      fields: [
        { key: "key", label: "Key", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "provider", label: "Provider", type: "text", required: true },
        { key: "category", label: "Category", type: "text" },
        { key: "description", label: "Description", type: "textarea" },
        {
          key: "config",
          label: "Configuration (JSON)",
          type: "json",
          jsonShape: "object",
          help: "Optional non-empty JSON object. Do not enter secrets here.",
          placeholder: '{"endpoint":"https://api.example.com"}',
        },
        {
          key: "isEnabled",
          label: "Enabled",
          type: "boolean",
          defaultValue: false,
        },
      ],
      useCreate: asMutationHook(useCreateIntegrationMutation),
      buildBody: (values) => ({
        ...values,
        ...(typeof values.config === "string" && values.config.trim()
          ? { config: JSON.parse(values.config) }
          : {}),
      }),
    },
    stats: [
      {
        key: "total",
        label: "Integrations",
        compute: (rows) => rows.length,
        icon: <Network className="h-5 w-5" />,
      },
      {
        key: "enabled",
        label: "Enabled",
        compute: (rows) =>
          rows.filter((r) => r.status === "ENABLED" || r.isEnabled).length,
        color: "success",
        icon: <Network className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/integrations-api/webhooks",
    title: "Webhooks",
    description: "Outbound webhook subscriptions with delivery retries.",
    sectionLabel: SECTION,
    rowId: "webhookId",
    source: { kind: "api", useList: asQueryHook(useListWebhooksQuery) },
    columns: [
      textCol("name", "Webhook"),
      textCol("url", "URL"),
      textCol("eventKeys", "Events"),
      textCol("failureCount", "Failures"),
      dateCol("lastDeliveryAt", "Last Delivery"),
      textCol("isEnabled", "Enabled"),
    ],
    searchable: (r) => `${r.name} ${r.url}`,
    actions: [
      {
        label: "Send Test",
        icon: <Send className="h-3.5 w-3.5" />,
        useAction: asMutationHook(useTestWebhookMutation),
        buildArg: (row) => String(row.webhookId ?? row.id),
        successMessage: "Test delivery queued.",
        show: (row) => Boolean(row.isEnabled),
      },
      {
        label: "Enable",
        icon: <Power className="h-3.5 w-3.5" />,
        useAction: asMutationHook(useEnableWebhookMutation),
        buildArg: (row) => String(row.webhookId ?? row.id),
        successMessage: "Webhook enabled.",
        show: (row) => !row.isEnabled,
      },
      {
        label: "Disable",
        icon: <PowerOff className="h-3.5 w-3.5" />,
        variant: "danger",
        useAction: asMutationHook(useDisableWebhookMutation),
        buildArg: (row) => String(row.webhookId ?? row.id),
        confirm: (row) =>
          `Disable the webhook "${row.name}"? No events will be delivered until it is re-enabled.`,
        successMessage: "Webhook disabled.",
        show: (row) => Boolean(row.isEnabled),
      },
      {
        label: "Rotate Secret",
        icon: <RotateCw className="h-3.5 w-3.5" />,
        useAction: asMutationHook(useRotateWebhookSecretMutation),
        buildArg: (row) => String(row.webhookId ?? row.id),
        confirm: (row) =>
          `Rotate the signing secret for "${row.name}"? Update the receiver before the next delivery.`,
        successMessage: "Webhook secret rotated.",
        reveal: secretReveal("Webhook Secret Rotated", "Signing Secret"),
      },
    ],
    create: {
      title: "Create Webhook",
      fields: [
        { key: "name", label: "Name", type: "text", required: true },
        {
          key: "description",
          label: "Description",
          type: "textarea",
        },
        {
          key: "url",
          label: "Destination URL",
          type: "text",
          required: true,
          placeholder: "https://hooks.example.com/events",
        },
        {
          key: "eventKeys",
          label: "Event Keys",
          type: "multiselect",
          optionsSource: "webhook-event-keys",
          required: true,
          help: "Select one or more events subscribed by this endpoint.",
        },
        {
          key: "isEnabled",
          label: "Enabled",
          type: "boolean",
          defaultValue: true,
        },
      ],
      useCreate: asMutationHook(useCreateWebhookMutation),
      buildBody: (values) => ({
        ...values,
        eventKeys: Array.isArray(values.eventKeys) ? values.eventKeys : [],
      }),
      successMessage: "Webhook created.",
      reveal: secretReveal("Webhook Created", "Signing Secret"),
    },
    stats: [
      {
        key: "total",
        label: "Webhooks",
        compute: (rows) => rows.length,
        icon: <Globe className="h-5 w-5" />,
      },
      {
        key: "enabled",
        label: "Enabled",
        compute: (rows) => rows.filter((r) => r.isEnabled).length,
        color: "success",
        icon: <Globe className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/integrations-api/logs",
    title: "Integration Logs",
    description: "Integration connectivity, test results and recent activity.",
    sectionLabel: SECTION,
    rowId: "integrationId",
    source: { kind: "api", useList: asQueryHook(useListIntegrationsQuery) },
    columns: [
      textCol("name", "Integration"),
      textCol("provider", "Provider"),
      statusCol("status", "Status", (r) =>
        VARIANT_FROM_STATUS(String(r.status)),
      ),
      dateCol("lastTestedAt", "Last Tested"),
      textCol("lastTestResult", "Result"),
    ],
    searchable: (r) => `${r.name} ${r.provider}`,
    stats: [
      {
        key: "total",
        label: "Integrations",
        compute: (rows) => rows.length,
        icon: <ClipboardList className="h-5 w-5" />,
      },
      {
        key: "error",
        label: "Error",
        compute: (rows) => rows.filter((r) => r.status === "ERROR").length,
        color: "danger",
        icon: <ClipboardList className="h-5 w-5" />,
      },
    ],
  },
];

export const INTEGRATIONS_API_PANELS: ConfigPanelConfig[] = [
  {
    path: "/saas-admin/integrations-api/sso",
    title: "SSO Configuration",
    description:
      "Security settings that govern single sign-on and session policy.",
    sectionLabel: SECTION,
    fields: [
      {
        key: "passwordPolicy",
        label: "Password Policy",
        type: "json",
        jsonShape: "object",
        allowEmptyJson: true,
      },
      {
        key: "sessionTimeoutMinutes",
        label: "Session Timeout (min)",
        type: "number",
      },
      {
        key: "requireMfaForStaff",
        label: "Require MFA for Staff",
        type: "boolean",
      },
      { key: "ipAllowlist", label: "IP Allowlist", type: "textarea" },
    ],
    useGet: asQueryHook(useGetSecuritySettingsQuery),
    useUpdate: asMutationHook(useUpdateSecuritySettingsMutation),
    getValues: (payload) => {
      const value = (payload &&
        typeof payload === "object" &&
        (payload as { data?: unknown }).data) as
        Record<string, unknown> | undefined;
      return {
        passwordPolicy:
          typeof value?.passwordPolicy === "string"
            ? value.passwordPolicy
            : JSON.stringify(value?.passwordPolicy ?? {}, null, 2),
        sessionTimeoutMinutes: Number(value?.sessionTimeoutMinutes ?? 60),
        requireMfaForStaff: Boolean(value?.requireMfaForStaff),
        ipAllowlist: Array.isArray(value?.ipAllowlist)
          ? (value?.ipAllowlist as string[]).join(", ")
          : String(value?.ipAllowlist ?? ""),
      };
    },
    buildBody: (values) => {
      const sessionTimeoutMinutes = String(
        values.sessionTimeoutMinutes ?? "",
      ).trim();
      return {
        ...(String(values.passwordPolicy ?? "").trim()
          ? { passwordPolicy: JSON.parse(String(values.passwordPolicy)) }
          : {}),
        ...(sessionTimeoutMinutes
          ? { sessionTimeoutMinutes: Number(sessionTimeoutMinutes) }
          : {}),
        requireMfaForStaff: Boolean(values.requireMfaForStaff),
        ipAllowlist: String(values.ipAllowlist ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
    },
    savedMessage: "SSO settings saved.",
  },
];
