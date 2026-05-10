import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchTransactions,
  removeTransactionById,
  saveTransaction
} from '../redux/slices/transactionSlice'
import { categories, formatCurrency, formatDate, paymentMethods } from '../utils/format'

const emptyForm = {
  type: 'expense',
  title: '',
  amount: '',
  category: 'Food',
  paymentMethod: 'upi',
  description: '',
  transactionDate: new Date().toISOString().slice(0, 10)
}

function Transactions() {
  const dispatch = useDispatch()
  const { transactions, pagination, loading, error } = useSelector((s) => s.transactions || { transactions: [], pagination: {}, loading: false, error: '' })
  const [filters, setFilters] = useState({ search: '', type: 'all', category: 'all', sort: 'latest', page: 1 })
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')

  const query = useMemo(() => ({ ...filters, limit: 10 }), [filters])

  useEffect(() => {
    dispatch(fetchTransactions(query))
  }, [query, dispatch])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (item) => {
    setEditingId(item._id)
    setForm({
      type: item.type,
      title: item.title,
      amount: item.amount,
      category: item.category,
      paymentMethod: item.paymentMethod,
      description: item.description || '',
      transactionDate: item.transactionDate ? item.transactionDate.slice(0, 10) : new Date().toISOString().slice(0, 10)
    })
    setShowForm(true)
  }

  const submitForm = async (e) => {
    e.preventDefault()
    try {
      const resultAction = await dispatch(saveTransaction({ id: editingId, data: form }))
      if (saveTransaction.fulfilled.match(resultAction)) {
        setShowForm(false)
        setMessage('✓ Transaction ' + (editingId ? 'updated' : 'created'))
        setTimeout(() => setMessage(''), 3000)
      } else {
        setMessage('✗ ' + (resultAction.payload || 'Failed to save'))
      }
    } catch (err) {
      setMessage('✗ ' + err.message)
    }
  }

  const deleteItem = (item) => {
    if (confirm('Delete this transaction?')) {
      dispatch(removeTransactionById(item._id))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Finance</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">Transactions</h2>
        </div>
        <button onClick={openCreate} className="rounded-lg bg-sky-600 px-4 py-2 text-white hover:bg-sky-700">
          + Add Transaction
        </button>
      </div>

      <section className="rounded-lg border border-white/10 bg-white/5 p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-5">
          <input placeholder="Search..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} className="rounded border border-white/10 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-500" />
          <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })} className="rounded border border-white/10 bg-slate-900 px-3 py-2 text-white">
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })} className="rounded border border-white/10 bg-slate-900 px-3 py-2 text-white">
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })} className="rounded border border-white/10 bg-slate-900 px-3 py-2 text-white">
            <option value="latest">Latest</option>
            <option value="oldest">Oldest</option>
            <option value="amount_desc">Amount High→Low</option>
            <option value="amount_asc">Amount Low→High</option>
          </select>
          <button onClick={() => setFilters({ search: '', type: 'all', category: 'all', sort: 'latest', page: 1 })} className="rounded border border-white/10 bg-white/5 px-3 py-2 text-slate-300 hover:bg-white/10">
            Reset
          </button>
        </div>
      </section>

      {message && <div className={'rounded-lg border px-4 py-3 text-sm ' + (message.startsWith('✓') ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300')}>{message}</div>}
      {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">✗ {error}</div>}

      <section className="overflow-hidden rounded-lg border border-white/10 bg-white/5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-white/5 text-slate-300">
              <tr className="border-b border-white/10">
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : transactions.length ? (
                transactions.map((item) => (
                  <tr key={item._id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 text-white">{item.title}</td>
                    <td className="px-4 py-3">
                      <span className={'rounded px-2 py-1 text-xs font-medium ' + (item.type === 'income' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300')}>
                        {item.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{item.category}</td>
                    <td className="px-4 py-3 text-slate-400">{formatDate(item.transactionDate)}</td>
                    <td className="px-4 py-3 text-slate-400">{item.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      <span className={item.type === 'income' ? 'text-emerald-300' : 'text-rose-300'}>
                        {item.type === 'income' ? '+' : '-'}
                        {formatCurrency(item.amount)}
                      </span>
                    </td>
                    <td className="space-x-2 px-4 py-3">
                      <button onClick={() => openEdit(item)} className="rounded bg-sky-600/20 px-2 py-1 text-xs text-sky-300 hover:bg-sky-600/40">
                        Edit
                      </button>
                      <button onClick={() => deleteItem(item)} className="rounded bg-rose-600/20 px-2 py-1 text-xs text-rose-300 hover:bg-rose-600/40">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-sm text-slate-300">
          <span>
            Page {pagination.page || 1} of {pagination.pages || 1}
          </span>
          <div className="space-x-2">
            <button onClick={() => setFilters({ ...filters, page: Math.max(1, (filters.page || 1) - 1) })} disabled={(filters.page || 1) === 1} className="rounded bg-white/10 px-3 py-1 disabled:opacity-50">
              ← Prev
            </button>
            <button onClick={() => setFilters({ ...filters, page: Math.min(pagination.pages || 1, (filters.page || 1) + 1) })} disabled={(filters.page || 1) >= (pagination.pages || 1)} className="rounded bg-white/10 px-3 py-1 disabled:opacity-50">
              Next →
            </button>
          </div>
        </div>
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg border border-white/10 bg-slate-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">{editingId ? 'Edit' : 'Add'} Transaction</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>
            <form onSubmit={submitForm} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300">Type</label>
                <select name="type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white">
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-300">Title</label>
                <input name="title" type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-300">Amount</label>
                <input name="amount" type="number" step="0.01" min="0" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-300">Category</label>
                <select name="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white">
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-300">Payment Method</label>
                <select name="paymentMethod" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white">
                  {paymentMethods.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-300">Date</label>
                <input name="transactionDate" type="date" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-300">Description</label>
                <textarea name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-slate-800 px-3 py-2 text-white" rows="2" />
              </div>
              <button type="submit" disabled={loading} className="w-full rounded bg-sky-600 px-4 py-2 text-white hover:bg-sky-700 disabled:opacity-50">
                {loading ? 'Saving...' : 'Save Transaction'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Transactions