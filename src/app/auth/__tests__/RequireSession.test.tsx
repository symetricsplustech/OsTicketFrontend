import { act, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { store } from "@store";
import { logout, sessionSet } from "@services/auth/authSlice";
import { RequireSession } from "@app/auth/RequireSession";

vi.mock("@app/auth/useSessionRefresh", () => ({
  useSessionRefresh: vi.fn(),
}));

describe("RequireSession", () => {
  afterEach(() => {
    act(() => store.dispatch(logout()));
  });

  it("allows a signed-in organization user to open an email verification link", () => {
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

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/verify-email?token=verification-token"]}>
          <RequireSession>
            <p>Email verification screen</p>
          </RequireSession>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByText("Email verification screen")).toBeInTheDocument();
  });
});
