import { matchesGrant } from "../permissions";

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  permissions: string[];
  isSystem?: boolean;
}

export interface RoleCategory {
  id: string;
  label: string;
  order: number;
}

export interface OrganizationRoleDefinition {
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionCodes?: string[];
}

export function mapOrganizationRole(role: OrganizationRoleDefinition): RoleDefinition {
  return {
    id: role.key,
    name: role.name,
    description: role.description ?? "",
    category: role.isSystem ? "system" : "custom",
    permissions: role.permissionCodes ?? [],
    isSystem: role.isSystem,
  };
}

export function getOrganizationRoleCategories(
  roles: readonly RoleDefinition[],
): RoleCategory[] {
  const categories = new Set(roles.map((role) => role.category));
  return [...categories]
    .sort((left, right) => left.localeCompare(right))
    .map((id, order) => ({
      id,
      label: id === "system" ? "System roles" : "Custom roles",
      order,
    }));
}

export function canDelegateRole(
  actorPermissions: readonly string[],
  role: RoleDefinition,
): boolean {
  return (
    matchesGrant(actorPermissions, "roles.members.manage") &&
    role.permissions.every((permission) =>
      matchesGrant(actorPermissions, permission),
    )
  );
}

export function findUniqueRoleForPermissions(
  roles: readonly RoleDefinition[],
  permissions: readonly string[],
): string | null {
  const granted = new Set(permissions);
  const matches = roles.filter(
    (role) =>
      role.permissions.length === granted.size &&
      role.permissions.every((permission) => granted.has(permission)),
  );
  return matches.length === 1 ? matches[0]!.id : null;
}
