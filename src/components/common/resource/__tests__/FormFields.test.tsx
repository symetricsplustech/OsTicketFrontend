import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FieldInput, validateRequiredFields } from "../FormFields";

vi.mock("@services/saasadmin", () => ({
  useListOrganizationsQuery: () => ({ data: { data: [] }, isLoading: false }),
  useListServiceCategoriesQuery: () => ({
    data: { data: [{ id: "service-category-1", name: "Platform" }] },
    isLoading: false,
  }),
  useListServicesQuery: () => ({
    data: { data: [{ id: "service-1", name: "Identity Service" }] },
    isLoading: false,
  }),
  useListRolesQuery: () => ({
    data: { data: [{ id: "role-1", name: "Approver" }] },
    isLoading: false,
  }),
  useListEmailTemplatesQuery: () => ({
    data: { data: [{ id: "template-1", name: "Request Update" }] },
    isLoading: false,
  }),
  useListSlaPoliciesQuery: () => ({
    data: { data: [{ id: "sla-1", name: "Priority One" }] },
    isLoading: false,
  }),
  useListKnowledgeCategoriesQuery: () => ({
    data: { data: [{ id: "knowledge-category-1", name: "Operations" }] },
    isLoading: false,
  }),
  useListCiTypesQuery: () => ({
    data: { data: [{ id: "ci-type-1", key: "server", name: "Server" }] },
    isLoading: false,
  }),
  useListAssetCategoriesQuery: () => ({
    data: { data: [{ id: "asset-category-1", name: "Laptop" }] },
    isLoading: false,
  }),
  useListItsmCategoriesQuery: () => ({
    data: { data: [{ id: "itsm-category-1", name: "Access" }] },
    isLoading: false,
  }),
  useListWebhookEventKeysQuery: () => ({
    data: { data: [{ key: "organization.created", name: "organization.created" }] },
    isLoading: false,
  }),
}));

vi.mock("@services/organizationadmin", () => ({
  useListCatalogCategoryQuery: () => ({
    data: { data: [{ id: "cat-1", name: "Hardware" }] },
    isLoading: false,
  }),
  useListDepartmentQuery: () => ({ data: { data: [] }, isLoading: false }),
  useListLocationQuery: () => ({ data: { data: [] }, isLoading: false }),
  useListTeamQuery: () => ({
    data: { data: [{ id: "team-1", name: "Service Desk" }] },
    isLoading: false,
  }),
  useListUsersQuery: () => ({ data: { data: [] }, isLoading: false }),
  useListNotificationTemplateQuery: () => ({
    data: {
      data: [
        {
          id: "org-template-1",
          name: "Incident Created",
          channel: "EMAIL",
          status: "ACTIVE",
          isEnabled: true,
        },
        {
          id: "org-template-disabled",
          name: "Disabled Template",
          channel: "EMAIL",
          status: "INACTIVE",
          isEnabled: false,
        },
      ],
    },
    isLoading: false,
  }),
}));

describe("dynamic reference form fields", () => {
  it("loads catalog categories from the organization API", () => {
    render(
      <FieldInput
        field={{
          key: "categoryId",
          label: "Category",
          type: "select",
          optionsSource: "catalog-categories",
        }}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Hardware" })).toHaveValue(
      "cat-1",
    );
  });

  it("loads teams from the organization API", () => {
    render(
      <FieldInput
        field={{
          key: "fulfillmentTeamId",
          label: "Fulfillment team",
          type: "select",
          optionsSource: "teams",
        }}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Service Desk" })).toHaveValue(
      "team-1",
    );
  });

  it("loads only active organization notification email templates", () => {
    render(
      <FieldInput
        field={{
          key: "templateId",
          label: "Email template",
          type: "select",
          optionsSource: "organization-notification-templates",
        }}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Incident Created" })).toHaveValue(
      "org-template-1",
    );
    expect(
      screen.queryByRole("option", { name: "Disabled Template" }),
    ).not.toBeInTheDocument();
  });

  it("loads platform service categories from the SaaS Admin API", () => {
    render(
      <FieldInput
        field={{
          key: "categoryId",
          label: "Service category",
          type: "select",
          optionsSource: "service-categories",
        }}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Platform" })).toHaveValue(
      "service-category-1",
    );
  });

  it("loads platform roles for multi-select approval routing", () => {
    render(
      <FieldInput
        field={{
          key: "approverRoleIds",
          label: "Approver Roles",
          type: "multiselect",
          optionsSource: "platform-roles",
        }}
        value={[]}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Approver" })).toHaveValue(
      "role-1",
    );
  });

  it("loads webhook event subscriptions from the platform API", () => {
    render(
      <FieldInput
        field={{
          key: "eventKeys",
          label: "Event Keys",
          type: "multiselect",
          optionsSource: "webhook-event-keys",
        }}
        value={[]}
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("option", { name: "organization.created" }),
    ).toHaveValue("organization.created");
  });

  it("uses backend CI type keys for relationship references", () => {
    render(
      <FieldInput
        field={{
          key: "sourceTypeKey",
          label: "Source CI Type",
          type: "select",
          optionsSource: "ci-types",
          optionValueField: "key",
        }}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Server" })).toHaveValue(
      "server",
    );
  });

  it("loads parent classification categories from the SaaS Admin API", () => {
    render(
      <FieldInput
        field={{
          key: "parentId",
          label: "Parent Category",
          type: "select",
          optionsSource: "itsm-categories",
        }}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("option", { name: "Access" })).toHaveValue(
      "itsm-category-1",
    );
  });

  it("validates JSON fields as non-empty objects before submission", () => {
    const fields = [
      { key: "definition", label: "Definition", type: "json" as const, required: true },
    ];

    expect(
      validateRequiredFields(fields, { definition: "{invalid" }),
    ).toEqual({ definition: "Definition must be valid JSON" });
    expect(
      validateRequiredFields(fields, { definition: "[]" }),
    ).toEqual({ definition: "Definition must be a non-empty JSON object" });
    expect(
      validateRequiredFields(fields, { definition: '{"fields":[]}' }),
    ).toEqual({});
  });

  it("validates JSON array fields against their declared shape", () => {
    const fields = [
      {
        key: "serviceLevels",
        label: "Service Levels",
        type: "json" as const,
        jsonShape: "array" as const,
        required: true,
      },
    ];

    expect(
      validateRequiredFields(fields, { serviceLevels: '{"P1":15}' }),
    ).toEqual({
      serviceLevels: "Service Levels must be a non-empty JSON array",
    });
    expect(
      validateRequiredFields(fields, {
        serviceLevels: '[{"priority":"P1","responseMinutes":15}]',
      }),
    ).toEqual({});
  });

  it("allows empty JSON objects when the backend schema permits them", () => {
    const fields = [
      {
        key: "passwordPolicy",
        label: "Password Policy",
        type: "json" as const,
        jsonShape: "object" as const,
        allowEmptyJson: true,
      },
    ];

    expect(
      validateRequiredFields(fields, { passwordPolicy: "{}" }),
    ).toEqual({});
  });
});
