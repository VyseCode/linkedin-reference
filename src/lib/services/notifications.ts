import { Types } from "mongoose";
import { Notification } from "@/models/Notification";
import { publish } from "@/lib/events";
import type { NotificationKind } from "@/lib/domain/types";

export async function notify(
  userId: string,
  kind: NotificationKind,
  opts: { actorId?: string | null; title: string; body?: string; link?: string },
): Promise<void> {
  if (!Types.ObjectId.isValid(userId)) return;
  if (opts.actorId && opts.actorId === userId) return;
  await Notification.create({
    userId: new Types.ObjectId(userId),
    kind,
    actorId: opts.actorId && Types.ObjectId.isValid(opts.actorId) ? new Types.ObjectId(opts.actorId) : null,
    title: opts.title,
    body: opts.body ?? "",
    link: opts.link ?? "/",
    read: false,
  });
  publish({ type: `notification.${kind}`, entity: "notification", actorId: opts.actorId ?? undefined });
}
