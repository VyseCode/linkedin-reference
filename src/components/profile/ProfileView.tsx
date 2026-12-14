"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BriefcaseIcon, BuildingIcon, CheckIcon, PencilIcon, StarIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useSession } from "@/lib/session";
import { useToast } from "@/components/ui/Toast";
import { EditProfileModal } from "./EditProfileModal";
import type { PostDTO, ProfileDTO } from "@/lib/domain/types";
import { PostCard } from "@/components/feed/PostCard";

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

function dateRange(start: string | null, end: string | null, current?: boolean): string {
  if (current) return `${fmtDate(start)} – Present`;
  if (start && end) return `${fmtDate(start)} – ${fmtDate(end)}`;
  if (start) return fmtDate(start);
  return "";
}

export function ProfileView({ userId }: { userId: string }) {
  const { user } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, feed] = await Promise.all([
        api.get<{ profile: ProfileDTO }>(`/api/profile/${userId}`),
        api.get<{ posts: PostDTO[] }>(`/api/posts?authorId=${userId}&limit=20`).catch(() => ({ posts: [] as PostDTO[] })),
      ]);
      setProfile(p.profile);
      setPosts(feed.posts);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this profile");
    }
  }, [userId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const connect = async () => {
    if (!profile || busy) return;
    setBusy(true);
    try {
      await api.post("/api/connections", { targetUserId: profile.id });
      toast("Invitation sent");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not send invitation", "error");
    } finally {
      setBusy(false);
    }
  };

  const message = async () => {
    if (!profile) return;
    try {
      const data = await api.post<{ conversationId: string }>("/api/conversations", { otherUserId: profile.id });
      router.push(`/messaging/${data.conversationId}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not open conversation", "error");
    }
  };

  const endorse = async (skillName: string) => {
    if (!profile) return;
    try {
      const data = await api.post<{ endorsed: boolean; count: number }>(`/api/profile/${profile.id}/endorse`, { skillName });
      setProfile((p) =>
        p
          ? {
              ...p,
              skills: p.skills.map((s) => (s.name === skillName ? { ...s, endorsements: data.count } : s)),
              endorsedByMe: data.endorsed
                ? [...p.endorsedByMe, skillName]
                : p.endorsedByMe.filter((s) => s !== skillName),
            }
          : p,
      );
      toast(data.endorsed ? `Endorsed ${profile.name.split(" ")[0]} for ${skillName}` : "Endorsement removed");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not endorse", "error");
    }
  };

  if (error) {
    return (
      <main className="mx-auto max-w-[1128px] px-4 py-6">
        <ErrorState message={error} onRetry={() => void load()} />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-[1128px] space-y-2 px-4 py-4">
        <CardSkeleton />
        <CardSkeleton />
      </main>
    );
  }

  const isSelf = profile.isSelf;
  const strength = profile.profileStrength;

  return (
    <main className="mx-auto max-w-[1128px] px-4 py-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-2">
          {/* Header card */}
          <section className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel" aria-label="Profile header">
            <div
              className="relative h-36 sm:h-44"
              style={{ background: `linear-gradient(120deg, hsl(${profile.bannerHue} 55% 45%), hsl(${(profile.bannerHue + 50) % 360} 60% 32%))` }}
            >
              {isSelf ? (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  aria-label="Edit banner"
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-text-secondary shadow transition-colors hover:text-accent"
                >
                  <PencilIcon size={16} />
                </button>
              ) : null}
            </div>
            <div className="px-5 pb-5">
              <div className="-mt-16 mb-3 flex items-end justify-between sm:-mt-20">
                <Avatar name={profile.name} hue={profile.avatarHue} size={128} openToWork={profile.openToWork} className="border-4 border-white shadow" />
                {isSelf ? (
                  <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                    <PencilIcon size={14} /> Edit profile
                  </Button>
                ) : null}
              </div>
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-text-primary">
                {profile.name}
                {profile.openToWork ? <Badge tone="success">#OpenToWork</Badge> : null}
              </h1>
              <p className="mt-1 text-base text-text-primary">{profile.headline || "Professional member"}</p>
              <p className="mt-1 text-sm text-text-secondary">
                {profile.location}
                {profile.location ? " · " : ""}
                <span className="font-medium text-accent">{profile.connectionCount} connections</span>
                {" · "}
                <span className="font-medium text-accent">{profile.followerCount} followers</span>
              </p>

              {profile.openToWork ? (
                <div className="mt-3 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
                  <span className="font-semibold">#OpenToWork</span> — {profile.name.split(" ")[0]} is open to new opportunities.
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                {isSelf ? (
                  <>
                    <Button size="sm" onClick={() => setEditOpen(true)}>
                      Open to
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                      Add profile section
                    </Button>
                    <Link href="/analytics">
                      <Button variant="secondary" size="sm">
                        Analytics
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    {profile.connectionStatus === "connected" ? (
                      <Button size="sm" variant="secondary">
                        <CheckIcon size={14} /> Connected
                      </Button>
                    ) : profile.connectionStatus === "pending_outgoing" ? (
                      <Button size="sm" variant="secondary" disabled>
                        Invitation sent
                      </Button>
                    ) : profile.connectionStatus === "pending_incoming" ? (
                      <Link href="/mynetwork">
                        <Button size="sm">Respond to invitation</Button>
                      </Link>
                    ) : (
                      <Button size="sm" onClick={() => void connect()} loading={busy}>
                        Connect
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={() => void message()}>
                      Message
                    </Button>
                  </>
                )}
              </div>

              {isSelf ? (
                <div className="mt-5 rounded-lg border border-border-subtle bg-bg-hover/50 p-4" aria-label="Profile strength">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-text-primary">
                      Profile strength: <span className="text-accent">{strength.level}</span>
                    </p>
                    <span className="text-sm font-bold text-text-primary">{strength.score}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg-active" role="progressbar" aria-valuenow={strength.score} aria-valuemin={0} aria-valuemax={100} aria-label="Profile strength">
                    <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${strength.score}%` }} />
                  </div>
                  {strength.missing.length > 0 ? (
                    <p className="mt-2 text-xs text-text-secondary">
                      To reach All-star: {strength.missing.slice(0, 3).join(", ")}
                      {strength.missing.length > 3 ? ` and ${strength.missing.length - 3} more` : ""}.
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-success">Your profile is complete. Nice work.</p>
                  )}
                </div>
              ) : null}
            </div>
          </section>

          {profile.about ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="About">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text-primary">About</h2>
                {isSelf ? (
                  <button type="button" onClick={() => setEditOpen(true)} aria-label="Edit About" className="text-text-secondary hover:text-accent">
                    <PencilIcon size={16} />
                  </button>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-primary">{profile.about}</p>
            </section>
          ) : null}

          {profile.experience.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Experience">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text-primary">Experience</h2>
                {isSelf ? (
                  <button type="button" onClick={() => setEditOpen(true)} aria-label="Edit experience" className="text-text-secondary hover:text-accent">
                    <PencilIcon size={16} />
                  </button>
                ) : null}
              </div>
              <ul className="mt-3 divide-y divide-border-subtle">
                {profile.experience.map((exp) => (
                  <li key={exp.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-bg-hover text-text-secondary">
                      <BriefcaseIcon size={22} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{exp.title}</p>
                      <p className="text-sm text-text-primary">{exp.company}</p>
                      <p className="text-xs text-text-secondary">
                        {dateRange(exp.startDate, exp.endDate, exp.current)}
                        {exp.location ? ` · ${exp.location}` : ""}
                      </p>
                      {exp.description ? <p className="mt-1 text-sm text-text-secondary">{exp.description}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {profile.education.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Education">
              <h2 className="text-lg font-semibold text-text-primary">Education</h2>
              <ul className="mt-3 divide-y divide-border-subtle">
                {profile.education.map((edu) => (
                  <li key={edu.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-bg-hover text-text-secondary">
                      <BuildingIcon size={22} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{edu.school}</p>
                      <p className="text-sm text-text-primary">
                        {[edu.degree, edu.field].filter(Boolean).join(", ")}
                      </p>
                      <p className="text-xs text-text-secondary">{dateRange(edu.startDate, edu.endDate)}</p>
                      {edu.description ? <p className="mt-1 text-sm text-text-secondary">{edu.description}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {profile.skills.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Skills">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text-primary">Skills</h2>
                {isSelf ? (
                  <button type="button" onClick={() => setEditOpen(true)} aria-label="Edit skills" className="text-text-secondary hover:text-accent">
                    <PencilIcon size={16} />
                  </button>
                ) : null}
              </div>
              <ul className="mt-2 divide-y divide-border-subtle">
                {profile.skills.map((skill) => {
                  const endorsed = profile.endorsedByMe.includes(skill.name);
                  return (
                    <li key={skill.name} className="flex items-center justify-between gap-3 py-2.5">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">{skill.name}</p>
                        <p className="text-xs text-text-secondary">
                          {skill.endorsements} endorsement{skill.endorsements === 1 ? "" : "s"}
                        </p>
                      </div>
                      {!isSelf && user ? (
                        <Button
                          variant={endorsed ? "primary" : "secondary"}
                          size="sm"
                          onClick={() => void endorse(skill.name)}
                          aria-pressed={endorsed}
                        >
                          <StarIcon size={14} /> {endorsed ? "Endorsed" : "Endorse"}
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section aria-label="Activity">
            <h2 className="px-1 pb-2 text-lg font-semibold text-text-primary">Activity</h2>
            {posts.length === 0 ? (
              <p className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-6 text-sm text-text-secondary">
                {isSelf ? "You have not posted yet. Share an update from your feed." : `${profile.name.split(" ")[0]} has not posted yet.`}
              </p>
            ) : (
              <div className="space-y-2">
                {posts.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="hidden space-y-2 lg:block" aria-label="Profile insights">
          <section className="rounded-lg border border-border-subtle bg-bg-panel px-4 py-4">
            <h2 className="text-base font-semibold text-text-primary">Analytics</h2>
            <p className="mt-1 text-xs text-text-secondary">Private to {isSelf ? "you" : profile.name.split(" ")[0]}</p>
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              <li className="flex justify-between">
                <span>Profile views (simulated)</span>
                <span className="font-semibold text-text-primary">{profile.connectionCount * 7 + 42}</span>
              </li>
              <li className="flex justify-between">
                <span>Post impressions</span>
                <span className="font-semibold text-text-primary">{posts.reduce((a, p) => a + p.viewCount, 0)}</span>
              </li>
              <li className="flex justify-between">
                <span>Followers</span>
                <span className="font-semibold text-text-primary">{profile.followerCount}</span>
              </li>
            </ul>
            {isSelf ? (
              <Link href="/analytics" className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
                Show all analytics
              </Link>
            ) : null}
          </section>
          <section className="rounded-lg border border-border-subtle bg-bg-panel px-4 py-4">
            <h2 className="text-base font-semibold text-text-primary">People also viewed</h2>
            <p className="mt-1 text-xs text-text-secondary">Explore more professionals from the network page.</p>
            <Link href="/mynetwork" className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
              Browse your network
            </Link>
          </section>
        </aside>
      </div>

      <EditProfileModal
        open={editOpen}
        profile={profile}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setProfile(updated);
          setEditOpen(false);
          toast("Profile updated");
        }}
      />
    </main>
  );
}
