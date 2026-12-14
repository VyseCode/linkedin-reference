import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const jobApplicationSchema = new Schema(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    coverNote: { type: String, trim: true, maxlength: 2000, default: "" },
    status: {
      type: String,
      enum: ["submitted", "viewed", "interview", "rejected"],
      default: "submitted",
    },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

jobApplicationSchema.index({ jobId: 1, userId: 1 }, { unique: true });
jobApplicationSchema.index({ userId: 1, createdAt: -1, _id: -1 });

export type JobApplicationDoc = InferSchemaType<typeof jobApplicationSchema>;
export const JobApplication: Model<JobApplicationDoc> =
  (models.JobApplication as Model<JobApplicationDoc>) ??
  model<JobApplicationDoc>("JobApplication", jobApplicationSchema);
