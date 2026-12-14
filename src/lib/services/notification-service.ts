import { Types } from "mongoose";
import { Notification } from "@/models/Notification";
import { notFound } from "@/lib/errors";
import { hydrateUsers } from "./hydration";
import { isoDate, toId } from "@/lib/serialize";
import type { NotificationDTO, NotificationKind } from "@/lib/domain/types";

export async function listNotifications(
  userId: string,
  limit = 50,
): Promise<{ notifications: NotificationDTO[]; unreadCount: number }> {
  const [docs, unreadCount] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean(),
    Notification.countDocuments({ userId, read: false }),
  ]);
  const actorIds = docs.map((d) => (d.actorId ? toId(d.actorId) : "")).filter(Boolean);
  const users = await hydrateUsers(actorIds);
  const notifications: NotificationDTO[] = docs.map((d) => {
    const actor = d.actorId ? users.get(toId(d.actorId)) : undefined;
    return {
      id: toId(d._id),
      kind: d.kind as NotificationKind,
      actorId: d.actorId ? toId(d.actorId) : null,
      actorName: actor?.name ?? "ProfBridge",
      actorAvatarHue: actor?.avatarHue ?? 210,
      title: d.title,
      body: d.body ?? "",
      link: d.link ?? "/",
      read: !!d.read,
      createdAt: isoDate(d.createdAt),
    };
  });
  return { notifications, unreadCount };
}

export async function markRead(userId: string, notificationId: string): Promise<void> {
  if (!Types.ObjectId.isValid(notificationId)) throw notFound("Notification not found");
  const res = await Notification.updateOne(
    { _id: notificationId, userId },
    { $set: { read: true } },
  );
  if (res.matchedCount === 0) throw notFound("Notification not found");
}

export async function markAllRead(userId: string): Promise<void> {
  await Notification.updateMany({ userId, read: false }, { $set: { read: true } });
}
