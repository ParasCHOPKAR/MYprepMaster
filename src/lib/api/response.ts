import crypto from "crypto";
import { NextResponse } from "next/server";
export { parseJsonBody } from "./request";

export interface ApiErrorPayload {
  code: string;
  message: string;
  error: string; // backwards-compatible alias used by client UI
  requestId: string;
  fieldErrors?: Record<string, string[]>;
}

export function generateRequestId(): string {
  return `req_${crypto.randomBytes(6).toString("hex")}`;
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  fieldErrors?: Record<string, string[]>
) {
  const payload: ApiErrorPayload = {
    code,
    message,
    error: message,
    requestId: generateRequestId(),
    ...(fieldErrors ? { fieldErrors } : {}),
  };
  return NextResponse.json(payload, { status });
}
