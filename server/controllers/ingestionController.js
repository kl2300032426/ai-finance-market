import Transaction from '../models/Transaction.js'
import { parseUpiMessage } from '../services/upiIngestionService.js'

const DEFAULT_MIN_CONFIDENCE = 0.65

const normalizeMinConfidence = (value) => {
  const num = Number(value)
  if (!Number.isFinite(num)) return DEFAULT_MIN_CONFIDENCE
  return Math.max(0, Math.min(1, num))
}

const buildDescription = ({ source, parser, transactionId, upiId, originalMessage }) => {
  const summary = [
    `source:${source}`,
    `parser:${parser}`,
    transactionId ? `txn:${transactionId}` : '',
    upiId ? `upi:${upiId}` : ''
  ]
    .filter(Boolean)
    .join(' | ')

  const snippet = String(originalMessage || '').slice(0, 200)
  return `${summary}${snippet ? `\n${snippet}` : ''}`.trim()
}

const ingestFromSource = async (req, res, source) => {
  try {
    const { message, receivedAt, autoCreate = true, minConfidence = DEFAULT_MIN_CONFIDENCE } = req.body || {}
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'message is required' })
    }

    const parsed = await parseUpiMessage({ message, source, receivedAt })
    const threshold = normalizeMinConfidence(minConfidence)
    const shouldCreate = Boolean(autoCreate) && parsed.amount > 0 && parsed.confidence >= threshold

    let transaction = null
    if (shouldCreate) {
      transaction = await Transaction.create({
        userId: req.userId,
        type: parsed.type,
        title: parsed.title,
        amount: parsed.amount,
        category: parsed.category,
        paymentMethod: 'upi',
        description: buildDescription({
          source,
          parser: parsed.parser,
          transactionId: parsed.transactionId,
          upiId: parsed.upiId,
          originalMessage: message
        }),
        transactionDate: parsed.transactionDate || new Date()
      })
    }

    return res.status(201).json({
      success: true,
      message: transaction ? 'Transaction ingested successfully' : 'Message parsed, review suggested',
      data: {
        source,
        parsed,
        created: Boolean(transaction),
        requiresReview: !transaction,
        threshold,
        transaction
      }
    })
  } catch (err) {
    console.error(`ingest ${source} error`, err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}

export const ingestSmsTransaction = async (req, res) => ingestFromSource(req, res, 'sms')

export const ingestEmailTransaction = async (req, res) => ingestFromSource(req, res, 'email')
