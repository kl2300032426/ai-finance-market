import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { downloadMonthlyReport, getMonthlyReport } from '../services/reportService'
import { formatCurrency, formatDate } from '../utils/format'

const months = [
  { label: 'January', value: 1 },
  { label: 'February', value: 2 },
  { label: 'March', value: 3 },
  { label: 'April', value: 4 },
  { label: 'May', value: 5 },
  { label: 'June', value: 6 },
  { label: 'July', value: 7 },
  { label: 'August', value: 8 },
  { label: 'September', value: 9 },
  { label: 'October', value: 10 },
  { label: 'November', value: 11 },
  { label: 'December', value: 12 }
]

function Reports() {
  const now = new Date()
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() })
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  const params = useMemo(() => period, [period])

  useEffect(() => {
    let active = true

    const loadReport = async () => {
      try {
        setLoading(true)
        setError('')
        const response = await getMonthlyReport(params)
        if (active) setReport(response.data.data)
      } catch (err) {
        if (active) setError(err.response?.data?.message || err.message || 'Failed to load report')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadReport()

    return () => {
      active = false
    }
  }, [params])

  const exportPdf = async () => {
    try {
      setExporting(true)
      const response = await downloadMonthlyReport(params)
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `finance-report-${params.year}-${String(params.month).padStart(2, '0')}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to export PDF')
    } finally {
      setExporting(false)
    }
  }

  const categoryData = report?.categoryBreakdown || []
  const transactions = report?.transactions || []

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-sky-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Reports</p>
            <h2 className="mt-3 text-3xl font-semibold text-white">Monthly financial report</h2>
            <p className="mt-3 max-w-3xl text-slate-300">
              Review the selected month, compare categories, and export a PDF snapshot for record keeping.
            </p>
          </div>
          <button
            onClick={exportPdf}
            disabled={exporting || loading}
            className="rounded-full border border-sky-400/40 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-lg">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Month</label>
            <select
              value={period.month}
              onChange={(e) => setPeriod((current) => ({ ...current, month: Number(e.target.value) }))}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-white outline-none"
            >
              {months.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Year</label>
            <input
              type="number"
              value={period.year}
              onChange={(e) => setPeriod((current) => ({ ...current, year: Number(e.target.value) }))}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-white outline-none"
            />
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-300">
            <p className="text-slate-400">Selected period</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {months.find((month) => month.value === Number(period.month))?.label || 'Month'} {period.year}
            </p>
          </div>
        </div>
      </section>

      {loading && <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">Loading report...</div>}
      {error && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>}

      {!loading && report && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-slate-400">Income</p>
              <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(report.totalIncome)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-slate-400">Expense</p>
              <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(report.totalExpense)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-slate-400">Savings</p>
              <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(report.savings)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-slate-400">Remaining</p>
              <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(report.budgetRemaining)}</p>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <section className="rounded-3xl border border-white/10 bg-white/5 p-6 xl:col-span-2">
              <h3 className="text-lg font-semibold text-white">Category analytics</h3>
              <div className="mt-4 h-72">
                {categoryData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="name" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px' }}
                        formatter={(value) => formatCurrency(value)}
                      />
                      <Bar dataKey="value" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-400">No category activity for this period.</div>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <h3 className="text-lg font-semibold text-white">Transactions</h3>
              <div className="mt-4 max-h-72 space-y-3 overflow-auto pr-1">
                {transactions.length ? (
                  transactions.map((transaction) => (
                    <div key={transaction._id} className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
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
                    No transactions for this period.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}

export default Reports