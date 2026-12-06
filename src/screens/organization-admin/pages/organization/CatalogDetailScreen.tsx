import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { ChevronRight, FileText, Clock, Tag } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import { ConfirmDialog } from "@components/common/ConfirmDialog";
import { PermissionGate } from "@components/common/PermissionGate";
import { apiErrorMessage } from "@services/http";
import { toast } from "react-hot-toast";
import {
  useListCatalogCategoryQuery,
  useGetCatalogItemQuery,
  useListCatalogItemVersionsQuery,
  useUpdateCatalogItemMutation,
  usePublishCatalogItemMutation,
  useRetireCatalogItemMutation,
} from "@services/organizationadmin/catalogApi";
import type { CatalogItem } from "@services/organizationadmin/catalogApi";
import { useListTeamQuery } from "@services/organizationadmin/structureApi";

type CatalogItemForm = {
  name: string;
  slug: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  itemType: "SERVICE" | "GOODS";
  price: string;
  currency: string;
  fulfillmentTeamId: string;
  approvalRequired: boolean;
  formSchema: string;
  tags: string;
};

const STATUS_VARIANT: Record<string, VariantType> = {
  DRAFT: "draft",
  PUBLISHED: "success",
  RETIRED: "muted",
};

type VariantType =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted"
  | "outline"
  | "active"
  | "pending"
  | "suspended"
  | "archived"
  | "inactive"
  | "draft"
  | "published"
  | "disabled"
  | "enabled";

