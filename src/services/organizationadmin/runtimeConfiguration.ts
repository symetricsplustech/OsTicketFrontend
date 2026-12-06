import { useMemo } from "react";
import { skipToken } from "@reduxjs/toolkit/query";
import { useCan } from "@services/authorization/permissions";
import {
  useGetOrganizationBrandingQuery,
  useGetOrganizationQuery,
} from "./organizationApi";
import { useListSettingsQuery } from "./settingsApi";

export interface RuntimeNavigationOverride {
  label?: string;
  icon?: string;
  hidden?: boolean;
  enabled?: boolean;
  order?: number;
}

export interface OrganizationRuntimeConfiguration {
  branding?: {
    workspaceName?: string;
  };
  features?: Record<string, boolean>;
  navigation?: {
    sections?: Record<string, RuntimeNavigationOverride>;
    items?: Record<string, RuntimeNavigationOverride>;
    children?: Record<string, RuntimeNavigationOverride>;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readOverrideMap(
  value: unknown,
): Record<string, RuntimeNavigationOverride> | undefined {
  if (!isRecord(value)) return undefined;
  const overrides: Record<string, RuntimeNavigationOverride> = {};

  for (const [key, raw] of Object.entries(value)) {
    if (!key || key.length > 120 || !isRecord(raw)) continue;
    const override: RuntimeNavigationOverride = {};
    if (typeof raw.label === "string" && raw.label.trim()) {
      override.label = raw.label.trim().slice(0, 100);
    }
    if (typeof raw.icon === "string" && raw.icon.trim()) {
      override.icon = raw.icon.trim().slice(0, 40);
    }
    if (typeof raw.hidden === "boolean") override.hidden = raw.hidden;
    if (typeof raw.enabled === "boolean") override.enabled = raw.enabled;
    if (typeof raw.order === "number" && Number.isFinite(raw.order)) {
      override.order = raw.order;
    }
    overrides[key] = override;
  }

  return overrides;
}

export function parseOrganizationRuntimeConfiguration(
  value: unknown,
): OrganizationRuntimeConfiguration {
  if (!isRecord(value)) return {};

  const configuration: OrganizationRuntimeConfiguration = {};
  if (isRecord(value.branding)) {
    const workspaceName = value.branding.workspaceName;
    if (typeof workspaceName === "string" && workspaceName.trim()) {
      configuration.branding = {
        workspaceName: workspaceName.trim().slice(0, 100),
      };
    }
  }

  if (isRecord(value.features)) {
    configuration.features = Object.fromEntries(
      Object.entries(value.features).filter(
        (entry): entry is [string, boolean] =>
          entry[0].length <= 120 && typeof entry[1] === "boolean",
      ),
    );
  }

  if (isRecord(value.navigation)) {
    const sections = readOverrideMap(value.navigation.sections);
    const items = readOverrideMap(value.navigation.items);
    const children = readOverrideMap(value.navigation.children);
    configuration.navigation = {
      ...(sections ? { sections } : {}),
      ...(items ? { items } : {}),
      ...(children ? { children } : {}),
    };
  }

  return configuration;
}

export function isNavigationEntryEnabled(
  configuration: OrganizationRuntimeConfiguration,
  key: string,
  scope: "sections" | "items" | "children",
): boolean {
  const override = configuration.navigation?.[scope]?.[key];
  return (
    configuration.features?.[key] !== false &&
    override?.hidden !== true &&
    override?.enabled !== false
  );
}

export function useOrganizationBranding() {
  const canReadOrganization = useCan("organization.read");
  return useGetOrganizationBrandingQuery(
    canReadOrganization ? undefined : skipToken,
  );
}

export function useOrganizationProfile() {
  const canReadOrganization = useCan("organization.read");
  return useGetOrganizationQuery(
    canReadOrganization ? undefined : skipToken,
  );
}

export function useOrganizationRuntimeConfiguration() {
  const canReadSettings = useCan("settings.read");
  const query = useListSettingsQuery(
    canReadSettings ? { prefix: "ui.", limit: 100 } : skipToken,
  );

  const configuration = useMemo(() => {
    const row = query.data?.data.find((setting) => setting.key === "ui.config");
    return parseOrganizationRuntimeConfiguration(row?.value);
  }, [query.data]);

  return { ...query, configuration, canReadSettings };
}
