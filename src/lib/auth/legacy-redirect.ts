export function buildUnifiedAuthRedirect(
  sp: Record<string, string | string[] | undefined>,
  fixedMode?: "verify" | "forgot",
  keys: readonly string[] = ["plan", "next", "email", "mode"]
): string {
  const qs = new URLSearchParams();
  if (fixedMode) qs.set("mode", fixedMode);
  for (const key of keys) {
    const val = sp[key];
    if (typeof val === "string" && val) qs.set(key, val);
  }
  const suffix = qs.toString();
  return `/auth${suffix ? `?${suffix}` : ""}`;
}
