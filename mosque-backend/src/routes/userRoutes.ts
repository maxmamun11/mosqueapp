import { Router } from 'express'
import { verifyToken, roleCheck } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { getMe, updateMe, getAllUsers, updateUserRole, deleteUser, updateLanguage } from '../controllers/userController'
import { updateMeSchema, updateRoleSchema } from '../validators/userValidator'

const router = Router()

// Self-service (authenticated)
router.get('/me', verifyToken, getMe)
router.put('/me', verifyToken, validate(updateMeSchema), updateMe)
router.patch('/language', verifyToken, updateLanguage)

// Admin-only
router.get('/', verifyToken, roleCheck(['admin']), getAllUsers)
router.put('/:id/role', verifyToken, roleCheck(['admin']), validate(updateRoleSchema), updateUserRole)
router.delete('/:id', verifyToken, roleCheck(['admin']), deleteUser)

export default router
