import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const conversationSchema = new Schema(
  {
    participants: {
      type: [Schema.Types.ObjectId],
      ref: "User",
      required: true,
      validate: [(v: unknown[]) => Array.isArray(v) && v.length === 2, "exactly two participants"],
    },
    participantKey: { type: String, required: true },
    lastMessage: { type: String, trim: true, maxlength: 1000, default: "" },
    lastMessageAt: { type: Date, default: null },
    lastSenderId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

conversationSchema.index({ participantKey: 1 }, { unique: true });
conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export type ConversationDoc = InferSchemaType<typeof conversationSchema>;
export const Conversation: Model<ConversationDoc> =
  (models.Conversation as Model<ConversationDoc>) ??
  model<ConversationDoc>("Conversation", conversationSchema);

export function participantKey(a: string, b: string): string {
  return [a, b].sort().join(":");
}
