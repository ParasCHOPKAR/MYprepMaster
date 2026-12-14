import { NextResponse } from "next/server";
import { readDb } from "@/lib/db/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    status: "ok",
    service: "MPSC MASTER API v1",
    timestamp: new Date().toISOString(),
    maintenanceMode: db.platformSettings.maintenanceMode,
  });
}
