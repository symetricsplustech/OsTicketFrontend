import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListServiceRequestQuery,
  useCreateServiceRequestMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const REQUESTS_PATH = "/organization/request-management/all-service-requests";

const requestColumns: Column<any>[] = [
  { key: "id", header: "ID", render: (row: any) => row.id },
  { key: "title", header: "Title", render: (row: any) => row.title },
  { key: "catalogItemId", header: "Catalog Item", render: (row: any) => row.catalogItemId || "-" },
  { key: "priorityKey", header: "Priority", render: (row: any) => row.priorityKey ? String(row.priorityKey).toUpperCase() : "-" },
  statusColumn<any>("statusKey"),
  { key: "requestedFor", header: "Requested For", render: (row: any) => row.requestedFor?.displayName || "—" },
  { key: "assignee", header: "Assignee", render: (row: any) => row.assignee?.displayName || "Unassigned" },
  { key: "createdAt", header: "Created", render: (row: any) => row.createdAt ? new Date(row.createdAt).toLocaleString() : "-" },
];

export const requestsConfigs: ResourceListConfig[] = [
  {
    path: REQUESTS_PATH,
    title: "All Service Requests",
    description: "Service request list and operational oversight",
    readPermission: "requests.read",
    sectionLabel: "Request Management",
    rowId: "id",
    columns: requestColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListServiceRequestQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.id} ${row.title} ${row.category?.name || ""}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "New", value: "new" },
          { label: "Approved", value: "approved" },
          { label: "Rejected", value: "rejected" },
          { label: "Fulfilled", value: "fulfilled" },
          { label: "Cancelled", value: "cancelled" },
        ],
      },
      {
        key: "priorityKey",
        label: "Priority",
        type: "select",
        options: [
          { label: "Critical", value: "critical" },
          { label: "High", value: "high" },
          { label: "Medium", value: "medium" },
          { label: "Low", value: "low" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${REQUESTS_PATH}/${row.id}`,
    create: {
      title: "Create Service Request",
      description: "Create a new service request.",
      permission: "requests.create",
      fields: [
        { key: "title", label: "Title", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "catalogItemId", label: "Catalog item ID", type: "text" },
        { key: "priorityKey", label: "Priority key", type: "text" },
      ],
      useCreate: asMutationHook(useCreateServiceRequestMutation),
      buildBody: (values: Record<string, unknown>) => ({
        title: values.title,
        description: values.description,
        catalogItemId: values.catalogItemId,
        priorityKey: values.priorityKey,
      }),
      successMessage: "Service request created",
    },
  },
];
