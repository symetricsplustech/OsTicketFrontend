import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { AlertCircle } from "lucide-react";
import { useAppSelector } from "@store/hooks";
import { selectPermissions } from "@services/auth/authSlice";
import { matchesPermissions } from "@services/authorization/permissions";
import { ScreenFrame } from "@components/common/ScreenFrame";
import { StatCard } from "@components/common/StatCard";
import { DataTable } from "@components/common/DataTable";
import { SearchFilters } from "@components/common/SearchFilters";
import { Pagination } from "@components/common/Pagination";
import { StatusBadge } from "@components/common/Badge";
import { Modal } from "@components/common/Modal";
import { ConfirmDialog } from "@components/common/ConfirmDialog";
import { Button } from "@components/common/ui";
import { apiErrorMessage } from "@services/http";
import type {
  ResourceListConfig,
  ResourceListState,
  ResourceRow,
  RevealPayload,
} from "./types";
import {
  extractRows,
  extractTotal,
  rowText,
  getField,
  comparable,
  matchFilter,
} from "./helpers";
import { FormGrid, validateRequiredFields } from "./FormFields";
import { MutationBridge } from "./MutationBridge";
import { RevealModal } from "./RevealModal";
import { PromptDialog, type PromptOptions } from "@components/common/PromptDialog";

interface ResourceListScreenProps {
  config: ResourceListConfig;
}

/**
 * Create forms initialise every field to an empty string. Backend schemas treat
 * optional string fields as absent-or-nonempty, so forwarding `""` makes valid
 * submissions fail with a validation error. Drop empty optional values before
 * sending while preserving meaningful falsy values such as `false` and `0`.
 */
function withoutEmptyValues(
  body: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(body).filter(
      ([, value]) => value !== "" && value !== null && value !== undefined,
    ),
  );
}

function useResourceListState(config: ResourceListConfig) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<
    Record<string, string | number | boolean>
  >({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.pageSize ?? 10);
  const [sortBy, setSortBy] = useState<string | undefined>();
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [createOpen, setCreateOpen] = useState(false);

  const state: ResourceListState = {
    search,
    filters,
    page,
    pageSize,
    sortBy,
    sortOrder,
  };

  // Debounce the search term so server-paginated lists don't refetch per keystroke.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Server-paginated sources without a custom buildParams still need search,
  // pagination and active filters sent to the API — the server performs the
  // filtering, so passing them is required for the list to react at all.
  const queryState: ResourceListState = { ...state, search: debouncedSearch };
  const queryArgs =
    config.source.kind === "api"
      ? (config.source.buildParams?.(queryState) ??
        (config.source.serverPagination
          ? {
              search: debouncedSearch.trim() || undefined,
              page: state.page,
              limit: state.pageSize,
              sortBy: state.sortBy,
              sortOrder: state.sortOrder,
              ...filters,
            }
          : undefined))
      : undefined;
  const apiResult =
    config.source.kind === "api" ? config.source.useList(queryArgs) : undefined;

  const serverPagination =
    config.source.kind === "api" && config.source.serverPagination === true;

  const rawRows: ResourceRow[] = useMemo(() => {
    if (config.source.kind === "static") return config.source.rows;
    const payload = apiResult?.data;
    if (config.source.extractRows) return config.source.extractRows(payload);
    return extractRows(payload);
  }, [config.source, apiResult?.data]);

  const filterConfigs = config.filters ?? [];

  const visibleRows = useMemo(() => {
    if (serverPagination) return rawRows;
    let out = rawRows;
    const term = search.trim().toLowerCase();
    if (term) {
      out = out.filter((row) => {
        const hay = config.searchable
          ? config.searchable(row).toLowerCase()
          : rowText(row).toLowerCase();
        return hay.includes(term);
      });
    }
    for (const f of filterConfigs) {
      const expected = filters[f.key];
      if (expected === "" || expected === undefined) continue;
      out = out.filter((row) =>
        matchFilter(
          row,
          f.key,
          f.type === "daterange" ? "date" : f.type,
          expected,
        ),
      );
    }
    return out;
  }, [rawRows, search, filters, config, filterConfigs, serverPagination]);

  const sorted = useMemo(() => {
    if (serverPagination || !sortBy) return visibleRows;
    const direction = sortOrder === "asc" ? 1 : -1;
    return [...visibleRows].sort((a, b) => {
      const av = comparable(getField(a, sortBy));
      const bv = comparable(getField(b, sortBy));
      if (av < bv) return -1 * direction;
      if (av > bv) return 1 * direction;
      return 0;
    });
  }, [visibleRows, sortBy, sortOrder, serverPagination]);

  const serverTotal = serverPagination
    ? config.source.kind === "api" && config.source.extractTotal
      ? config.source.extractTotal(apiResult?.data)
      : extractTotal(apiResult?.data)
    : undefined;
  const total = serverTotal ?? sorted.length;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = serverPagination
    ? sorted
    : sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilterChange = (
    key: string,
    value: string | number | boolean,
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setPage(1);
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortOrder("asc");
    }
  };

  return {
    search,
    setSearch: handleSearchChange,
    filters,
    setFilters: handleFilterChange,
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    sortBy,
    sortOrder,
    handleSort,
    rows: paged,
    total,
    totalPages,
    apiResult,
    createOpen,
    setCreateOpen,
    handleClearFilters,
  };
}

