import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AssetDetailScreen } from "../AssetDetailScreen";

const mocks = vi.hoisted(() => ({
  status: "IN_STOCK",
  assign: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  returnAsset: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  retire: vi.fn(() => ({ unwrap: () => Promise.resolve({}) })),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@store/hooks", () => ({
  useAppSelector: () => ({ user: { _id: "user-1" } }),
}));

vi.mock("@services/auth/authSlice", () => ({
  selectAuth: vi.fn(),
}));

vi.mock("@services/organizationadmin/cmdbApi", () => ({
  useGetAssetQuery: () => ({
    data: {
      data: {
        id: "asset-1",
        assetTag: "AST-001",
        name: "Laptop",
        categoryKey: "HARDWARE",
        status: mocks.status,
        condition: null,
        serialNumber: "SN-001",
        model: "Model X",
        manufacturer: "Example",
        purchaseDate: null,
        warrantyExpiry: null,
        cost: null,
        currency: null,
        assignedToId: null,
        locationId: null,
        ciId: null,
        vendorId: null,
        notes: null,
        attributes: null,
        retiredAt: null,
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
      },
    },
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useAssignAssetMutation: () => [mocks.assign, { isLoading: false }],
  useReturnAssetMutation: () => [mocks.returnAsset, { isLoading: false }],
  useRetireAssetMutation: () => [mocks.retire, { isLoading: false }],
}));

vi.mock("@services/organizationadmin/usersApi", () => ({
  useListUsersQuery: () => ({
    data: {
      data: [
        {
          id: "user-1",
          email: "agent@example.com",
          firstName: "Agent",
          lastName: "One",
          displayName: "Agent One",
        },
      ],
    },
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
    <MemoryRouter initialEntries={["/organization/cmdb-assets/asset-management/all-assets/asset-1"]}>
      <Routes>
        <Route
          path="/organization/cmdb-assets/asset-management/all-assets/:id"
          element={<AssetDetailScreen />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AssetDetailScreen", () => {
  beforeEach(() => {
    mocks.status = "IN_STOCK";
    vi.clearAllMocks();
  });

  it("assigns an in-stock asset to the signed-in user", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /assign to me/i }));

    await waitFor(() => {
      expect(mocks.assign).toHaveBeenCalledWith({
        id: "asset-1",
        body: { userId: "user-1" },
      });
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Asset assigned to you.");
    });
  });

  it("assigns an asset to a selected organization user", async () => {
    renderScreen();

    fireEvent.change(screen.getByLabelText("Assign to"), {
      target: { value: "user-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /update assignment/i }));

    await waitFor(() => {
      expect(mocks.assign).toHaveBeenCalledWith({
        id: "asset-1",
        body: { userId: "user-1" },
      });
    });
  });

  it("returns an assigned asset to stock through the backend action", async () => {
    mocks.status = "ASSIGNED";
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: /return to stock/i }));

    await waitFor(() => {
      expect(mocks.returnAsset).toHaveBeenCalledWith({
        id: "asset-1",
        body: {},
      });
    });
  });
});
