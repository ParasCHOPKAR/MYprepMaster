import { NextResponse } from "next/server";
import { isProductionRealDbMode, mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireRole } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { recordAuditLog } from "@/services/audit.service";

export async function GET() {
  const auth = await requireRole(["super_admin", "content_editor", "ai_reviewer"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  const realDbOnly = isProductionRealDbMode();
  return NextResponse.json({
    aiReviews: realDbOnly
      ? db.aiContentReviews.filter((r) => r.id !== "airev_1" && r.id !== "airev_2")
      : db.aiContentReviews,
    currentAffairs: db.currentAffairs,
    subscriptionPlans: db.subscriptionPlans,
    payments: realDbOnly
      ? db.payments.filter((p) => !p.id.startsWith("pay_demo_"))
      : db.payments,
    auditLogs: realDbOnly
      ? db.auditLogs.filter(
          (a) =>
            a.id !== "aud_1" &&
            a.id !== "aud_2" &&
            !String(a.actorEmail || "").toLowerCase().endsWith("@mpscmaster.in")
        )
      : db.auditLogs,
    platformSettings: db.platformSettings,
    featureFlags: db.featureFlags,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["super_admin", "ai_reviewer", "content_editor"]);
  if (auth.error) return auth.error;

  const body = await req.json();

  if (body.entity === "AI_REVIEW") {
    if (!["super_admin", "ai_reviewer"].includes(auth.user.role)) {
      return NextResponse.json({ error: "AI Reviewer or Super Admin required" }, { status: 403 });
    }
    const { id, status, reviewNotes } = body;
    const updated = await mutateDbAsync((db) => {
      const item = db.aiContentReviews.find((r) => r.id === id);
      if (!item) return null;
      item.status = status;
      item.reviewedByUserId = auth.user.id;
      if (reviewNotes !== undefined) item.reviewNotes = String(reviewNotes);
      item.updatedAt = new Date().toISOString();
      recordAuditLog(db, auth.user, `AI_REVIEW_${status}`, "AiContentReview", id, item.title);
      return item;
    });
    if (!updated) return NextResponse.json({ error: "Review item not found" }, { status: 404 });
    return NextResponse.json({ updated });
  }

  if (body.entity === "CURRENT_AFFAIRS") {
    const d = body.data;
    const created = await mutateDbAsync((db) => {
      const ca = {
        id: generateId("ca"),
        titleEn: d.titleEn,
        titleMr: d.titleMr || d.titleEn,
        summaryEn: d.summaryEn,
        summaryMr: d.summaryMr || d.summaryEn,
        bodyEn: d.bodyEn || d.summaryEn,
        bodyMr: d.bodyMr || d.summaryMr || d.summaryEn,
        category: d.category || "MAHARASHTRA",
        digestType: d.digestType || "DAILY",
        sourceName: d.sourceName || "Official PIB / MahaDGIPR",
        sourceUrl: d.sourceUrl || "https://pib.gov.in",
        publishedDate: d.publishedDate || new Date().toISOString().slice(0, 10),
        linkedQuestionIds: d.linkedQuestionIds || [],
        publicationStatus: auth.user.role === "super_admin" ? ("PUBLISHED" as const) : ("UNDER_REVIEW" as const),
      };
      db.currentAffairs.unshift(ca);
      recordAuditLog(db, auth.user, "CREATE_CURRENT_AFFAIRS", "CurrentAffair", ca.id, ca.titleEn);
      return ca;
    });
    return NextResponse.json({ created }, { status: 201 });
  }

  if (body.entity === "SUBSCRIPTION_PLAN") {
    if (auth.user.role !== "super_admin") {
      return NextResponse.json({ error: "Super Admin required" }, { status: 403 });
    }
    const { id, monthlyPriceInr, annualPriceInr, dailyQuestionLimit, aiMonthlyQuota, isActive } = body;
    const plan = await mutateDbAsync((db) => {
      const p = db.subscriptionPlans.find((x) => x.id === id);
      if (!p) return null;
      if (typeof monthlyPriceInr === "number") p.monthlyPriceInr = monthlyPriceInr;
      if (typeof annualPriceInr === "number") p.annualPriceInr = annualPriceInr;
      if (typeof dailyQuestionLimit === "number") p.dailyQuestionLimit = dailyQuestionLimit;
      if (typeof aiMonthlyQuota === "number") p.aiMonthlyQuota = aiMonthlyQuota;
      if (typeof isActive === "boolean") p.isActive = isActive;
      recordAuditLog(db, auth.user, "UPDATE_SUBSCRIPTION_PLAN", "SubscriptionPlan", p.id, `${p.code} updated`);
      return p;
    });
    return NextResponse.json({ plan });
  }

  if (body.entity === "PLATFORM_SETTINGS") {
    if (auth.user.role !== "super_admin") {
      return NextResponse.json({ error: "Super Admin required" }, { status: 403 });
    }
    const settings = await mutateDbAsync((db) => {
      Object.assign(db.platformSettings, body.data);
      recordAuditLog(db, auth.user, "UPDATE_PLATFORM_SETTINGS", "PlatformSettings", "global", "Updated platform settings");
      return db.platformSettings;
    });
    return NextResponse.json({ platformSettings: settings });
  }

  if (body.entity === "FEATURE_FLAG") {
    if (auth.user.role !== "super_admin") {
      return NextResponse.json({ error: "Super Admin required" }, { status: 403 });
    }
    const { key, enabled } = body;
    const flag = await mutateDbAsync((db) => {
      const f = db.featureFlags.find((x) => x.key === key);
      if (!f) return null;
      f.enabled = Boolean(enabled);
      f.updatedAt = new Date().toISOString();
      recordAuditLog(db, auth.user, "TOGGLE_FEATURE_FLAG", "FeatureFlag", key, `${key} -> ${f.enabled}`);
      return f;
    });
    if (!flag) return NextResponse.json({ error: "Feature flag not found" }, { status: 404 });
    return NextResponse.json({ featureFlag: flag });
  }

  return NextResponse.json({ error: "Unsupported admin entity" }, { status: 400 });
}
