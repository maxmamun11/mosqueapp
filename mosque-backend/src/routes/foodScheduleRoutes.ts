import { Router } from 'express'
import { verifyToken, roleCheck } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  createSchedule,
  getSlots,
  bookMeal,
} from '../controllers/foodScheduleController'
import {
  createScheduleSchema,
  bookMealSchema,
} from '../validators/foodScheduleValidator'

const router = Router()

// Public-ish: any authenticated user can view available slots
router.get('/', verifyToken, getSlots)

// Finance or Admin can create schedule entries
router.post(
  '/',
  verifyToken,
  roleCheck(['admin', 'finance']),
  validate(createScheduleSchema),
  createSchedule,
)

// Any authenticated user can book/sponsor a meal
router.post('/:id/book', verifyToken, validate(bookMealSchema), bookMeal)

export default router
