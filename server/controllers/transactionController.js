import Transaction from '../models/Transaction.js';

export const createTransaction = async (req, res) => {
  try {
    const { type, title, amount, category, paymentMethod, description, transactionDate } = req.body
    if (!type || !title || !category) return res.status(400).json({ success: false, message: 'Type, title, and category are required' })
    if (!amount || Number(amount) <= 0) return res.status(400).json({ success: false, message: 'Amount must be greater than 0' })

    const transaction = await Transaction.create({
      userId: req.userId,
      type,
      title: title.trim(),
      amount: Number(amount),
      category,
      paymentMethod: paymentMethod || 'card',
      description: description ? description.trim() : '',
      transactionDate: transactionDate ? new Date(transactionDate) : new Date()
    })
    return res.status(201).json({ success: true, message: 'Transaction created', data: transaction })
  } catch (err) {
    console.error('createTransaction error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
};

export const getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, type, search, sort = 'latest' } = req.query
    const pageNum = Math.max(1, Number(page) || 1)
    const limitNum = Math.max(1, Number(limit) || 10)

    const query = { userId: req.userId }
    if (category && category !== 'all') query.category = category
    if (type && type !== 'all') query.type = type
    if (search) query.$or = [{ title: { $regex: search, $options: 'i' } }, { category: { $regex: search, $options: 'i' } }, { description: { $regex: search, $options: 'i' } }]

    const sortMap = {
      latest: { transactionDate: -1 },
      oldest: { transactionDate: 1 },
      amount_desc: { amount: -1 },
      amount_asc: { amount: 1 }
    }
    const sortBy = sortMap[sort] || sortMap.latest

    const transactions = await Transaction.find(query).sort(sortBy).skip((pageNum - 1) * limitNum).limit(limitNum)
    const total = await Transaction.countDocuments(query)
    const pages = Math.ceil(total / limitNum)

    return res.json({ success: true, data: transactions, pagination: { page: pageNum, limit: limitNum, total, pages } })
  } catch (err) {
    console.error('getTransactions error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
};

export const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params
    const { type, title, amount, category, paymentMethod, description, transactionDate } = req.body

    if (type && !['income', 'expense'].includes(type)) return res.status(400).json({ success: false, message: 'Type must be income or expense' })

    const update = {}
    if (type) update.type = type
    if (title) update.title = title.trim()
    if (amount) {
      const num = Number(amount)
      if (num <= 0) return res.status(400).json({ success: false, message: 'Amount must be greater than 0' })
      update.amount = num
    }
    if (category) update.category = category
    if (paymentMethod) update.paymentMethod = paymentMethod
    if (description !== undefined) update.description = description.trim()
    if (transactionDate) update.transactionDate = new Date(transactionDate)

    const transaction = await Transaction.findOneAndUpdate({ _id: id, userId: req.userId }, update, { new: true })
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaction not found' })

    return res.json({ success: true, message: 'Transaction updated', data: transaction })
  } catch (err) {
    console.error('updateTransaction error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
};

export const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params
    const transaction = await Transaction.findOneAndDelete({ _id: id, userId: req.userId })
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaction not found' })
    return res.json({ success: true, message: 'Transaction deleted' })
  } catch (err) {
    console.error('deleteTransaction error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
};