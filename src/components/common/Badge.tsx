import type { HTMLAttributes } from "react";
import { cn } from "@utils/cn";

export type Variant =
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

export type StatusVariant = Variant;

const variantClasses: Record<Variant, string> = {
  default: "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  enabled: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-700 ring-amber-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  draft: "bg-amber-50 text-amber-700 ring-amber-200",
  danger: "bg-red-50 text-red-700 ring-red-200",
  suspended: "bg-red-50 text-red-700 ring-red-200",
  disabled: "bg-red-50 text-red-700 ring-red-200",
  info: "bg-blue-50 text-blue-700 ring-blue-200",
  muted: "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]",
  inactive: "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]",
  archived: "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]",
  outline: "border border-[hsl(var(--border))] bg-transparent text-[hsl(var(--muted-foreground))]",
};

const sizeClasses: Record<string, string> = {
  sm: "px-1.5 py-0.5 text-[10px]",
  md: "px-2.5 py-0.5 text-xs",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
}

export function Badge({ variant = "default", className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md ring-1 ring-inset transition-colors",
        variantClasses[variant],
        sizeClasses.md,
        className,
      )}
      {...rest}
    />
  );
}

export interface StatusBadgeProps {
  status: string;
  variant?: Variant;
  size?: "sm" | "md";
  className?: string;
}

function autoVariant(value: string): Variant {
  const v = value.toLowerCase();
  if (v === "active" || v === "enabled" || v === "resolved" || v === "done")
    return "success";
  if (v === "invited" || v === "pending" || v === "scheduled") return "warning";
  if (
    v === "suspended" ||
    v === "revoked" ||
    v === "disabled" ||
    v === "cancelled" ||
    v === "expired"
  )
    return "danger";
  if (v === "closed") return "info";
  return "muted";
}

export function StatusBadge({
  status,
  variant,
  size = "md",
  className,
}: StatusBadgeProps) {
  const resolved = variant ?? autoVariant(status);
  return (
    <span
      className={cn(
        "inline-flex items-center ring-1 ring-inset transition-colors",
        variantClasses[resolved],
        sizeClasses[size],
        className,
      )}
    >
      {status}
    </span>
  );
}
