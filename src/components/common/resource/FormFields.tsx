import type { FormField } from "./types";
import { displayValue } from "./helpers";
import { apiErrorMessage } from "@services/http";
import {
  useListEmailTemplatesQuery,
  useListAssetCategoriesQuery,
  useListCiTypesQuery,
  useListKnowledgeCategoriesQuery,
  useListItsmCategoriesQuery,
  useListRolesQuery,
  useListServiceCategoriesQuery,
  useListServicesQuery,
  useListSlaPoliciesQuery,
  useListSupportQueuesQuery,
  useListOrganizationsQuery,
  useListWebhookEventKeysQuery,
} from "@services/saasadmin";
import type { ApiRecord } from "@services/saasadmin";
import {
  useListCatalogCategoryQuery,
  useListDepartmentQuery,
  useListLocationQuery,
  useListTeamQuery,
  useListUsersQuery,
  useListNotificationTemplateQuery,
} from "@services/organizationadmin";

interface FieldInputProps {
  field: FormField;
  value: unknown;
  onChange: (key: string, value: unknown) => void;
  error?: string;
}

const baseClass =
  "block w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-400 focus:ring-1 focus:ring-brand-200 outline-none";

const fieldLabel = (field: FormField) => (
  <label
    htmlFor={`field-${field.key}`}
    className="mb-1 block text-sm font-medium text-slate-700"
  >
    {field.label}
    {field.required && <span className="text-red-500"> *</span>}
  </label>
);

/**
 * Organization picker backed by the shared organization list endpoint. Kept as its own
 * component so it can be composed into any form via `optionsSource: "organizations"`.
 */
function FieldError({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="mt-1 text-xs text-red-600">{error}</p>;
}

function OrganizationOptionsSelect({
  field,
  value,
  onChange,
  error,
}: FieldInputProps) {
  const { data, isLoading, isError, error: queryError } = useListOrganizationsQuery({
    limit: 200,
  });
  const organizations = (data?.data ?? []) as ApiRecord[];

  return (
    <div>
      {fieldLabel(field)}
      <select
        id={`field-${field.key}`}
        value={String((value as string) ?? "")}
        onChange={(e) => onChange(field.key, e.target.value)}
        className={baseClass}
      >
        <option value="">
          {isLoading ? "Loading organizations…" : "Select organization…"}
        </option>
        {organizations.map((organization) => (
          <option key={String(organization.id)} value={String(organization.id)}>
            {String(organization.name ?? organization.slug ?? organization.id)}
          </option>
        ))}
      </select>
      {field.help && (
        <p className="mt-1 text-xs text-slate-500">{field.help}</p>
      )}
      <FieldError
        error={error ?? (isError ? apiErrorMessage(queryError) : undefined)}
      />
    </div>
  );
}

function getRemoteOptions(
  payload: unknown,
  valueField: "id" | "key" = "id",
): Array<{ value: string; label: string }> {
  if (!payload || typeof payload !== "object" || !("data" in payload)) return [];
  const rows = (payload as { data?: unknown }).data;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const record = row as Record<string, unknown>;
    const value = record[valueField] ?? record.id ?? record.key;
    if (typeof value !== "string" && typeof value !== "number") return [];
    const name =
      record.name ??
      record.label ??
      [record.firstName, record.lastName].filter(Boolean).join(" ");
    return [
      {
        value: String(value),
        label: typeof name === "string" && name ? name : String(value),
      },
    ];
  });
}

function RemoteOptionsSelect({
  field,
  value,
  onChange,
  error,
  options,
  isLoading,
  queryError,
}: FieldInputProps & {
  options: Array<{ value: string; label: string }>;
  isLoading: boolean;
  queryError?: string;
}) {
  return (
    <div>
      {fieldLabel(field)}
      <select
        id={`field-${field.key}`}
        value={String(value ?? "")}
        onChange={(event) => onChange(field.key, event.target.value)}
        className={baseClass}
      >
        <option value="">
          {isLoading ? "Loading options…" : `Select ${field.label.toLowerCase()}…`}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {field.help && <p className="mt-1 text-xs text-slate-500">{field.help}</p>}
      <FieldError error={error ?? queryError} />
    </div>
  );
}

function UserOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListUsersQuery({ limit: 200 });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function TeamOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListTeamQuery({ limit: 200 });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function DepartmentOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListDepartmentQuery({
    limit: 200,
  });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function LocationOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListLocationQuery({
    limit: 200,
  });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function CatalogCategoryOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListCatalogCategoryQuery({
    limit: 200,
  });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function ServiceCategoryOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListServiceCategoriesQuery();
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function ServiceOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListServicesQuery({
    limit: 100,
  });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function PlatformRolesMultiSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListRolesQuery({
    limit: 100,
  });
  return (
    <RemoteOptionsMultiSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function WebhookEventKeysMultiSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListWebhookEventKeysQuery();
  return (
    <RemoteOptionsMultiSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function EmailTemplateOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListEmailTemplatesQuery({
    limit: 100,
  });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function OrganizationNotificationTemplateOptionsSelect(
  props: FieldInputProps,
) {
  const { data, isLoading, isError, error } =
    useListNotificationTemplateQuery({ limit: 200 });
  const templates = (data?.data ?? []).filter(
    (template) =>
      template.isEnabled && template.status === "ACTIVE" && template.channel === "EMAIL",
  );
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions({ data: templates })}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function SlaPolicyOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListSlaPoliciesQuery({
    limit: 100,
  });
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function SupportQueueOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListSupportQueuesQuery();
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function KnowledgeCategoryOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListKnowledgeCategoriesQuery();
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data, props.field.optionValueField)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function CiTypeOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListCiTypesQuery();
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data, props.field.optionValueField)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function AssetCategoryOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListAssetCategoriesQuery();
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data, props.field.optionValueField)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function ItsmCategoryOptionsSelect(props: FieldInputProps) {
  const { data, isLoading, isError, error } = useListItsmCategoriesQuery();
  return (
    <RemoteOptionsSelect
      {...props}
      options={getRemoteOptions(data)}
      isLoading={isLoading}
      queryError={isError ? apiErrorMessage(error) : undefined}
    />
  );
}

