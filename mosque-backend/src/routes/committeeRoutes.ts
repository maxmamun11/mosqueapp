import { Router } from 'express'
import { verifyToken, roleCheck } from '../middleware/auth'
import { listCommittee, createMember, updateMember, deleteMember } from '../controllers/committeeController'

const router = Router()

router.get('/', listCommittee)  // public
router.post('/', verifyToken, roleCheck(['admin']), createMember)
router.patch('/:id', verifyToken, roleCheck(['admin']), updateMember)
router.delete('/:id', verifyToken, roleCheck(['admin']), deleteMember)

export default router
