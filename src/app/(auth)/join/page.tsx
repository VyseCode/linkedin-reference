"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { FieldLabel, Input } from "@/components/ui/Input";
import { api } from "@/lib/api-client";
import { useSession } from "@/lib/session";

export default function JoinPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/auth/register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        headline: headline.trim() || undefined,
        location: location.trim() || undefined,
      });
      await refresh();
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <div className="rounded-lg border border-border-subtle bg-bg-panel px-6 py-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-text-primary">Make the most of your professional life</h1>
        <p className="mt-1 text-sm text-text-secondary">Join ProfBridge — it&apos;s free.</p>

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div>
            <FieldLabel label="Full name" htmlFor="join-name" />
            <Input id="join-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
          </div>
          <div>
            <FieldLabel label="Email" htmlFor="join-email" />
            <Input id="join-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <FieldLabel label="Password" htmlFor="join-password" hint="8+ characters with a letter and a number" />
            <Input id="join-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div>
            <FieldLabel label="Headline (optional)" htmlFor="join-headline" />
            <Input id="join-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={220} placeholder="Product Designer at Northwind" />
          </div>
          <div>
            <FieldLabel label="Location (optional)" htmlFor="join-location" />
            <Input id="join-location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="Austin, TX" />
          </div>
          {error ? (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Agree &amp; Join
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-text-muted">
            By joining you agree to the fictional ProfBridge User Agreement, Privacy Policy and Cookie Policy. This is a
            reference demo — no real account is created outside this local database.
          </p>
        </form>

        <p className="mt-4 text-center text-sm text-text-secondary">
          Already on ProfBridge?{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
