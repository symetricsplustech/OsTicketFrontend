import type { ReactNode } from "react";
import { cn } from "@utils/cn";

export interface ShellPageProps {
  children?: ReactNode;
  className?: string;
}

/**
 * Constrained, well-padded main content area shared by every admin surface.
 */
export function ShellPage({ children, className }: ShellPageProps) {
  return (
    <main
      id="shell-content"
      className={cn("mx-auto max-w-[1400px] px-4 py-6 md:px-8", className)}
    >
      {children}
    </main>
  );
}
