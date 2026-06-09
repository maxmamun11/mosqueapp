import { Router } from 'express'
import { verifyToken } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { registerDevice, unregisterDevice } from '../controllers/deviceController'
import { registerDeviceSchema } from '../validators/announcementValidator'

const router = Router()

router.post('/', verifyToken, validate(registerDeviceSchema), registerDevice)
router.delete('/:token', verifyToken, unregisterDevice)

export default router
