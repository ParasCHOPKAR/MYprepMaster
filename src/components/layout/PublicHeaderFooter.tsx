import { PublicHeaderNav } from "@/components/layout/PublicHeaderNav";
import { PublicFooterNav } from "@/components/layout/PublicFooterNav";
import type { ClientUser } from "@/stores/app-store";

export function PublicHeader({
  activeNav = "home",
  initialUser = null,
}: {
  activeNav?: string;
  initialUser?: ClientUser | null;
}) {
  return <PublicHeaderNav activeNav={activeNav} initialUser={initialUser} />;
}

export function PublicFooter({
  initialUser = null,
}: {
  initialUser?: ClientUser | null;
} = {}) {
  return <PublicFooterNav initialUser={initialUser} />;
}
