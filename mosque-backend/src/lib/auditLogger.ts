import { prisma } from './prisma'

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE'

function safeJson(data: unknown): unknown {
  if (data === undefined || data === null) return null
  try {
    return JSON.parse(
      JSON.stringify(data, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)),
    )
  } catch {
    return { _error: 'could not serialize' }
  }
}

export async function logAudit(params: {
  userId?: string | null
  action: AuditAction
  tableName: string
  recordId?: string | null
  oldData?: unknown
  newData?: unknown
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        tableName: params.tableName,
        recordId: params.recordId ?? null,
        oldData: params.oldData != null ? (safeJson(params.oldData) as never) : undefined,
        newData: params.newData != null ? (safeJson(params.newData) as never) : undefined,
      },
    })
  } catch (err) {
    // Audit failure must never break the main operation
    console.error('[AuditLog] write failed:', err)
  }
}
