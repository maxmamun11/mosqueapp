import { Router } from 'express'
import { roleCheck, verifyToken } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  listDonations,
  createDonation,
  getMyDonations,
} from '../controllers/donationController'
import { createDonationSchema } from '../validators/donationValidator'
import { recordCashDonation } from '../controllers/donationController'
const router = Router()

// Public
router.get('/', listDonations)

// Protected — must be defined before any /:id wildcard added later
router.get('/my', verifyToken, getMyDonations)
router.post('/', verifyToken, validate(createDonationSchema), createDonation)
router.post('/cash', verifyToken, roleCheck(['admin', 'finance']), recordCashDonation)

export default router
