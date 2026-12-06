import {
  ShieldCheck,
  Target,
  AlertTriangle,
  Activity,
  Power,
  PowerOff,
} from "lucide-react";
import {
  asQueryHook,
  asMutationHook,
  VARIANT_FROM_STATUS,
} from "../components/resource/types";
import type { ResourceListConfig } from "../components/resource/types";
import { textCol, statusCol } from "./columns";
import {
  useListSlaPoliciesQuery,
  useCreateSlaPolicyMutation,
  useEnableSlaPolicyMutation,
  useDisableSlaPolicyMutation,
  useListEscalationRulesQuery,
  useCreateEscalationRuleMutation,
} from "@services/saasadmin";

const SECTION = "Platform SLA Policies";

export const SLA_MANAGEMENT_LISTS: ResourceListConfig[] = [
  {
    path: "/saas-admin/sla-management/policies",
    title: "SLA Policies",
    description: "Platform-wide SLA policies applied to organization assignments.",
    sectionLabel: SECTION,
    rowId: "policyId",
    source: { kind: "api", useList: asQueryHook(useListSlaPoliciesQuery) },
    columns: [
      {
        key: "key",
        header: "Key",
        render: (r) => (
          <span className="font-mono text-xs">{String(r.key ?? "—")}</span>
        ),
      },
      textCol("name", "Name"),
      statusCol("status", "Status", (r) =>
        VARIANT_FROM_STATUS(String(r.status)),
      ),
      textCol("serviceLevels", "Service Levels"),
      textCol("_count.escalationRules", "Escalation Rules"),
    ],
    searchable: (r) => `${r.name} ${r.key}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { value: "ENABLED", label: "Enabled" },
          { value: "DISABLED", label: "Disabled" },
          { value: "DRAFT", label: "Draft" },
        ],
        placeholder: "All statuses",
      },
    ],
    create: {
      title: "Create SLA Policy",
      fields: [
        { key: "key", label: "Key", type: "text", required: true },
        { key: "name", label: "Name", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        {
          key: "serviceLevels",
          label: "Service Levels (JSON array)",
          type: "json",
          jsonShape: "array",
          required: true,
          placeholder:
            '[{"priority":"P1","responseMinutes":15,"resolutionMinutes":240}]',
          help: "Add at least one priority with a positive response time; resolution time is optional.",
        },
        {
          key: "settings",
          label: "Settings (JSON)",
          type: "json",
          jsonShape: "object",
          allowEmptyJson: true,
        },
      ],
      useCreate: asMutationHook(useCreateSlaPolicyMutation),
      buildBody: (values) => ({
        ...values,
        serviceLevels: JSON.parse(String(values.serviceLevels)),
        ...(typeof values.settings === "string" && values.settings.trim()
          ? { settings: JSON.parse(values.settings) }
          : {}),
      }),
    },
    actions: [
      {
        label: "Enable",
        icon: <Power className="h-3.5 w-3.5" />,
        useAction: asMutationHook(useEnableSlaPolicyMutation),
        buildArg: (row) => String(row.policyId ?? row.id),
        confirm: (row) =>
          `Enable SLA policy "${row.name}"? It will apply to assigned organizations.`,
        successMessage: "Policy enabled.",
        show: (row) => String(row.status ?? "").toUpperCase() !== "ENABLED",
      },
      {
        label: "Disable",
        icon: <PowerOff className="h-3.5 w-3.5" />,
        variant: "danger",
        useAction: asMutationHook(useDisableSlaPolicyMutation),
        buildArg: (row) => String(row.policyId ?? row.id),
        confirm: (row) =>
          `Disable SLA policy "${row.name}"? Assigned organizations will lose these targets.`,
        successMessage: "Policy disabled.",
        show: (row) => String(row.status ?? "").toUpperCase() === "ENABLED",
      },
    ],
    stats: [
      {
        key: "total",
        label: "Policies",
        compute: (rows) => rows.length,
        icon: <ShieldCheck className="h-5 w-5" />,
      },
      {
        key: "enabled",
        label: "Enabled",
        compute: (rows) => rows.filter((r) => r.status === "ENABLED").length,
        color: "success",
        icon: <ShieldCheck className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/sla-management/targets",
    title: "SLA Targets",
    description: "SLA service levels define response and resolution targets.",
    sectionLabel: SECTION,
    rowId: "policyId",
    source: { kind: "api", useList: asQueryHook(useListSlaPoliciesQuery) },
    columns: [
      textCol("name", "Policy"),
      statusCol("status", "Status", (r) =>
        VARIANT_FROM_STATUS(String(r.status)),
      ),
      textCol("serviceLevels", "Targets"),
      textCol("settings", "Settings"),
    ],
    searchable: (r) => `${r.name} ${r.key}`,
    stats: [
      {
        key: "total",
        label: "Policies",
        compute: (rows) => rows.length,
        icon: <Target className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/sla-management/escalation-rules",
    title: "Escalation Rules",
    description:
      "Rules that escalate work items when SLA thresholds are breached.",
    sectionLabel: SECTION,
    rowId: "ruleId",
    source: { kind: "api", useList: asQueryHook(useListEscalationRulesQuery) },
    columns: [
      textCol("name", "Rule"),
      textCol("slaPolicy.name", "SLA Policy"),
      textCol("trigger", "Trigger"),
      textCol("thresholdMinutes", "Threshold (min)"),
      textCol("actions", "Actions"),
      textCol("isEnabled", "Enabled"),
    ],
    searchable: (r) => `${r.name} ${r.trigger}`,
    create: {
      title: "Create Escalation Rule",
      fields: [
        { key: "name", label: "Name", type: "text", required: true },
        {
          key: "slaPolicyId",
          label: "SLA Policy (optional)",
          type: "select",
          optionsSource: "sla-policies",
        },
        {
          key: "trigger",
          label: "Trigger",
          type: "select",
          required: true,
          options: [
            { value: "RESPONSE", label: "Response" },
            { value: "RESOLUTION", label: "Resolution" },
          ],
        },
        {
          key: "thresholdMinutes",
          label: "Threshold (minutes)",
          type: "number",
          required: true,
          placeholder: "15",
        },
        {
          key: "actions",
          label: "Actions (JSON)",
          type: "json",
          jsonShape: "any",
          required: true,
          placeholder: '{"notifyRoles":["platform-owner"]}',
        },
        {
          key: "isEnabled",
          label: "Enabled",
          type: "boolean",
          defaultValue: true,
        },
        {
          key: "sortOrder",
          label: "Sort Order",
          type: "number",
          defaultValue: 0,
        },
      ],
      useCreate: asMutationHook(useCreateEscalationRuleMutation),
      buildBody: (values) => ({
        ...values,
        actions: JSON.parse(String(values.actions)),
      }),
    },
    stats: [
      {
        key: "total",
        label: "Rules",
        compute: (rows) => rows.length,
        icon: <AlertTriangle className="h-5 w-5" />,
      },
      {
        key: "enabled",
        label: "Enabled",
        compute: (rows) => rows.filter((r) => r.isEnabled).length,
        color: "success",
        icon: <AlertTriangle className="h-5 w-5" />,
      },
    ],
  },
  {
    path: "/saas-admin/sla-management/breaches",
    title: "SLA Breach Monitoring",
    description:
      "Escalation rules drive detection and handling of SLA breaches.",
    sectionLabel: SECTION,
    rowId: "ruleId",
    source: { kind: "api", useList: asQueryHook(useListEscalationRulesQuery) },
    columns: [
      textCol("name", "Rule"),
      textCol("slaPolicy.name", "SLA Policy"),
      textCol("thresholdMinutes", "Threshold (min)"),
      textCol("actions", "On breach"),
      textCol("isEnabled", "Enabled"),
    ],
    searchable: (r) => `${r.name} ${r.trigger}`,
    stats: [
      {
        key: "total",
        label: "Rules",
        compute: (rows) => rows.length,
        icon: <Activity className="h-5 w-5" />,
      },
      {
        key: "enabled",
        label: "Active",
        compute: (rows) => rows.filter((r) => r.isEnabled).length,
        color: "success",
        icon: <Activity className="h-5 w-5" />,
      },
    ],
  },
];
