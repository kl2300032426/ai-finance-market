const toMonthKey = (value) => {
  if (!value) return ''

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const sum = (items) => items.reduce((total, item) => total + Number(item?.amount || item?.limit || 0), 0)

const normalizeBudgetEntries = (budget) => {
  if (!budget) return []

  if (Array.isArray(budget)) {
    return budget.filter(Boolean)
  }

  if (Array.isArray(budget.categoryBudgets)) {
    return budget.categoryBudgets.map((entry) => ({
      category: entry.category,
      limit: Number(entry.limit || 0),
      spent: Number(entry.spent || 0),
      month: budget.month || toMonthKey(new Date()),
      isActive: true,
      notes: entry.notes || ''
    }))
  }

  if (budget.monthlyBudget !== undefined) {
    return [
      {
        category: budget.category || 'Monthly Budget',
        limit: Number(budget.monthlyBudget || 0),
        spent: Number(budget.spent || 0),
        month: budget.month || toMonthKey(new Date()),
        isActive: true,
        notes: budget.notes || ''
      }
    ]
  }

  return [budget]
}

export const getMonthRange = (date = new Date()) => {
  const current = date instanceof Date ? date : new Date(date)
  const start = new Date(current.getFullYear(), current.getMonth(), 1)
  const end = new Date(current.getFullYear(), current.getMonth() + 1, 0, 23, 59, 59, 999)

  return { start, end }
}

export const summarizeTransactions = (transactions = [], budget = null) => {
  const allTransactions = Array.isArray(transactions) ? transactions : []
  const budgets = normalizeBudgetEntries(budget)
  const currentMonthKey = toMonthKey(new Date())

  const incomeTransactions = allTransactions.filter((transaction) => transaction.type === 'income')
  const expenseTransactions = allTransactions.filter((transaction) => transaction.type === 'expense')

  const totalIncome = sum(incomeTransactions)
  const totalExpense = sum(expenseTransactions)
  const savings = totalIncome - totalExpense

  const monthlyBudget = budgets.reduce((total, entry) => total + Number(entry.limit || 0), 0)
  const currentMonthExpense = expenseTransactions
    .filter((transaction) => toMonthKey(transaction.transactionDate) === currentMonthKey)
    .reduce((total, transaction) => total + Number(transaction.amount || 0), 0)

  const budgetRemaining = budgets.length > 0 ? monthlyBudget - currentMonthExpense : savings

  const categoryMap = expenseTransactions.reduce((map, transaction) => {
    const key = transaction.category || 'Other'
    map.set(key, (map.get(key) || 0) + Number(transaction.amount || 0))
    return map
  }, new Map())

  const categoryBreakdown = [...categoryMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((left, right) => right.value - left.value)

  const monthlyMap = allTransactions.reduce((map, transaction) => {
    const month = toMonthKey(transaction.transactionDate)
    if (!month) return map

    if (!map.has(month)) {
      map.set(month, { month, income: 0, expense: 0, net: 0 })
    }

    const bucket = map.get(month)
    const amount = Number(transaction.amount || 0)
    if (transaction.type === 'income') {
      bucket.income += amount
    } else {
      bucket.expense += amount
    }
    bucket.net = bucket.income - bucket.expense
    return map
  }, new Map())

  const monthlyTrend = [...monthlyMap.values()].sort((left, right) => left.month.localeCompare(right.month))

  const budgetBreakdown = budgets
    .map((entry) => {
      const entryMonth = entry.month || currentMonthKey
      const spent = expenseTransactions
        .filter((transaction) => (entryMonth ? toMonthKey(transaction.transactionDate) === entryMonth : true))
        .filter((transaction) => transaction.category === entry.category)
        .reduce((total, transaction) => total + Number(transaction.amount || 0), 0)

      return {
        category: entry.category,
        month: entryMonth,
        limit: Number(entry.limit || 0),
        spent,
        remaining: Number(entry.limit || 0) - spent,
        notes: entry.notes || '',
        isActive: entry.isActive !== false
      }
    })
    .sort((left, right) => right.limit - left.limit)

  return {
    totalIncome,
    totalExpense,
    savings,
    budgetRemaining,
    monthlyBudget,
    budgetSpent: currentMonthExpense,
    categoryBreakdown,
    monthlyTrend,
    budgetBreakdown
  }
}

export const analyzeFinance = ({ transactions = [], budget = null }) => {
  const summary = summarizeTransactions(transactions, budget)
  const expenseTransactions = (transactions || []).filter((transaction) => transaction.type === 'expense')
  const insights = []
  const recommendations = []

  if (!transactions.length) {
    return {
      ...summary,
      insights: ['No transactions found yet. Add a few transactions to unlock insights.'],
      recommendations: ['Start tracking income and expenses to build personalized recommendations.'],
      predictedExpense: 0,
      confidence: 0
    }
  }

  if (summary.categoryBreakdown.length > 0) {
    const topCategory = summary.categoryBreakdown[0]
    insights.push(`${topCategory.name} is your top spending category at ${topCategory.value.toLocaleString('en-IN')}.`)
    recommendations.push(`Cutting ${topCategory.name} spending by 10% could save about ${(topCategory.value * 0.1).toLocaleString('en-IN')}.`)
  }

  if (summary.budgetRemaining < 0) {
    insights.push('You are currently overspending against your monthly budget.')
  } else if (summary.monthlyBudget > 0 && summary.budgetRemaining < summary.monthlyBudget * 0.2) {
    insights.push('Your remaining budget is low this month.')
  } else if (summary.monthlyBudget > 0) {
    insights.push('Your budget is in a healthy position this month.')
  }

  if (summary.savings < 0) {
    insights.push('Expenses are currently higher than income.')
  } else {
    insights.push('You are generating positive savings overall.')
  }

  const monthlyExpenses = summary.monthlyTrend.map((entry) => entry.expense)
  const averageExpense = monthlyExpenses.length ? monthlyExpenses.reduce((total, value) => total + value, 0) / monthlyExpenses.length : summary.totalExpense
  const predictedExpense = Math.round(averageExpense || 0)
  const confidence = Math.max(55, Math.min(95, 60 + expenseTransactions.length * 2))

  return {
    ...summary,
    insights,
    recommendations,
    predictedExpense,
    confidence
  }
}