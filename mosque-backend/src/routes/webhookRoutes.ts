import { Router } from 'express'
import { handleBkashWebhook, handleNagadWebhook } from '../controllers/webhookController'

const router = Router()

router.post('/bkash', handleBkashWebhook)
router.post('/nagad', handleNagadWebhook)

export default router
