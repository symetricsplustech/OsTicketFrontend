import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { RegisterPage } from "../RegisterPage";

const mocks = vi.hoisted(() => ({
  acceptInvitation: vi.fn(),
  registerOrganization: vi.fn(),
}));

vi.mock("@services/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@services/auth")>();
  return {
    ...actual,
    useAcceptInvitationMutation: () => [mocks.acceptInvitation],
    useRegisterOrganizationMutation: () => [mocks.registerOrganization],
  };
});

function SwitchToInvitation() {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate("/register?token=invite-token")}>
      Open invitation
    </button>
  );
}

describe("RegisterPage", () => {
  it("keeps a stable hook order when switching to invitation activation", () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <SwitchToInvitation />
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Create Your Organization",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open invitation" }));

    expect(
      screen.getByRole("heading", { name: "Activate your account" }),
    ).toBeInTheDocument();
  });
});
