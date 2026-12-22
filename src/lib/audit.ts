import { db, type Tx } from "@/db";
import { auditLogs } from "@/db/schema";

export type AuditAction =
  | "USER_REGISTERED"
  | "USER_LOGIN"
  | "USER_LOGIN_FAILED"
  | "USER_UPDATED"
  | "USER_PASSWORD_CHANGED"
  | "USER_ROLE_CHANGED"
  | "USER_BLOCKED"
  | "USER_UNBLOCKED"
  | "USER_DELETED"
  | "POLL_CREATED"
  | "POLL_UPDATED"
  | "POLL_PUBLISHED"
  | "POLL_CLOSED"
  | "POLL_AUTO_OPENED"
  | "POLL_AUTO_CLOSED"
  | "POLL_DUPLICATED"
  | "POLL_DELETED"
  | "POLL_ARCHIVED"
  | "INVITE_ADDED"
  | "INVITE_REMOVED"
  | "VOTE_CAST"
  | "GROUP_CREATED"
  | "GROUP_UPDATED"
  | "GROUP_DELETED"
  | "GROUP_MEMBER_ADDED"
  | "GROUP_MEMBER_REMOVED";

export async function audit(
  entry: {
    actorId?: string | null;
    action: AuditAction;
    entityType?: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
  },
  tx?: Tx,
) {
  const runner = tx ?? db;
  await runner.insert(auditLogs).values({
    actorId: entry.actorId ?? null,
    action: entry.action,
    entityType: entry.entityType ?? null,
    entityId: entry.entityId ?? null,
    metadata: entry.metadata ?? null,
  });
}
