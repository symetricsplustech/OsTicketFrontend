import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createRequest } = vi.hoisted(() => ({
  createRequest: vi.fn(),
}));

vi.mock("@services/organizationadmin", () => ({
  useListMyServiceRequestsQuery: () => ({
    data: {
      data: [
        {
          id: "request-1",
          number: "REQ-1",
          title: "Laptop access",
          statusKey: "new",
          createdAt: "2026-12-01T10:00:00.000Z",
        },
      ],
      meta: { total: 3 },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useListPublishedKnowledgeArticlesQuery: () => ({
    data: {
      data: [
        {
          id: "article-1",
          number: "KB-1",
          title: "Password reset",
          summary: "Reset your work password.",
          category: { id: "category-1", name: "Accounts" },
        },
      ],
      meta: { total: 7 },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateServiceRequestMutation: () => [
    createRequest,
    { isLoading: false },
  ],
}));

vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

import { EmployeeCenterScreen } from "../EmployeeCenterScreen";

describe("EmployeeCenterScreen", () => {
  beforeEach(() => {
    createRequest.mockReset().mockReturnValue({
      unwrap: () => Promise.resolve({ success: true }),
    });
  });

  it("renders API-backed request and published knowledge counts", () => {
    render(
      <MemoryRouter>
        <EmployeeCenterScreen />
      </MemoryRouter>,
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Laptop access")).toBeInTheDocument();
  });

  it("creates a request without allowing the user to choose its owner", async () => {
    render(
      <MemoryRouter>
        <EmployeeCenterScreen />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Create Request" }));
    fireEvent.change(screen.getByLabelText(/Request title/), {
      target: { value: "VPN access" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Access needed for remote work." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));

    await waitFor(() => {
      expect(createRequest).toHaveBeenCalledWith({
        title: "VPN access",
        description: "Access needed for remote work.",
      });
    });
  });
});