function RemoteOptionsMultiSelect({
  field,
  value,
  onChange,
  error,
  options,
  isLoading,
  queryError,
}: FieldInputProps & {
  options: Array<{ value: string; label: string }>;
  isLoading: boolean;
  queryError?: string;
}) {
  return (
    <div>
      {fieldLabel(field)}
      <select
        id={`field-${field.key}`}
        multiple
        value={Array.isArray(value) ? value.map(String) : []}
        onChange={(event) =>
          onChange(
            field.key,
            Array.from(event.currentTarget.selectedOptions, (option) =>
              option.value,
            ),
          )
        }
        className={`${baseClass} min-h-28`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {isLoading ? (
        <p className="mt-1 text-xs text-slate-500">Loading options…</p>
      ) : null}
      {field.help && <p className="mt-1 text-xs text-slate-500">{field.help}</p>}
      <FieldError error={error ?? queryError} />
    </div>
  );
}

export function FieldInput({ field, value, onChange, error }: FieldInputProps) {
  const handle = (next: unknown) => onChange(field.key, next);
  const current =
    field.type === "boolean"
      ? Boolean(value)
      : ((value as string | number) ?? "");

  if (field.readOnly) {
    return (
      <div>
        {fieldLabel(field)}
        <output
          id={`field-${field.key}`}
          className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
        >
          {displayValue(value)}
        </output>
        {field.help && (
          <p className="mt-1 text-xs text-slate-500">{field.help}</p>
        )}
      </div>
    );
  }

  if (field.type === "select" && field.optionsSource === "organizations") {
    return (
      <OrganizationOptionsSelect
        field={field}
        value={value}
        onChange={onChange}
        error={error}
      />
    );
  }
  if (field.type === "select") {
    switch (field.optionsSource) {
      case "users":
        return <UserOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "teams":
        return <TeamOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "departments":
        return <DepartmentOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "locations":
        return <LocationOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "catalog-categories":
        return <CatalogCategoryOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "service-categories":
        return <ServiceCategoryOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "services":
        return <ServiceOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "email-templates":
        return <EmailTemplateOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "organization-notification-templates":
        return (
          <OrganizationNotificationTemplateOptionsSelect
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
      case "sla-policies":
        return <SlaPolicyOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "support-queues":
        return <SupportQueueOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "knowledge-categories":
        return <KnowledgeCategoryOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "ci-types":
        return <CiTypeOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "asset-categories":
        return <AssetCategoryOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
      case "itsm-categories":
        return <ItsmCategoryOptionsSelect field={field} value={value} onChange={onChange} error={error} />;
    }
  }
  if (
    field.type === "multiselect" &&
    field.optionsSource === "platform-roles"
  ) {
    return (
      <PlatformRolesMultiSelect
        field={field}
        value={value}
        onChange={onChange}
        error={error}
      />
    );
  }
  if (
    field.type === "multiselect" &&
    field.optionsSource === "webhook-event-keys"
  ) {
    return (
      <WebhookEventKeysMultiSelect
        field={field}
        value={value}
        onChange={onChange}
        error={error}
      />
    );
  }
  if (field.type === "multiselect" && field.options) {
    return (
      <RemoteOptionsMultiSelect
        field={field}
        value={value}
        onChange={onChange}
        error={error}
        options={field.options.map((option) => ({
          value: String(option.value),
          label: option.label,
        }))}
        isLoading={false}
      />
    );
  }

  return (
    <div>
      {fieldLabel(field)}
      {field.type === "textarea" || field.type === "json" ? (
        <textarea
          id={`field-${field.key}`}
          value={String(current)}
          placeholder={field.placeholder}
          rows={4}
          onChange={(e) => handle(e.target.value)}
          className={baseClass}
        />
      ) : field.type === "select" ? (
        <select
          id={`field-${field.key}`}
          value={String(current)}
          onChange={(e) => handle(e.target.value)}
          className={baseClass}
        >
          <option value="">Select…</option>
          {field.options?.map((opt) => (
            <option
              key={String(opt.value)}
              value={opt.value as string | number}
            >
              {opt.label}
            </option>
          ))}
        </select>
      ) : field.type === "boolean" ? (
        <div className="mt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              id={`field-${field.key}`}
              type="checkbox"
              checked={current as boolean}
              onChange={(e) => handle(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-slate-700">
              {current ? "Enabled" : "Disabled"}
            </span>
          </label>
        </div>
      ) : (
        <input
          id={`field-${field.key}`}
          type={
            field.type === "date"
              ? "date"
              : field.type === "number"
              ? "number"
              : field.type === "password"
                ? "password"
                : "text"
          }
          value={String(current)}
          placeholder={field.placeholder}
          onChange={(e) =>
            handle(
              field.type === "number" && e.target.value !== ""
                ? Number(e.target.value)
                : e.target.value,
            )
          }
          className={baseClass}
        />
      )}
      {field.help && (
        <p className="mt-1 text-xs text-slate-500">{field.help}</p>
      )}
      <FieldError error={error} />
    </div>
  );
}

export function FormGrid({
  fields,
  values,
  onChange,
  errors,
}: {
  fields: FormField[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  errors?: Record<string, string>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((field) => (
        <div
          key={field.key}
          className={
            field.type === "textarea" ||
            field.type === "json" ||
            field.type === "select" ||
            field.type === "multiselect"
              ? "sm:col-span-2"
              : undefined
          }
        >
          <FieldInput
            field={field}
            value={values[field.key]}
            onChange={onChange}
            error={errors?.[field.key]}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Validates a set of form fields against their `required` flag. Returns a map
 * of field key to error message. Only does client-side presence checks; the
 * backend must still perform authoritative validation.
 */
export function validateRequiredFields(
  fields: FormField[],
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.readOnly) continue;
    const value = values[field.key];
    const empty =
      value === undefined ||
      value === null ||
      (Array.isArray(value)
        ? value.length === 0
        : String(value).trim() === "");
    if (field.required && field.type !== "boolean" && empty) {
      errors[field.key] = `${field.label} is required`;
      continue;
    }
    if (field.type === "json" && !empty) {
      try {
        const parsed: unknown = JSON.parse(String(value));
        const validObject =
          typeof parsed === "object" &&
          parsed !== null &&
          !Array.isArray(parsed) &&
          (field.allowEmptyJson || Object.keys(parsed).length > 0);
        const validArray =
          Array.isArray(parsed) &&
          (field.allowEmptyJson || parsed.length > 0);
        const valid =
          field.jsonShape === "array"
            ? validArray
            : field.jsonShape === "any"
              ? validObject || validArray
              : validObject;
        if (!valid) {
          const expected =
            field.jsonShape === "array"
              ? "array"
              : field.jsonShape === "any"
                ? "object or array"
                : "object";
          errors[field.key] =
            `${field.label} must be a non-empty JSON ${expected}`;
        }
      } catch {
        errors[field.key] = `${field.label} must be valid JSON`;
      }
    }
  }
  return errors;
}
