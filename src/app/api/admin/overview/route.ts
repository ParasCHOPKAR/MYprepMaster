import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { isMongoDbConfigured } from "@/lib/db/mongo-sync";
import { connectMongo } from "@/lib/db/mongoose";
import { requireRole } from "@/lib/auth/session";
import { getEmailProviderSummary } from "@/services/email.service";
import {
  getRazorpayMode,
  getRazorpayWebhookSecret,
  isDummyPaymentAllowed,
  isRazorpayConfigured,
} from "@/lib/payments/config";
import { buildAdminOverviewData } from "@/lib/admin/service";

export async function GET() {
  const auth = await requireRole(["super_admin", "content_editor", "ai_reviewer"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  const overview = buildAdminOverviewData(db);

  const mongoConfigured = isMongoDbConfigured();
  let mongoConnected = false;
  if (mongoConfigured) {
    try {
      mongoConnected = Boolean(await connectMongo());
    } catch {
      mongoConnected = false;
    }
  }

  const emailSummary = getEmailProviderSummary();
  const razorpayConfigured = isRazorpayConfigured();
  const razorpayMode = getRazorpayMode();

  return NextResponse.json({
    ...overview,
    systemHealth: {
      mongoConfigured,
      mongoConnected,
      emailConfigured: emailSummary.configured,
      emailProvider: emailSummary.activeProvider,
      razorpayConfigured,
      razorpayMode,
      razorpayWebhookConfigured: Boolean(getRazorpayWebhookSecret()),
      dummyPaymentEnabled: isDummyPaymentAllowed(),
      maintenanceMode: db.platformSettings.maintenanceMode,
    },
  });
}
