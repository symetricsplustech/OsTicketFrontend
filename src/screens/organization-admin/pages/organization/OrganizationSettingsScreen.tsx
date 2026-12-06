import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@services/http";
import { useCan } from "@services/authorization/permissions";
import {
  useDeleteSettingMutation,
  useListSettingsQuery,
  usePutSettingMutation,
  type OrganizationSetting,
} from "@services/organizationadmin/settingsApi";
import { Button, EmptyState, ErrorState, Input, PageLoader, Select, Textarea } from "@components/common/ui";

type SettingValueType = "string" | "number" | "boolean" | "json";

interface SettingDraft {
  value: string;
  type: SettingValueType;
}

function getValueType(value: unknown): SettingValueType {
  if (value === null) return "json";
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  if (value !== null && typeof value === "object") return "json";
  return "string";
}

function formatValue(value: unknown, type: SettingValueType): string {
  if (type === "json") return JSON.stringify(value, null, 2);
  return value == null ? "" : String(value);
}

function parseValue(value: string, type: SettingValueType): unknown {
  if (type === "number") {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) throw new Error("Enter a valid number.");
    return parsed;
  }
  if (type === "boolean") {
    if (value !== "true" && value !== "false") {
      throw new Error("Choose true or false.");
    }
    return value === "true";
  }
  if (type === "json") return JSON.parse(value) as unknown;
  return value;
}

function settingCategory(key: string): string {
  return key.split(".")[0] || "other";
}

function SettingValueEditor({
  draft,
  onChange,
}: {
  draft: SettingDraft;
  onChange: (draft: SettingDraft) => void;
}) {
  if (draft.type === "json") {
    return (
      <Textarea
        rows={4}
        value={draft.value}
        onChange={(event) => onChange({ ...draft, value: event.target.value })}
        className="font-mono text-xs"
        aria-label="Setting value"
      />
    );
  }

  if (draft.type === "boolean") {
    return (
      <Select
        value={draft.value}
        onChange={(event) => onChange({ ...draft, value: event.target.value })}
        aria-label="Setting value"
      >
        <option value="true">True</option>
        <option value="false">False</option>
      </Select>
    );
  }

  return (
    <Input
      type={draft.type === "number" ? "number" : "text"}
      value={draft.value}
      onChange={(event) => onChange({ ...draft, value: event.target.value })}
      aria-label="Setting value"
    />
  );
}

function toDraft(setting: OrganizationSetting): SettingDraft {
  const type = getValueType(setting.value);
  return { type, value: formatValue(setting.value, type) };
}

function CategoryLabel({ value }: { value: string }) {
  return (
    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
      {value.replaceAll("_", " ")}
    </span>
  );
}

