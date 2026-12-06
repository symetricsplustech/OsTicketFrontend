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

export interface Change {
  id: string;
  number: string;
  title: string;
  description: string | null;
  statusKey: string;
  priorityKey: string;
  changeTypeKey: string | null;
  riskKey: string | null;
  impact: string | null;
  categoryId: string | null;
  assigneeId: string | null;
  teamId: string | null;
  requestedById: string | null;
  approvalStatus: string | null;
  implementationPlan: string | null;
  rollbackPlan: string | null;
  testPlan: string | null;
  plannedStartAt: string | null;
  plannedEndAt: string | null;
  actualStartAt: string | null;
  actualEndAt: string | null;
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

export interface ChangeType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  riskLevel: string;
  requiresApproval: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface ChangeTemplate {
  id: string;
  name: string;
  changeTypeId: string | null;
  description: string | null;
  template: Record<string, unknown> | null;
  isActive: boolean;
  createdAt: string;
}

export interface ChangeWindow {
  id: string;
  name: string;
  windowType: "MAINTENANCE" | "BLACKOUT";
  startAt: string;
  endAt: string;
  recurrence: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export const CHANGES_PATH = "/itsm/changes";

export const changesApi = organizationadminApi.injectEndpoints({
  endpoints: (build) => ({
    ...crudEndpoints<Change, "Change">(build, {
      path: CHANGES_PATH,
      tag: "Change",
    }),
    assignChange: transitionEndpoint<Change, "Change">(
      build,
      CHANGES_PATH,
      "Change",
      "/assign",
    ),
    decideChange: transitionEndpoint<Change, "Change">(
      build,
      CHANGES_PATH,
      "Change",
      "/decision",
    ),
    implementChange: transitionEndpoint<Change, "Change">(
      build,
      CHANGES_PATH,
      "Change",
      "/implement",
    ),
    completeChange: transitionEndpoint<Change, "Change">(
      build,
      CHANGES_PATH,
      "Change",
      "/complete",
    ),
    rollbackChange: transitionEndpoint<Change, "Change">(
      build,
      CHANGES_PATH,
      "Change",
      "/rollback",
    ),
    listChangeComments: build.query<
      ListResponse<Record<string, unknown>>,
      { changeId: string } & ListArgs
    >({
      query: ({ changeId, ...args }) => ({
        url: `${resourceUrl(CHANGES_PATH, changeId)}/comments${qs(args)}`,
      }),
      providesTags: (_r, _e, args) => [
        { type: "ChangeComment", id: args.changeId },
      ],
    }),
    createChangeComment: build.mutation<
      ApiSuccess<Record<string, unknown>>,
      { changeId: string; body: { body: string; isInternal?: boolean } }
    >({
      query: ({ changeId, body }) => ({
        url: `${resourceUrl(CHANGES_PATH, changeId)}/comments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["ChangeComment"],
    }),
  }),
});

export const {
  useListChangeQuery,
  useGetChangeQuery,
  useCreateChangeMutation,
  useUpdateChangeMutation,
  useDeleteChangeMutation,
  useAssignChangeMutation,
  useDecideChangeMutation,
  useImplementChangeMutation,
  useCompleteChangeMutation,
  useRollbackChangeMutation,
  useListChangeCommentsQuery,
  useCreateChangeCommentMutation,
} = changesApi;

export const changeConfigApi = organizationadminApi.injectEndpoints({
  endpoints: (build) => ({
    ...crudEndpoints<ChangeType, "ChangeType">(build, {
      path: "/itsm/change-config/types",
      tag: "ChangeType",
    }),
    ...crudEndpoints<ChangeTemplate, "ChangeTemplate">(build, {
      path: "/itsm/change-config/templates",
      tag: "ChangeTemplate",
    }),
    ...crudEndpoints<ChangeWindow, "ChangeWindow">(build, {
      path: "/itsm/change-calendar/windows",
      tag: "ChangeWindow",
    }),
  }),
});

export const {
  useListChangeTypeQuery,
  useGetChangeTypeQuery,
  useCreateChangeTypeMutation,
  useUpdateChangeTypeMutation,
  useDeleteChangeTypeMutation,
  useListChangeTemplateQuery,
  useGetChangeTemplateQuery,
  useCreateChangeTemplateMutation,
  useUpdateChangeTemplateMutation,
  useDeleteChangeTemplateMutation,
  useListChangeWindowQuery,
  useGetChangeWindowQuery,
  useCreateChangeWindowMutation,
  useUpdateChangeWindowMutation,
  useDeleteChangeWindowMutation,
} = changeConfigApi;
