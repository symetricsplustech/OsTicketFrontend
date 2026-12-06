import { organizationadminApi } from "./base";
import {
  crudEndpoints,
  qs,
  resourceUrl,
  transitionEndpoint,
  type ListArgs,
  type ListResponse,
} from "./crudFactory";
import type { ApiSuccess } from "@services/http";

export interface ServiceRequest {
  id: string;
  number: string;
  title: string;
  description: string | null;
  statusKey: string;
  priorityKey: string;
  catalogItemId: string | null;
  requestedForId: string | null;
  assigneeId: string | null;
  teamId: string | null;
  approvalStatus: string | null;
  fulfilledAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  team?: { id: string; name: string } | null;
}

export const REQUESTS_PATH = "/itsm/requests";

export const requestsApi = organizationadminApi.injectEndpoints({
  endpoints: (build) => ({
    ...crudEndpoints<ServiceRequest, "ServiceRequest">(build, {
      path: REQUESTS_PATH,
      tag: "ServiceRequest",
    }),
    listMyServiceRequests: build.query<
      ListResponse<ServiceRequest>,
      ListArgs | void
    >({
      query: (args) => ({ url: `${REQUESTS_PATH}/mine${qs(args)}` }),
      providesTags: ["ServiceRequest"],
    }),
    assignServiceRequest: transitionEndpoint<ServiceRequest, "ServiceRequest">(
      build,
      REQUESTS_PATH,
      "ServiceRequest",
      "/assign",
    ),
    decideServiceRequest: transitionEndpoint<ServiceRequest, "ServiceRequest">(
      build,
      REQUESTS_PATH,
      "ServiceRequest",
      "/decision",
    ),
    fulfillServiceRequest: transitionEndpoint<ServiceRequest, "ServiceRequest">(
      build,
      REQUESTS_PATH,
      "ServiceRequest",
      "/fulfill",
    ),
    cancelServiceRequest: transitionEndpoint<ServiceRequest, "ServiceRequest">(
      build,
      REQUESTS_PATH,
      "ServiceRequest",
      "/cancel",
    ),
    listServiceRequestComments: build.query<
      ListResponse<Record<string, unknown>>,
      { requestId: string } & ListArgs
    >({
      query: ({ requestId, ...args }) => ({
        url: `${resourceUrl(REQUESTS_PATH, requestId)}/comments${qs(args)}`,
      }),
      providesTags: (_result, _error, args) => [
        { type: "ServiceRequestComment", id: args.requestId },
      ],
    }),
    createServiceRequestComment: build.mutation<
      ApiSuccess<Record<string, unknown>>,
      { requestId: string; body: { body: string; isInternal?: boolean } }
    >({
      query: ({ requestId, body }) => ({
        url: `${resourceUrl(REQUESTS_PATH, requestId)}/comments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["ServiceRequestComment"],
    }),
  }),
});

export const {
  useListServiceRequestQuery,
  useListMyServiceRequestsQuery,
  useGetServiceRequestQuery,
  useCreateServiceRequestMutation,
  useUpdateServiceRequestMutation,
  useDeleteServiceRequestMutation,
  useAssignServiceRequestMutation,
  useDecideServiceRequestMutation,
  useFulfillServiceRequestMutation,
  useCancelServiceRequestMutation,
  useListServiceRequestCommentsQuery,
  useCreateServiceRequestCommentMutation,
} = requestsApi;
