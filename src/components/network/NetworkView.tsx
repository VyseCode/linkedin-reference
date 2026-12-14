"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import type { PublicUser } from "@/lib/domain/types";

interface NetworkData {
  connections: PublicUser[];
  incoming: { id: string; from: PublicUser }[];
  outgoing: { id: string; to: PublicUser }[];
  suggestions: PublicUser[];
}

export function NetworkView() {
  const toast = useToast();
  const [data, setData] = useState<NetworkData | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api.get<NetworkData>("/api/connections");
      setData(d);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your network");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const respond = async (id: string, action: "accept" | "decline") => {
    setBusyId(id);
    try {
      await api.post(`/api/connections/${id}/respond`, { action });
      toast(action === "accept" ? "Invitation accepted" : "Invitation declined");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update invitation", "error");
    } finally {
      setBusyId("");
    }
  };

  const withdraw = async (id: string) => {
    setBusyId(id);
    try {
      await api.post(`/api/connections/${id}/withdraw`);
      toast("Invitation withdrawn");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not withdraw invitation", "error");
    } finally {
      setBusyId("");
    }
  };

  const connect = async (person: PublicUser) => {
    setBusyId(person.id);
    try {
      await api.post("/api/connections", { targetUserId: person.id });
      toast(`Invitation sent to ${person.name.split(" ")[0]}`);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not send invitation", "error");
    } finally {
      setBusyId("");
    }
  };

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }
  if (!data) {
    return (
      <div className="space-y-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Invitations">
        <h2 className="text-base font-semibold text-text-primary">
          Invitation{data.incoming.length === 1 ? "" : "s"} ({data.incoming.length})
        </h2>
        {data.incoming.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">No pending invitations. When someone invites you, it will appear here.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-subtle">
            {data.incoming.map((inv) => (
              <li key={inv.id} className="flex items-center gap-3 py-3">
                <Link href={`/profile/${inv.from.id}`}>
                  <Avatar name={inv.from.name} hue={inv.from.avatarHue} size={56} openToWork={inv.from.openToWork} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/profile/${inv.from.id}`} className="text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                    {inv.from.name}
                  </Link>
                  <p className="truncate text-xs text-text-secondary">{inv.from.headline}</p>
                  <p className="text-xs text-text-muted">{inv.from.location}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button variant="secondary" size="sm" loading={busyId === inv.id} onClick={() => void respond(inv.id, "decline")}>
                    Ignore
                  </Button>
                  <Button size="sm" loading={busyId === inv.id} onClick={() => void respond(inv.id, "accept")}>
                    Accept
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.outgoing.length > 0 ? (
        <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Sent invitations">
          <h2 className="text-base font-semibold text-text-primary">Sent invitations ({data.outgoing.length})</h2>
          <ul className="mt-3 divide-y divide-border-subtle">
            {data.outgoing.map((inv) => (
              <li key={inv.id} className="flex items-center gap-3 py-3">
                <Link href={`/profile/${inv.to.id}`}>
                  <Avatar name={inv.to.name} hue={inv.to.avatarHue} size={48} openToWork={inv.to.openToWork} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/profile/${inv.to.id}`} className="text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                    {inv.to.name}
                  </Link>
                  <p className="truncate text-xs text-text-secondary">{inv.to.headline}</p>
                </div>
                <Button variant="secondary" size="sm" loading={busyId === inv.id} onClick={() => void withdraw(inv.id)}>
                  Withdraw
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Your connections">
        <h2 className="text-base font-semibold text-text-primary">Your connections ({data.connections.length})</h2>
        {data.connections.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">You have no connections yet. Send invitations from the suggestions below.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {data.connections.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-lg border border-border-subtle p-3">
                <Link href={`/profile/${p.id}`}>
                  <Avatar name={p.name} hue={p.avatarHue} size={48} openToWork={p.openToWork} />
                </Link>
                <div className="min-w-0">
                  <Link href={`/profile/${p.id}`} className="block truncate text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                    {p.name}
                  </Link>
                  <p className="truncate text-xs text-text-secondary">{p.headline}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="People you may know">
        <h2 className="text-base font-semibold text-text-primary">People you may know</h2>
        {data.suggestions.length === 0 ? (
          <EmptyState title="No suggestions right now" body="As your network grows, we will suggest more people here." />
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.suggestions.map((p) => (
              <li key={p.id} className="flex flex-col items-center rounded-lg border border-border-subtle px-4 py-4 text-center">
                <Link href={`/profile/${p.id}`}>
                  <Avatar name={p.name} hue={p.avatarHue} size={72} openToWork={p.openToWork} />
                </Link>
                <Link href={`/profile/${p.id}`} className="mt-2 text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                  {p.name}
                </Link>
                <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">{p.headline}</p>
                <p className="text-xs text-text-muted">{p.location}</p>
                <Button variant="secondary" size="sm" className="mt-3" loading={busyId === p.id} onClick={() => void connect(p)}>
                  Connect
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
