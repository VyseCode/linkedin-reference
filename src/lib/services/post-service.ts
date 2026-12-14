import { Types } from "mongoose";
import { Post } from "@/models/Post";
import { Reaction } from "@/models/Reaction";
import { Comment } from "@/models/Comment";
import { CommentLike } from "@/models/CommentLike";
import { Connection } from "@/models/Connection";
import { User } from "@/models/User";
import { PostView } from "@/models/PostView";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { publish } from "@/lib/events";
import { notify } from "./notifications";
import { hydrateUsers } from "./hydration";
import { cursorFilter, decodeCursor, encodeCursor } from "@/lib/pagination";
import { isoDate, toId } from "@/lib/serialize";
import type { CommentDTO, PostDTO, ReactionType } from "@/lib/domain/types";

const REACTION_FIELD: Record<ReactionType, string> = {
  like: "likeCount",
  celebrate: "celebrateCount",
  support: "supportCount",
  love: "loveCount",
  insightful: "insightfulCount",
};

interface PostLean {
  _id: unknown;
  authorId: unknown;
  content: string;
  mediaKind: string;
  mediaHue: number;
  mediaTitle: string;
  mediaSubtitle: string;
  visibility: string;
  likeCount: number;
  celebrateCount: number;
  supportCount: number;
  loveCount: number;
  insightfulCount: number;
  commentCount: number;
  repostCount: number;
  viewCount: number;
  repostOf: unknown;
  repostById: unknown;
  createdAt: unknown;
}

async function hydratePosts(
  posts: PostLean[],
  viewerId: string | null,
): Promise<PostDTO[]> {
  if (posts.length === 0) return [];
  const authorIds = posts.map((p) => toId(p.authorId));
  const repostByIds = posts.map((p) => (p.repostById ? toId(p.repostById) : ""));
  const users = await hydrateUsers([...authorIds, ...repostByIds]);
  const postIds = posts.map((p) => toId(p._id));

  const [myReactions, myReposts] = viewerId
    ? await Promise.all([
        Reaction.find({ postId: { $in: postIds }, userId: viewerId }).select("postId type").lean(),
        Post.find({ repostOf: { $in: postIds }, repostById: viewerId }).select("repostOf").lean(),
      ])
    : [[] as { postId: unknown; type: string }[], [] as { repostOf: unknown }[]];

  const reactionMap = new Map<string, ReactionType>();
  for (const r of myReactions) reactionMap.set(toId(r.postId), r.type as ReactionType);
  const repostedSet = new Set(myReposts.map((r) => toId(r.repostOf)));

  return posts.map((p) => {
    const author = users.get(toId(p.authorId));
    const reposter = p.repostById ? users.get(toId(p.repostById)) : undefined;
    return {
      id: toId(p._id),
      authorId: toId(p.authorId),
      authorName: author?.name ?? "Unknown member",
      authorHeadline: author?.headline ?? "",
      authorAvatarHue: author?.avatarHue ?? 210,
      authorOpenToWork: author?.openToWork ?? false,
      content: p.content,
      mediaKind: (p.mediaKind as PostDTO["mediaKind"]) ?? "none",
      mediaHue: p.mediaHue ?? 210,
      mediaTitle: p.mediaTitle ?? "",
      mediaSubtitle: p.mediaSubtitle ?? "",
      visibility: (p.visibility as PostDTO["visibility"]) ?? "public",
      likeCount: p.likeCount ?? 0,
      celebrateCount: p.celebrateCount ?? 0,
      supportCount: p.supportCount ?? 0,
      loveCount: p.loveCount ?? 0,
      insightfulCount: p.insightfulCount ?? 0,
      commentCount: p.commentCount ?? 0,
      repostCount: p.repostCount ?? 0,
      viewCount: p.viewCount ?? 0,
      myReaction: reactionMap.get(toId(p._id)) ?? null,
      repostedByMe: repostedSet.has(toId(p._id)),
      repostOf: p.repostOf ? toId(p.repostOf) : null,
      repostByName: reposter?.name ?? null,
      createdAt: isoDate(p.createdAt),
    };
  });
}

