import { NextResponse } from "next/server";
import { revokeCurrentSession, SESSION_COOKIE_NAME } from "@/lib/auth/session";

export async function POST() {
  await revokeCurrentSession();
  const res = NextResponse.json({ message: "Logged out" });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
