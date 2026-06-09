import { Router } from 'express'
import { validate } from '../middleware/validate'
import { register, login } from '../controllers/authController'
import { registerSchema, loginSchema } from '../validators/authValidator'

const router = Router()

router.post('/register', validate(registerSchema), register)
router.post('/login', validate(loginSchema), login)

export default router
