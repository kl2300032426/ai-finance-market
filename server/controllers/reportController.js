import PDFDocument from 'pdfkit'
import Transaction from '../models/Transaction.js'
import Budget from '../models/Budget.js'
import { summarizeTransactions } from '../services/financeAnalyzer.js'

const formatCurrency = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

const getMonthRange = (year, month) => {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 0, 23, 59, 59, 999)
  return { start, end }
}

const getPeriodLabel = (year, month) =>
  new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

export const getMonthlyReport = async (req, res) => {
  try {
    const now = new Date()
    const month = Math.min(Math.max(parseInt(req.query.month || now.getMonth() + 1, 10), 1), 12)
    const year = parseInt(req.query.year || now.getFullYear(), 10)
    const { start, end } = getMonthRange(year, month)
    const period = getPeriodLabel(year, month)

    const [transactions, budgets] = await Promise.all([
      Transaction.find({
        userId: req.userId,
        transactionDate: { $gte: start, $lte: end }
      }).sort({ transactionDate: -1, createdAt: -1 }),
      Budget.find({
        userId: req.userId,
        month: `${year}-${String(month).padStart(2, '0')}`,
        isActive: true
      }).sort({ category: 1 })
    ])

    const summary = summarizeTransactions(transactions, budgets)
    const report = {
      period,
      year,
      month,
      totalIncome: summary.totalIncome,
      totalExpense: summary.totalExpense,
      savings: summary.savings,
      budgetRemaining: summary.budgetRemaining,
      monthlyBudget: summary.monthlyBudget,
      budgetSpent: summary.budgetSpent,
      categoryBreakdown: summary.categoryBreakdown,
      monthlyTrend: summary.monthlyTrend,
      transactions,
      budgets: summary.budgetBreakdown,
      recentTransactions: transactions.slice(0, 10)
    }

    if (req.query.format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', `attachment; filename=finance-report-${year}-${String(month).padStart(2, '0')}.pdf`)

      const doc = new PDFDocument({ margin: 40 })
      doc.pipe(res)

      doc.fontSize(20).fillColor('#0f172a').text('AI Finance Tracker', { align: 'center' })
      doc.moveDown(0.3)
      doc.fontSize(16).text(`Monthly Report - ${period}`, { align: 'center' })
      doc.moveDown(1)

      doc.fontSize(12).text(`Total Income: ${formatCurrency(report.totalIncome)}`)
      doc.text(`Total Expense: ${formatCurrency(report.totalExpense)}`)
      doc.text(`Savings: ${formatCurrency(report.savings)}`)
      doc.text(`Budget Remaining: ${formatCurrency(report.budgetRemaining)}`)
      doc.moveDown(1)

      doc.fontSize(14).text('Category Breakdown')
      doc.moveDown(0.5)
      report.categoryBreakdown.slice(0, 10).forEach((item) => {
        doc.fontSize(11).text(`${item.name}: ${formatCurrency(item.value)}`)
      })

      doc.moveDown(1)
      doc.fontSize(14).text('Transactions')
      doc.moveDown(0.5)
      report.transactions.slice(0, 40).forEach((transaction) => {
        doc.fontSize(10).text(`${transaction.title} | ${transaction.category} | ${transaction.type} | ${formatCurrency(transaction.amount)} | ${new Date(transaction.transactionDate).toLocaleDateString('en-IN')}`)
      })

      doc.end()
      return
    }

    res.status(200).json({ success: true, data: report })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
}