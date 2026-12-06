import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { authReducer } from "@services/auth/authSlice";
import { PermissionGate } from "../PermissionGate";

function createStore(permissions: string[]) {
  return configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        token: null,
        user: null,
        role: null,
        roles: [],
        permissions,
        moduleKeys: [],
        instances: [],
        selectedInstance: null,
      },
    },
  });
}

describe("PermissionGate", () => {
  it("supports any-of grants for dynamic navigation and actions", () => {
    render(
      <Provider store={createStore(["users.read"])}>
        <PermissionGate permissions={["users.read", "roles.read"]} mode="any">
          <span>Allowed</span>
        </PermissionGate>
      </Provider>,
    );

    expect(screen.getByText("Allowed")).toBeInTheDocument();
  });

  it("keeps all-of matching as the default for combined requirements", () => {
    render(
      <Provider store={createStore(["users.read"])}>
        <PermissionGate permissions={["users.read", "roles.read"]}>
          <span>Protected</span>
        </PermissionGate>
      </Provider>,
    );

    expect(screen.queryByText("Protected")).not.toBeInTheDocument();
  });
});
