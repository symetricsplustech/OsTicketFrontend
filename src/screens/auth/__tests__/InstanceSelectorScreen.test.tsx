import { act, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { store } from "@store";
import { logout, sessionSet } from "@services/auth/authSlice";
import { InstanceSelectorScreen } from "../InstanceSelectorScreen";

const mocks = vi.hoisted(() => ({
  switchOrganization: vi.fn(),
  membershipsQuery: vi.fn(),
}));

vi.mock("@services/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@services/auth")>();
  return {
    ...actual,
    useSwitchOrganizationMutation: () => [
      mocks.switchOrganization,
      { isLoading: false },
    ],
    useOrganizationMembershipsQuery: mocks.membershipsQuery,
  };
});

describe("InstanceSelectorScreen", () => {
  beforeEach(() => {
    act(() => store.dispatch(logout()));
    mocks.switchOrganization.mockReset();
    mocks.membershipsQuery.mockReturnValue({
      data: {
        data: [
          {
            membershipId: "membership-1",
            organizationId: "organization-1",
            organizationName: "Symetricsit",
            organizationStatus: "PROVISIONING",
          },
        ],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    act(() => {
      store.dispatch(
        sessionSet({
          token: "stale-registration-session",
          user: {
            _id: "owner-1",
            id: "owner-1",
            name: "Organization Owner",
            email: "owner@example.test",
            role: null,
            roles: [],
            userType: "ORGANIZATION_USER",
            status: "ACTIVE",
          },
          roles: [],
          permissions: [],
          selectedInstance: {
            _id: "organization-1",
            name: "Symetricsit",
            status: "PROVISIONING",
          },
        }),
      );
    });
  });

  afterEach(() => {
    act(() => store.dispatch(logout()));
  });

  it("explains provisioning status and offers an email verification path", () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <InstanceSelectorScreen />
        </MemoryRouter>
      </Provider>,
    );

    expect(
      screen.getByText(/waiting for its administrator to verify their email/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /verify email or resend the link/i }),
    ).toHaveAttribute("href", "/verify-email");
    expect(
      screen.queryByRole("button", { name: /symetricsit/i }),
    ).not.toBeInTheDocument();
  });
});
