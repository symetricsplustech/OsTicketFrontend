import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateOrganizationScreen } from "../CreateOrganizationScreen";

const mocks = vi.hoisted(() => ({
  createOrganization: vi.fn(),
}));

vi.mock("@services/saasadmin", () => ({
  useCreateOrganizationMutation: () => [
    mocks.createOrganization,
    { isLoading: false },
  ],
}));

vi.mock("@services/http", () => ({
  apiErrorMessage: (error: unknown) => String(error),
}));

vi.mock("@/screens/saas-admin/components/SaasAdminScreen", () => ({
  SaasAdminScreen: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));

function LocationDisplay() {
  const location = useLocation();
  return <output aria-label="Current path">{location.pathname}</output>;
}

describe("CreateOrganizationScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createOrganization.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        data: {
          id: "org-1",
          provisioning: { status: "COMPLETED" },
        },
      }),
    });
  });

  it("navigates to the created organization after the provisioning result", async () => {
    render(
      <MemoryRouter initialEntries={["/saas-admin/organizations/create"]}>
        <Routes>
          <Route
            path="/saas-admin/organizations/create"
            element={<CreateOrganizationScreen />}
          />
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Organization Name"), {
      target: { value: "Example Organization" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Organization/ }));

    await waitFor(() => {
      expect(mocks.createOrganization).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Example Organization",
          timezone: "UTC",
          locale: "en-US",
        }),
      );
      expect(screen.getByLabelText("Current path")).toHaveTextContent(
        "/saas-admin/organizations/org-1",
      );
    });
  });
});
