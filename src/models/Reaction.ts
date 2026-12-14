import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const reactionSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["like", "celebrate", "support", "love", "insightful"],
      required: true,
    },
  },
  { timestamps: true, strict: true },
);

reactionSchema.index({ postId: 1, userId: 1 }, { unique: true });
reactionSchema.index({ userId: 1, createdAt: -1 });

export type ReactionDoc = InferSchemaType<typeof reactionSchema>;
export const Reaction: Model<ReactionDoc> =
  (models.Reaction as Model<ReactionDoc>) ?? model<ReactionDoc>("Reaction", reactionSchema);
