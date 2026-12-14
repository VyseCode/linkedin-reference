import type { ReactNode } from "react";
import { LogoMark } from "@/components/icons";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-52px)] items-start justify-center bg-bg-app px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-center gap-2">
          <LogoMark size={40} />
          <span className="text-2xl font-bold tracking-tight text-accent">ProfBridge</span>
        </div>
        {children}
        <p className="mt-6 text-center text-xs leading-relaxed text-text-muted">
          ProfBridge is a fictional professional network built as an independent reference implementation. It is not
          affiliated with or endorsed by any real product. All people, companies and data are invented.
        </p>
      </div>
    </div>
  );
}
