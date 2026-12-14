"use client";

import { use, useEffect, useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import { CardSkeleton, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import type { PostDTO } from "@/lib/domain/types";

export default function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [post, setPost] = useState<PostDTO | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const data = await api.get<{ post: PostDTO }>(`/api/posts/${id}`);
          if (!cancelled) setPost(data.post);
        } catch (e) {
          if (!cancelled) setError(e instanceof Error ? e.message : "Could not load this post");
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [id]);

  return (
    <main className="mx-auto max-w-[640px] px-4 py-4">
      {error ? (
        <ErrorState message={error} />
      ) : !post ? (
        <CardSkeleton />
      ) : (
        <PostCard post={post} showCommentsInitially onChanged={setPost} />
      )}
    </main>
  );
}
