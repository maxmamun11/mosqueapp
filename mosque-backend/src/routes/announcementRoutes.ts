import { Router } from 'express'
import { verifyToken, roleCheck } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  createAnnouncement,
  listAnnouncements,
  getAnnouncement,
  markAsRead,
} from '../controllers/announcementController'
import {
  createAnnouncementSchema,
  listAnnouncementsSchema,
} from '../validators/announcementValidator'

const router = Router()

const writers = roleCheck(['admin', 'finance'])

router.post('/', verifyToken, writers, validate(createAnnouncementSchema), createAnnouncement)
router.get('/', verifyToken, validate(listAnnouncementsSchema), listAnnouncements)
router.get('/:id', verifyToken, getAnnouncement)
router.patch('/:id/read', verifyToken, markAsRead)

export default router
