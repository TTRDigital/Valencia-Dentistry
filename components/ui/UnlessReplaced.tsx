"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { pageKey } from "@/lib/page-key";

/** Shows its children except on the listed pages. For blocks (like an FAQ section's) that don't know the page's address on the server. */
export function UnlessReplaced({ pages, children }: { pages: string[]; children: ReactNode }) {
  return pages.includes(pageKey(usePathname() ?? "/")) ? null : children;
}
