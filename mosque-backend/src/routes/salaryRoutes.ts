import { Router } from 'express'
import { verifyToken, roleCheck } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  createSalary,
  listSalaries,
  getMySalaries,
  getSalary,
  confirmReceipt,
} from '../controllers/salaryController'
import {
  createSalarySchema,
  listSalariesSchema,
  myHistorySchema,
} from '../validators/salaryValidator'

const router = Router()

const adminFinance = roleCheck(['admin', 'finance'])
const imamOnly = roleCheck(['imam'])
const allStaff = roleCheck(['admin', 'finance', 'imam'])

// /my before /:id to prevent shadowing
router.get('/my', verifyToken, imamOnly, validate(myHistorySchema), getMySalaries)

router.get('/', verifyToken, adminFinance, validate(listSalariesSchema), listSalaries)
router.post('/', verifyToken, adminFinance, validate(createSalarySchema), createSalary)

router.get('/:id', verifyToken, allStaff, getSalary)
router.patch('/:id/confirm', verifyToken, imamOnly, confirmReceipt)

export default router
