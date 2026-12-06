import { describe, expect, it } from "vitest";
import { APPROVAL_MANAGEMENT_LISTS } from "../approvals";
import { EMAIL_NOTIFICATION_LISTS } from "../emailNotifications";
import { INTEGRATIONS_API_LISTS } from "../integrationsApi";
import { ITSM_CONFIGURATION_LISTS } from "../itsmConfiguration";
import { KNOWLEDGE_MANAGEMENT_LISTS } from "../knowledgeManagement";
import { CMDB_ASSET_MANAGEMENT_LISTS } from "../cmdbAssets";
import { PLATFORM_SETTINGS_LISTS } from "../platformSettings";
import { SERVICE_MANAGEMENT_LISTS } from "../serviceManagement";
import { SECURITY_AUDIT_LISTS } from "../securityAudit";
import { SLA_MANAGEMENT_LISTS } from "../slaManagement";
import { SUPPORT_MANAGEMENT_LISTS } from "../supportManagement";
import { WORKFLOW_MANAGEMENT_LISTS } from "../workflowManagement";
import { MY_ACCOUNT_PANELS } from "../myAccount";
import type { ResourceListConfig } from "../../components/resource/types";

function buildCreateBody(
  configs: ResourceListConfig[],
  path: string,
  values: Record<string, unknown>,
) {
  const create = configs.find((config) => config.path === path)?.create;
  if (!create) throw new Error(`Missing create form for ${path}`);
  return create.buildBody ? create.buildBody(values) : values;
}

