import { firstAccessibleSaasAdminPath } from "@/navigation/saasAdminNavigation";
import { firstAccessibleOrganizationAdminPath } from "@/navigation/organizationAdminNavigation";
import { resolveNavigation } from "@/navigation/resolveNavigation";
import {
  ORGANIZATION_SETUP_WIZARD_PATH,
  shouldStartOrganizationSetup,
} from "@/navigation/organizationSetupState";

/**
 * Destination after a successful sign-in / MFA step.
 *
 * Prefers the first SaaS admin area the session may actually open, then the
 * organization workspace (Organization Admin), and finally the generic organization
 * workspace. Mirrors `RequireSession` so the login redirect and the route guard
 * can never disagree.
 */
export function postAuthDestination(
  permissions: readonly string[],
  instanceId?: string | null,
): string {
  if (shouldStartOrganizationSetup(permissions, instanceId)) {
    return ORGANIZATION_SETUP_WIZARD_PATH;
  }
  return (
    firstAccessibleSaasAdminPath(permissions) ??
    firstAccessibleOrganizationAdminPath(permissions) ??
    (instanceId
      ? (resolveNavigation([...permissions], instanceId)[0]?.items[0]?.href ??
        "/instance-selector")
      : "/instance-selector")
  );
}
