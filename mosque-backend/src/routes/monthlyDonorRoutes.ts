import { Router } from 'express'
import { verifyToken } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { getMyYearStatus, payMonth } from '../controllers/monthlyDonorController'
import { payMonthSchema } from '../validators/monthlyDonorValidator'

const router = Router()

// All monthly-donor routes require authentication
router.get('/', verifyToken, getMyYearStatus)
router.post('/pay', verifyToken, validate(payMonthSchema), payMonth)

export default router
