import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const experienceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
  },
  { _id: true },
);

const educationSchema = new Schema(
  {
    school: { type: String, required: true, trim: true, maxlength: 160 },
    degree: { type: String, trim: true, maxlength: 120, default: "" },
    field: { type: String, trim: true, maxlength: 120, default: "" },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
  },
  { _id: true },
);

const skillSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    endorsements: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    headline: { type: String, trim: true, maxlength: 220, default: "" },
    about: { type: String, trim: true, maxlength: 2600, default: "" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    avatarHue: { type: Number, default: 210, min: 0, max: 360 },
    bannerHue: { type: Number, default: 210, min: 0, max: 360 },
    openToWork: { type: Boolean, default: false },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    skills: { type: [skillSchema], default: [] },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ name: 1, headline: 1 });

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User: Model<UserDoc> =
  (models.User as Model<UserDoc>) ?? model<UserDoc>("User", userSchema);