const DANGER_WORDS =
  /delete|revoke|rotate|reject|cancel|disable|retire|suspend|archive|remove|stop|blacklist|purge/i;

function confirmVariant(message: string): "danger" | "info" {
  return DANGER_WORDS.test(message) ? "danger" : "info";
}

interface ConfirmState {
  title: string;
  message: string;
  variant: "danger" | "info";
  resolve: (ok: boolean) => void;
}

interface PromptState extends PromptOptions {
  title: string;
  resolve: (value: string | null) => void;
}

export function ResourceListScreen({ config }: ResourceListScreenProps) {
  const structureKey = [
    config.path,
    config.source.kind,
    config.create ? "create" : "none",
    config.quickAction ? "quick" : "none",
  ].join(":");
  return <ResourceListContent key={structureKey} config={config} />;
}

function ResourceListContent({ config }: ResourceListScreenProps) {
  const permissions = useAppSelector(selectPermissions);
  const canRead = matchesPermissions(
    permissions,
    config.readPermission,
    config.readPermissionMode,
  );

  if (!canRead) {
    return (
      <ScreenFrame
        title={config.title}
        description={config.description}
        breadcrumbs={[
          { label: config.surfaceLabel ?? "SaaS Admin" },
          { label: config.sectionLabel },
          { label: config.title },
        ]}
        backTo={config.backTo}
        backLabel={config.backLabel}
      >
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          You do not have permission to view this data.
        </div>
      </ScreenFrame>
    );
  }

  return <AuthorizedResourceList config={config} />;
}

