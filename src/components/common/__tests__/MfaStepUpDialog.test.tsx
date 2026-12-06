import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MfaStepUpDialog } from "../MfaStepUpDialog";
import { TokenStore } from "@services/auth/tokenStore";
import { requestMfaStepUp } from "@services/auth/mfaStepUp";

describe("MfaStepUpDialog", () => {
  beforeEach(() => {
    TokenStore.set("access-token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: { token: "verified-token" } }),
      }),
    );
  });

  it("verifies the authenticator code and resolves the requesting action", async () => {
    render(<MfaStepUpDialog />);
    let tokenPromise!: Promise<string>;
    act(() => {
      tokenPromise = requestMfaStepUp("user.suspend");
    });

    expect(await screen.findByText(/suspend a user/i)).toBeInTheDocument();
    fireEvent.change(
      screen.getByLabelText("Authenticator or recovery code"),
      { target: { value: "123456" } },
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Verify" }));
      await expect(tokenPromise).resolves.toBe("verified-token");
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/mfa\/step-up$/),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          authorization: "Bearer access-token",
          "content-type": "application/json",
        }),
        body: JSON.stringify({ action: "user.suspend", code: "123456" }),
      }),
    );
  });
});
