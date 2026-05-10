import Budget from '../models/Budget.js'

export const createBudget = async (req, res) => {
  try {
    const { category, limit, month, notes } = req.body
    const userId = req.userId

    // Validation
    if (!category || limit === undefined || limit === null) {
      return res.status(400).json({ success: false, message: 'Category and limit required' })
    }

    if (limit < 0) {
      return res.status(400).json({ success: false, message: 'Budget limit cannot be negative' })
    }

    // Use current month if not provided (YYYY-MM)
    const budgetMonth = month || new Date().toISOString().slice(0, 7)

    // Check if budget already exists for this category and month
    const existing = await Budget.findOne({ userId, category, month: budgetMonth })
    if (existing) {
      return res.status(400).json({ success: false, message: 'Budget already exists for this category in this month' })
    }

    const budget = await Budget.create({
      userId,
      category,
      limit,
      month: budgetMonth,
      notes,
      spent: 0
    })

    res.status(201).json({ success: true, message: 'Budget created', data: budget })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const getBudgets = async (req, res) => {
  try {
    const userId = req.userId
    const { month, category, page = 1, limit = 10 } = req.query

    // Build filter
    const filter = { userId }
    if (month) filter.month = month
    if (category && category !== 'All Categories') filter.category = category

    const skip = (page - 1) * limit

    const budgets = await Budget.find(filter)
      .sort({ month: -1, category: 1 })
      .skip(skip)
      .limit(parseInt(limit))

    const total = await Budget.countDocuments(filter)

    res.status(200).json({
      success: true,
      data: budgets,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const updateBudget = async (req, res) => {
  try {
    const { id } = req.params
    const { limit, notes, isActive, spent } = req.body
    const userId = req.userId

    // Validation
    if (limit !== undefined && limit < 0) {
      return res.status(400).json({ success: false, message: 'Budget limit cannot be negative' })
    }

    const budget = await Budget.findOne({ _id: id, userId })
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' })
    }

    // Update fields
    if (limit !== undefined) budget.limit = limit
    if (notes !== undefined) budget.notes = notes
    if (isActive !== undefined) budget.isActive = isActive
    if (spent !== undefined) budget.spent = spent

    await budget.save()

    res.status(200).json({ success: true, message: 'Budget updated', data: budget })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const deleteBudget = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.userId

    const budget = await Budget.findOneAndDelete({ _id: id, userId })
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' })
    }

    res.status(200).json({ success: true, message: 'Budget deleted' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}