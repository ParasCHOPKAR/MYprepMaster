import { generateId } from "@/lib/auth/crypto";
import type { DatabaseSchema, UserRole } from "@/types/domain";

const MAX_IN_MEMORY_AUDIT_LOGS = 500;

export function appendAuditLog(
  db: DatabaseSchema,
  params: {
    actorId: string;
    actorEmail: string;
    actorRole: UserRole;
    action: string;
    entityType: string;
    entityId: string;
    details: string;
  }
): void {
  if (!Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
  }
  db.auditLogs.unshift({
    id: generateId("aud"),
    actorId: params.actorId,
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    details: params.details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > MAX_IN_MEMORY_AUDIT_LOGS) {
    db.auditLogs.length = MAX_IN_MEMORY_AUDIT_LOGS;
  }
}
