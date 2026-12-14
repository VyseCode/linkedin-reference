import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const commentSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 1000 },
    parentId: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
    likeCount: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

commentSchema.index({ postId: 1, createdAt: 1, _id: 1 });

export type CommentDoc = InferSchemaType<typeof commentSchema>;
export const Comment: Model<CommentDoc> =
  (models.Comment as Model<CommentDoc>) ?? model<CommentDoc>("Comment", commentSchema);
