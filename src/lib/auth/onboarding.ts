import type { DatabaseSchema, User } from "@/types/domain";

export function isUserOnboardingCompleted(db: DatabaseSchema, user: User): boolean {
  if (user.role !== "student") return true;
  if (user.onboardingCompleted === true) return true;
  return db.userGoals.some((g) => g.userId === user.id && g.isActive);
}

export function sanitizeUser(user: User, onboardingCompleted?: boolean) {
  const { passwordHash: _pw, failedLoginAttempts: _fa, lockedUntil: _lu, ...safe } = user;
  void _pw;
  void _fa;
  void _lu;
  if (onboardingCompleted !== undefined) {
    return { ...safe, onboardingCompleted };
  }
  return safe;
}