export async function createPost(
  authorId: string,
  input: {
    content: string;
    mediaKind?: string;
    mediaHue?: number;
    mediaTitle?: string;
    mediaSubtitle?: string;
    visibility?: string;
    clientMutationId?: string;
  },
): Promise<PostDTO> {
  const post = await Post.create({
    authorId: new Types.ObjectId(authorId),
    content: input.content,
    mediaKind: (input.mediaKind ?? "none") as "none" | "gradient" | "poll" | "article",
    mediaHue: input.mediaHue ?? 210,
    mediaTitle: input.mediaTitle ?? "",
    mediaSubtitle: input.mediaSubtitle ?? "",
    visibility: (input.visibility ?? "public") as "public" | "connections",
  });
  publish({
    type: "post.created",
    entity: "post",
    entityId: String(post._id),
    actorId: authorId,
    clientMutationId: input.clientMutationId,
  });
  const [dto] = await hydratePosts([post.toObject() as unknown as PostLean], authorId);
  return dto;
}

export async function listFeed(
  viewerId: string,
  opts: { limit: number; cursor?: string | null; authorId?: string | null },
): Promise<{ posts: PostDTO[]; nextCursor: string | null }> {
  const cursor = decodeCursor(opts.cursor ?? null);
  const filter: Record<string, unknown> = { ...cursorFilter(cursor) };
  if (opts.authorId) filter.authorId = new Types.ObjectId(opts.authorId);

  const docs = await Post.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(opts.limit + 1)
    .lean();

  const hasMore = docs.length > opts.limit;
  const page = (hasMore ? docs.slice(0, opts.limit) : docs) as unknown as PostLean[];
  const nextCursor = hasMore && page.length > 0
    ? encodeCursor(page[page.length - 1].createdAt as string, toId(page[page.length - 1]._id))
    : null;

  const posts = await hydratePosts(page, viewerId);
  return { posts, nextCursor };
}

export async function getPost(viewerId: string | null, postId: string): Promise<PostDTO> {
  if (!Types.ObjectId.isValid(postId)) throw notFound("Post not found");
  const doc = await Post.findById(postId).lean();
  if (!doc) throw notFound("Post not found");
  const [dto] = await hydratePosts([doc as unknown as PostLean], viewerId);
  return dto;
}

export async function recordView(viewerId: string, postId: string): Promise<void> {
  if (!Types.ObjectId.isValid(postId)) return;
  const day = new Date().toISOString().slice(0, 10);
  try {
    await PostView.create({
      postId: new Types.ObjectId(postId),
      viewerId: new Types.ObjectId(viewerId),
      day,
    });
    await Post.updateOne({ _id: postId }, { $inc: { viewCount: 1 } });
  } catch {
    // duplicate view today — ignore
  }
}

export async function reactToPost(
  userId: string,
  postId: string,
  type: ReactionType,
): Promise<PostDTO> {
  if (!Types.ObjectId.isValid(postId)) throw notFound("Post not found");
  const post = await Post.findById(postId).select("authorId").lean();
  if (!post) throw notFound("Post not found");

  const existing = await Reaction.findOne({ postId, userId }).lean();
  if (existing) {
    if (existing.type === type) {
      await Reaction.deleteOne({ _id: existing._id });
      await Post.updateOne({ _id: postId }, { $inc: { [REACTION_FIELD[type]]: -1 } });
    } else {
      await Post.updateOne({ _id: postId }, { $inc: { [REACTION_FIELD[existing.type as ReactionType]]: -1 } });
      await Reaction.updateOne({ _id: existing._id }, { $set: { type } });
      await Post.updateOne({ _id: postId }, { $inc: { [REACTION_FIELD[type]]: 1 } });
    }
  } else {
    await Reaction.create({ postId: new Types.ObjectId(postId), userId: new Types.ObjectId(userId), type });
    await Post.updateOne({ _id: postId }, { $inc: { [REACTION_FIELD[type]]: 1 } });
    const me = await User.findById(userId).select("name").lean();
    await notify(toId(post.authorId), "post_reaction", {
      actorId: userId,
      title: `${me?.name ?? "Someone"} reacted to your post`,
      body: `Reaction: ${type}`,
      link: `/post/${postId}`,
    });
  }
  publish({ type: "post.reaction", entity: "post", entityId: postId, actorId: userId });
  return getPost(userId, postId);
}

