import { BrowserRouter as Router, Navigate, Outlet, Route, Routes, Link, useLocation } from 'react-router-dom'
import './App.css'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Budget from './pages/Budget'
import Insights from './pages/Insights'
import Reports from './pages/Reports'
import Profile from './pages/Profile'
import IngestionTester from './pages/IngestionTester'

const navigationItems = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Transactions', path: '/transactions' },
  { label: 'Budget', path: '/budget' },
  { label: 'Insights', path: '/insights' },
  { label: 'Reports', path: '/reports' },
  { label: 'Profile', path: '/profile' },
  { label: 'Ingestion', path: '/ingestion' }
]

function AppShell() {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-300">AI Finance Tracker</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {navigationItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`rounded-full border px-3 py-1.5 transition ${location.pathname === item.path ? 'border-sky-400 bg-sky-400/20 text-sky-200' : 'border-white/10 text-slate-300 hover:border-sky-400/60 hover:text-white'}`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}

function PageFrame({ title, eyebrow, description, children }) {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-sky-950/20">
        <p className="text-sm uppercase tracking-[0.3em] text-sky-300">{eyebrow}</p>
        <h2 className="mt-3 text-3xl font-semibold text-white">{title}</h2>
        <p className="mt-3 max-w-3xl text-slate-300">{description}</p>
      </section>
      {children}
    </div>
  )
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/ingestion" element={<IngestionTester />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  )
}

export default App