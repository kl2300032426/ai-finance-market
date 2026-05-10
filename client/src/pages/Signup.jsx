import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { signupUser } from '../redux/slices/authSlice'

function Signup() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { loading } = useSelector((s) => s.auth || { loading: false })

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (formData.password !== formData.confirmPassword) return setError('Passwords do not match')
    try {
      const resultAction = await dispatch(signupUser({ name: formData.name, email: formData.email, password: formData.password }))
      if (signupUser.fulfilled.match(resultAction)) {
        navigate('/dashboard')
      } else {
        setError(resultAction.payload || resultAction.error?.message || 'Signup failed')
      }
    } catch (err) {
      setError(err.message || 'Signup failed')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-md">
        {/* App title: "FinTrack" */}

        {/* if error → red error banner */}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Full name</label>
            <input name="name" type="text" required value={formData.name} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input name="email" type="email" required value={formData.email} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input name="password" type="password" required value={formData.password} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700">Confirm password</label>
            <input name="confirmPassword" type="password" required value={formData.confirmPassword} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
          </div>

          <button type="submit" className="w-full rounded bg-sky-600 py-2 text-white" disabled={loading}>
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
        {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

        <p className="mt-4 text-center text-sm">
          Already have an account? <Link to="/login" className="text-sky-600">Login</Link>
        </p>
      </div>
    </div>
  )
}

export default Signup