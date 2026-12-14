import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: {
      type: String,
      enum: [
        "connection_request",
        "connection_accepted",
        "post_reaction",
        "post_comment",
        "post_repost",
        "endorsement",
        "job_match",
        "message",
        "company_follow",
      ],
      required: true,
    },
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    title: { type: String, trim: true, maxlength: 300, default: "" },
    body: { type: String, trim: true, maxlength: 500, default: "" },
    link: { type: String, trim: true, maxlength: 300, default: "/" },
    read: { type: Boolean, default: false },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

notificationSchema.index({ userId: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ userId: 1, read: 1 });

export type NotificationDoc = InferSchemaType<typeof notificationSchema>;
export const Notification: Model<NotificationDoc> =
  (models.Notification as Model<NotificationDoc>) ??
  model<NotificationDoc>("Notification", notificationSchema);
