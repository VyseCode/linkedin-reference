import { Schema, model, models, type Model, type InferSchemaType, Types } from "mongoose";

const postSchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    mediaKind: {
      type: String,
      enum: ["none", "gradient", "poll", "article"],
      default: "none",
    },
    mediaHue: { type: Number, default: 210, min: 0, max: 360 },
    mediaTitle: { type: String, trim: true, maxlength: 200, default: "" },
    mediaSubtitle: { type: String, trim: true, maxlength: 300, default: "" },
    visibility: { type: String, enum: ["public", "connections"], default: "public" },
    likeCount: { type: Number, default: 0, min: 0 },
    celebrateCount: { type: Number, default: 0, min: 0 },
    supportCount: { type: Number, default: 0, min: 0 },
    loveCount: { type: Number, default: 0, min: 0 },
    insightfulCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    repostCount: { type: Number, default: 0, min: 0 },
    viewCount: { type: Number, default: 0, min: 0 },
    repostOf: { type: Schema.Types.ObjectId, ref: "Post", default: null, index: true },
    repostById: { type: Schema.Types.ObjectId, ref: "User", default: null },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ authorId: 1, createdAt: -1, _id: -1 });
postSchema.index({ content: "text" });

export type PostDoc = InferSchemaType<typeof postSchema>;
export type PostId = Types.ObjectId;
export const Post: Model<PostDoc> =
  (models.Post as Model<PostDoc>) ?? model<PostDoc>("Post", postSchema);