describe("SaaS Admin create payloads", () => {
  it("loads and saves account notification preference as a boolean", () => {
    const profilePanel = MY_ACCOUNT_PANELS[0];
    const formValues = profilePanel.getValues({
      timezone: "UTC",
      locale: "en-US",
      emailNotifications: false,
    });

    expect(formValues.emailNotifications).toBe(false);
    expect(profilePanel.buildBody(formValues)).toMatchObject({
      emailNotifications: false,
    });
    expect(
      profilePanel.getValues({ timezone: "UTC", locale: "en-US" })
        .emailNotifications,
    ).toBe(true);
  });

  it("sends webhook event keys as arrays", () => {
    expect(
      buildCreateBody(INTEGRATIONS_API_LISTS, "/saas-admin/integrations-api/webhooks", {
        name: "Organization events",
        eventKeys: ["organization.created", "organization.suspended"],
      }),
    ).toMatchObject({
      eventKeys: ["organization.created", "organization.suspended"],
    });
  });

  it("parses provider, template and notification JSON fields", () => {
    expect(
      buildCreateBody(EMAIL_NOTIFICATION_LISTS, "/saas-admin/email-notifications/server-settings", {
        key: "smtp-primary",
        config: '{"host":"smtp.example.com","port":587}',
      }),
    ).toMatchObject({
      config: { host: "smtp.example.com", port: 587 },
    });

    expect(
      buildCreateBody(EMAIL_NOTIFICATION_LISTS, "/saas-admin/email-notifications/templates", {
        key: "ticket-created",
        variables: '[{"name":"requesterName","required":true}]',
      }),
    ).toMatchObject({
      variables: [{ name: "requesterName", required: true }],
    });

    expect(
      buildCreateBody(EMAIL_NOTIFICATION_LISTS, "/saas-admin/email-notifications/rules", {
        name: "Ticket notification",
        recipients: '{"roles":["support-agent"],"includeRequester":true}',
        conditions: '{"resourceTypes":["ticket"]}',
      }),
    ).toMatchObject({
      recipients: { roles: ["support-agent"], includeRequester: true },
      conditions: { resourceTypes: ["ticket"] },
    });
  });

  it("parses structured service, workflow, SLA and calendar definitions", () => {
    expect(
      buildCreateBody(SERVICE_MANAGEMENT_LISTS, "/saas-admin/service-management/templates", {
        key: "new-starter",
        definition: '{"fields":[{"key":"manager"}]}',
      }),
    ).toMatchObject({
      definition: { fields: [{ key: "manager" }] },
    });

    expect(
      buildCreateBody(WORKFLOW_MANAGEMENT_LISTS, "/saas-admin/workflow-management/builder", {
        key: "simple-flow",
        definition:
          '{"nodes":[{"id":"start","type":"START","name":"Start","next":["end"]},{"id":"end","type":"END","name":"End"}],"initialNodeId":"start"}',
      }),
    ).toMatchObject({
      definition: {
        nodes: [{ id: "start" }, { id: "end" }],
        initialNodeId: "start",
      },
    });

    expect(
      buildCreateBody(SLA_MANAGEMENT_LISTS, "/saas-admin/sla-management/policies", {
        key: "standard",
        serviceLevels: '[{"priority":"P1","responseMinutes":15}]',
      }),
    ).toMatchObject({
      serviceLevels: [{ priority: "P1", responseMinutes: 15 }],
    });

    expect(
      buildCreateBody(SERVICE_MANAGEMENT_LISTS, "/saas-admin/service-management/availability", {
        name: "Business hours",
        workingHours: '{"MONDAY":[{"start":"09:00","end":"17:00"}]}',
        holidays: '[{"date":"2026-01-01","name":"New Year"}]',
      }),
    ).toMatchObject({
      workingHours: { MONDAY: [{ start: "09:00", end: "17:00" }] },
      holidays: [{ date: "2026-01-01", name: "New Year" }],
    });
  });

  it("parses escalation actions and preserves selected approval role IDs", () => {
    expect(
      buildCreateBody(SLA_MANAGEMENT_LISTS, "/saas-admin/sla-management/escalation-rules", {
        name: "First response",
        trigger: "RESPONSE",
        thresholdMinutes: 15,
        actions: '{"notifyRoles":["support-agent"]}',
      }),
    ).toMatchObject({
      actions: { notifyRoles: ["support-agent"] },
    });

    expect(
      buildCreateBody(APPROVAL_MANAGEMENT_LISTS, "/saas-admin/approval-management/policies", {
        name: "Organization suspension",
        actionScope: "admin.organizations.suspend",
        approverRoleIds: ["role-1", "role-2"],
      }),
    ).toMatchObject({
      approverRoleIds: ["role-1", "role-2"],
    });

    expect(
      buildCreateBody(SUPPORT_MANAGEMENT_LISTS, "/saas-admin/support-management/escalation-policies", {
        name: "Urgent support",
        trigger: "RESPONSE",
        thresholdMinutes: 10,
        actions: '[{"type":"notify","role":"support-agent"}]',
      }),
    ).toMatchObject({
      actions: [{ type: "notify", role: "support-agent" }],
    });
  });

  it("includes the required policy, ITSM, CMDB and domain create fields", () => {
    expect(
      buildCreateBody(KNOWLEDGE_MANAGEMENT_LISTS, "/saas-admin/knowledge-management/settings", {
        name: "Review policy",
        settings: '{"requireReview":true}',
      }),
    ).toMatchObject({
      settings: { requireReview: true },
      name: "Review policy",
    });

    expect(
      buildCreateBody(ITSM_CONFIGURATION_LISTS, "/saas-admin/itsm-configuration/priority-status", {
        key: "urgent",
        name: "Urgent",
        rank: 1,
        settings: '{"color":"red"}',
      }),
    ).toMatchObject({
      settings: { color: "red" },
      rank: 1,
    });

    expect(
      buildCreateBody(CMDB_ASSET_MANAGEMENT_LISTS, "/saas-admin/cmdb-asset-management/ci-types", {
        key: "server",
        name: "Server",
        fields: '[{"key":"hostname","label":"Hostname","type":"string"}]',
      }),
    ).toMatchObject({
      fields: [{ key: "hostname", label: "Hostname", type: "string" }],
    });

    expect(
      buildCreateBody(SECURITY_AUDIT_LISTS, "/saas-admin/security-audit/policies", {
        name: "IP allowlist",
        policyType: "IP_ALLOWLIST",
        rules: '{"cidrs":["192.0.2.0/24"]}',
      }),
    ).toMatchObject({
      rules: { cidrs: ["192.0.2.0/24"] },
    });

    expect(
      buildCreateBody(PLATFORM_SETTINGS_LISTS, "/saas-admin/platform-settings/domains", {
        organizationId: "organization-1",
        domain: "help.example.com",
        type: "CUSTOM",
      }),
    ).toMatchObject({
      organizationId: "organization-1",
      body: { domain: "help.example.com", type: "CUSTOM" },
    });

    expect(
      buildCreateBody(SUPPORT_MANAGEMENT_LISTS, "/saas-admin/support-management/tickets", {
        subject: "Access request",
        description: "Please provision access.",
        requesterName: "Ada Lovelace",
        requesterEmail: "ada@example.com",
        tags: '["onboarding","access"]',
      }),
    ).toMatchObject({
      tags: ["onboarding", "access"],
    });
  });
});
