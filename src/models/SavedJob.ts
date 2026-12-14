import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const savedJobSchema = new Schema(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, strict: true },
);

savedJobSchema.index({ jobId: 1, userId: 1 }, { unique: true });
savedJobSchema.index({ userId: 1, createdAt: -1 });

export type SavedJobDoc = InferSchemaType<typeof savedJobSchema>;
export const SavedJob: Model<SavedJobDoc> =
  (models.SavedJob as Model<SavedJobDoc>) ?? model<SavedJobDoc>("SavedJob", savedJobSchema);
