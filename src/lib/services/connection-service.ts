import { Types } from "mongoose";
import { Connection } from "@/models/Connection";
import { User } from "@/models/User";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { publish } from "@/lib/events";
import { notify } from "./notifications";
import { hydrateUsers } from "./hydration";
import { toId } from "@/lib/serialize";
import type { PublicUser } from "@/lib/domain/types";

export async function sendInvitation(
  requesterId: string,
  targetUserId: string,
  message?: string,
): Promise<{ status: string }> {
  if (!Types.ObjectId.isValid(targetUserId)) throw notFound("User not found");
  if (requesterId === targetUserId) throw badRequest("You cannot connect with yourself");
  const target = await User.findById(targetUserId).select("name").lean();
  if (!target) throw notFound("User not found");

  const existing = await Connection.findOne({
    $or: [
      { requesterId, addresseeId: targetUserId },
      { requesterId: targetUserId, addresseeId: requesterId },
    ],
  }).lean();
  if (existing) {
    if (existing.status === "accepted") throw conflict("You are already connected");
    if (toId(existing.requesterId) === requesterId) throw conflict("Invitation already sent");
    // They already invited us — accept instead.
    await Connection.updateOne({ _id: existing._id }, { $set: { status: "accepted" } });
    const me = await User.findById(requesterId).select("name").lean();
    await notify(targetUserId, "connection_accepted", {
      actorId: requesterId,
      title: `${me?.name ?? "Someone"} accepted your invitation`,
      body: "You are now connected.",
      link: `/profile/${requesterId}`,
    });
    publish({ type: "connection.accepted", entity: "connection", actorId: requesterId });
    return { status: "accepted" };
  }

  await Connection.create({
    requesterId: new Types.ObjectId(requesterId),
    addresseeId: new Types.ObjectId(targetUserId),
    status: "pending",
  });
  const me = await User.findById(requesterId).select("name").lean();
  await notify(targetUserId, "connection_request", {
    actorId: requesterId,
    title: `${me?.name ?? "Someone"} wants to connect`,
    body: message ?? `${me?.name ?? "A member"} sent you a connection invitation.`,
    link: "/mynetwork",
  });
  publish({ type: "connection.requested", entity: "connection", actorId: requesterId });
  return { status: "pending" };
}

export async function respondInvitation(
  userId: string,
  connectionId: string,
  action: "accept" | "decline",
): Promise<{ status: string }> {
  if (!Types.ObjectId.isValid(connectionId)) throw notFound("Invitation not found");
  const conn = await Connection.findById(connectionId).lean();
  if (!conn) throw notFound("Invitation not found");
  if (toId(conn.addresseeId) !== userId) throw notFound("Invitation not found");
  if (conn.status !== "pending") throw conflict("Invitation already processed");

  if (action === "decline") {
    await Connection.deleteOne({ _id: connectionId });
    publish({ type: "connection.declined", entity: "connection", actorId: userId });
    return { status: "declined" };
  }
  await Connection.updateOne({ _id: connectionId }, { $set: { status: "accepted" } });
  const me = await User.findById(userId).select("name").lean();
  await notify(toId(conn.requesterId), "connection_accepted", {
    actorId: userId,
    title: `${me?.name ?? "Someone"} accepted your invitation`,
    body: "You are now connected.",
    link: `/profile/${userId}`,
  });
  publish({ type: "connection.accepted", entity: "connection", actorId: userId });
  return { status: "accepted" };
}

export async function withdrawInvitation(userId: string, connectionId: string): Promise<void> {
  if (!Types.ObjectId.isValid(connectionId)) throw notFound("Invitation not found");
  const conn = await Connection.findById(connectionId).lean();
  if (!conn) throw notFound("Invitation not found");
  if (toId(conn.requesterId) !== userId) throw notFound("Invitation not found");
  if (conn.status !== "pending") throw conflict("Only pending invitations can be withdrawn");
  await Connection.deleteOne({ _id: connectionId });
  publish({ type: "connection.withdrawn", entity: "connection", actorId: userId });
}

export async function removeConnection(userId: string, targetUserId: string): Promise<void> {
  if (!Types.ObjectId.isValid(targetUserId)) throw notFound("User not found");
  const conn = await Connection.findOne({
    status: "accepted",
    $or: [
      { requesterId: userId, addresseeId: targetUserId },
      { requesterId: targetUserId, addresseeId: userId },
    ],
  }).lean();
  if (!conn) throw notFound("Connection not found");
  await Connection.deleteOne({ _id: conn._id });
  publish({ type: "connection.removed", entity: "connection", actorId: userId });
}

export interface NetworkDTO {
  connections: PublicUser[];
  incoming: { id: string; from: PublicUser }[];
  outgoing: { id: string; to: PublicUser }[];
  suggestions: PublicUser[];
}

export async function getNetwork(userId: string): Promise<NetworkDTO> {
  const [accepted, incoming, outgoing] = await Promise.all([
    Connection.find({
      status: "accepted",
      $or: [{ requesterId: userId }, { addresseeId: userId }],
    })
      .select("requesterId addresseeId")
      .lean(),
    Connection.find({ addresseeId: userId, status: "pending" })
      .sort({ createdAt: -1 })
      .select("requesterId")
      .lean(),
    Connection.find({ requesterId: userId, status: "pending" })
      .sort({ createdAt: -1 })
      .select("addresseeId")
      .lean(),
  ]);

  const connectionIds = accepted.map((c) =>
    toId(c.requesterId) === userId ? toId(c.addresseeId) : toId(c.requesterId),
  );
  const incomingIds = incoming.map((c) => toId(c.requesterId));
  const outgoingIds = outgoing.map((c) => toId(c.addresseeId));
  const known = new Set([userId, ...connectionIds, ...incomingIds, ...outgoingIds]);

  const users = await hydrateUsers([...connectionIds, ...incomingIds, ...outgoingIds]);

  // Suggestions: people connected to my connections, plus recent members.
  let suggestions: PublicUser[] = [];
  if (connectionIds.length > 0) {
    const secondDegree = await Connection.find({
      status: "accepted",
      $or: [{ requesterId: { $in: connectionIds } }, { addresseeId: { $in: connectionIds } }],
    })
      .select("requesterId addresseeId")
      .limit(200)
      .lean();
    const candidateIds = new Set<string>();
    for (const c of secondDegree) {
      for (const id of [toId(c.requesterId), toId(c.addresseeId)]) {
        if (!known.has(id)) candidateIds.add(id);
      }
    }
    const candUsers = await hydrateUsers([...candidateIds].slice(0, 12));
    suggestions = [...candUsers.values()];
  }
  if (suggestions.length < 6) {
    const recent = await User.find({ _id: { $nin: [...known].map((id) => new Types.ObjectId(id)) } })
      .sort({ createdAt: -1 })
      .limit(12)
      .select("name headline location avatarHue bannerHue openToWork createdAt")
      .lean();
    const have = new Set(suggestions.map((s) => s.id));
    for (const u of recent) {
      const id = toId(u._id);
      if (!have.has(id)) suggestions.push({ ...(await hydrateUsers([id])).get(id)!, email: "" });
      if (suggestions.length >= 12) break;
    }
  }

  return {
    connections: connectionIds.map((id) => users.get(id)).filter(Boolean) as PublicUser[],
    incoming: incoming.map((c) => ({ id: toId(c._id), from: users.get(toId(c.requesterId))! })).filter((x) => x.from),
    outgoing: outgoing.map((c) => ({ id: toId(c._id), to: users.get(toId(c.addresseeId))! })).filter((x) => x.to),
    suggestions: suggestions.slice(0, 12),
  };
}
