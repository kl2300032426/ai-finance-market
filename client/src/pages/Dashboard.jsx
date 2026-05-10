import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import SummaryCard from '../components/dashboard/SummaryCard'
import { getDashboardSummary } from '../services/dashboardService'
import { formatCurrency, formatDate } from '../utils/format'

const COLORS = ['#2563eb', '#059669', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#14b8a6', '#eab308']

const formatMonthLabel = (value) => {
  if (!value) return '-'
  const date = new Date(`${value}-01`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const loadSummary = async () => {
      try {
        setLoading(true)
        setError('')
        const response = await getDashboardSummary()
        if (isMounted) setSummary(response.data.data)
      } catch (err) {
        if (isMounted) setError(err.response?.data?.message || err.message || 'Failed to load dashboard')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadSummary()

    return () => {
      isMounted = false
    }
  }, [])

  const trend = summary?.monthlyTrend || []
  const categories = summary?.categoryBreakdown || []
  const recentTransactions = summary?.recentTransactions || []
  const budgetBreakdown = summary?.budgetBreakdown || []

  const incomeExpense = useMemo(
    () => trend.map((item) => ({ month: formatMonthLabel(item.month), Income: item.income || 0, Expense: item.expense || 0 })),
    [trend]
  )

  if (loading) {
    return <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-slate-300">Loading dashboard...</div>
  }

  if (error) {
    return <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-200">{error}</div>
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-sky-950/20">
        <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Overview</p>
        <h2 className="mt-3 text-3xl font-semibold text-white">Live financial dashboard</h2>
        <p className="mt-3 max-w-3xl text-slate-300">
          This view updates from your latest transactions and active budgets, so every card and chart reflects the current state of your finances.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Income" value={formatCurrency(summary?.totalIncome)} tone="green" />
        <SummaryCard label="Total Expense" value={formatCurrency(summary?.totalExpense)} tone="red" />
        <SummaryCard label="Budget Remaining" value={formatCurrency(summary?.budgetRemaining)} tone="blue" />
        <SummaryCard label="Savings" value={formatCurrency(summary?.savings)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 xl:col-span-2">
          <h3 className="text-lg font-semibold text-white">Monthly spending trend</h3>
          <div className="mt-4 h-72">
            {incomeExpense.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={incomeExpense}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="month" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                  <Line type="monotone" dataKey="Expense" stroke="#ef4444" strokeWidth={3} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Income" stroke="#22c55e" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">No transaction trend available yet.</div>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <h3 className="text-lg font-semibold text-white">Category distribution</h3>
          <div className="mt-4 h-72">
            {categories.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categories} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {categories.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">No expense categories yet.</div>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 xl:col-span-2">
          <h3 className="text-lg font-semibold text-white">Income vs expense</h3>
          <div className="mt-4 h-72">
            {incomeExpense.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeExpense}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="month" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                  <Bar dataKey="Income" fill="#22c55e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Expense" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">Add a few transactions to compare income and expense.</div>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <h3 className="text-lg font-semibold text-white">Recent transactions</h3>
          <div className="mt-4 space-y-3">
            {recentTransactions.length ? (
              recentTransactions.map((transaction) => (
                <div key={transaction._id} className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{transaction.title}</p>
                      <p className="text-sm text-slate-400">
                        {transaction.category} • {formatDate(transaction.transactionDate)}
                      </p>
                    </div>
                    <p className={`font-semibold ${transaction.type === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/40 px-4 py-6 text-sm text-slate-400">
                No transactions yet.
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Budget usage</h3>
            <p className="text-sm text-slate-400">Active budgets for this month</p>
          </div>
          <p className="text-sm text-slate-300">{formatCurrency(summary?.budgetSpent || 0)} spent this month</p>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {budgetBreakdown.length ? (
            budgetBreakdown.map((budget) => {
              const percent = budget.limit > 0 ? Math.min((budget.spent / budget.limit) * 100, 100) : 0
              return (
                <div key={`${budget.category}-${budget.month}`} className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{budget.category}</p>
                      <p className="text-xs text-slate-400">{budget.month}</p>
                    </div>
                    <p className="text-sm text-slate-300">{percent.toFixed(0)}%</p>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-white/10">
                    <div className={`h-2 rounded-full ${percent >= 100 ? 'bg-rose-500' : 'bg-sky-400'}`} style={{ width: `${percent}%` }} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm text-slate-300">
                    <span>{formatCurrency(budget.spent)} spent</span>
                    <span>{formatCurrency(budget.limit)} limit</span>
                  </div>
                  <p className={`mt-2 text-xs ${budget.remaining >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {budget.remaining >= 0 ? 'Remaining ' : 'Over by '}{formatCurrency(Math.abs(budget.remaining))}
                  </p>
                </div>
              )
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/40 px-4 py-6 text-sm text-slate-400 md:col-span-2 xl:col-span-3">
              No active budgets for this month yet.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default Dashboard