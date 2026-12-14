import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const companyFollowSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, strict: true },
);

companyFollowSchema.index({ companyId: 1, userId: 1 }, { unique: true });
companyFollowSchema.index({ userId: 1, createdAt: -1 });

export type CompanyFollowDoc = InferSchemaType<typeof companyFollowSchema>;
export const CompanyFollow: Model<CompanyFollowDoc> =
  (models.CompanyFollow as Model<CompanyFollowDoc>) ??
  model<CompanyFollowDoc>("CompanyFollow", companyFollowSchema);
