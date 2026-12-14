"use client";

import type { ReactNode } from "react";
import { TopNav } from "./TopNav";
import { SessionProvider } from "@/lib/session";
import { ToastProvider } from "@/components/ui/Toast";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <TopNav />
        <div className="pt-[52px]">{children}</div>
      </ToastProvider>
    </SessionProvider>
  );
}
