import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const postViewSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    viewerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true, maxlength: 10 },
  },
  { timestamps: true, strict: true },
);

postViewSchema.index({ postId: 1, viewerId: 1, day: 1 }, { unique: true });
postViewSchema.index({ day: 1 });

export type PostViewDoc = InferSchemaType<typeof postViewSchema>;
export const PostView: Model<PostViewDoc> =
  (models.PostView as Model<PostViewDoc>) ?? model<PostViewDoc>("PostView", postViewSchema);
