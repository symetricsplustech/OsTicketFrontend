import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InviteUserScreen } from "../InviteUserScreen";

const mocks = vi.hoisted(() => ({ invite: vi.fn() }));

vi.mock("@services/organizationadmin", () => ({
  useInviteUserMutation: () => [mocks.invite],
  useListRolesQuery: () => ({
    data: {
      data: [
        {
          id: "role-id-123",
          key: "helpdesk-agent",
          name: "Helpdesk Agent",
          status: "ACTIVE",
        },
      ],
    },
  }),
}));

vi.mock("react-hot-toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("InviteUserScreen", () => {
  beforeEach(() => {
    mocks.invite.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("submits the selected role identifier, not its key", async () => {
    render(
      <MemoryRouter>
        <InviteUserScreen />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Work email"), {
      target: { value: "agent@example.com" },
    });
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Support" },
    });
    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "Agent" },
    });
    fireEvent.change(screen.getByLabelText("Role (sidebar & permissions)"), {
      target: { value: "role-id-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send invitation/i }));

    await waitFor(() =>
      expect(mocks.invite).toHaveBeenCalledWith({
        email: "agent@example.com",
        firstName: "Support",
        lastName: "Agent",
        roleIds: ["role-id-123"],
      }),
    );
  });
});
