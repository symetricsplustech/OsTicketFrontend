import { saasadminApi } from "./base";
import type { ApiRecord, ApiSuccess, ListQuery } from "./types";

export interface PlatformAccessReview extends ApiRecord {
  id: string;
  name: string;
  description: string | null;
  scope: string;
  status: "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  dueAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  reviewerId: string;
  reviewer: ApiRecord;
  _count?: { items: number };
}

export interface PlatformAccessReviewItem extends ApiRecord {
  id: string;
  reviewId: string;
  subjectType: "USER" | "ROLE_ASSIGNMENT";
  subjectId: string;
  decision: "PENDING" | "APPROVED" | "REVOKED";
  notes: string | null;
  decidedById: string | null;
  decidedAt: string | null;
}

type TransitionArgs = { reviewId: string };

export const platformAccessReviewsApi = saasadminApi.injectEndpoints({
  endpoints: (build) => ({
    listPlatformAccessReviews: build.query<
      ApiSuccess<PlatformAccessReview[]>,
      ListQuery | void
    >({
      query: (params) => ({
        url: "/admin/access-reviews",
        params: params ?? undefined,
      }),
      providesTags: ["PlatformAccessReview"],
    }),
    createPlatformAccessReview: build.mutation<
      ApiSuccess<PlatformAccessReview>,
      {
        name: string;
        description?: string;
        scope?: string;
        reviewerId: string;
        dueAt?: string;
      }
    >({
      query: (body) => ({
        url: "/admin/access-reviews",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PlatformAccessReview"],
    }),
    getPlatformAccessReview: build.query<
      ApiSuccess<PlatformAccessReview>,
      string
    >({
      query: (reviewId) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}`,
      }),
      providesTags: (_result, _error, reviewId) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    startPlatformAccessReview: build.mutation<
      ApiSuccess<PlatformAccessReview>,
      TransitionArgs
    >({
      query: ({ reviewId }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/start`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { reviewId }) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    completePlatformAccessReview: build.mutation<
      ApiSuccess<PlatformAccessReview>,
      TransitionArgs
    >({
      query: ({ reviewId }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/complete`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { reviewId }) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    cancelPlatformAccessReview: build.mutation<
      ApiSuccess<PlatformAccessReview>,
      TransitionArgs
    >({
      query: ({ reviewId }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { reviewId }) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    listPlatformAccessReviewItems: build.query<
      ApiSuccess<PlatformAccessReviewItem[]>,
      { reviewId: string } & ListQuery
    >({
      query: ({ reviewId, ...params }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/items`,
        params,
      }),
      providesTags: (_result, _error, { reviewId }) => [
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    createPlatformAccessReviewItem: build.mutation<
      ApiSuccess<PlatformAccessReviewItem>,
      {
        reviewId: string;
        body: { subjectType: "USER" | "ROLE_ASSIGNMENT"; subjectId: string };
      }
    >({
      query: ({ reviewId, body }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/items`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { reviewId }) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    decidePlatformAccessReviewItem: build.mutation<
      ApiSuccess<PlatformAccessReviewItem>,
      {
        reviewId: string;
        itemId: string;
        body: { decision: "APPROVED" | "REVOKED"; notes?: string };
      }
    >({
      query: ({ reviewId, itemId, body }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/items/${encodeURIComponent(itemId)}/decide`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { reviewId }) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
    deletePlatformAccessReviewItem: build.mutation<
      null,
      { reviewId: string; itemId: string }
    >({
      query: ({ reviewId, itemId }) => ({
        url: `/admin/access-reviews/${encodeURIComponent(reviewId)}/items/${encodeURIComponent(itemId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { reviewId }) => [
        "PlatformAccessReview",
        { type: "PlatformAccessReview", id: reviewId },
      ],
    }),
  }),
});

export const {
  useListPlatformAccessReviewsQuery,
  useCreatePlatformAccessReviewMutation,
  useGetPlatformAccessReviewQuery,
  useStartPlatformAccessReviewMutation,
  useCompletePlatformAccessReviewMutation,
  useCancelPlatformAccessReviewMutation,
  useListPlatformAccessReviewItemsQuery,
  useCreatePlatformAccessReviewItemMutation,
  useDecidePlatformAccessReviewItemMutation,
  useDeletePlatformAccessReviewItemMutation,
} = platformAccessReviewsApi;
