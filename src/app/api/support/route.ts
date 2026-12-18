import { NextResponse } from "next/server";
import { isProductionRealDbMode, mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { supportTicketSchema } from "@/validators/schemas";
import { recordAuditLog } from "@/services/audit.service";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  const isStaff = auth.user.role !== "student";
  const realDbOnly = isProductionRealDbMode();
  const tickets = db.supportTickets
    .filter(
      (t) =>
        (isStaff || t.userId === auth.user.id) &&
        (!realDbOnly || !t.id.includes("_demo"))
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = supportTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid support ticket" },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const ticket = await mutateDbAsync((db) => {
    const rec = {
      id: generateId("tkt"),
      userId: auth.user.id,
      userEmail: auth.user.email,
      ...parsed.data,
      status: "OPEN" as const,
      responses: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.supportTickets.unshift(rec);
    return rec;
  });

  return NextResponse.json({ ticket }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { ticketId, message, status, priority } = await req.json();
  if (!ticketId) {
    return NextResponse.json({ error: "ticketId is required" }, { status: 400 });
  }

  const isStaff = auth.user.role !== "student";
  const nowIso = new Date().toISOString();

  const updated = await mutateDbAsync((db) => {
    const t = db.supportTickets.find((x) => x.id === ticketId);
    if (!t) return null;
    if (!isStaff && t.userId !== auth.user.id) {
      return { forbidden: true as const };
    }

    if (message && String(message).trim()) {
      t.responses.push({
        id: generateId("tktrep"),
        authorEmail: auth.user.email,
        authorRole: auth.user.role,
        message: String(message).trim(),
        createdAt: nowIso,
      });
    }

    if (status) {
      if (isStaff && ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status)) {
        t.status = status;
      } else if (!isStaff && status === "CLOSED") {
        t.status = "CLOSED";
      }
    }

    if (isStaff && priority && ["LOW", "MEDIUM", "HIGH"].includes(priority)) {
      t.priority = priority;
    }

    t.updatedAt = nowIso;

    if (isStaff && t.userId !== auth.user.id) {
      db.notifications.unshift({
        id: generateId("notif"),
        userId: t.userId,
        type: "SUPPORT_UPDATE",
        title: `Ticket Updated: ${t.subject.slice(0, 45)}`,
        message: `Status: ${t.status}${message ? ` — ${String(message).slice(0, 70)}` : ""}`,
        href: "/support",
        read: false,
        createdAt: nowIso,
      });
      recordAuditLog(
        db,
        auth.user,
        "UPDATE_SUPPORT_TICKET",
        "SupportTicket",
        t.id,
        `Status -> ${t.status}`
      );
    }

    return { ticket: t };
  });

  if (!updated) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  if ("forbidden" in updated) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }
  return NextResponse.json(updated);
}
