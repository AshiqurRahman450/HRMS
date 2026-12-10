import AuditLog from '../models/AuditLog.js';
import { getClientIp } from '../utils/helpers.js';

export async function logAudit({
  req = null,
  user = null,
  action,
  resourceType,
  resourceId = '',
  details = {},
  statusCode = 200,
}) {
  try {
    const actor = user || req?.user || null;
    await AuditLog.create({
      userRef: actor?._id || null,
      userName: actor?.name || 'System',
      userRole: actor?.role || 'system',
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      method: req?.method || '',
      path: req?.originalUrl || '',
      ipAddress: req ? getClientIp(req) : 'internal',
      userAgent: req?.headers?.['user-agent'] || '',
      details,
      statusCode,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
}
