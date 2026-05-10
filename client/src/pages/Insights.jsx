import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchInsights, fetchPrediction } from '../redux/slices/insightSlice'
import { formatCurrency } from '../utils/format'

function Insights() {
  const dispatch = useDispatch()
  const { insights, predictions, provider, loading, error, summary } = useSelector((state) => state.insights || {})

  useEffect(() => {
    dispatch(fetchInsights())
    dispatch(fetchPrediction())
  }, [dispatch])

  const refresh = () => {
    dispatch(fetchInsights())
    dispatch(fetchPrediction())
  }

  const topCategory = summary?.categoryBreakdown?.[0]
  const budgetCards = summary?.budgetBreakdown || []

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-sky-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Insights</p>
            <h2 className="mt-3 text-3xl font-semibold text-white">Meaningful finance insights</h2>
            <p className="mt-3 max-w-3xl text-slate-300">
              These recommendations are generated from your transactions and budgets, so they change as your spending changes.
            </p>
          </div>
          <button
            onClick={refresh}
            className="rounded-full border border-sky-400/40 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-400/20"
          >
            Refresh insights
          </button>
        </div>
      </section>

      {error && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-sm text-slate-400">Total Income</p>
          <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(summary?.totalIncome)}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-sm text-slate-400">Total Expense</p>
          <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(summary?.totalExpense)}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-sm text-slate-400">Budget Remaining</p>
          <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(summary?.budgetRemaining)}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-sm text-slate-400">Savings</p>
          <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(summary?.savings)}</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Recommendations</h3>
              <p className="text-sm text-slate-400">Provider: {provider || 'heuristic'}</p>
            </div>
            {topCategory && (
              <span className="rounded-full border border-white/10 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
                Top spend: {topCategory.name}
              </span>
            )}
          </div>

          {loading ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/40 px-4 py-8 text-sm text-slate-400">
              Generating insights...
            </div>
          ) : insights.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {insights.map((item, index) => (
                <article key={`${item}-${index}`} className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-sky-300">Insight {index + 1}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-200">{item}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/40 px-4 py-8 text-sm text-slate-400">
              Add transactions to generate insights.
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <h3 className="text-lg font-semibold text-white">Spending prediction</h3>
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
              <p className="text-sm text-slate-400">Predicted expense</p>
              <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(predictions?.predictedExpense)}</p>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>Confidence</span>
                <span>{predictions?.confidence || 0}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-white/10">
                <div
                  className={`h-2 rounded-full ${predictions?.confidence >= 75 ? 'bg-emerald-400' : predictions?.confidence >= 55 ? 'bg-amber-400' : 'bg-rose-400'}`}
                  style={{ width: `${Math.min(predictions?.confidence || 0, 100)}%` }}
                />
              </div>
            </div>

            {predictions?.budgetRisk && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                Predicted spending is above your monthly budget.
              </div>
            )}

            {summary?.budgetSpent != null && (
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-300">
                <p className="text-slate-400">Current month spent</p>
                <p className="mt-2 text-lg font-semibold text-white">{formatCurrency(summary.budgetSpent)}</p>
                <p className="mt-1 text-xs text-slate-400">Based on active budgets for the current month.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">Budget signals</h3>
            <p className="text-sm text-slate-400">Live category-level budget status</p>
          </div>
          <p className="text-sm text-slate-300">Updated from your current active budgets</p>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {budgetCards.length ? (
            budgetCards.map((budget) => {
              const percent = budget.limit > 0 ? Math.min((budget.spent / budget.limit) * 100, 100) : 0
              return (
                <article key={`${budget.category}-${budget.month}`} className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{budget.category}</p>
                      <p className="text-xs text-slate-400">{budget.month}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs ${budget.remaining >= 0 ? 'bg-emerald-400/10 text-emerald-200' : 'bg-rose-400/10 text-rose-200'}`}>
                      {budget.remaining >= 0 ? 'On track' : 'Over budget'}
                    </span>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-white/10">
                    <div className={`h-2 rounded-full ${percent >= 100 ? 'bg-rose-500' : 'bg-sky-400'}`} style={{ width: `${percent}%` }} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm text-slate-300">
                    <span>{formatCurrency(budget.spent)} spent</span>
                    <span>{formatCurrency(budget.limit)} limit</span>
                  </div>
                </article>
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

export default Insights