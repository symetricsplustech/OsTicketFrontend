import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { store } from "@store";
import { VerifyEmailPage } from "../VerifyEmailPage";

const mocks = vi.hoisted(() => ({
  resendVerification: vi.fn(),
  verifyEmail: vi.fn(),
  registrationStatus: vi.fn(),
}));

vi.mock("@services/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@services/auth")>();
  return {
    ...actual,
    useResendVerificationMutation: () => [mocks.resendVerification, { isLoading: false }],
    useVerifyEmailMutation: () => [mocks.verifyEmail],
    useRegistrationStatusQuery: mocks.registrationStatus,
  };
});

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    mocks.verifyEmail.mockReset();
    mocks.registrationStatus.mockReturnValue({
      data: {
        data: {
          verificationDelivery: {
            status: "SUPPRESSED",
            createdAt: "2026-12-06T00:00:00.000Z",
            sentAt: null,
          },
        },
      },
    });
    mocks.resendVerification.mockReset().mockReturnValue({
      unwrap: async () => ({
        data: {
          email: "owner@example.test",
          message:
            "Request received. If an unverified account exists, delivery is not confirmed here.",
        },
      }),
    });
  });

  it("does not claim that a resend was delivered", async () => {
    render(
      <Provider store={store}>
        <MemoryRouter
          initialEntries={[
            {
              pathname: "/verify-email",
              state: { email: "owner@example.test" },
            },
          ]}
        >
          <VerifyEmailPage />
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/delivery is not confirmed here/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Request received" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no provider was available/i),
    ).toBeInTheDocument();
  });
});
