import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind class names, resolving conflicts correctly.
 * Requires `clsx` and `tailwind-merge` as (dev/peer) dependencies.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
