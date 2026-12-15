import { redirect } from "next/navigation";
import { buildUnifiedAuthRedirect } from "@/lib/auth/legacy-redirect";

export default async function LegacyForgotPasswordRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  redirect(buildUnifiedAuthRedirect(await searchParams, "forgot", ["email"]));
}
