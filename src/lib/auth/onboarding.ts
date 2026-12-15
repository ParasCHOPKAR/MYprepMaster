import type { DatabaseSchema, User } from "@/types/domain";

export function isUserOnboardingCompleted(db: DatabaseSchema, user: User): boolean {
  if (user.role !== "student") return true;
  if (user.onboardingCompleted === true) return true;
  return db.userGoals.some((g) => g.userId === user.id && g.isActive);
}
