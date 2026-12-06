import { useAppSelector } from "@store/hooks";
import { selectPermissions } from "@services/auth/authSlice";
import { matchesPermissions } from "@services/authorization/permissions";
import { type ReactNode } from "react";

interface PermissionGateProps {
  permissions: string | string[];
  children: ReactNode;
  fallback?: ReactNode;
  mode?: "all" | "any";
}

export function PermissionGate({
  permissions,
  children,
  fallback = null,
  mode = "all",
}: PermissionGateProps) {
  const perms = useAppSelector(selectPermissions);
  const hasPermission = matchesPermissions(perms, permissions, mode);
  return hasPermission ? <>{children}</> : <>{fallback}</>;
}
