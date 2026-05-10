import express from 'express'
import { protect } from '../middleware/authMiddleware.js'
import { ingestEmailTransaction, ingestSmsTransaction } from '../controllers/ingestionController.js'

const router = express.Router()

router.use(protect)

router.post('/sms', ingestSmsTransaction)
router.post('/email', ingestEmailTransaction)

export default router
