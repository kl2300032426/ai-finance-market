import Transaction from '../models/Transaction.js'
import Budget from '../models/Budget.js'
import { summarizeTransactions } from '../services/financeAnalyzer.js'

export const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.userId
    const currentMonth = new Date().toISOString().slice(0, 7)

    const [transactions, budgets] = await Promise.all([
      Transaction.find({ userId }).sort({ transactionDate: -1, createdAt: -1 }),
      Budget.find({ userId, month: currentMonth, isActive: true }).sort({ category: 1 })
    ])

    const summary = summarizeTransactions(transactions, budgets)

    res.status(200).json({
      success: true,
      data: {
        ...summary,
        recentTransactions: transactions.slice(0, 5),
        activeBudgets: budgets
      }
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}