export function OrganizationSettingsScreen() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [drafts, setDrafts] = useState<Record<string, SettingDraft>>({});
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newType, setNewType] = useState<SettingValueType>("string");
  const [formError, setFormError] = useState("");
  const canManageSettings = useCan("settings.manage");
  const { data, isLoading, isError, error } = useListSettingsQuery({
    page: 1,
    limit: 200,
  });
  const [putSetting, putState] = usePutSettingMutation();
  const [deleteSetting, deleteState] = useDeleteSettingMutation();

  const settings = data?.data ?? [];
  const categories = useMemo(
    () => [...new Set(settings.map((setting) => settingCategory(setting.key)))].sort(),
    [settings],
  );
  const visibleSettings = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return settings.filter((setting) => {
      const matchesSearch = !needle || setting.key.toLowerCase().includes(needle);
      const matchesCategory =
        !category || settingCategory(setting.key) === category;
      return matchesSearch && matchesCategory;
    });
  }, [settings, search, category]);

  const save = async (key: string, draft: SettingDraft) => {
    try {
      const value = parseValue(draft.value, draft.type);
      await putSetting({ key, value }).unwrap();
      setDrafts((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      toast.success("Setting saved.");
    } catch (saveError) {
      toast.error(apiErrorMessage(saveError));
    }
  };

  const createSetting = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const key = newKey.trim();
    if (!key) {
      setFormError("Enter a setting key.");
      return;
    }
    try {
      const value = parseValue(newValue, newType);
      await putSetting({ key, value }).unwrap();
      setNewKey("");
      setNewValue("");
      setNewType("string");
      setFormError("");
      toast.success("Setting created.");
    } catch (createError) {
      const message = apiErrorMessage(createError);
      setFormError(message);
      toast.error(message);
    }
  };

  const removeSetting = async (setting: OrganizationSetting) => {
    if (!window.confirm(`Delete the setting "${setting.key}"?`)) return;
    try {
      await deleteSetting(setting.key).unwrap();
      toast.success("Setting deleted.");
    } catch (deleteError) {
      toast.error(apiErrorMessage(deleteError));
    }
  };

  if (isLoading) return <PageLoader label="Loading organization settings…" />;
  if (isError) {
    return (
      <ErrorState message={`Could not load organization settings: ${apiErrorMessage(error)}`} />
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
          Organization &amp; Users
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">
          Organization Settings
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-500">
          Manage organization settings stored by the platform. Values are loaded from
          the server and saved immediately.
        </p>
        <details className="mt-3 max-w-3xl rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-600">
          <summary className="cursor-pointer font-medium text-slate-700">
            Supported UI customization
          </summary>
          <p className="mt-2">
            Create or edit the JSON setting <code>ui.config</code> to customize
            workspace branding and existing navigation labels, visibility,
            ordering, and section icons. These presentation options do not
            change permissions or grant access to routes.
          </p>
          <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-3 text-xs">
            {`{
  "branding": { "workspaceName": "Service Desk" },
  "features": { "dashboard": true },
  "navigation": {
    "sections": {
      "dashboard": { "label": "Overview", "order": 1, "icon": "dashboard" }
    },
    "items": {
      "organization-overview": { "label": "Home", "hidden": false }
    }
  }
}`}
          </pre>
          <p className="mt-2">
            Section icons are limited to the built-in set: activity, analytics,
            book, building, dashboard, database, help, service, settings,
            security, users, and workflow. Navigation keys must match existing
            entries.
          </p>
        </details>
      </header>

      {canManageSettings ? (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Add a setting</h2>
          <form
            className="mt-3 grid gap-3 md:grid-cols-[minmax(12rem,1fr)_10rem_minmax(12rem,1.5fr)_auto]"
            onSubmit={createSetting}
          >
            <Input
              value={newKey}
              onChange={(event) => setNewKey(event.target.value)}
              placeholder="setting.key"
              aria-label="New setting key"
            />
            <Select
              value={newType}
              onChange={(event) => setNewType(event.target.value as SettingValueType)}
              aria-label="New setting type"
            >
              <option value="string">Text</option>
              <option value="number">Number</option>
              <option value="boolean">Boolean</option>
              <option value="json">JSON</option>
            </Select>
            {newType === "json" ? (
              <Textarea
                value={newValue}
                onChange={(event) => setNewValue(event.target.value)}
                placeholder='{"enabled": true}'
                aria-label="New setting value"
                rows={2}
              />
            ) : newType === "boolean" ? (
              <Select
                value={newValue || "false"}
                onChange={(event) => setNewValue(event.target.value)}
                aria-label="New setting value"
              >
                <option value="true">True</option>
                <option value="false">False</option>
              </Select>
            ) : (
              <Input
                type={newType === "number" ? "number" : "text"}
                value={newValue}
                onChange={(event) => setNewValue(event.target.value)}
                placeholder="Value"
                aria-label="New setting value"
              />
            )}
            <Button type="submit" disabled={putState.isLoading}>
              Add
            </Button>
          </form>
          {formError ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {formError}
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search setting keys…"
            aria-label="Search settings"
          />
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by setting category"
            className="sm:max-w-56"
          >
            <option value="">All categories</option>
            {categories.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>

        {visibleSettings.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title={settings.length ? "No matching settings" : "No settings configured"}
              description={
                settings.length
                  ? "Change the search or category filter."
                  : "Add a setting above to configure this organization."
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleSettings.map((setting) => {
              const draft = drafts[setting.key] ?? toDraft(setting);
              return (
                <article
                  key={setting.key}
                  className="grid gap-3 p-4 lg:grid-cols-[minmax(12rem,0.8fr)_minmax(16rem,1.5fr)_auto] lg:items-start"
                >
                  <div className="min-w-0">
                    <p className="break-all font-mono text-xs font-semibold text-slate-800">
                      {setting.key}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <CategoryLabel value={settingCategory(setting.key)} />
                      <span className="text-xs uppercase text-slate-400">
                        {draft.type}
                      </span>
                    </div>
                  </div>
                  <SettingValueEditor
                    draft={draft}
                    onChange={(next) =>
                      setDrafts((current) => ({
                        ...current,
                        [setting.key]: next,
                      }))
                    }
                  />
                  {canManageSettings ? (
                    <div className="flex gap-2 lg:justify-end">
                      <Button
                        type="button"
                        disabled={putState.isLoading || !drafts[setting.key]}
                        onClick={() => void save(setting.key, draft)}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={deleteState.isLoading}
                        onClick={() => void removeSetting(setting)}
                      >
                        Delete
                      </Button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default OrganizationSettingsScreen;
