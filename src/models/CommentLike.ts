import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const commentLikeSchema = new Schema(
  {
    commentId: { type: Schema.Types.ObjectId, ref: "Comment", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, strict: true },
);

commentLikeSchema.index({ commentId: 1, userId: 1 }, { unique: true });

export type CommentLikeDoc = InferSchemaType<typeof commentLikeSchema>;
export const CommentLike: Model<CommentLikeDoc> =
  (models.CommentLike as Model<CommentLikeDoc>) ??
  model<CommentLikeDoc>("CommentLike", commentLikeSchema);