export async function repostPost(userId: string, postId: string): Promise<PostDTO> {
  if (!Types.ObjectId.isValid(postId)) throw notFound("Post not found");
  const original = await Post.findById(postId).lean();
  if (!original) throw notFound("Post not found");
  if (original.repostOf) throw badRequest("You can only repost an original post");

  const existing = await Post.findOne({ repostOf: postId, repostById: userId }).lean();
  if (existing) {
    await Post.deleteOne({ _id: existing._id });
    await Post.updateOne({ _id: postId }, { $inc: { repostCount: -1 } });
    publish({ type: "post.unreposted", entity: "post", entityId: postId, actorId: userId });
    return getPost(userId, postId);
  }

  const created = await Post.create({
    authorId: original.authorId,
    content: original.content,
    mediaKind: original.mediaKind,
    mediaHue: original.mediaHue,
    mediaTitle: original.mediaTitle,
    mediaSubtitle: original.mediaSubtitle,
    visibility: original.visibility,
    likeCount: original.likeCount,
    celebrateCount: original.celebrateCount,
    supportCount: original.supportCount,
    loveCount: original.loveCount,
    insightfulCount: original.insightfulCount,
    commentCount: original.commentCount,
    viewCount: original.viewCount,
    repostOf: new Types.ObjectId(postId),
    repostById: new Types.ObjectId(userId),
  });
  await Post.updateOne({ _id: postId }, { $inc: { repostCount: 1 } });
  const me = await User.findById(userId).select("name").lean();
  await notify(toId(original.authorId), "post_repost", {
    actorId: userId,
    title: `${me?.name ?? "Someone"} reposted your post`,
    body: original.content.slice(0, 120),
    link: `/post/${postId}`,
  });
  publish({ type: "post.reposted", entity: "post", entityId: String(created._id), actorId: userId });
  // Return the original post (now marked repostedByMe) so clients can update in place.
  return getPost(userId, postId);
}

export async function deletePost(userId: string, postId: string): Promise<void> {
  if (!Types.ObjectId.isValid(postId)) throw notFound("Post not found");
  const post = await Post.findById(postId).select("authorId repostById repostOf").lean();
  if (!post) throw notFound("Post not found");
  const isAuthor = toId(post.authorId) === userId;
  const isReposter = post.repostById ? toId(post.repostById) === userId : false;
  if (!isAuthor && !isReposter) throw notFound("Post not found");
  if (post.repostOf) {
    await Post.updateOne({ _id: post.repostOf }, { $inc: { repostCount: -1 } });
  }
  await Promise.all([
    Post.deleteOne({ _id: postId }),
    Reaction.deleteMany({ postId }),
    Comment.deleteMany({ postId }),
  ]);
  publish({ type: "post.deleted", entity: "post", entityId: postId, actorId: userId });
}

export async function createComment(
  userId: string,
  postId: string,
  content: string,
  parentId?: string | null,
): Promise<CommentDTO> {
  if (!Types.ObjectId.isValid(postId)) throw notFound("Post not found");
  const post = await Post.findById(postId).select("authorId").lean();
  if (!post) throw notFound("Post not found");
  if (parentId && !Types.ObjectId.isValid(parentId)) throw badRequest("Invalid parent comment");
  const comment = await Comment.create({
    postId: new Types.ObjectId(postId),
    authorId: new Types.ObjectId(userId),
    content,
    parentId: parentId ? new Types.ObjectId(parentId) : null,
  });
  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
  const me = await User.findById(userId).select("name").lean();
  await notify(toId(post.authorId), "post_comment", {
    actorId: userId,
    title: `${me?.name ?? "Someone"} commented on your post`,
    body: content.slice(0, 140),
    link: `/post/${postId}`,
  });
  publish({ type: "comment.created", entity: "comment", entityId: String(comment._id), actorId: userId });
  const [dto] = await hydrateComments([comment.toObject() as never], userId);
  return dto;
}

