import { generateId } from "@/lib/auth/crypto";
import type { DatabaseSchema, User } from "@/types/domain";

export function recordAuditLog(
  db: DatabaseSchema,
  actor: User,
  action: string,
  entityType: string,
  entityId: string,
  details: string
) {
  db.auditLogs.unshift({
    id: generateId("aud"),
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
}
