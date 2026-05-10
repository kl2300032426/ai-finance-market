import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchBudgets, saveBudget, removeBudgetById, setFilters } from '../redux/slices/budgetSlice'
import { formatCurrency } from '../utils/format'

const categoryList = ['Salary', 'Freelance', 'Food', 'Rent', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Investments', 'Other']

function Budget() {
  const dispatch = useDispatch()
  const { budgets, loading, error, filters, pagination } = useSelector((state) => state.budget)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({ category: '', limit: '', month: new Date().toISOString().slice(0, 7), notes: '' })
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')

  // Get current month if not provided
  const currentMonth = new Date().toISOString().slice(0, 7)

  useEffect(() => {
    dispatch(fetchBudgets({ month: filters.month || currentMonth, category: filters.category }))
  }, [dispatch, filters])

  const handleAddBudget = () => {
    setFormData({ category: '', limit: '', month: currentMonth, notes: '' })
    setEditingId(null)
    setShowModal(true)
  }

  const handleEditBudget = (budget) => {
    setFormData({
      id: budget._id,
      category: budget.category,
      limit: budget.limit,
      month: budget.month,
      notes: budget.notes
    })
    setEditingId(budget._id)
    setShowModal(true)
  }

  const handleDeleteBudget = (id) => {
    if (window.confirm('Delete this budget?')) {
      dispatch(removeBudgetById(id)).then((action) => {
        if (action.type === removeBudgetById.fulfilled.type) {
          setMessage('✓ Budget deleted')
          setTimeout(() => setMessage(''), 3000)
        }
      })
    }
  }

  const handleSaveBudget = async (e) => {
    e.preventDefault()

    if (!formData.category || !formData.limit) {
      setMessage('✗ Category and limit required')
      return
    }

    if (formData.limit <= 0) {
      setMessage('✗ Limit must be positive')
      return
    }

    dispatch(saveBudget(formData)).then((action) => {
      if (action.type === saveBudget.fulfilled.type) {
        setMessage(`✓ Budget ${editingId ? 'updated' : 'created'}`)
        setShowModal(false)
        setTimeout(() => setMessage(''), 3000)
      }
    })
  }

  const handleFilter = (filterName, value) => {
    dispatch(setFilters({ [filterName]: value }))
  }

  const handleReset = () => {
    dispatch(setFilters({ month: currentMonth, category: 'All Categories' }))
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
  }

  // Calculate spent per category
  const categorySpent = budgets.reduce((acc, b) => {
    acc[b.category] = (acc[b.category] || 0) + b.spent
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-sky-950/20">
        <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Finance</p>
        <h2 className="mt-3 text-3xl font-semibold text-white">Budgets</h2>
        <p className="mt-3 max-w-3xl text-slate-300">Set and track monthly budget limits by category</p>
      </section>

      {message && (
        <div className={`rounded-lg p-4 text-sm font-medium ${message.startsWith('✓') ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
          {message}
        </div>
      )}

      {error && <div className="rounded-lg bg-rose-500/20 p-4 text-sm font-medium text-rose-300">✗ {error}</div>}

      <div className="flex flex-col gap-4 rounded-lg border border-white/10 bg-white/5 p-4 md:flex-row md:items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-400">Month</label>
          <input
            type="month"
            value={filters.month || currentMonth}
            onChange={(e) => handleFilter('month', e.target.value)}
            className="mt-2 w-full rounded border border-white/20 bg-white/5 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-400">Category</label>
          <select
            value={filters.category || 'All Categories'}
            onChange={(e) => handleFilter('category', e.target.value)}
            className="mt-2 w-full rounded border border-white/20 bg-white/5 px-3 py-2 text-sm text-white"
          >
            <option>All Categories</option>
            {categoryList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button onClick={handleReset} className="rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600">
          Reset
        </button>
        <button onClick={handleAddBudget} className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-500">
          + Add Budget
        </button>
      </div>

      <div className="space-y-4">
        {loading && <div className="text-center text-slate-400">Loading budgets...</div>}

        {!loading && budgets.length === 0 && <div className="text-center text-slate-400">No budgets set for this period</div>}

        {budgets.map((budget) => {
          const spent = categorySpent[budget.category] || 0
          const remaining = budget.limit - spent
          const percent = budget.limit > 0 ? (spent / budget.limit) * 100 : 0

          return (
            <div key={budget._id} className="rounded-lg border border-white/10 bg-white/5 p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-white">{budget.category}</h3>
                  <p className="text-xs text-slate-400">{budget.month}</p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-slate-300">
                    <span className="text-emerald-300">{formatCurrency(spent)}</span>
                    <span className="mx-2 text-slate-500">/</span>
                    <span>{formatCurrency(budget.limit)}</span>
                  </p>
                  <p className={`text-xs font-medium ${remaining >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {remaining >= 0 ? 'Remaining: ' : 'Overbudget: '}
                    {formatCurrency(Math.abs(remaining))}
                  </p>
                </div>
              </div>

              <div className="mt-3 h-2 rounded-full bg-white/10">
                <div
                  className={`h-2 rounded-full transition-all ${percent >= 100 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${Math.min(percent, 100)}%` }}
                />
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => handleEditBudget(budget)}
                  className="rounded bg-sky-600/20 px-3 py-1 text-xs text-sky-300 hover:bg-sky-600/30"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteBudget(budget._id)}
                  className="rounded bg-rose-600/20 px-3 py-1 text-xs text-rose-300 hover:bg-rose-600/30"
                >
                  Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-slate-900 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">{editingId ? 'Edit Budget' : 'Add Budget'}</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400">Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleFormChange}
                  required
                  className="mt-1 w-full rounded border border-white/20 bg-white/5 px-3 py-2 text-white"
                >
                  <option value="">Select category</option>
                  {categoryList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400">Monthly Limit</label>
                <input
                  type="number"
                  name="limit"
                  value={formData.limit}
                  onChange={handleFormChange}
                  min="0"
                  required
                  className="mt-1 w-full rounded border border-white/20 bg-white/5 px-3 py-2 text-white"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400">Month</label>
                <input
                  type="month"
                  name="month"
                  value={formData.month}
                  onChange={handleFormChange}
                  required
                  className="mt-1 w-full rounded border border-white/20 bg-white/5 px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400">Notes</label>
                <input
                  type="text"
                  name="notes"
                  value={formData.notes}
                  onChange={handleFormChange}
                  className="mt-1 w-full rounded border border-white/20 bg-white/5 px-3 py-2 text-white"
                  placeholder="Optional notes"
                />
              </div>

              <button type="submit" className="w-full rounded bg-sky-600 py-2 text-sm font-medium text-white hover:bg-sky-500">
                {editingId ? 'Update Budget' : 'Create Budget'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Budget