interface CommentLean {
  _id: unknown;
  postId: unknown;
  authorId: unknown;
  content: string;
  parentId: unknown;
  likeCount: number;
  createdAt: unknown;
}

async function hydrateComments(comments: CommentLean[], viewerId: string | null): Promise<CommentDTO[]> {
  if (comments.length === 0) return [];
  const users = await hydrateUsers(comments.map((c) => toId(c.authorId)));
  const ids = comments.map((c) => toId(c._id));
  const liked = viewerId
    ? await CommentLike.find({ commentId: { $in: ids }, userId: viewerId }).select("commentId").lean()
    : [];
  const likedSet = new Set(liked.map((l) => toId(l.commentId)));
  return comments.map((c) => {
    const author = users.get(toId(c.authorId));
    return {
      id: toId(c._id),
      postId: toId(c.postId),
      authorId: toId(c.authorId),
      authorName: author?.name ?? "Unknown member",
      authorHeadline: author?.headline ?? "",
      authorAvatarHue: author?.avatarHue ?? 210,
      content: c.content,
      parentId: c.parentId ? toId(c.parentId) : null,
      likeCount: c.likeCount ?? 0,
      likedByMe: likedSet.has(toId(c._id)),
      createdAt: isoDate(c.createdAt),
    };
  });
}

export async function listComments(
  viewerId: string | null,
  postId: string,
  limit: number,
): Promise<CommentDTO[]> {
  if (!Types.ObjectId.isValid(postId)) throw notFound("Post not found");
  const docs = await Comment.find({ postId })
    .sort({ createdAt: 1, _id: 1 })
    .limit(limit)
    .lean();
  return hydrateComments(docs as unknown as CommentLean[], viewerId);
}

export async function likeComment(userId: string, commentId: string): Promise<CommentDTO> {
  if (!Types.ObjectId.isValid(commentId)) throw notFound("Comment not found");
  const comment = await Comment.findById(commentId).lean();
  if (!comment) throw notFound("Comment not found");
  const existing = await CommentLike.findOne({ commentId, userId }).lean();
  if (existing) {
    await CommentLike.deleteOne({ _id: existing._id });
    await Comment.updateOne({ _id: commentId }, { $inc: { likeCount: -1 } });
  } else {
    await CommentLike.create({ commentId: new Types.ObjectId(commentId), userId: new Types.ObjectId(userId) });
    await Comment.updateOne({ _id: commentId }, { $inc: { likeCount: 1 } });
  }
  const [dto] = await hydrateComments([comment as unknown as CommentLean], userId);
  // Refresh count after toggle
  const fresh = await Comment.findById(commentId).lean();
  if (fresh) {
    const [d] = await hydrateComments([fresh as unknown as CommentLean], userId);
    return d;
  }
  return dto;
}

export async function deleteComment(userId: string, commentId: string): Promise<void> {
  if (!Types.ObjectId.isValid(commentId)) throw notFound("Comment not found");
  const comment = await Comment.findById(commentId).lean();
  if (!comment) throw notFound("Comment not found");
  if (toId(comment.authorId) !== userId) throw notFound("Comment not found");
  await Comment.deleteOne({ _id: commentId });
  await CommentLike.deleteMany({ commentId });
  await Post.updateOne({ _id: comment.postId }, { $inc: { commentCount: -1 } });
}

export async function connectedUserIds(userId: string): Promise<string[]> {
  const conns = await Connection.find({
    status: "accepted",
    $or: [{ requesterId: userId }, { addresseeId: userId }],
  })
    .select("requesterId addresseeId")
    .lean();
  return conns.map((c) => (toId(c.requesterId) === userId ? toId(c.addresseeId) : toId(c.requesterId)));
}

export { conflict };
