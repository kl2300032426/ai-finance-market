import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function IngestionTester() {
  const [source, setSource] = useState('sms')
  const [message, setMessage] = useState('')
  const [receivedAt, setReceivedAt] = useState('')
  const [autoCreate, setAutoCreate] = useState(true)
  const [minConfidence, setMinConfidence] = useState(0.65)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const navigate = useNavigate()

  const send = async () => {
    setResult(null)
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) return navigate('/login')

      const url = `/api/ingestion/${source}`
      const body = { message, receivedAt: receivedAt || undefined, autoCreate, minConfidence }

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      })

      const json = await res.json()
      setResult({ status: res.status, body: json })
    } catch (err) {
      setResult({ error: err.message || String(err) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Ingestion Tester</p>
        <h2 className="mt-2 text-3xl font-semibold text-white">Paste SMS or Email text</h2>
        <p className="mt-2 text-slate-300">Use this tool to test the UPI parser and ingestion endpoints.</p>
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="grid gap-4">
          <div className="flex gap-2 items-center">
            <label className="text-sm text-slate-300">Source</label>
            <select value={source} onChange={(e) => setSource(e.target.value)} className="ml-2 rounded bg-slate-900/60 px-2 py-1 text-slate-100">
              <option value="sms">SMS</option>
              <option value="email">Email</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300">Received at (optional ISO)</label>
            <input value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} placeholder="2026-05-10T10:30:00.000Z" className="mt-1 w-full rounded bg-slate-900/60 px-3 py-2 text-slate-100" />
          </div>

          <div>
            <label className="text-sm text-slate-300">Message</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={6} className="mt-1 w-full rounded bg-slate-900/60 px-3 py-2 text-slate-100" />
          </div>

          <div className="flex items-center gap-4">
            <label className="text-sm text-slate-300">Auto create if confident</label>
            <input type="checkbox" checked={autoCreate} onChange={(e) => setAutoCreate(e.target.checked)} />
            <label className="ml-4 text-sm text-slate-300">Min confidence</label>
            <input type="number" step="0.01" min="0" max="1" value={minConfidence} onChange={(e) => setMinConfidence(Number(e.target.value))} className="ml-2 w-24 rounded bg-slate-900/60 px-2 py-1 text-slate-100" />
          </div>

          <div>
            <button onClick={send} className="rounded bg-sky-500 px-4 py-2 font-semibold text-slate-950" disabled={loading || !message}>
              {loading ? 'Sending...' : 'Send'}
            </button>
          </div>

          {result && (
            <pre className="mt-4 max-h-80 overflow-auto rounded bg-slate-900/60 p-4 text-sm text-slate-100">{JSON.stringify(result, null, 2)}</pre>
          )}
        </div>
      </section>
    </div>
  )
}

export default IngestionTester
