import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { Button, Field, Input, Select, Textarea } from "@components/common/ui";
import { toast } from "react-hot-toast";
import { useCreateIncidentMutation } from "@services/organizationadmin";
import {
  useListIncidentCategoryQuery,
  useListIncidentPriorityQuery,
} from "@services/organizationadmin";
import { ScreenFrame } from "@components/common/ScreenFrame";
import { apiErrorMessage } from "@services/http";

export function CreateTicketScreen() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    priorityKey: "",
    impact: "MEDIUM",
    urgency: "MEDIUM",
    source: "PORTAL",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [trigger, { isLoading: isSubmitting }] = useCreateIncidentMutation();
  const categoriesQuery = useListIncidentCategoryQuery();
  const prioritiesQuery = useListIncidentPriorityQuery();

  const categories = categoriesQuery.data?.data ?? [];
  const priorities = prioritiesQuery.data?.data ?? [];

  useEffect(() => {
    if (
      priorities.length > 0 &&
      !priorities.some((priority) => priority.key === form.priorityKey)
    ) {
      setForm((current) => ({
        ...current,
        priorityKey: getDefaultPriorityKey(priorities),
      }));
    }
  }, [form.priorityKey, priorities]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    if (!form.title.trim() || !form.description.trim()) {
      setErrors({ submit: "Subject and description are required." });
      return;
    }
    if (!form.priorityKey) {
      setErrors({ submit: "Select an active priority before creating a ticket." });
      return;
    }
    try {
      await trigger({
        title: form.title.trim(),
        description: form.description.trim(),
        categoryId: form.categoryId || null,
        priorityKey: form.priorityKey,
        impact: form.impact,
        urgency: form.urgency,
        source: form.source,
      }).unwrap();
      toast.success("Ticket created");
      navigate("/organization/service-desk/all-service-desk-tickets", {
        replace: true,
      });
    } catch (cause) {
      const msg = apiErrorMessage(
        (cause as { data?: unknown } | undefined)?.data,
      );
      setErrors({ submit: msg });
      toast.error(msg);
    }
  };

  if (categoriesQuery.isLoading || prioritiesQuery.isLoading) {
    return (
      <div className="p-6 text-slate-500">Loading ticket form…</div>
    );
  }

  const configurationError =
    categoriesQuery.isError || prioritiesQuery.isError;

  return (
    <ScreenFrame
      title="Create Ticket"
      description="Report a data-center issue. The ticket is routed to the support group matching its category."
      breadcrumbs={[
        { label: "Service Desk", href: "/organization" },
        { label: "Create Ticket" },
      ]}
      backTo="/organization/service-desk/all-service-desk-tickets"
      backLabel="Back to tickets"
      actions={
        <Button
          type="submit"
          form="create-ticket-form"
          disabled={
            isSubmitting ||
            configurationError ||
            priorities.length === 0
          }
        >
          <LifeBuoy className="h-4 w-4 mr-1" />
          {isSubmitting ? "Creating…" : "Create Ticket"}
        </Button>
      }
    >
      <form
        id="create-ticket-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {configurationError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            Ticket categories or priorities could not be loaded. Retry before
            creating a ticket.
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-3"
              onClick={() => {
                void categoriesQuery.refetch();
                void prioritiesQuery.refetch();
              }}
            >
              Retry
            </Button>
          </div>
        ) : null}
        {priorities.length === 0 && !configurationError ? (
          <p role="alert" className="text-sm text-red-700">
            Ticket submission is unavailable because no active priorities are
            configured.
          </p>
        ) : null}
        <Field label="Subject" htmlFor="title">
          <Input
            id="title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            placeholder="Cooling unit alert in Ashburn DC1"
          />
        </Field>
        <Field label="Description" htmlFor="description">
          <Textarea
            id="description"
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            required
            rows={4}
            placeholder="Describe the issue, affected service, and any error messages."
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Category" htmlFor="categoryId">
            <Select
              id="categoryId"
              value={form.categoryId}
              onChange={(e) =>
                setForm({ ...form, categoryId: e.target.value })
              }
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" htmlFor="priorityKey">
            <Select
              id="priorityKey"
              value={form.priorityKey}
              onChange={(e) =>
                setForm({ ...form, priorityKey: e.target.value })
              }
              required
            >
              {priorities.map((priority) => (
                <option key={priority.id} value={priority.key}>
                  {priority.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Impact" htmlFor="impact">
            <Select
              id="impact"
              value={form.impact}
              onChange={(e) => setForm({ ...form, impact: e.target.value })}
              required
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </Select>
          </Field>
          <Field label="Urgency" htmlFor="urgency">
            <Select
              id="urgency"
              value={form.urgency}
              onChange={(e) => setForm({ ...form, urgency: e.target.value })}
              required
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </Select>
          </Field>
        </div>
        <Field label="Source channel" htmlFor="source">
          <Select
            id="source"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
          >
            <option value="PORTAL">Customer Portal</option>
            <option value="EMAIL">Email</option>
            <option value="PHONE">Phone</option>
            <option value="API">REST API</option>
            <option value="MONITORING">Monitoring Alert</option>
          </Select>
        </Field>
        {errors.submit && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errors.submit}
          </p>
        )}
      </form>
    </ScreenFrame>
  );
}

export function getDefaultPriorityKey(
  priorities: ReadonlyArray<{ key: string }>,
) {
  return (
    priorities.find((priority) => priority.key.toLowerCase() === "medium")
      ?.key ?? priorities[0]?.key ?? ""
  );
}