function AuthorizedResourceList({ config }: ResourceListScreenProps) {
  const permissions = useAppSelector(selectPermissions);
  const hasPermission = (
    required?: string | string[],
    mode: "all" | "any" = "all",
  ) => matchesPermissions(permissions, required, mode);
  const {
    search,
    setSearch,
    filters,
    setFilters,
    page,
    setPage,
    pageSize,
    setPageSize,
    sortBy,
    sortOrder,
    handleSort,
    rows,
    total,
    totalPages,
    apiResult,
    createOpen,
    setCreateOpen,
    handleClearFilters,
  } = useResourceListState(config);

  const navigate = useNavigate();

  const [form, setForm] = useState<Record<string, unknown>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [quickBusy, setQuickBusy] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [reveal, setReveal] = useState<RevealPayload | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [promptState, setPromptState] = useState<PromptState | null>(null);

  const askConfirm = (
    title: string,
    message: string,
  ): Promise<boolean> =>
    new Promise<boolean>((resolve) =>
      setConfirmState({ title, message, variant: confirmVariant(message), resolve }),
    );

  const askPrompt = (
    title: string,
    options: PromptOptions,
  ): Promise<string | null> =>
    new Promise<string | null>((resolve) =>
      setPromptState({ title, ...options, resolve }),
    );

  const create = hasPermission(
    config.create?.permission,
    config.create?.permissionMode,
  )
    ? config.create
    : undefined;
  const quick = hasPermission(
    config.quickAction?.permission,
    config.quickAction?.permissionMode,
  )
    ? config.quickAction
    : undefined;
  const actions = (config.actions ?? []).filter((action) =>
    hasPermission(action.permission, action.permissionMode),
  );

  const createTriggerRef = useRef<
    ((body?: unknown) => Promise<unknown>) | null
  >(null);
  const quickTriggerRef = useRef<((body?: unknown) => Promise<unknown>) | null>(
    null,
  );
  const actionTriggerRefs = useRef<
    Record<string, (body?: unknown) => Promise<unknown>>
  >({});

  const runQuickAction = async (row: ResourceRow) => {
    const trigger = quickTriggerRef.current;
    if (!quick || !trigger) return;
    if (quick.confirm) {
      const message =
        typeof quick.confirm === "function" ? quick.confirm(row) : quick.confirm;
      const ok = await askConfirm(quick.label, message);
      if (!ok) return;
    }
    setQuickBusy(String(row[config.rowId] ?? "row"));
    try {
      await trigger(quick.buildArg(row));
      toast.success(
        quick.successMessage
          ? quick.successMessage(row)
          : `${quick.label} saved.`,
      );
      apiResult?.refetch?.();
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setQuickBusy(null);
    }
  };

  const runRowAction = async (
    action: NonNullable<ResourceListConfig["actions"]>[number],
    row: ResourceRow,
  ) => {
    if (action.confirm) {
      const message =
        typeof action.confirm === "function"
          ? action.confirm(row)
          : action.confirm;
      const ok = await askConfirm(action.label, message);
      if (!ok) return;
    }
    if (!action.useAction) {
      action.onClick?.(row);
      return;
    }
    const trigger = actionTriggerRefs.current[action.label];
    if (!trigger) return;
    let input: string | undefined;
    if (action.promptFor) {
      const value = await askPrompt(action.label, action.promptFor);
      if (value === null) return;
      input = value;
    }
    setActionBusy(action.label);
    try {
      const result = await trigger(
        action.buildArg ? action.buildArg(row, input) : row,
      );
      const message =
        typeof action.successMessage === "function"
          ? action.successMessage(row)
          : (action.successMessage ?? `${action.label} completed.`);
      toast.success(message);
      if (action.reveal) setReveal(action.reveal(result));
      apiResult?.refetch?.();
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setActionBusy(null);
    }
  };

  const openCreate = () => {
    const initial: Record<string, unknown> = {};
    for (const field of create?.fields ?? []) {
      initial[field.key] =
        field.defaultValue ?? (field.type === "boolean" ? false : "");
    }
    setForm(initial);
    setFormErrors({});
    setCreateOpen(true);
  };

  const submitCreate = async () => {
    if (!create) return;
    const errors = validateRequiredFields(create.fields, form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSubmitting(true);
    try {
      const body = withoutEmptyValues(
        create.buildBody ? create.buildBody(form) : form,
      );
      const result = await createTriggerRef.current?.(body);
      toast.success(create.successMessage ?? "Created successfully.");
      setCreateOpen(false);
      setFormErrors({});
      if (create.reveal) setReveal(create.reveal(result));
      apiResult?.refetch?.();
      setPage(1);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const breadcrumbs = [
    { label: config.surfaceLabel ?? "SaaS Admin" },
    { label: config.sectionLabel },
    { label: config.title },
  ];

  const statsNodes = config.stats?.map((stat) => (
    <StatCard
      key={stat.key}
      label={stat.label}
      value={stat.compute(rows)}
      color={stat.color}
      icon={stat.icon}
    />
  ));

  const renderCell = (row: ResourceRow, key: string) => {
    const value = getField(row, key);
    if (key === "status" || key.endsWith(".status")) {
      return (
        <StatusBadge
          status={String(value ?? "—")}
          variant={config.statusVariant ? config.statusVariant(row) : undefined}
        />
      );
    }
    return <>{formatCell(value)}</>;
  };

  return (
    <ScreenFrame
      title={config.title}
      description={config.description}
      breadcrumbs={breadcrumbs}
      backTo={config.backTo}
      backLabel={config.backLabel}
      actions={
        create ? (
          <Button onClick={openCreate}>
            <span className="mr-1">+</span>
            {create.buttonLabel ??
              `Create ${config.title.replace(/\s*s$/, "")}`}
          </Button>
        ) : undefined
      }
    >
      {create ? (
        <MutationBridge
          hook={create.useCreate}
          onReady={(t) => (createTriggerRef.current = t)}
        />
      ) : null}
      {quick ? (
        <MutationBridge
          hook={quick.useAction}
          onReady={(t) => (quickTriggerRef.current = t)}
        />
      ) : null}
      {actions.map((action) =>
        action.useAction ? (
          <MutationBridge
            key={action.label}
            hook={action.useAction}
            onReady={(t) => {
              if (t) actionTriggerRefs.current[action.label] = t;
              else delete actionTriggerRefs.current[action.label];
            }}
          />
        ) : null,
      )}

      {statsNodes && statsNodes.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {statsNodes}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="p-4 pb-0">
          <SearchFilters
            searchValue={search}
            onSearchChange={setSearch}
            placeholder={`Search ${config.title.toLowerCase()}…`}
            filters={config.filters}
            filterValues={filters}
            onFilterChange={setFilters}
            onClearFilters={handleClearFilters}
          />
        </div>

        {Boolean(apiResult?.error) && (
          <div className="mx-4 mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Failed to load {config.title.toLowerCase()}:{" "}
              {apiErrorMessage(
                (apiResult?.error as { data?: unknown } | undefined)?.data,
              )}
            </span>
          </div>
        )}

        <DataTable
          columns={config.columns.map((col) => ({
            ...col,
            render:
              col.render ?? ((row: ResourceRow) => renderCell(row, col.key)),
          }))}
          rows={rows}
          rowKey={(row) => String(row[config.rowId] ?? rowText(row))}
          onRowClick={
            config.detailPath
              ? (row: ResourceRow) => {
                  const target = config.detailPath?.(row);
                  if (target) navigate(target, { state: { row } });
                }
              : undefined
          }
          loading={apiResult?.isLoading}
          emptyTitle={config.emptyTitle ?? "No records found"}
          emptyDescription={config.emptyDescription}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          actions={[
            ...actions.map((action) => ({
              ...action,
              label: actionBusy === action.label ? "Working…" : action.label,
              onClick: (row: ResourceRow) => void runRowAction(action, row),
              show: action.show
                ? (row: ResourceRow) =>
                    actionBusy !== action.label && action.show!(row)
                : () => actionBusy !== action.label,
            })),
            ...(quick
              ? [
                  {
                    label: quickBusy ? "Working…" : quick.label,
                    icon: quick.icon,
                    variant: "ghost" as const,
                    onClick: (row: ResourceRow) => runQuickAction(row),
                    show: (row: ResourceRow) =>
                      quickBusy !== String(row[config.rowId] ?? "row"),
                  },
                ]
              : []),
          ]}
        />

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          itemsPerPage={pageSize}
          onPageChange={setPage}
          onItemsPerPageChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </div>

      {create && (
        <Modal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          title={create.title}
          description={create.description}
          footer={
            <>
              <Button
                variant="ghost"
                onClick={() => setCreateOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button onClick={submitCreate} disabled={submitting}>
                {submitting ? "Saving…" : "Save"}
              </Button>
            </>
          }
        >
          <FormGrid
            fields={create.fields}
            values={form}
            errors={formErrors}
            onChange={(key, value) => {
              setForm((prev) => ({ ...prev, [key]: value }));
              setFormErrors((prev) => {
                if (!prev[key]) return prev;
                const next = { ...prev };
                delete next[key];
                return next;
              });
            }}
          />
        </Modal>
      )}

      <RevealModal payload={reveal} onClose={() => setReveal(null)} />

      <ConfirmDialog
        isOpen={confirmState !== null}
        onClose={() => {
          confirmState?.resolve(false);
          setConfirmState(null);
        }}
        onConfirm={() => {
          confirmState?.resolve(true);
          setConfirmState(null);
        }}
        title={confirmState?.title ?? "Confirm action"}
        message={confirmState?.message ?? ""}
        variant={confirmState?.variant ?? "danger"}
      />

      <PromptDialog
        isOpen={promptState !== null}
        title={promptState?.title ?? ""}
        options={promptState}
        onCancel={() => {
          promptState?.resolve(null);
          setPromptState(null);
        }}
        onConfirm={(value) => {
          promptState?.resolve(value);
          setPromptState(null);
        }}
      />
    </ScreenFrame>
  );
}

function formatCell(value: unknown): ReactNode {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number")
    return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    if (typeof value[0] === "object")
      return `${value.length} item${value.length === 1 ? "" : "s"}`;
    return value.join(", ");
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const name = record.name ?? record.key ?? record.label ?? record.email;
    if (name !== undefined) return String(name);
    const keys = Object.keys(record);
    return keys.length === 0 ? "—" : `{${keys.length} props}`;
  }
  return String(value);
}
