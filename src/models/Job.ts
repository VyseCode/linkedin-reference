import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const jobSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    location: { type: String, trim: true, maxlength: 160, default: "" },
    workplace: { type: String, enum: ["Remote", "Hybrid", "On-site"], default: "Remote" },
    type: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Internship"],
      default: "Full-time",
    },
    level: { type: String, trim: true, maxlength: 80, default: "Mid-Senior level" },
    salaryMin: { type: Number, default: null, min: 0 },
    salaryMax: { type: Number, default: null, min: 0 },
    description: { type: String, trim: true, maxlength: 6000, default: "" },
    skills: { type: [String], default: [] },
    applicants: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

jobSchema.index({ companyId: 1, createdAt: -1, _id: -1 });
jobSchema.index({ createdAt: -1, _id: -1 });
jobSchema.index({ title: "text", description: "text" });

export type JobDoc = InferSchemaType<typeof jobSchema>;
export const Job: Model<JobDoc> =
  (models.Job as Model<JobDoc>) ?? model<JobDoc>("Job", jobSchema);
