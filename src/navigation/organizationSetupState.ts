const SETUP_COMPLETE_PREFIX = "osticket_organization_setup_complete:";

export const ORGANIZATION_SETUP_WIZARD_PATH =
  "/organization/dashboard/setup-wizard";

export function isOrganizationSetupComplete(organizationId: string): boolean {
  try {
    return (
      globalThis.localStorage?.getItem(
        `${SETUP_COMPLETE_PREFIX}${organizationId}`,
      ) === "true"
    );
  } catch {
    return false;
  }
}

export function cacheOrganizationSetupComplete(
  organizationId: string,
): void {
  try {
    globalThis.localStorage?.setItem(
      `${SETUP_COMPLETE_PREFIX}${organizationId}`,
      "true",
    );
  } catch {
    // The organization setting remains authoritative when browser storage is unavailable.
  }
}

export function shouldStartOrganizationSetup(
  permissions: readonly string[],
  organizationId?: string | null,
): boolean {
  return Boolean(
    organizationId &&
      permissions.includes("dashboard.read") &&
      permissions.includes("organization.update") &&
      permissions.includes("settings.manage") &&
      !isOrganizationSetupComplete(organizationId),
  );
}
