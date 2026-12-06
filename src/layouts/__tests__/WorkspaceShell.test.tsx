import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { authReducer } from "@services/auth/authSlice";
import { WorkspaceShell } from "../WorkspaceShell";

function renderWorkspace() {
  const store = configureStore({ reducer: { auth: authReducer } });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/saas-admin/dashboard/overview"]}>
        <WorkspaceShell
          showBreadcrumbs={false}
          sidebar={({ open }) => (
            <aside aria-label="Workspace navigation" data-open={open} />
          )}
        >
          <h1>Dashboard</h1>
        </WorkspaceShell>
      </MemoryRouter>
    </Provider>,
  );
}

describe("WorkspaceShell", () => {
  it("renders one sidebar and keeps the mobile drawer state in sync", () => {
    renderWorkspace();

    expect(screen.getAllByRole("complementary")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("id", "shell-content");
    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));

    expect(screen.getByRole("complementary")).toHaveAttribute(
      "data-open",
      "true",
    );
  });
});
