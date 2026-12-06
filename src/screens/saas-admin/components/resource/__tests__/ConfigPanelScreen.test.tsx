import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { authReducer } from "@services/auth/authSlice";
import { ConfigPanelScreen } from "../ConfigPanelScreen";
import type {
  ConfigPanelConfig,
  ResourceMutationHook,
} from "../types";

let queryCalls = 0;
let mutationCalls = 0;

const useUpdate: ResourceMutationHook = () => {
  mutationCalls += 1;
  const trigger = async () => undefined;
  return [trigger, {}];
};

const config: ConfigPanelConfig = {
  path: "/organization/settings/widget",
  title: "Widget Settings",
  sectionLabel: "Administration",
  readPermission: "widgets.read",
  updatePermission: "widgets.update",
  fields: [{ key: "value", label: "Value", type: "text" }],
  useGet: () => {
    queryCalls += 1;
    return { data: { value: "Initial value" }, isLoading: false };
  },
  useUpdate,
  getValues: () => ({ value: "Initial value" }),
  buildBody: (values) => values,
};

function renderPanel(permissions: string[]) {
  const store = configureStore({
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

  return render(
    <Provider store={store}>
      <MemoryRouter>
        <ConfigPanelScreen config={config} />
      </MemoryRouter>
    </Provider>,
  );
}

beforeEach(() => {
  queryCalls = 0;
  mutationCalls = 0;
});

describe("ConfigPanelScreen permissions", () => {
  it("does not fetch or render configuration without its read permission", () => {
    renderPanel([]);

    expect(queryCalls).toBe(0);
    expect(screen.queryByText("Initial value")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You do not have permission to view this data.",
    );
  });

  it("renders fields read-only and omits mutation controls without update permission", () => {
    renderPanel(["widgets.read"]);

    expect(queryCalls).toBeGreaterThan(0);
    expect(mutationCalls).toBe(0);
    expect(screen.getByText("Initial value")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save Changes" }),
    ).not.toBeInTheDocument();
  });

  it("enables editing only when the update permission is granted", () => {
    renderPanel(["widgets.read", "widgets.update"]);

    expect(mutationCalls).toBeGreaterThan(0);
    expect(screen.getByLabelText("Value")).toHaveValue("Initial value");
    expect(
      screen.getByRole("button", { name: "Save Changes" }),
    ).toBeInTheDocument();
  });
});
