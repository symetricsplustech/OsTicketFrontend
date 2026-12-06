import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PlatformAccessReviewDetailScreen,
  PlatformAccessReviewsScreen,
} from "../PlatformAccessReviewsScreen";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  createReview: vi.fn(),
  startReview: vi.fn(),
  completeReview: vi.fn(),
  cancelReview: vi.fn(),
  createItem: vi.fn(),
  decideItem: vi.fn(),
  deleteItem: vi.fn(),
  currentUserId: "creator-1",
  reviewsQuery: {
    data: { data: [] },
    isError: false,
    isLoading: false,
  },
  staffQuery: {
    data: {
      data: [
        {
          id: "staff-1",
          firstName: "Taylor",
          lastName: "Staff",
          email: "taylor@example.test",
          status: "ACTIVE",
        },
        {
          id: "creator-1",
          firstName: "Casey",
          lastName: "Creator",
          email: "casey@example.test",
          status: "ACTIVE",
        },
        {
          id: "reviewer-1",
          firstName: "Riley",
          lastName: "Reviewer",
          email: "riley@example.test",
          status: "ACTIVE",
        },
      ],
    },
    isError: false,
    isLoading: false,
  },
  reviewQuery: {
    data: {
      data: {
        id: "review-1",
        name: "Quarterly access review",
        description: "",
        status: "ACTIVE",
        reviewerId: "reviewer-1",
        reviewer: { email: "riley@example.test" },
        dueAt: null,
      },
    },
    isError: false,
    isLoading: false,
  },
  itemsQuery: {
    data: {
      data: [{
        id: "item-1",
        subjectType: "USER",
        subjectId: "staff-1",
        decision: "PENDING",
        notes: null,
      }],
    },
    isError: false,
    isLoading: false,
  },
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.can,
}));

vi.mock("@store/hooks", () => ({
  useAppSelector: () => ({ user: { _id: mocks.currentUserId } }),
}));

vi.mock("@services/saasadmin", () => ({
  useListPlatformAccessReviewsQuery: () => mocks.reviewsQuery,
  useGetPlatformAccessReviewQuery: () => mocks.reviewQuery,
  useListPlatformAccessReviewItemsQuery: () => mocks.itemsQuery,
  useListStaffQuery: () => mocks.staffQuery,
  useCreatePlatformAccessReviewMutation: () => [
    mocks.createReview,
    { isLoading: false },
  ],
  useStartPlatformAccessReviewMutation: () => [
    mocks.startReview,
    { isLoading: false },
  ],
  useCompletePlatformAccessReviewMutation: () => [
    mocks.completeReview,
    { isLoading: false },
  ],
  useCancelPlatformAccessReviewMutation: () => [
    mocks.cancelReview,
    { isLoading: false },
  ],
  useCreatePlatformAccessReviewItemMutation: () => [
    mocks.createItem,
    { isLoading: false },
  ],
  useDecidePlatformAccessReviewItemMutation: () => [mocks.decideItem],
  useDeletePlatformAccessReviewItemMutation: () => [mocks.deleteItem],
}));

describe("PlatformAccessReviewsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.can.mockReturnValue(true);
    mocks.currentUserId = "creator-1";
    mocks.createReview.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    mocks.decideItem.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("creates a campaign with an active, separate reviewer", async () => {
    render(
      <MemoryRouter>
        <PlatformAccessReviewsScreen />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Campaign name/), {
      target: { value: "Quarterly access certification" },
    });
    fireEvent.change(screen.getByLabelText(/Reviewer/), {
      target: { value: "reviewer-1" },
    });
    fireEvent.change(screen.getByLabelText(/Due date/), {
      target: { value: "2030-01-31" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create review campaign" }));

    await waitFor(() => {
      expect(mocks.createReview).toHaveBeenCalledWith({
        name: "Quarterly access certification",
        description: undefined,
        scope: "ALL_STAFF",
        reviewerId: "reviewer-1",
        dueAt: "2030-01-31T00:00:00.000Z",
      });
    });
    expect(screen.queryByRole("option", { name: /Casey Creator/ })).toBeNull();
  });

  it("allows the assigned reviewer to decide and blocks completion with pending items", async () => {
    mocks.currentUserId = "reviewer-1";

    render(
      <MemoryRouter initialEntries={["/review-1"]}>
        <Routes>
          <Route
            path="/:reviewId"
            element={<PlatformAccessReviewDetailScreen />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: "Complete campaign" }),
    ).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Decision notes for Taylor Staff"), {
      target: { value: "Role remains appropriate." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => {
      expect(mocks.decideItem).toHaveBeenCalledWith({
        reviewId: "review-1",
        itemId: "item-1",
        body: {
          decision: "APPROVED",
          notes: "Role remains appropriate.",
        },
      });
    });
  });
});
