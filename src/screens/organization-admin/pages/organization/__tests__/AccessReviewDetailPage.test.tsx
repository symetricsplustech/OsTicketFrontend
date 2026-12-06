import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessReviewDetailPage } from "../AccessReviewDetailPage";

const mocks = vi.hoisted(() => ({
  permissions: ["access_reviews.read", "access_reviews.manage", "users.read", "roles.read"],
  addItem: vi.fn(),
  cancelReview: vi.fn(),
  completeReview: vi.fn(),
  decideItem: vi.fn(),
  deleteItem: vi.fn(),
  getReview: vi.fn(),
  listItems: vi.fn(),
  listRoles: vi.fn(),
  listUsers: vi.fn(),
  startReview: vi.fn(),
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useParams: () => ({ reviewId: "review-1" }) };
});

vi.mock("@store/hooks", () => ({
  useAppSelector: (selector: () => unknown) => selector(),
}));

vi.mock("@services/auth/authSlice", () => ({
  selectPermissions: () => mocks.permissions,
}));

vi.mock("@services/authorization/permissions", () => ({
  matchesPermissions: (permissions: string[], permission: string) =>
    permissions.includes(permission),
}));

vi.mock("@services/organizationadmin", () => ({
  useCancelAccessReviewMutation: () => [mocks.cancelReview, { isLoading: false }],
  useCompleteAccessReviewMutation: () => [mocks.completeReview, { isLoading: false }],
  useCreateAccessReviewItemMutation: () => [mocks.addItem, { isLoading: false }],
  useDecideAccessReviewItemMutation: () => [mocks.decideItem, { isLoading: false }],
  useDeleteAccessReviewItemMutation: () => [mocks.deleteItem, { isLoading: false }],
  useGetAccessReviewQuery: mocks.getReview,
  useListAccessReviewItemsQuery: mocks.listItems,
  useListRolesQuery: mocks.listRoles,
  useListUsersQuery: mocks.listUsers,
  useStartAccessReviewMutation: () => [mocks.startReview, { isLoading: false }],
}));

vi.mock("react-hot-toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

describe("AccessReviewDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.permissions = ["access_reviews.read", "access_reviews.manage", "users.read", "roles.read"];
    mocks.getReview.mockReturnValue({
      data: {
        data: {
          id: "review-1",
          name: "Quarterly access review",
          description: null,
          scope: "organization",
          status: "DRAFT",
          dueAt: null,
        },
      },
      isLoading: false,
      isError: false,
    });
    mocks.listItems.mockReturnValue({ data: { data: [] }, isLoading: false, isError: false });
    mocks.listUsers.mockReturnValue({
      data: { data: [{ id: "user-1", displayName: "Ada Lovelace", email: "ada@example.com" }] },
    });
    mocks.listRoles.mockReturnValue({
      data: { data: [{ id: "role-1", name: "Help Desk", key: "help-desk" }] },
    });
    for (const trigger of [
      mocks.addItem,
      mocks.cancelReview,
      mocks.completeReview,
      mocks.decideItem,
      mocks.deleteItem,
      mocks.startReview,
    ]) {
      trigger.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    }
  });

  it("adds a selected user as a draft review item through the API", async () => {
    render(
      <MemoryRouter>
        <AccessReviewDetailPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Subject"), {
      target: { value: "user-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add subject" }));

    await waitFor(() => {
      expect(mocks.addItem).toHaveBeenCalledWith({
        reviewId: "review-1",
        body: { subjectType: "USER", subjectId: "user-1" },
      });
    });
  });

  it("submits a revoke decision only for an active review item", async () => {
    mocks.getReview.mockReturnValue({
      data: {
        data: {
          id: "review-1",
          name: "Quarterly access review",
          description: null,
          scope: "organization",
          status: "ACTIVE",
          dueAt: null,
        },
      },
      isLoading: false,
      isError: false,
    });
    mocks.listItems.mockReturnValue({
      data: {
        data: [{
          id: "item-1",
          reviewId: "review-1",
          subjectType: "USER",
          subjectId: "user-1",
          decision: "PENDING",
          notes: null,
        }],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter>
        <AccessReviewDetailPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Notes for Ada Lovelace" }), {
      target: { value: "Access is no longer required" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));

    await waitFor(() => {
      expect(mocks.decideItem).toHaveBeenCalledWith({
        reviewId: "review-1",
        itemId: "item-1",
        body: { decision: "REVOKED", notes: "Access is no longer required" },
      });
    });
  });
});
