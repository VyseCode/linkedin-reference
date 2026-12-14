"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CelebrateIcon,
  CommentIcon,
  DotsIcon,
  EyeIcon,
  HandsIcon,
  HeartIcon,
  LightbulbIcon,
  RepostIcon,
  SendIcon,
  ThumbsUpIcon,
} from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/IconButton";
import { MediaCard } from "./MediaCard";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/session";
import type { CommentDTO, PostDTO, ReactionType } from "@/lib/domain/types";

const REACTIONS: { type: ReactionType; label: string; icon: (p: { size?: number }) => React.ReactNode; color: string }[] = [
  { type: "like", label: "Like", icon: (p) => <ThumbsUpIcon {...p} />, color: "text-accent" },
  { type: "celebrate", label: "Celebrate", icon: (p) => <CelebrateIcon {...p} />, color: "text-success" },
  { type: "support", label: "Support", icon: (p) => <HandsIcon {...p} />, color: "text-warning" },
  { type: "love", label: "Love", icon: (p) => <HeartIcon {...p} />, color: "text-danger" },
  { type: "insightful", label: "Insightful", icon: (p) => <LightbulbIcon {...p} />, color: "text-gold" },
];

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function totalReactions(p: PostDTO): number {
  return p.likeCount + p.celebrateCount + p.supportCount + p.loveCount + p.insightfulCount;
}

interface PostCardProps {
  post: PostDTO;
  onChanged?: (post: PostDTO) => void;
  onDeleted?: (postId: string) => void;
  showCommentsInitially?: boolean;
}

