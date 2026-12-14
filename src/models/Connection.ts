import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const connectionSchema = new Schema(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    addresseeId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted"], default: "pending" },
    seedKey: { type: String, default: null, index: true, sparse: true },
  },
  { timestamps: true, strict: true },
);

connectionSchema.index({ requesterId: 1, addresseeId: 1 }, { unique: true });
connectionSchema.index({ addresseeId: 1, status: 1, createdAt: -1 });
connectionSchema.index({ requesterId: 1, status: 1, createdAt: -1 });

export type ConnectionDoc = InferSchemaType<typeof connectionSchema>;
export const Connection: Model<ConnectionDoc> =
  (models.Connection as Model<ConnectionDoc>) ??
  model<ConnectionDoc>("Connection", connectionSchema);
