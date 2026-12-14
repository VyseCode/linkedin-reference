"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Composer } from "./Composer";
import { PostCard } from "./PostCard";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import type { PostDTO } from "@/lib/domain/types";

export function FeedView() {
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const sentinelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (cursor?: string | null) => {
    try {
      const qs = cursor ? `?limit=10&cursor=${encodeURIComponent(cursor)}` : "?limit=10";
      const data = await api.get<{ posts: PostDTO[]; nextCursor: string | null }>(`/api/posts${qs}`);
      setPosts((prev) => (cursor ? [...prev, ...data.posts] : data.posts));
      setNextCursor(data.nextCursor);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your feed");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextCursor && !loadingMore && !loading) {
          setLoadingMore(true);
          void load(nextCursor);
        }
      },
      { rootMargin: "400px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [nextCursor, loadingMore, loading, load]);

  const handleCreated = (post: PostDTO) => {
    setPosts((prev) => [post, ...prev]);
  };

  const handleChanged = (updated: PostDTO) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeleted = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (error && posts.length === 0) {
    return <ErrorState message={error} onRetry={() => { setLoading(true); void load(); }} />;
  }

  return (
    <div className="space-y-2">
      <Composer onCreated={handleCreated} />
      <div className="flex items-center gap-3 px-1 py-1" aria-hidden="true">
        <span className="h-px flex-1 bg-border-subtle" />
        <span className="text-xs text-text-secondary">Sort by: <span className="font-semibold text-text-primary">Top</span></span>
      </div>
      {posts.length === 0 ? (
        <EmptyState
          title="Your feed is quiet"
          body="Posts from people and companies you follow will appear here. Connect with more professionals to grow your feed."
        />
      ) : (
        posts.map((post) => (
          <PostCard key={post.id} post={post} onChanged={handleChanged} onDeleted={handleDeleted} />
        ))
      )}
      <div ref={sentinelRef} className="py-2 text-center">
        {loadingMore ? <p className="text-sm text-text-secondary">Loading more posts…</p> : null}
        {!nextCursor && posts.length > 0 ? <p className="text-xs text-text-muted">You are all caught up</p> : null}
      </div>
    </div>
  );
}
