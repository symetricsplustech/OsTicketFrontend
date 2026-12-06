import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrganizationSettingsScreen } from "../OrganizationSettingsScreen";

const mocks = vi.hoisted(() => ({
  canManage: vi.fn(),
  deleteSetting: vi.fn(),
  listSettings: vi.fn(),
  putSetting: vi.fn(),
}));

vi.mock("@services/authorization/permissions", () => ({
  useCan: mocks.canManage,
}));

vi.mock("@services/organizationadmin/settingsApi", () => ({
  useDeleteSettingMutation: () => [mocks.deleteSetting, { isLoading: false }],
  useListSettingsQuery: mocks.listSettings,
  usePutSettingMutation: () => [mocks.putSetting, { isLoading: false }],
}));

vi.mock("@services/http", () => ({
  apiErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : "Request failed",
}));

describe("OrganizationSettingsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.canManage.mockReturnValue(true);
    mocks.listSettings.mockReturnValue({
      data: {
        data: [
          {
            key: "portal.enabled",
            value: false,
            description: null,
            updatedAt: null,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    mocks.putSetting.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
  });

  it("loads settings and saves edits with their original data types", async () => {
    render(<OrganizationSettingsScreen />);

    expect(await screen.findByText("portal.enabled")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Setting value" }), {
      target: { value: "true" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(mocks.putSetting).toHaveBeenCalledWith({
        key: "portal.enabled",
        value: true,
      });
    });
  });

  it("does not submit invalid JSON when adding a setting", async () => {
    render(<OrganizationSettingsScreen />);

    fireEvent.change(screen.getByRole("textbox", { name: "New setting key" }), {
      target: { value: "portal.layout" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "New setting type" }), {
      target: { value: "json" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "New setting value" }), {
      target: { value: "{invalid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mocks.putSetting).not.toHaveBeenCalled();
  });

  it("keeps settings read-only without the manage permission", async () => {
    mocks.canManage.mockReturnValue(false);
    render(<OrganizationSettingsScreen />);

    expect(await screen.findByText("portal.enabled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
