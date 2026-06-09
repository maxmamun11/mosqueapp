import { Router } from 'express'
import { verifyToken, roleCheck } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  createTransaction,
  listTransactions,
  getSummary,
  getTransaction,
} from '../controllers/transactionController'
import {
  createTransactionSchema,
  listTransactionsSchema,
  summarySchema,
} from '../validators/transactionValidator'

const router = Router()

const readers = roleCheck(['admin', 'finance', 'imam'])
const writers = roleCheck(['admin', 'finance'])

// Summary before /:id to prevent shadowing
router.get('/summary', verifyToken, readers, validate(summarySchema), getSummary)

router.get('/', verifyToken, readers, validate(listTransactionsSchema), listTransactions)
router.post('/', verifyToken, writers, validate(createTransactionSchema), createTransaction)
router.get('/:id', verifyToken, readers, getTransaction)

export default router