export function CatalogDetailScreen() {
  const { id } = useParams();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRetiring, setIsRetiring] = useState(false);
  const [isRetireOpen, setIsRetireOpen] = useState(false);
  const [form, setForm] = useState<CatalogItemForm | null>(null);

  const {
    data: catalogData,
    isLoading: catalogLoading,
    error: catalogError,
    refetch: refetchCatalog,
  } = useGetCatalogItemQuery(id ?? "");
  const categoriesQuery = useListCatalogCategoryQuery({ limit: 100 });
  const teamsQuery = useListTeamQuery({ limit: 100 });
  const versionsQuery = useListCatalogItemVersionsQuery(
    { itemId: id ?? "", limit: 100 },
    { skip: !id },
  );
  const [updateCatalogItem] = useUpdateCatalogItemMutation();
  const [publishCatalogItem] = usePublishCatalogItemMutation();
  const [retireCatalogItem] = useRetireCatalogItemMutation();

  const catalogItem: CatalogItem | undefined = catalogData?.data;

  const startEditing = () => {
    if (!catalogItem) return;
    setForm({
      name: catalogItem.name,
      slug: catalogItem.slug,
      categoryId: catalogItem.categoryId ?? "",
      shortDescription: catalogItem.shortDescription ?? "",
      description: catalogItem.description ?? "",
      itemType: catalogItem.itemType === "GOODS" ? "GOODS" : "SERVICE",
      price: catalogItem.price == null ? "" : String(catalogItem.price),
      currency: catalogItem.currency ?? "",
      fulfillmentTeamId: catalogItem.fulfillmentTeamId ?? "",
      approvalRequired: catalogItem.approvalRequired,
      formSchema: JSON.stringify(catalogItem.formSchema ?? {}, null, 2),
      tags: catalogItem.tags.join(", "),
    });
    setIsEditing(true);
  };

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!catalogItem || !form) return;

    let formSchema: Record<string, unknown>;
    try {
      const parsed = JSON.parse(form.formSchema || "{}");
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        throw new Error("Form schema must be a JSON object.");
      }
      formSchema = parsed as Record<string, unknown>;
    } catch (cause) {
      toast.error(
        cause instanceof Error && cause.message === "Form schema must be a JSON object."
          ? cause.message
          : "Form schema must be valid JSON.",
      );
      return;
    }

    setIsSaving(true);
    try {
      await updateCatalogItem({
        id: catalogItem.id,
        body: {
          name: form.name.trim(),
          slug: form.slug.trim(),
          categoryId: form.categoryId || null,
          shortDescription: form.shortDescription.trim(),
          description: form.description.trim(),
          itemType: form.itemType,
          price: form.price.trim() ? Number(form.price) : null,
          ...(form.currency.trim()
            ? { currency: form.currency.trim().toUpperCase() }
            : {}),
          fulfillmentTeamId: form.fulfillmentTeamId || null,
          approvalRequired: form.approvalRequired,
          formSchema,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        },
      }).unwrap();
      toast.success("Catalog item updated.");
      setIsEditing(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!catalogItem) return;
    setIsPublishing(true);
    try {
      await publishCatalogItem({ id: catalogItem.id, body: {} }).unwrap();
      toast.success("Catalog item published.");
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleRetire = async () => {
    if (!catalogItem || catalogItem.status !== "PUBLISHED") return;
    setIsRetiring(true);
    try {
      await retireCatalogItem({ id: catalogItem.id, body: {} }).unwrap();
      toast.success("Catalog item retired.");
      setIsRetireOpen(false);
    } catch (cause) {
      toast.error(apiErrorMessage(cause));
    } finally {
      setIsRetiring(false);
    }
  };

  if (catalogError) {
    return (
      <BaseScreen
        title="Catalog Item"
        errorState={{
          title: "Failed to load catalog item",
          message: apiErrorMessage(catalogError),
          onRetry: refetchCatalog,
        }}
      >
        <div>Error loading catalog item</div>
      </BaseScreen>
    );
  }

  if (catalogLoading || !catalogItem) {
    return (
      <BaseScreen title="Catalog Item" description="Loading catalog item details…">
        <div>Loading…</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title={`Catalog Item ${catalogItem.name}`}
      description={catalogItem.description || "Catalog item details"}
      breadcrumbs={[
        { label: "Service Catalog & Knowledge" },
        { label: "Catalog Items" },
        { label: catalogItem.name },
      ]}
      backTo="/organization/service-catalog/catalog-items"
      backLabel="Back to Catalog Items"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANT[catalogItem.status || "DRAFT"] || "default"}>
                  {catalogItem.status || "—"}
                </Badge>
                <Badge variant="info">{catalogItem.itemType || "Catalog Item"}</Badge>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                {catalogItem.name}
              </h2>
              <p className="text-sm text-slate-500">
                {catalogItem.description || "No description provided"}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            {isEditing && (categoriesQuery.error || teamsQuery.error) && (
              <p className="mb-4 text-sm text-red-600" role="alert">
                {apiErrorMessage(categoriesQuery.error ?? teamsQuery.error)}
              </p>
            )}
            {isEditing && form ? (
              <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="catalog-name" className="text-xs font-semibold text-slate-500 uppercase">Name</label>
                  <input id="catalog-name" value={form.name} required maxLength={200} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-slug" className="text-xs font-semibold text-slate-500 uppercase">Slug</label>
                  <input id="catalog-slug" value={form.slug} required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" onChange={(event) => setForm({ ...form, slug: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-category" className="text-xs font-semibold text-slate-500 uppercase">Category</label>
                  <select id="catalog-category" value={form.categoryId} disabled={Boolean(categoriesQuery.error)} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="">No category</option>
                    {form.categoryId && !(categoriesQuery.data?.data ?? []).some((category) => category.id === form.categoryId) && <option value={form.categoryId}>{catalogItem.category?.name ?? form.categoryId}</option>}
                    {(categoriesQuery.data?.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-type" className="text-xs font-semibold text-slate-500 uppercase">Item type</label>
                  <select id="catalog-type" value={form.itemType} onChange={(event) => setForm({ ...form, itemType: event.target.value as CatalogItemForm["itemType"] })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="SERVICE">Service</option>
                    <option value="GOODS">Goods</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-price" className="text-xs font-semibold text-slate-500 uppercase">Price</label>
                  <input id="catalog-price" type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-currency" className="text-xs font-semibold text-slate-500 uppercase">Currency</label>
                  <input id="catalog-currency" value={form.currency} maxLength={3} pattern="[A-Za-z]{3}" onChange={(event) => setForm({ ...form, currency: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-team" className="text-xs font-semibold text-slate-500 uppercase">Fulfillment team</label>
                  <select id="catalog-team" value={form.fulfillmentTeamId} disabled={Boolean(teamsQuery.error)} onChange={(event) => setForm({ ...form, fulfillmentTeamId: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="">No fulfillment team</option>
                    {form.fulfillmentTeamId && !(teamsQuery.data?.data ?? []).some((team) => team.id === form.fulfillmentTeamId) && <option value={form.fulfillmentTeamId}>{form.fulfillmentTeamId}</option>}
                    {(teamsQuery.data?.data ?? []).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="catalog-tags" className="text-xs font-semibold text-slate-500 uppercase">Tags (comma separated)</label>
                  <input id="catalog-tags" value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="catalog-short-description" className="text-xs font-semibold text-slate-500 uppercase">Short description</label>
                  <input id="catalog-short-description" value={form.shortDescription} maxLength={500} onChange={(event) => setForm({ ...form, shortDescription: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="catalog-description" className="text-xs font-semibold text-slate-500 uppercase">Description</label>
                  <textarea id="catalog-description" value={form.description} maxLength={20000} rows={4} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label htmlFor="catalog-schema" className="text-xs font-semibold text-slate-500 uppercase">Request form schema (JSON)</label>
                  <textarea id="catalog-schema" value={form.formSchema} rows={5} onChange={(event) => setForm({ ...form, formSchema: event.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs" />
                </div>
                <label className="md:col-span-2 flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.approvalRequired} onChange={(event) => setForm({ ...form, approvalRequired: event.target.checked })} />
                  Require approval before fulfillment
                </label>
                <div className="md:col-span-2 flex gap-2">
                  <Button type="submit" disabled={isSaving || categoriesQuery.isLoading || teamsQuery.isLoading || Boolean(categoriesQuery.error || teamsQuery.error)}>{isSaving ? "Saving…" : "Save changes"}</Button>
                  <Button type="button" variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ["Item ID", catalogItem.id],
                  ["Slug", catalogItem.slug],
                  ["Item Type", catalogItem.itemType],
                  ["Category", catalogItem.category?.name ?? catalogItem.categoryId],
                  ["Price", catalogItem.price == null ? null : `${catalogItem.currency ?? ""} ${catalogItem.price}`.trim()],
                  ["Currency", catalogItem.currency],
                  ["Fulfillment Team", catalogItem.fulfillmentTeamId],
                  ["Approval Required", catalogItem.approvalRequired ? "Yes" : "No"],
                  ["Tags", catalogItem.tags.join(", ")],
                  ["Version", catalogItem.currentVersion],
                ].map(([label, value]) => (
                  <div key={label} className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500 uppercase">{label}</div>
                    <div className="text-sm text-slate-600">{value ?? "—"}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="prose prose-sm max-w-none">
              {catalogItem.description || "No description available"}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Actions</h3>
            <div className="space-y-2">
              {!isEditing && catalogItem.status !== "RETIRED" && (
                <PermissionGate permissions="catalog.manage">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    onClick={startEditing}
                  >
                    Edit Catalog Item <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              {catalogItem.status === "DRAFT" && (
                <PermissionGate permissions="catalog.publish">
                  <Button
                    className="w-full text-left justify-between"
                    variant="outline"
                    disabled={isPublishing}
                    onClick={() => void handlePublish()}
                  >
                    {isPublishing ? "Publishing…" : "Publish"} <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
              {catalogItem.status === "PUBLISHED" && (
                <PermissionGate permissions="catalog.publish">
                  <Button
                    className="w-full text-left justify-between"
                    variant="danger"
                    onClick={() => setIsRetireOpen(true)}
                  >
                    Retire <ChevronRight className="h-4 w-4" />
                  </Button>
                </PermissionGate>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Details</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Tag className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">{catalogItem.id}</div>
                  <div className="text-xs text-slate-500">Catalog Item ID</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {new Date(catalogItem.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">Created At</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">{catalogItem.currentVersion || 1}</div>
                  <div className="text-xs text-slate-500">Version</div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">Published Versions</h3>
              {versionsQuery.isLoading ? (
                <p className="text-sm text-slate-500">Loading versions…</p>
              ) : versionsQuery.error ? (
                <p className="text-sm text-red-600" role="alert">
                  {apiErrorMessage(versionsQuery.error)}
                </p>
              ) : (versionsQuery.data?.data ?? []).length > 0 ? (
                <ul className="space-y-3">
                  {(versionsQuery.data?.data ?? []).map((version) => (
                    <li key={version.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <div className="text-sm font-medium text-slate-800">
                        Version {version.version}
                      </div>
                      <div className="text-xs text-slate-500">
                        {new Date(version.publishedAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-slate-500">
                        {version.publishedBy
                          ? [version.publishedBy.firstName, version.publishedBy.lastName]
                              .filter(Boolean)
                              .join(" ") || version.publishedBy.email
                          : "Publisher unavailable"}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No published versions yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={isRetireOpen}
        onClose={() => setIsRetireOpen(false)}
        onConfirm={() => void handleRetire()}
        title="Retire catalog item"
        message={`Retire “${catalogItem.name}”? It will no longer be available for new requests.`}
        confirmLabel="Retire item"
        loading={isRetiring}
      />
    </BaseScreen>
  );
}

export default CatalogDetailScreen;
