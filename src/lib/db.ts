import mongoose from "mongoose";
import { getEnv } from "./env";

declare global {
  var __profbridgeMongoose: Promise<typeof mongoose> | undefined;
}

export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!globalThis.__profbridgeMongoose) {
    const uri = getEnv().MONGODB_URI;
    globalThis.__profbridgeMongoose = mongoose.connect(uri, {
      maxPoolSize: 20,
      bufferCommands: false,
    });
  }
  try {
    return await globalThis.__profbridgeMongoose;
  } catch (err) {
    globalThis.__profbridgeMongoose = undefined;
    throw err;
  }
}

export function dbName(): string {
  return mongoose.connection.name;
}
