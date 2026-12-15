import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { isMongoDbConfigured } from "@/lib/db/mongo-sync";
import { connectMongo } from "@/lib/db/mongoose";
import { getEmailProviderSummary } from "@/services/email.service";
import { isAuthSecretConfigured } from "@/lib/auth/crypto";
import { isDummyPaymentAllowed, isRazorpayConfigured } from "@/lib/payments/config";
import { UserModel } from "@/models";

export async function GET() {
  const mongoConfigured = isMongoDbConfigured();
  let mongoConnected = false;
  let storedUsersCount: number | null = null;

  if (mongoConfigured) {
    try {
      const conn = await connectMongo();
      mongoConnected = Boolean(conn);
    } catch {
      mongoConnected = false;
    }
  }

  const db = await readDbAsync();

  if (mongoConnected) {
    try {
      storedUsersCount = await UserModel.countDocuments({ status: { $ne: "deleted" } });
    } catch {
      storedUsersCount = null;
    }
  }

  const emailSummary = getEmailProviderSummary();
  const razorpayConfigured = isRazorpayConfigured();
  const dummyPaymentEnabled = isDummyPaymentAllowed();

  return NextResponse.json({
    status: "ok",
    service: "MyPrepMaster API v1",
    timestamp: new Date().toISOString(),
    database: mongoConfigured ? (mongoConnected ? "mongodb-connected" : "mongodb-error") : "local-file",
    mongoConfigured,
    mongoConnected,
    storedUsersCount,
    emailConfigured: emailSummary.configured,
    emailProvider: emailSummary.activeProvider,
    emailProvidersAvailable: emailSummary.providers,
    authSecretConfigured: isAuthSecretConfigured(),
    razorpayConfigured,
    dummyPaymentEnabled,
    paymentMode: razorpayConfigured
      ? dummyPaymentEnabled
        ? "razorpay+dummy"
        : "razorpay"
      : dummyPaymentEnabled
      ? "dummy-sandbox"
      : "disabled",
    maintenanceMode: db.platformSettings.maintenanceMode,
  });
}
