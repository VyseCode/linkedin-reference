import { Types } from "mongoose";
import { Post } from "@/models/Post";
import { PostView } from "@/models/PostView";
import { Connection } from "@/models/Connection";
import { toId } from "@/lib/serialize";
import type { CreatorAnalyticsDTO } from "@/lib/domain/types";

export async function getCreatorAnalytics(userId: string): Promise<CreatorAnalyticsDTO> {
  const posts = await Post.find({ authorId: userId, repostOf: null })
    .select("content viewCount likeCount celebrateCount supportCount loveCount insightfulCount commentCount repostCount createdAt")
    .sort({ viewCount: -1 })
    .limit(50)
    .lean();

  const totalViews = posts.reduce((a, p) => a + (p.viewCount ?? 0), 0);
  const totalReactions = posts.reduce(
    (a, p) =>
      a +
      (p.likeCount ?? 0) +
      (p.celebrateCount ?? 0) +
      (p.supportCount ?? 0) +
      (p.loveCount ?? 0) +
      (p.insightfulCount ?? 0),
    0,
  );
  const totalComments = posts.reduce((a, p) => a + (p.commentCount ?? 0), 0);
  const totalReposts = posts.reduce((a, p) => a + (p.repostCount ?? 0), 0);

  const followers = await Connection.countDocuments({ addresseeId: userId, status: "accepted" });

  const postIds = posts.map((p) => p._id);
  const views = postIds.length
    ? await PostView.find({ postId: { $in: postIds } }).select("day").lean()
    : [];
  const byDay = new Map<string, number>();
  for (const v of views) byDay.set(v.day, (byDay.get(v.day) ?? 0) + 1);

  // Fill the last 14 days so the chart always renders a full window.
  const viewsByDay: { date: string; views: number }[] = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    viewsByDay.push({ date: key, views: byDay.get(key) ?? 0 });
  }

  const topPosts = posts.slice(0, 5).map((p) => ({
    id: toId(p._id),
    snippet: (p.content ?? "").slice(0, 90),
    views: p.viewCount ?? 0,
    reactions:
      (p.likeCount ?? 0) + (p.celebrateCount ?? 0) + (p.supportCount ?? 0) + (p.loveCount ?? 0) + (p.insightfulCount ?? 0),
  }));

  void Types;
  return { totalViews, totalReactions, totalComments, totalReposts, followers, viewsByDay, topPosts };
}
