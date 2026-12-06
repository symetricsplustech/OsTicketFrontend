import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CatalogDetailScreen from "../CatalogDetailScreen";

const mocks = vi.hoisted(() => ({
  status: "DRAFT",
  update: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  publish: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  retire: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@components/common/PermissionGate", () => ({
  PermissionGate: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@services/organizationadmin/catalogApi", () => ({
  useGetCatalogItemQuery: () => ({
    data: {
      data: {
        id: "catalog-1",
        name: "Account setup",
        slug: "account-setup",
        categoryId: "category-1",
        category: { id: "category-1", name: "Access" },
        shortDescription: "Create an account",
        description: "Account provisioning request",
        itemType: "SERVICE",
        price: 25,
        currency: "USD",
        fulfillmentTeamId: "team-1",
        approvalRequired: true,
        formSchema: { fields: [] },
        tags: ["access", "onboarding"],
        status: mocks.status,
        currentVersion: 1,
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useListCatalogCategoryQuery: () => ({
    data: { data: [{ id: "category-1", name: "Access" }] },
    isLoading: false,
    error: undefined,
  }),
  useListCatalogItemVersionsQuery: () => ({
    data: { data: [] },
    isLoading: false,
    error: undefined,
  }),
  useUpdateCatalogItemMutation: () => [mocks.update],
  usePublishCatalogItemMutation: () => [mocks.publish],
  useRetireCatalogItemMutation: () => [mocks.retire],
}));

vi.mock("@services/organizationadmin/structureApi", () => ({
  useListTeamQuery: () => ({
    data: { data: [{ id: "team-1", name: "Service Desk" }] },
    isLoading: false,
    error: undefined,
  }),
}));

vi.mock("react-hot-toast", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

function renderScreen() {
  render(
    <MemoryRouter initialEntries={["/organization/service-catalog/catalog-items/catalog-1"]}>
      <Routes>
        <Route
          path="/organization/service-catalog/catalog-items/:id"
          element={<CatalogDetailScreen />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CatalogDetailScreen", () => {
  beforeEach(() => {
    mocks.status = "DRAFT";
    vi.clearAllMocks();
  });

  it("updates catalog item fields through the catalog API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /edit catalog item/i }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "New account setup" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        id: "catalog-1",
        body: {
          name: "New account setup",
          slug: "account-setup",
          categoryId: "category-1",
          shortDescription: "Create an account",
          description: "Account provisioning request",
          itemType: "SERVICE",
          price: 25,
          currency: "USD",
          fulfillmentTeamId: "team-1",
          approvalRequired: true,
          formSchema: { fields: [] },
          tags: ["access", "onboarding"],
        },
      });
    });
  });

  it("publishes draft items through the catalog API", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^publish/i }));

    await waitFor(() => {
      expect(mocks.publish).toHaveBeenCalledWith({
        id: "catalog-1",
        body: {},
      });
    });
  });

  it("retires a published item only after confirmation", async () => {
    mocks.status = "PUBLISHED";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /^retire$/i }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Retire item",
      }),
    );

    await waitFor(() => {
      expect(mocks.retire).toHaveBeenCalledWith({
        id: "catalog-1",
        body: {},
      });
    });
  });
});
