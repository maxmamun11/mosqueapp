import { Router } from 'express'
import multer from 'multer'
import { verifyToken, roleCheck } from '../middleware/auth'
import { bulkUploadMembers } from '../controllers/bulkUploadController'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true)
    } else {
      cb(new Error('Only .csv files are allowed'))
    }
  },
})

const router = Router()

router.post(
  '/bulk-upload',
  verifyToken,
  roleCheck(['admin']),
  upload.single('file'),
  bulkUploadMembers,
)

export default router
