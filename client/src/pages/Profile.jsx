import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { updateProfileThunk } from '../redux/slices/authSlice'
import { changePassword, getAccountStats } from '../services/authService'
import { formatCurrency } from '../utils/format'

const emptyStats = {
  transactionCount: 0,
  totalIncome: 0,
  totalExpense: 0,
  savings: 0,
  budgetRemaining: null
}

function Profile() {
  const dispatch = useDispatch()
  const { user, isAuthenticated, loading } = useSelector((state) => state.auth || {})

  const [profile, setProfile] = useState({ name: '', email: '' })
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' })
  const [stats, setStats] = useState(emptyStats)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [statsLoading, setStatsLoading] = useState(false)

  useEffect(() => {
    setProfile({
      name: user?.name || '',
      email: user?.email || ''
    })
  }, [user])

  useEffect(() => {
    let cancelled = false

    const loadStats = async () => {
      if (!isAuthenticated) {
        setStats(emptyStats)
        return
      }

      setStatsLoading(true)
      try {
        const res = await getAccountStats()
        if (cancelled) return
        setStats(res?.data?.data || emptyStats)
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || err.message || 'Unable to load account stats')
        }
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }

    loadStats()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const saveProfile = async (event) => {
    event.preventDefault()
    setMessage('')
    setError('')

    const result = await dispatch(updateProfileThunk(profile))
    if (updateProfileThunk.fulfilled.match(result)) {
      setMessage('Profile updated successfully.')
      return
    }

    setError(result.payload || result.error?.message || 'Unable to update profile')
  }

  const savePassword = async (event) => {
    event.preventDefault()
    setMessage('')
    setError('')

    try {
      const res = await changePassword(passwords)
      setPasswords({ currentPassword: '', newPassword: '' })
      setMessage(res?.data?.message || 'Password changed successfully.')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to change password')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Profile</p>
          <h2 className="mt-2 text-3xl font-semibold text-white">Your account is not signed in</h2>
          <p className="mt-2 text-slate-300">Login to view your account details, update profile info, and manage your password.</p>
        </div>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-slate-950/30">
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400">
              Go to Login
            </Link>
            <Link to="/signup" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-slate-100 hover:border-sky-300 hover:text-sky-200">
              Create Account
            </Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Profile</p>
        <h2 className="mt-2 text-3xl font-semibold text-white">Account settings</h2>
        <p className="mt-2 text-slate-300">Keep your details up to date and review account-level financial statistics.</p>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl shadow-slate-950/30 xl:col-span-2">
          <h3 className="text-lg font-semibold text-white">User details</h3>
          <form onSubmit={saveProfile} className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-200">Name</label>
              <input
                type="text"
                name="name"
                required
                value={profile.name}
                onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900/60 px-3 py-2 text-slate-100 outline-none ring-sky-400/60 placeholder:text-slate-400 focus:ring"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200">Email</label>
              <input
                type="email"
                name="email"
                required
                value={profile.email}
                onChange={(e) => setProfile((prev) => ({ ...prev, email: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900/60 px-3 py-2 text-slate-100 outline-none ring-sky-400/60 placeholder:text-slate-400 focus:ring"
              />
            </div>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading} className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          <h3 className="mt-8 text-lg font-semibold text-white">Change password</h3>
          <form onSubmit={savePassword} className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-200">Current password</label>
              <input
                type="password"
                name="currentPassword"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((prev) => ({ ...prev, currentPassword: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900/60 px-3 py-2 text-slate-100 outline-none ring-sky-400/60 placeholder:text-slate-400 focus:ring"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200">New password</label>
              <input
                type="password"
                name="newPassword"
                minLength={6}
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords((prev) => ({ ...prev, newPassword: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900/60 px-3 py-2 text-slate-100 outline-none ring-sky-400/60 placeholder:text-slate-400 focus:ring"
              />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-slate-100 hover:border-sky-300 hover:text-sky-200">
                Change Password
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl shadow-slate-950/30">
          <h3 className="text-lg font-semibold text-white">Account statistics</h3>
          {statsLoading ? (
            <p className="mt-4 text-sm text-slate-300">Loading stats...</p>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Transactions</p>
                <p className="text-xl font-semibold text-white">{stats.transactionCount || 0}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Income</p>
                <p className="text-xl font-semibold text-emerald-300">{formatCurrency(stats.totalIncome)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Expenses</p>
                <p className="text-xl font-semibold text-rose-300">{formatCurrency(stats.totalExpense)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Savings</p>
                <p className="text-xl font-semibold text-sky-300">{formatCurrency(stats.savings)}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default Profile