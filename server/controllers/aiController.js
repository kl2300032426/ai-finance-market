import Transaction from '../models/Transaction.js'
import Budget from '../models/Budget.js'
import { generateAIInsights, predictExpense } from '../services/aiService.js'

export const generateInsights = async (req, res) => {
  try {
    const userId = req.userId
    const currentMonth = new Date().toISOString().slice(0, 7)

    const [transactions, budgets] = await Promise.all([
      Transaction.find({ userId }).sort({ transactionDate: -1, createdAt: -1 }),
      Budget.find({ userId, month: currentMonth, isActive: true }).sort({ category: 1 })
    ])

    const result = await generateAIInsights({ transactions, budget: budgets })

    res.status(200).json({
      success: true,
      data: result,
      insights: result.insights
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const predictSpending = async (req, res) => {
  try {
    const userId = req.userId
    const currentMonth = new Date().toISOString().slice(0, 7)

    const [transactions, budgets] = await Promise.all([
      Transaction.find({ userId }).sort({ transactionDate: -1, createdAt: -1 }),
      Budget.find({ userId, month: currentMonth, isActive: true }).sort({ category: 1 })
    ])

    const prediction = await predictExpense({ transactions, budget: budgets })

    res.status(200).json({
      success: true,
      data: prediction,
      prediction
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}