"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { FieldLabel, Input } from "@/components/ui/Input";
import { api } from "@/lib/api-client";
import { useSession } from "@/lib/session";

const DEMO_ACCOUNTS = [
  { email: "maya@profbridge.example.test", label: "Maya Chen — Product Lead (demo)" },
  { email: "alex@profbridge.example.test", label: "Alex Rivera — Senior Engineer (demo)" },
  { email: "priya@profbridge.example.test", label: "Priya Nair — Data Scientist (demo)" },
];

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/auth/login", { email: email.trim().toLowerCase(), password });
      await refresh();
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Demo1234!");
    setError("");
  };

  return (
    <AuthShell>
      <div className="rounded-lg border border-border-subtle bg-bg-panel px-6 py-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-text-primary">Welcome back</h1>
        <p className="mt-1 text-sm text-text-secondary">Don&apos;t miss your next opportunity. Sign in to stay connected.</p>

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div>
            <FieldLabel label="Email" htmlFor="login-email" />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <FieldLabel label="Password" htmlFor="login-password" />
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error ? (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Sign in
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-text-secondary">
          New to ProfBridge?{" "}
          <Link href="/join" className="font-semibold text-accent hover:underline">
            Join now
          </Link>
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-dashed border-border-subtle bg-bg-panel px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Demo accounts — password Demo1234!</p>
        <ul className="mt-2 space-y-1.5">
          {DEMO_ACCOUNTS.map((d) => (
            <li key={d.email}>
              <button
                type="button"
                onClick={() => fillDemo(d.email)}
                className="w-full rounded-md px-2 py-1.5 text-left text-sm text-accent transition-colors hover:bg-accent-soft"
              >
                {d.label}
                <span className="block text-xs text-text-muted">{d.email}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </AuthShell>
  );
}
