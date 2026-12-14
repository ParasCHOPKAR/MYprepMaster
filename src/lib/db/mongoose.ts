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
