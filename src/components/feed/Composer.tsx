"use client";

import { useState } from "react";
import { ArticleIcon, ImageIcon, PollIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldLabel, Input, Textarea } from "@/components/ui/Input";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/session";
import type { PostDTO } from "@/lib/domain/types";

type MediaKind = "none" | "gradient" | "poll" | "article";

export function Composer({ onCreated }: { onCreated?: (post: PostDTO) => void }) {
  const { user } = useSession();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [mediaKind, setMediaKind] = useState<MediaKind>("none");
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaSubtitle, setMediaSubtitle] = useState("");
  const [mediaHue, setMediaHue] = useState(210);
  const [visibility, setVisibility] = useState<"public" | "connections">("public");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user) return null;

  const openComposer = (kind: MediaKind) => {
    setMediaKind(kind);
    setOpen(true);
  };

  const submit = async () => {
    const text = content.trim();
    if (!text) {
      setError("Write something to post.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await api.post<{ post: PostDTO }>("/api/posts", {
        content: text,
        mediaKind,
        mediaHue,
        mediaTitle: mediaKind === "none" ? "" : mediaTitle.trim(),
        mediaSubtitle: mediaKind === "none" ? "" : mediaSubtitle.trim(),
        visibility,
        clientMutationId: `composer-${Date.now()}`,
      });
      onCreated?.(data.post);
      toast("Your post was published");
      setContent("");
      setMediaTitle("");
      setMediaSubtitle("");
      setMediaKind("none");
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not publish your post");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="rounded-lg border border-border-subtle bg-bg-panel px-4 pb-2 pt-3" aria-label="Create a post">
        <div className="flex items-center gap-3">
          <Avatar name={user.name} hue={user.avatarHue} size={48} openToWork={user.openToWork} />
          <button
            type="button"
            onClick={() => openComposer("none")}
            className="h-12 flex-1 rounded-full border border-text-secondary/40 px-4 text-left text-sm font-medium text-text-secondary transition-colors hover:bg-bg-hover focus-visible:outline-2 focus-visible:outline-accent"
          >
            Start a post, try writing with AI
          </button>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <button
            type="button"
            onClick={() => openComposer("gradient")}
            className="flex items-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-bg-hover"
          >
            <ImageIcon size={20} className="text-accent" /> Media
          </button>
          <button
            type="button"
            onClick={() => openComposer("poll")}
            className="flex items-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-bg-hover"
          >
            <PollIcon size={20} className="text-success" /> Poll
          </button>
          <button
            type="button"
            onClick={() => openComposer("article")}
            className="flex items-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-bg-hover"
          >
            <ArticleIcon size={20} className="text-warning" /> Write article
          </button>
        </div>
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title="Create a post">
        <div className="flex items-center gap-3">
          <Avatar name={user.name} hue={user.avatarHue} size={48} openToWork={user.openToWork} />
          <div>
            <p className="text-sm font-semibold text-text-primary">{user.name}</p>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as "public" | "connections")}
              aria-label="Post visibility"
              className="mt-0.5 rounded-full border border-text-secondary/40 bg-white px-2 py-0.5 text-xs font-medium text-text-secondary"
            >
              <option value="public">Anyone</option>
              <option value="connections">Connections only</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <Textarea
            id="composer-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What do you want to talk about?"
            rows={5}
            maxLength={3000}
            aria-label="Post content"
          />
          <p className="mt-1 text-right text-xs text-text-muted">{content.length}/3000</p>
          {error ? (
            <p className="mt-1 text-sm font-medium text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        {mediaKind !== "none" ? (
          <div className="mt-4 space-y-3 rounded-lg border border-border-subtle bg-bg-hover/50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {mediaKind === "gradient" ? "Simulated media card" : mediaKind === "poll" ? "Poll" : "Article link preview"}
            </p>
            <div>
              <FieldLabel label={mediaKind === "poll" ? "Poll question" : "Card title"} htmlFor="media-title" />
              <Input
                id="media-title"
                value={mediaTitle}
                onChange={(e) => setMediaTitle(e.target.value)}
                placeholder={mediaKind === "poll" ? "Ask your network…" : "Add a headline"}
                maxLength={200}
              />
            </div>
            <div>
              <FieldLabel label="Subtitle" htmlFor="media-subtitle" />
              <Input
                id="media-subtitle"
                value={mediaSubtitle}
                onChange={(e) => setMediaSubtitle(e.target.value)}
                placeholder="Optional supporting line"
                maxLength={300}
              />
            </div>
            <div>
              <FieldLabel label="Card color" htmlFor="media-hue" hint="Simulated gradient artwork — pick a hue" />
              <input
                id="media-hue"
                type="range"
                min={0}
                max={360}
                value={mediaHue}
                onChange={(e) => setMediaHue(Number(e.target.value))}
                className="w-full accent-[#0a66c2]"
              />
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setMediaKind("gradient")}
              aria-pressed={mediaKind === "gradient"}
              className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium ${mediaKind === "gradient" ? "bg-accent-soft text-accent" : "text-text-secondary hover:bg-bg-hover"}`}
            >
              <ImageIcon size={16} /> Media
            </button>
            <button
              type="button"
              onClick={() => setMediaKind("poll")}
              aria-pressed={mediaKind === "poll"}
              className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium ${mediaKind === "poll" ? "bg-accent-soft text-accent" : "text-text-secondary hover:bg-bg-hover"}`}
            >
              <PollIcon size={16} /> Poll
            </button>
            <button
              type="button"
              onClick={() => setMediaKind("article")}
              aria-pressed={mediaKind === "article"}
              className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium ${mediaKind === "article" ? "bg-accent-soft text-accent" : "text-text-secondary hover:bg-bg-hover"}`}
            >
              <ArticleIcon size={16} /> Article
            </button>
          </div>
          <Button onClick={() => void submit()} loading={busy} disabled={!content.trim()}>
            Post
          </Button>
        </div>
      </Modal>
    </>
  );
}
