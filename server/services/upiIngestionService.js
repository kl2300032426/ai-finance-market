import OpenAI from 'openai'

const hasOpenAIKey = () => {
  const key = process.env.OPENAI_API_KEY
  return Boolean(key && key.trim() && !key.includes('your-api-key'))
}

const createClient = () => new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const CATEGORY_RULES = [
  { category: 'Food', patterns: ['swiggy', 'zomato', 'restaurant', 'cafe', 'food'] },
  { category: 'Shopping', patterns: ['amazon', 'flipkart', 'myntra', 'shopping', 'store'] },
  { category: 'Bills', patterns: ['electricity', 'recharge', 'bill', 'broadband', 'utility', 'postpaid'] },
  { category: 'Transport', patterns: ['uber', 'ola', 'metro', 'fuel', 'petrol', 'diesel', 'transport'] },
  { category: 'Healthcare', patterns: ['pharmacy', 'hospital', 'clinic', 'health', 'medic'] },
  { category: 'Education', patterns: ['course', 'tuition', 'udemy', 'coursera', 'school', 'college'] },
  { category: 'Rent', patterns: ['rent', 'landlord', 'lease'] },
  { category: 'Investments', patterns: ['mutual fund', 'sip', 'nse', 'bse', 'broker', 'investment'] },
  { category: 'Salary', patterns: ['salary', 'payroll', 'credited by employer'] },
  { category: 'Freelance', patterns: ['freelance', 'client payment', 'project payment'] }
]

const safeNumber = (value) => {
  const normalized = String(value || '').replace(/,/g, '').trim()
  const num = Number(normalized)
  return Number.isFinite(num) ? num : 0
}

const detectType = (text) => {
  if (/(credited|received|deposit|refund|cashback|reversal)/i.test(text)) return 'income'
  if (/(debited|sent|paid|purchase|spent|dr\b|withdrawn)/i.test(text)) return 'expense'
  return 'expense'
}

const extractAmount = (text) => {
  const patterns = [
    /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:amount|amt)\s*[:\-]?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:debited|credited|paid|received)\s*([\d,]+(?:\.\d{1,2})?)/i
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const amount = safeNumber(match[1])
      if (amount > 0) return amount
    }
  }

  return 0
}

const extractMerchant = (text, type) => {
  const patterns = [
    /(?:paid\s+to|sent\s+to|to)\s+([a-z0-9 .&_-]{2,60}?)(?=\s+(?:on|via|ref|utr|txn|using|$))/i,
    /(?:received\s+from|from)\s+([a-z0-9 .&_-]{2,60}?)(?=\s+(?:on|via|ref|utr|txn|using|$))/i,
    /(?:merchant|payee)\s*[:\-]\s*([a-z0-9 .&_-]{2,60})/i
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return match[1].trim()
  }

  return type === 'income' ? 'UPI Credit' : 'UPI Payment'
}

const extractUpiId = (text) => {
  const match = text.match(/([a-z0-9._-]{2,})@([a-z]{2,})/i)
  if (!match) return ''
  return `${match[1]}@${match[2]}`
}

const extractTransactionId = (text) => {
  const match = text.match(/(?:utr|ref(?:erence)?|txn(?:\s*id)?)\s*[:\-]?\s*([a-z0-9-]{6,})/i)
  return match?.[1] || ''
}

const parseDate = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const extractDate = (text, receivedAt) => {
  const datePattern = /(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)/
  const match = text.match(datePattern)
  if (match?.[1]) {
    const parsed = parseDate(match[1])
    if (parsed) return parsed
  }
  return parseDate(receivedAt) || new Date()
}

const inferCategory = ({ text, merchant, type }) => {
  if (type === 'income') {
    if (/(salary|payroll)/i.test(text)) return 'Salary'
    if (/(freelance|client)/i.test(text)) return 'Freelance'
    return 'Other'
  }

  const hay = `${text} ${merchant}`.toLowerCase()
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.some((p) => hay.includes(p))) return rule.category
  }
  return 'Other'
}

const buildConfidence = ({ amount, merchant, transactionId, upiId, explicitType, explicitDate }) => {
  let score = 0.45
  if (amount > 0) score += 0.2
  if (merchant && !merchant.startsWith('UPI ')) score += 0.1
  if (explicitType) score += 0.12
  if (explicitDate) score += 0.05
  if (transactionId) score += 0.05
  if (upiId) score += 0.03
  return Math.min(0.98, Number(score.toFixed(2)))
}

const tryOpenAIParse = async ({ message, source }) => {
  if (!hasOpenAIKey()) return null

  try {
    const client = createClient()
    const prompt = [
      'Extract transaction fields from this UPI message.',
      'Return strict JSON only (no markdown).',
      'Schema:',
      '{"type":"income|expense","title":"string","amount":number,"category":"string","transactionDate":"ISO string","upiId":"string","transactionId":"string","merchant":"string","confidence":number}',
      `Source: ${source}`,
      `Message: ${message}`
    ].join('\n')

    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert parser for UPI transaction messages.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.1
    })

    const raw = response.choices?.[0]?.message?.content || '{}'
    const parsed = JSON.parse(raw)

    if (!parsed || typeof parsed !== 'object') return null

    const amount = safeNumber(parsed.amount)
    return {
      type: parsed.type === 'income' ? 'income' : 'expense',
      title: String(parsed.title || parsed.merchant || 'UPI Transaction').trim(),
      amount,
      category: String(parsed.category || 'Other').trim() || 'Other',
      paymentMethod: 'upi',
      transactionDate: parseDate(parsed.transactionDate) || new Date(),
      upiId: String(parsed.upiId || '').trim(),
      transactionId: String(parsed.transactionId || '').trim(),
      merchant: String(parsed.merchant || '').trim(),
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence || 0.75))),
      parser: 'openai'
    }
  } catch (error) {
    return null
  }
}

export const parseUpiMessage = async ({ message, source = 'sms', receivedAt }) => {
  const text = String(message || '').trim()
  if (!text) {
    return {
      type: 'expense',
      title: 'UPI Transaction',
      amount: 0,
      category: 'Other',
      paymentMethod: 'upi',
      transactionDate: parseDate(receivedAt) || new Date(),
      upiId: '',
      transactionId: '',
      merchant: '',
      confidence: 0,
      parser: 'none'
    }
  }

  const aiParsed = await tryOpenAIParse({ message: text, source })
  if (aiParsed && aiParsed.amount > 0) return aiParsed

  const amount = extractAmount(text)
  const type = detectType(text)
  const merchant = extractMerchant(text, type)
  const upiId = extractUpiId(text)
  const transactionId = extractTransactionId(text)
  const transactionDate = extractDate(text, receivedAt)
  const category = inferCategory({ text, merchant, type })
  const explicitType = /(credited|received|debited|paid|sent)/i.test(text)
  const explicitDate = /(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/.test(text)
  const confidence = buildConfidence({ amount, merchant, transactionId, upiId, explicitType, explicitDate })

  return {
    type,
    title: merchant || (type === 'income' ? 'UPI Credit' : 'UPI Payment'),
    amount,
    category,
    paymentMethod: 'upi',
    transactionDate,
    upiId,
    transactionId,
    merchant,
    confidence,
    parser: 'rules'
  }
}
