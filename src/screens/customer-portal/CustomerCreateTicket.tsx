import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { Button, Field, Input, Select, Textarea } from "@components/common/ui";
import { toast } from "react-hot-toast";
import {
  useCreateCustomerPortalTicketMutation,
  useGetCustomerPortalTicketConfigurationQuery,
  type ImpactLevel,
} from "@services/organizationadmin";
import { CustomerPortalShell } from "./CustomerPortalShell";
import { apiErrorMessage } from "@services/http";

interface TicketFormState {
  title: string;
  description: string;
  categoryId: string;
  priorityKey: string;
  impact: ImpactLevel;
  urgency: ImpactLevel;
}

function isImpactLevel(value: string): value is ImpactLevel {
  return ["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(value);
}

export function CustomerCreateTicket() {
  const navigate = useNavigate();
  const [form, setForm] = useState<TicketFormState>({
    title: "",
    description: "",
    categoryId: "",
    priorityKey: "",
    impact: "MEDIUM",
    urgency: "MEDIUM",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [trigger, { isLoading: isSubmitting }] =
    useCreateCustomerPortalTicketMutation();
  const {
    data: configurationData,
    isLoading: configurationLoading,
    isError: configurationError,
  } = useGetCustomerPortalTicketConfigurationQuery();

  const categories = configurationData?.data.categories ?? [];
  const priorities = configurationData?.data.priorities ?? [];

  useEffect(() => {
    if (
      priorities.length > 0 &&
      !priorities.some((priority) => priority.key === form.priorityKey)
    ) {
      setForm((current) => ({
        ...current,
        priorityKey:
          priorities.find((priority) => priority.key.toLowerCase() === "medium")
            ?.key ?? priorities[0]!.key,
      }));
    }
  }, [form.priorityKey, priorities]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    if (!form.title.trim()) {
      setErrors({ title: "Title is required." });
      return;
    }
    if (!form.description.trim()) {
      setErrors({ description: "Description is required." });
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
      }).unwrap();
      toast.success("Ticket created successfully");
      navigate("/portal/tickets", { replace: true });
    } catch (cause) {
      const msg = apiErrorMessage(
        (cause as { data?: unknown } | undefined)?.data,
      );
      setErrors({ submit: msg });
      toast.error(msg);
    }
  };

  if (configurationLoading) {
    return (
      <CustomerPortalShell>
        <div className="p-6 text-slate-500">Loading ticket form…</div>
      </CustomerPortalShell>
    );
  }

  if (configurationError) {
    return (
      <CustomerPortalShell>
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Ticket categories and priorities could not be loaded. Please try again.
        </div>
      </CustomerPortalShell>
    );
  }

  return (
    <CustomerPortalShell>
      <div className="max-w-2xl">
        <header className="mb-6">
          <button
            onClick={() => navigate("/portal/tickets", { replace: true })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]/80"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Tickets
          </button>
          <h1 className="mt-1 text-2xl font-bold text-[hsl(var(--foreground))] tracking-tight">
            New Support Ticket
          </h1>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            Report an issue or request assistance. We will route it to the right team.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Subject" htmlFor="title" required>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              placeholder="Cooling unit alert in Ashburn DC1"
            />
          </Field>
          <Field label="Description" htmlFor="description" required>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              required
              rows={5}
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
            <Field label="Priority" htmlFor="priorityKey" required>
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
          {priorities.length === 0 && (
            <p role="alert" className="text-sm text-red-700">
              Ticket submission is unavailable because no active priorities are configured.
            </p>
          )}
          {categories.length === 0 && (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              No active ticket categories are configured. You can still submit without a category.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Impact" htmlFor="impact" required>
              <Select
                id="impact"
                value={form.impact}
                onChange={(e) => {
                  if (isImpactLevel(e.target.value)) {
                    setForm({ ...form, impact: e.target.value });
                  }
                }}
                required
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </Select>
            </Field>
            <Field label="Urgency" htmlFor="urgency" required>
              <Select
                id="urgency"
                value={form.urgency}
                onChange={(e) => {
                  if (isImpactLevel(e.target.value)) {
                    setForm({ ...form, urgency: e.target.value });
                  }
                }}
                required
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </Select>
            </Field>
          </div>
          {errors.submit && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errors.submit}
            </p>
          )}
          <Button
            type="submit"
            disabled={isSubmitting || priorities.length === 0}
            className="w-full flex items-center justify-center"
          >
            <LifeBuoy className="h-4 w-4 mr-2" />
            Submit Ticket
          </Button>
        </form>
      </div>
    </CustomerPortalShell>
  );
}
