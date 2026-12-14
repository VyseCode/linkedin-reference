import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const endorsementSchema = new Schema(
  {
    targetUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    endorserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    skillName: { type: String, required: true, trim: true, maxlength: 80 },
  },
  { timestamps: true, strict: true },
);

endorsementSchema.index({ targetUserId: 1, endorserId: 1, skillName: 1 }, { unique: true });
endorsementSchema.index({ targetUserId: 1, createdAt: -1 });

export type EndorsementDoc = InferSchemaType<typeof endorsementSchema>;
export const Endorsement: Model<EndorsementDoc> =
  (models.Endorsement as Model<EndorsementDoc>) ??
  model<EndorsementDoc>("Endorsement", endorsementSchema);
