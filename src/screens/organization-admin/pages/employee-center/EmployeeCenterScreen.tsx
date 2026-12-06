import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { BookOpen, Clock, LayoutDashboard, Ticket, Wrench } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import {
  useCreateServiceRequestMutation,
  useListMyServiceRequestsQuery,
  useListPublishedKnowledgeArticlesQuery,
} from "@services/organizationadmin";
import { apiErrorMessage } from "@services/http";

type CenterView = "dashboard" | "requests" | "knowledge";

export function EmployeeCenterScreen() {
  const navigate = useNavigate();
  const [view, setView] = useState<CenterView>("dashboard");
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const {
    data: requestResponse,
    isLoading: requestsLoading,
    isError: requestsFailed,
    error: requestsError,
    refetch: refetchRequests,
  } = useListMyServiceRequestsQuery({ limit: 100 });
  const {
    data: knowledgeResponse,
    isLoading: knowledgeLoading,
    isError: knowledgeFailed,
    error: knowledgeError,
    refetch: refetchKnowledge,
  } = useListPublishedKnowledgeArticlesQuery({ limit: 100 });
  const [createRequest, { isLoading: isCreating }] =
    useCreateServiceRequestMutation();

  const requests = requestResponse?.data ?? [];
  const articles = knowledgeResponse?.data ?? [];
  const requestCount = requestResponse?.meta?.total ?? 0;
  const articleCount = knowledgeResponse?.meta?.total ?? 0;

  const openCreateForm = () => {
    setView("requests");
    setCreateOpen(true);
    setFormError("");
  };

  const handleCreateRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const requestTitle = title.trim();
    if (!requestTitle) {
      setFormError("Enter a request title.");
      return;
    }

    setFormError("");
    try {
      await createRequest({
        title: requestTitle,
        description: description.trim(),
      }).unwrap();
      toast.success("Request submitted.");
      setTitle("");
      setDescription("");
      setCreateOpen(false);
      setView("requests");
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  };

  return (
    <BaseScreen
      title="Employee Center"
      description="Submit and track your service requests and find published knowledge"
      breadcrumbs={[{ label: "Employee Center" }]}
      backTo="/organization"
      backLabel="Back to Home"
      primaryAction={{
        label: "Create Request",
        onClick: openCreateForm,
      }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2" aria-label="Employee Center views">
          <Button
            onClick={() => setView("dashboard")}
            variant={view === "dashboard" ? "primary" : "outline"}
            size="sm"
          >
            <LayoutDashboard aria-hidden="true" className="mr-1 h-4 w-4" />
            Dashboard
          </Button>
          <Button
            onClick={() => setView("requests")}
            variant={view === "requests" ? "primary" : "outline"}
            size="sm"
          >
            <Ticket aria-hidden="true" className="mr-1 h-4 w-4" />
            Requests
          </Button>
          <Button
            onClick={() => setView("knowledge")}
            variant={view === "knowledge" ? "primary" : "outline"}
            size="sm"
          >
            <BookOpen aria-hidden="true" className="mr-1 h-4 w-4" />
            Knowledge
          </Button>
        </div>

        {createOpen && (
          <form
            onSubmit={handleCreateRequest}
            className="rounded-lg border border-slate-200 bg-white p-5"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              Create a service request
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              This request will be submitted for your account.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="employee-request-title"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Request title <span className="text-red-600">*</span>
                </label>
                <input
                  id="employee-request-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  maxLength={240}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>
              <div>
                <label
                  htmlFor="employee-request-description"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Description
                </label>
                <textarea
                  id="employee-request-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  maxLength={20000}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>
              {formError && (
                <p role="alert" className="text-sm text-red-700">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCreating}
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating || !title.trim()}>
                  {isCreating ? "Submitting…" : "Submit Request"}
                </Button>
              </div>
            </div>
          </form>
        )}

        {view === "dashboard" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      My Requests
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {requestsLoading ? "…" : requestsFailed ? "—" : requestCount}
                    </p>
                  </div>
                  <Ticket aria-hidden="true" className="h-8 w-8 text-brand-500" />
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Published Knowledge
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {knowledgeLoading
                        ? "…"
                        : knowledgeFailed
                          ? "—"
                          : articleCount}
                    </p>
                  </div>
                  <BookOpen
                    aria-hidden="true"
                    className="h-8 w-8 text-brand-500"
                  />
                </div>
              </div>
            </div>

            <section className="space-y-5 lg:col-span-8">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Welcome to Employee Center
                </h2>
                <p className="text-sm text-slate-500">
                  Submit requests, track their status, and find published answers.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="text-xs font-semibold uppercase text-slate-500">
                  Quick Actions
                </h3>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Button onClick={openCreateForm}>
                    <Wrench aria-hidden="true" className="mr-2 h-4 w-4" />
                    Request Service
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setView("knowledge")}
                  >
                    <BookOpen aria-hidden="true" className="mr-2 h-4 w-4" />
                    Browse Knowledge
                  </Button>
                </div>
              </div>
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase text-slate-500">
                    Recent Requests
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setView("requests")}
                  >
                    View all
                  </Button>
                </div>
                <RequestRows
                  requests={requests.slice(0, 5)}
                  isLoading={requestsLoading}
                  isError={requestsFailed}
                  errorMessage={apiErrorMessage(requestsError)}
                  onRetry={refetchRequests}
                />
              </section>
            </section>
          </div>
        )}

        {view === "requests" && (
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  My Requests
                </h2>
                <p className="text-sm text-slate-500">
                  Showing {requests.length} of {requestCount} requests for your account.
                </p>
              </div>
              <Button onClick={openCreateForm}>Create Request</Button>
            </div>
            <RequestRows
              requests={requests}
              isLoading={requestsLoading}
              isError={requestsFailed}
              errorMessage={apiErrorMessage(requestsError)}
              onRetry={refetchRequests}
            />
          </section>
        )}

        {view === "knowledge" && (
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Published Knowledge
              </h2>
              <p className="text-sm text-slate-500">
                {articleCount} published articles available.
              </p>
            </div>
            {knowledgeFailed ? (
              <div role="alert" className="mt-4 text-sm text-red-700">
                <p>Failed to load published articles: {apiErrorMessage(knowledgeError)}</p>
                <Button
                  className="mt-2"
                  variant="outline"
                  onClick={refetchKnowledge}
                >
                  Retry
                </Button>
              </div>
            ) : knowledgeLoading ? (
              <p className="mt-4 text-sm text-slate-500" role="status">
                Loading published articles…
              </p>
            ) : articles.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No published knowledge articles are available.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {articles.map((article) => (
                  <li key={article.id} className="py-4 first:pt-0 last:pb-0">
                    <h3 className="font-medium text-slate-900">
                      {article.title}
                    </h3>
                    {article.summary && (
                      <p className="mt-1 text-sm text-slate-600">
                        {article.summary}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-500">
                      {article.number}
                      {article.category?.name
                        ? ` · ${article.category.name}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </BaseScreen>
  );
}

function RequestRows({
  requests,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: {
  requests: Array<{
    id: string;
    number: string;
    title: string;
    statusKey: string;
    createdAt: string;
  }>;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
}) {
  if (isError) {
    return (
      <div role="alert" className="mt-4 text-sm text-red-700">
        <p>Failed to load your requests: {errorMessage}</p>
        <Button className="mt-2" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }
  if (isLoading) {
    return (
      <p className="mt-4 text-sm text-slate-500" role="status">
        <Clock aria-hidden="true" className="mr-1 inline h-4 w-4" />
        Loading your requests…
      </p>
    );
  }
  if (requests.length === 0) {
    return (
      <p className="mt-4 text-sm text-slate-500">
        You have not submitted any requests yet.
      </p>
    );
  }
  return (
    <ul className="mt-4 divide-y divide-slate-100">
      {requests.map((request) => (
        <li
          key={request.id}
          className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
        >
          <div>
            <p className="font-medium text-slate-900">{request.title}</p>
            <p className="text-xs text-slate-500">
              {request.number} · {new Date(request.createdAt).toLocaleDateString()}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
            {request.statusKey.replaceAll("_", " ")}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default EmployeeCenterScreen;
