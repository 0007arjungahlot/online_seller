import * as React from "react";
import { cn } from "./utils";

export interface LoadingSkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
}

export function LoadingSkeleton({
  className,
  width = "100%",
  height = "100vh",
}: LoadingSkeletonProps): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center bg-[var(--color-background)] text-[var(--color-muted-foreground)]",
        className,
      )}
      style={{ width, height }}
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-8 w-8 animate-spin rounded-full border-3 border-[var(--color-muted)] border-t-[var(--color-primary)]"
        />
        <span className="text-sm font-medium">Loading portal...</span>
      </div>
    </div>
  );
}
