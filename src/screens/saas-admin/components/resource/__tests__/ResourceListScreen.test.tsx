import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { authReducer } from "@services/auth/authSlice";
import { ResourceListScreen } from "../ResourceListScreen";
import type {
  ResourceListConfig,
  ResourceMutationHook,
} from "../types";

const useCreate: ResourceMutationHook = () => {
  const trigger = async () => undefined;
  return [trigger, {}];
};

const config: ResourceListConfig = {
  path: "/organization/widgets",
  title: "Widgets",
  readPermission: "widgets.read",
  sectionLabel: "Administration",
  rowId: "id",
  columns: [
    {
      key: "name",
      header: "Name",
      render: (row) => String(row.name ?? ""),
    },
  ],
  source: {
    kind: "static",
    rows: [{ id: "widget-1", name: "Example widget" }],
  },
  actions: [
    {
      label: "Publish",
      permission: "widgets.publish",
      onClick: () => undefined,
    },
  ],
  create: {
    title: "Create Widget",
    permission: "widgets.create",
    fields: [],
    useCreate,
  },
};

function renderList(
  permissions: string[],
  resourceConfig: ResourceListConfig = config,
) {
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
        <ResourceListScreen config={resourceConfig} />
      </MemoryRouter>
    </Provider>,
  );
}

describe("ResourceListScreen permissions", () => {
  it("hides create and row actions without their configured permissions", () => {
    renderList(["widgets.read"]);

    expect(screen.getByText("Example widget")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Create Widget" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Publish" }),
    ).not.toBeInTheDocument();
  });

  it("does not render resource data without its read permission", () => {
    renderList([]);

    expect(screen.queryByText("Example widget")).not.toBeInTheDocument();
    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent("You do not have permission to view this data.");
  });

  it("renders a create action when the configured permission is granted", () => {
    renderList(["widgets.read", "widgets.create", "widgets.publish"]);

    expect(
      screen.getByRole("button", { name: "+ Create Widget" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Publish" }),
    ).toBeInTheDocument();
  });

  it("sends sort changes to server-paginated resource queries", async () => {
    let queryArgs: unknown;
    const serverConfig: ResourceListConfig = {
      ...config,
      columns: [
        {
          key: "name",
          header: "Name",
          sortable: true,
          render: (row) => String(row.name ?? ""),
        },
      ],
      source: {
        kind: "api",
        serverPagination: true,
        useList: (args) => {
          queryArgs = args;
          return {
            data: {
              data: [{ id: "widget-1", name: "Example widget" }],
              meta: { total: 1 },
            },
            isLoading: false,
          };
        },
      },
    };

    renderList(["widgets.read"], serverConfig);
    fireEvent.click(screen.getByRole("columnheader", { name: "Name" }));

    await waitFor(() => {
      expect(queryArgs).toMatchObject({
        sortBy: "name",
        sortOrder: "asc",
      });
    });
  });
});
