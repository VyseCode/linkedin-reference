import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const companySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
    tagline: { type: String, trim: true, maxlength: 220, default: "" },
    industry: { type: String, trim: true, maxlength: 120, default: "" },
    size: { type: String, trim: true, maxlength: 60, default: "51-200 employees" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    website: { type: String, trim: true, maxlength: 200, default: "" },
    description: { type: String, trim: true, maxlength: 3000, default: "" },
    hue: { type: Number, default: 210, min: 0, max: 360 },
    followerCount: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

companySchema.index({ slug: 1 }, { unique: true });
companySchema.index({ name: 1 });

export type CompanyDoc = InferSchemaType<typeof companySchema>;
export const Company: Model<CompanyDoc> =
  (models.Company as Model<CompanyDoc>) ?? model<CompanyDoc>("Company", companySchema);
