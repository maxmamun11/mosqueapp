import { Router } from 'express'
import Joi from 'joi'
import { verifyToken, roleCheck } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { listAuditLogs } from '../controllers/auditLogController'
import { getDashboard } from '../controllers/dashboardController'

const router = Router()

const adminOnly = roleCheck(['admin'])

const auditLogSchema = {
  query: Joi.object({
    userId: Joi.string().uuid().optional(),
    tableName: Joi.string().optional(),
    action: Joi.string().valid('CREATE', 'UPDATE', 'DELETE').optional(),
    from: Joi.date().iso().optional(),
    to: Joi.date().iso().optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(200).default(50),
  }),
}

router.get('/dashboard', verifyToken, adminOnly, getDashboard)
router.get('/audit-logs', verifyToken, adminOnly, validate(auditLogSchema), listAuditLogs)

export default router
