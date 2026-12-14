"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChatIcon, SendIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useSession } from "@/lib/session";
import { useToast } from "@/components/ui/Toast";
import type { ConversationDTO, MessageDTO } from "@/lib/domain/types";

function timeLabel(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function MessagingView({ conversationId }: { conversationId?: string }) {
  const { user } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeId = conversationId ?? conversations[0]?.id;

  const loadConversations = useCallback(async () => {
    try {
      const data = await api.get<{ conversations: ConversationDTO[] }>("/api/conversations");
      setConversations(data.conversations);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load conversations");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (id: string) => {
    setLoadingMessages(true);
    try {
      const data = await api.get<{ messages: MessageDTO[] }>(`/api/conversations/${id}/messages?limit=100`);
      setMessages(data.messages);
    } catch {
      // keep previous messages
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadConversations();
    }, 0);
    return () => clearTimeout(t);
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    const t = setTimeout(() => {
      void loadMessages(activeId);
    }, 0);
    const interval = setInterval(() => {
      void loadMessages(activeId);
      void loadConversations();
    }, 8000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [activeId, loadMessages, loadConversations]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeId || sending) return;
    setSending(true);
    try {
      const data = await api.post<{ message: MessageDTO }>(`/api/conversations/${activeId}/messages`, {
        content: text,
        clientMutationId: `msg-${Date.now()}`,
      });
      setMessages((ms) => [...ms, data.message]);
      setDraft("");
      void loadConversations();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not send message", "error");
    } finally {
      setSending(false);
    }
  };

  const active = conversations.find((c) => c.id === activeId);

  if (loading) {
    return (
      <div className="space-y-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }
  if (error && conversations.length === 0) {
    return <ErrorState message={error} onRetry={() => void loadConversations()} />;
  }

  return (
    <div className="grid h-[calc(100vh-52px)] grid-cols-1 overflow-hidden md:grid-cols-[320px_minmax(0,1fr)]">
      <aside className={`border-r border-border-subtle bg-bg-panel ${activeId && conversationId ? "hidden md:block" : "block"}`} aria-label="Conversations">
        <div className="border-b border-border-subtle px-4 py-3">
          <h1 className="text-base font-semibold text-text-primary">Messaging</h1>
          <p className="text-xs text-text-secondary">Simulated 1:1 messaging — polls every 8s</p>
        </div>
        {conversations.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<ChatIcon size={36} />}
              title="No conversations yet"
              body="Message a connection from their profile or a post to start chatting."
            />
          </div>
        ) : (
          <ul className="pb-scroll max-h-[calc(100vh-160px)] overflow-y-auto">
            {conversations.map((c) => {
              const isActive = c.id === activeId;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => router.push(`/messaging/${c.id}`)}
                    aria-current={isActive ? "true" : undefined}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-bg-hover ${
                      isActive ? "bg-accent-soft" : ""
                    }`}
                  >
                    <Avatar name={c.otherName} hue={c.otherAvatarHue} size={48} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-text-primary">{c.otherName}</span>
                        <span className="shrink-0 text-[11px] text-text-muted">{timeLabel(c.lastMessageAt)}</span>
                      </span>
                      <span className={`block truncate text-xs ${c.unreadCount > 0 ? "font-semibold text-text-primary" : "text-text-secondary"}`}>
                        {c.lastMessage || "Say hello"}
                      </span>
                    </span>
                    {c.unreadCount > 0 ? (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">
                        {c.unreadCount}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <section className={`flex min-h-0 flex-col bg-bg-panel ${conversationId ? "flex" : "hidden md:flex"}`} aria-label="Conversation">
        {active ? (
          <>
            <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-2.5">
              <Link href={`/profile/${active.otherId}`} className="flex items-center gap-3">
                <Avatar name={active.otherName} hue={active.otherAvatarHue} size={40} />
                <span>
                  <span className="block text-sm font-semibold text-text-primary">{active.otherName}</span>
                  <span className="block max-w-[280px] truncate text-xs text-text-secondary">{active.otherHeadline}</span>
                </span>
              </Link>
            </div>
            <div ref={scrollRef} className="pb-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
              {loadingMessages && messages.length === 0 ? (
                <p className="text-center text-sm text-text-secondary">Loading messages…</p>
              ) : messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-text-secondary">
                  No messages yet with {active.otherName.split(" ")[0]}. Say hello below.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = user?.id === m.senderId;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                          mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-bg-hover text-text-primary"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        <p className={`mt-0.5 text-right text-[10px] ${mine ? "text-white/70" : "text-text-muted"}`}>
                          {m.createdAt ? new Date(m.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : ""}
                          {mine && m.read ? " · Read" : ""}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={send} className="flex items-center gap-2 border-t border-border-subtle px-4 py-3">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Message ${active.otherName.split(" ")[0]}…`}
                aria-label={`Message ${active.otherName}`}
                maxLength={2000}
                className="h-10 flex-1 rounded-full border border-text-secondary/40 px-4 text-sm focus:border-accent focus:outline-2 focus:outline-accent/30"
              />
              <Button type="submit" disabled={!draft.trim() || sending} aria-label="Send message">
                <SendIcon size={16} /> Send
              </Button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState
              icon={<ChatIcon size={40} />}
              title="Pick a conversation"
              body="Choose a conversation on the left, or start a new one from a profile page."
            />
          </div>
        )}
      </section>
    </div>
  );
}
