import { Types } from "mongoose";
import { Conversation, participantKey } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { User } from "@/models/User";
import { badRequest, notFound } from "@/lib/errors";
import { publish } from "@/lib/events";
import { notify } from "./notifications";
import { hydrateUsers } from "./hydration";
import { isoDate, toId } from "@/lib/serialize";
import type { ConversationDTO, MessageDTO } from "@/lib/domain/types";

export async function getOrCreateConversation(userId: string, otherId: string): Promise<string> {
  if (!Types.ObjectId.isValid(otherId)) throw notFound("User not found");
  if (userId === otherId) throw badRequest("You cannot message yourself");
  const other = await User.findById(otherId).select("_id").lean();
  if (!other) throw notFound("User not found");
  const key = participantKey(userId, otherId);
  let conv = await Conversation.findOne({ participantKey: key }).lean();
  if (!conv) {
    const created = await Conversation.create({
      participants: [new Types.ObjectId(userId), new Types.ObjectId(otherId)],
      participantKey: key,
      lastMessage: "",
      lastMessageAt: null,
    });
    conv = created.toObject();
  }
  return toId(conv._id);
}

export async function listConversations(userId: string): Promise<ConversationDTO[]> {
  const convs = await Conversation.find({ participants: userId })
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(50)
    .lean();
  if (convs.length === 0) return [];
  const otherIds = convs.map((c) => {
    const parts = (c.participants as unknown[]).map(toId);
    return parts.find((p) => p !== userId) ?? parts[0];
  });
  const users = await hydrateUsers(otherIds);
  const unreadCounts = await Message.aggregate<{ _id: string; count: number }>([
    {
      $match: {
        conversationId: { $in: convs.map((c) => c._id) },
        senderId: { $ne: new Types.ObjectId(userId) },
        read: false,
      },
    },
    { $group: { _id: "$conversationId", count: { $sum: 1 } } },
  ]);
  const unreadMap = new Map(unreadCounts.map((u) => [toId(u._id), u.count]));

  return convs.map((c, i) => {
    const other = users.get(otherIds[i]);
    return {
      id: toId(c._id),
      otherId: otherIds[i],
      otherName: other?.name ?? "Unknown member",
      otherHeadline: other?.headline ?? "",
      otherAvatarHue: other?.avatarHue ?? 210,
      lastMessage: c.lastMessage ?? "",
      lastMessageAt: isoDate(c.lastMessageAt),
      unreadCount: unreadMap.get(toId(c._id)) ?? 0,
    };
  });
}

export async function listMessages(
  userId: string,
  conversationId: string,
  limit = 100,
): Promise<MessageDTO[]> {
  if (!Types.ObjectId.isValid(conversationId)) throw notFound("Conversation not found");
  const conv = await Conversation.findById(conversationId).select("participants").lean();
  if (!conv) throw notFound("Conversation not found");
  const parts = (conv.participants as unknown[]).map(toId);
  if (!parts.includes(userId)) throw notFound("Conversation not found");

  const docs = await Message.find({ conversationId })
    .sort({ createdAt: 1, _id: 1 })
    .limit(limit)
    .lean();
  const users = await hydrateUsers(docs.map((d) => toId(d.senderId)));
  return docs.map((d) => ({
    id: toId(d._id),
    conversationId: toId(d.conversationId),
    senderId: toId(d.senderId),
    senderName: users.get(toId(d.senderId))?.name ?? "Unknown",
    content: d.content,
    read: !!d.read,
    createdAt: isoDate(d.createdAt),
  }));
}

export async function sendMessage(
  userId: string,
  conversationId: string,
  content: string,
  clientMutationId?: string,
): Promise<MessageDTO> {
  if (!Types.ObjectId.isValid(conversationId)) throw notFound("Conversation not found");
  const conv = await Conversation.findById(conversationId).lean();
  if (!conv) throw notFound("Conversation not found");
  const parts = (conv.participants as unknown[]).map(toId);
  if (!parts.includes(userId)) throw notFound("Conversation not found");
  const otherId = parts.find((p) => p !== userId);
  if (!otherId) throw badRequest("Invalid conversation");

  const msg = await Message.create({
    conversationId: new Types.ObjectId(conversationId),
    senderId: new Types.ObjectId(userId),
    content,
    read: false,
  });
  await Conversation.updateOne(
    { _id: conversationId },
    { $set: { lastMessage: content.slice(0, 200), lastMessageAt: new Date(), lastSenderId: new Types.ObjectId(userId) } },
  );
  const me = await User.findById(userId).select("name").lean();
  await notify(otherId, "message", {
    actorId: userId,
    title: `${me?.name ?? "Someone"} sent you a message`,
    body: content.slice(0, 140),
    link: `/messaging/${conversationId}`,
  });
  publish({
    type: "message.created",
    entity: "message",
    entityId: String(msg._id),
    actorId: userId,
    clientMutationId,
  });
  return {
    id: String(msg._id),
    conversationId,
    senderId: userId,
    senderName: me?.name ?? "You",
    content,
    read: false,
    createdAt: isoDate(msg.createdAt),
  };
}

export async function markConversationRead(userId: string, conversationId: string): Promise<void> {
  if (!Types.ObjectId.isValid(conversationId)) throw notFound("Conversation not found");
  const conv = await Conversation.findById(conversationId).select("participants").lean();
  if (!conv) throw notFound("Conversation not found");
  const parts = (conv.participants as unknown[]).map(toId);
  if (!parts.includes(userId)) throw notFound("Conversation not found");
  await Message.updateMany(
    { conversationId, senderId: { $ne: new Types.ObjectId(userId) }, read: false },
    { $set: { read: true } },
  );
}
