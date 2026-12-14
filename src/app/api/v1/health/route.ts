import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { isMongoDbConfigured } from "@/lib/db/mongo-sync";
import { connectMongo } from "@/lib/db/mongoose";
import { isEmailProviderConfigured } from "@/services/email.service";
import { isAuthSecretConfigured } from "@/lib/auth/crypto";

export async function GET() {
  const mongoConfigured = isMongoDbConfigured();
  let mongoConnected = false;

  if (mongoConfigured) {
    try {
      const conn = await connectMongo();
      mongoConnected = Boolean(conn);
    } catch {
      mongoConnected = false;
    }
  }

  const db = await readDbAsync();

  return NextResponse.json({
    status: "ok",
    service: "MyPrepMaster API v1",
    timestamp: new Date().toISOString(),
    database: mongoConfigured ? (mongoConnected ? "mongodb-connected" : "mongodb-error") : "local-file",
    mongoConfigured,
    mongoConnected,
    emailConfigured: isEmailProviderConfigured(),
    authSecretConfigured: isAuthSecretConfigured(),
    maintenanceMode: db.platformSettings.maintenanceMode,
  });
}
