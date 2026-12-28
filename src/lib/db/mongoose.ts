import mongoose from "mongoose";

declare global {
  var _mongooseConn:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

export async function connectMongo(): Promise<typeof mongoose | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return null;
  }

  if (!global._mongooseConn) {
    global._mongooseConn = { conn: null, promise: null };
  }

  if (global._mongooseConn.conn) {
    return global._mongooseConn.conn;
  }

  if (!global._mongooseConn.promise) {
    global._mongooseConn.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 15000,
      maxIdleTimeMS: 30000,
    });
  }

  try {
    global._mongooseConn.conn = await global._mongooseConn.promise;
    return global._mongooseConn.conn;
  } catch (err) {
    global._mongooseConn.promise = null;
    throw err;
  }
}
