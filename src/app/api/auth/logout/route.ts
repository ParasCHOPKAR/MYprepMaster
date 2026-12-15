import { NextResponse } from "next/server";
import { clearSessionCookie, revokeCurrentSession } from "@/lib/auth/session";

export async function POST(req: Request) {
  await revokeCurrentSession();
  const res = NextResponse.json({ message: "Logged out" });
  clearSessionCookie(res, req);
  return res;
}