export function PostCard({ post, onChanged, onDeleted, showCommentsInitially }: PostCardProps) {
  const toast = useToast();
  const { user } = useSession();
  const [current, setCurrent] = useState<PostDTO>(post);
  const [showComments, setShowComments] = useState(!!showCommentsInitially);
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isMine = user?.id === current.authorId || (current.repostByName !== null && user?.name === current.repostByName);

  const applyPost = (p: PostDTO) => {
    setCurrent(p);
    onChanged?.(p);
  };

  const handleReaction = async (type: ReactionType) => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await api.post<{ post: PostDTO }>(`/api/posts/${current.id}/reactions`, { type });
      applyPost(data.post);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not react", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleRepost = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await api.post<{ post: PostDTO }>(`/api/posts/${current.id}/repost`);
      applyPost(data.post);
      toast(data.post.repostedByMe ? "Reposted to your network" : "Repost removed");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not repost", "error");
    } finally {
      setBusy(false);
    }
  };

  const loadComments = async () => {
    try {
      const data = await api.get<{ comments: CommentDTO[] }>(`/api/posts/${current.id}/comments?limit=100`);
      setComments(data.comments);
      setCommentsLoaded(true);
    } catch {
      // keep silent; user can retry by toggling
    }
  };

  const toggleComments = () => {
    const next = !showComments;
    setShowComments(next);
    if (next && !commentsLoaded) void loadComments();
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      const data = await api.post<{ comment: CommentDTO }>(`/api/posts/${current.id}/comments`, {
        content: text,
        parentId: replyTo,
      });
      setComments((cs) => [...cs, data.comment]);
      setCurrent((p) => ({ ...p, commentCount: p.commentCount + 1 }));
      setCommentText("");
      setReplyTo(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not comment", "error");
    } finally {
      setBusy(false);
    }
  };

  const likeComment = async (comment: CommentDTO) => {
    try {
      const data = await api.post<{ comment: CommentDTO }>(`/api/comments/${comment.id}/like`);
      setComments((cs) => cs.map((c) => (c.id === comment.id ? data.comment : c)));
    } catch {
      // ignore
    }
  };

  const deleteComment = async (comment: CommentDTO) => {
    try {
      await api.delete(`/api/comments/${comment.id}`);
      setComments((cs) => cs.filter((c) => c.id !== comment.id));
      setCurrent((p) => ({ ...p, commentCount: Math.max(0, p.commentCount - 1) }));
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete comment", "error");
    }
  };

  const deletePost = async () => {
    try {
      await api.delete(`/api/posts/${current.id}`);
      toast("Post deleted");
      onDeleted?.(current.id);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete post", "error");
    }
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesFor = (id: string) => comments.filter((c) => c.parentId === id);

  return (
    <article className="rounded-lg border border-border-subtle bg-bg-panel pb-1 pt-3 shadow-[0_0_0_1px_rgba(0,0,0,0.02)]">
      {current.repostByName ? (
        <p className="flex items-center gap-1.5 px-4 pb-2 text-xs font-medium text-text-secondary">
          <RepostIcon size={14} /> {current.repostByName} reposted this
        </p>
      ) : null}

      <div className="flex items-start gap-3 px-4">
        <Link href={`/profile/${current.authorId}`} aria-label={`View ${current.authorName}'s profile`}>
          <Avatar name={current.authorName} hue={current.authorAvatarHue} size={48} openToWork={current.authorOpenToWork} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={`/profile/${current.authorId}`} className="text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                {current.authorName}
              </Link>
              {current.authorOpenToWork ? (
                <span className="ml-2">
                  <Badge tone="success">#OpenToWork</Badge>
                </span>
              ) : null}
              <p className="truncate text-xs text-text-secondary">{current.authorHeadline}</p>
              <p className="text-xs text-text-muted">
                {timeAgo(current.createdAt)} · {current.visibility === "public" ? "Public" : "Connections"}
              </p>
            </div>
            <div className="relative shrink-0">
              <IconButton label="Post options" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>
                <DotsIcon size={18} />
              </IconButton>
              {menuOpen ? (
                <div className="pb-pop absolute right-0 top-9 z-10 w-48 rounded-lg border border-border-subtle bg-bg-panel py-1 shadow-xl" role="menu">
                  <Link href={`/post/${current.id}`} className="block px-4 py-2 text-sm text-text-primary hover:bg-bg-hover" role="menuitem" onClick={() => setMenuOpen(false)}>
                    View post
                  </Link>
                  {isMine ? (
                    <button type="button" className="block w-full px-4 py-2 text-left text-sm text-danger hover:bg-bg-hover" role="menuitem" onClick={() => { setMenuOpen(false); void deletePost(); }}>
                      Delete post
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pt-2">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-primary">{current.content}</p>
        {current.mediaKind !== "none" ? (
          <div className="mt-3">
            <MediaCard kind={current.mediaKind} hue={current.mediaHue} title={current.mediaTitle} subtitle={current.mediaSubtitle} />
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between px-4 pb-1 pt-2 text-xs text-text-secondary">
        <span className="flex items-center gap-1.5">
          {totalReactions(current) > 0 ? (
            <>
              <span className="flex -space-x-1">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white"><ThumbsUpIcon size={10} /></span>
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-success text-white"><CelebrateIcon size={10} /></span>
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-danger text-white"><HeartIcon size={10} /></span>
              </span>
              <span>{totalReactions(current)}</span>
            </>
          ) : (
            <span>No reactions yet</span>
          )}
        </span>
        <span className="flex items-center gap-3">
          <button type="button" className="hover:text-accent hover:underline" onClick={toggleComments}>
            {current.commentCount} comments
          </button>
          <span>{current.repostCount} reposts</span>
          <span className="flex items-center gap-1 text-text-muted">
            <EyeIcon size={13} /> {current.viewCount}
          </span>
        </span>
      </div>

      <div className="mx-4 flex items-center justify-between border-t border-border-subtle py-1">
        {REACTIONS.map((r) => {
          const active = current.myReaction === r.type;
          return (
            <button
              key={r.type}
              type="button"
              onClick={() => void handleReaction(r.type)}
              aria-pressed={active}
              aria-label={`${r.label} this post`}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium transition-colors hover:bg-bg-hover ${
                active ? r.color : "text-text-secondary"
              }`}
            >
              {r.icon({ size: 20 })}
              <span className="hidden sm:inline">{r.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={toggleComments}
          aria-expanded={showComments}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-bg-hover"
        >
          <CommentIcon size={20} /> <span className="hidden sm:inline">Comment</span>
        </button>
        <button
          type="button"
          onClick={() => void handleRepost()}
          aria-pressed={current.repostedByMe}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium transition-colors hover:bg-bg-hover ${
            current.repostedByMe ? "text-success" : "text-text-secondary"
          }`}
        >
          <RepostIcon size={20} /> <span className="hidden sm:inline">Repost</span>
        </button>
        <Link
          href={`/messaging?to=${current.authorId}`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-bg-hover"
          aria-label={`Send ${current.authorName} a message`}
        >
          <SendIcon size={20} /> <span className="hidden sm:inline">Send</span>
        </Link>
      </div>

      {showComments ? (
        <div className="border-t border-border-subtle px-4 py-3">
          <form onSubmit={submitComment} className="flex items-start gap-2">
            {user ? <Avatar name={user.name} hue={user.avatarHue} size={32} /> : null}
            <div className="flex-1">
              {replyTo ? (
                <p className="mb-1 text-xs text-text-secondary">
                  Replying…{" "}
                  <button type="button" className="font-medium text-accent hover:underline" onClick={() => setReplyTo(null)}>
                    Cancel
                  </button>
                </p>
              ) : null}
              <div className="flex items-center gap-2 rounded-full border border-text-secondary/40 px-3 focus-within:border-accent">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment…"
                  aria-label="Add a comment"
                  className="h-9 flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || busy}
                  className="text-sm font-semibold text-accent disabled:text-text-muted"
                >
                  Post
                </button>
              </div>
            </div>
          </form>

          <div className="mt-4 space-y-4">
            {topLevel.length === 0 && commentsLoaded ? (
              <p className="text-sm text-text-muted">No comments yet. Start the conversation.</p>
            ) : null}
            {topLevel.map((c) => (
              <div key={c.id}>
                <CommentRow
                  comment={c}
                  onLike={() => void likeComment(c)}
                  onReply={() => setReplyTo(c.id)}
                  onDelete={user?.id === c.authorId ? () => void deleteComment(c) : undefined}
                />
                <div className="ml-11 mt-2 space-y-2 border-l border-border-subtle pl-3">
                  {repliesFor(c.id).map((r) => (
                    <CommentRow
                      key={r.id}
                      comment={r}
                      compact
                      onLike={() => void likeComment(r)}
                      onReply={() => setReplyTo(c.id)}
                      onDelete={user?.id === r.authorId ? () => void deleteComment(r) : undefined}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function CommentRow({
  comment,
  onLike,
  onReply,
  onDelete,
  compact,
}: {
  comment: CommentDTO;
  onLike: () => void;
  onReply: () => void;
  onDelete?: () => void;
  compact?: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <Link href={`/profile/${comment.authorId}`}>
        <Avatar name={comment.authorName} hue={comment.authorAvatarHue} size={compact ? 28 : 32} />
      </Link>
      <div className="min-w-0 flex-1 rounded-lg rounded-tl-none bg-bg-hover px-3 py-2">
        <div className="flex items-baseline justify-between gap-2">
          <Link href={`/profile/${comment.authorId}`} className="text-[13px] font-semibold text-text-primary hover:text-accent hover:underline">
            {comment.authorName}
          </Link>
          <span className="text-[11px] text-text-muted">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="text-xs text-text-secondary">{comment.authorHeadline}</p>
        <p className="mt-0.5 whitespace-pre-wrap text-sm text-text-primary">{comment.content}</p>
        <div className="mt-1 flex items-center gap-3 text-xs font-medium text-text-secondary">
          <button type="button" onClick={onLike} aria-pressed={comment.likedByMe} className={comment.likedByMe ? "text-accent" : "hover:text-accent"}>
            Like{comment.likeCount > 0 ? ` · ${comment.likeCount}` : ""}
          </button>
          <button type="button" onClick={onReply} className="hover:text-accent">
            Reply
          </button>
          {onDelete ? (
            <button type="button" onClick={onDelete} className="text-danger hover:underline">
              Delete
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
