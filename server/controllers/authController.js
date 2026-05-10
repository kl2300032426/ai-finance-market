import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { summarizeTransactions } from '../services/financeAnalyzer.js';

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET not configured')
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' })
}

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email
})

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email and password are required' })

    const normalizedEmail = String(email).toLowerCase().trim()
    const exists = await User.findOne({ email: normalizedEmail })
    if (exists) return res.status(400).json({ success: false, message: 'Email already in use' })

    const user = await User.create({ name: name.trim(), email: normalizedEmail, password })
    const token = generateToken(user._id)
    return res.status(201).json({ success: true, message: 'Account created', token, user: sanitizeUser(user) })
  } catch (err) {
    console.error('Signup error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}

export const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' })

    const normalizedEmail = String(email).toLowerCase().trim()
    const user = await User.findOne({ email: normalizedEmail }).select('+password')
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const matched = await user.matchPassword(password)
    if (!matched) return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const token = generateToken(user._id)
    return res.status(200).json({ success: true, message: 'Logged in', token, user: sanitizeUser(user) })
  } catch (err) {
    console.error('Login error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    return res.json({ success: true, user: sanitizeUser(user) })
  } catch (err) {
    console.error('GetMe error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}

export const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body
    if (!name || !email) return res.status(400).json({ success: false, message: 'Name and email are required' })

    const normalizedEmail = String(email).toLowerCase().trim()
    const conflict = await User.findOne({ email: normalizedEmail, _id: { $ne: req.userId } })
    if (conflict) return res.status(400).json({ success: false, message: 'Email already in use' })

    const updated = await User.findByIdAndUpdate(req.userId, { name: name.trim(), email: normalizedEmail, updatedAt: Date.now() }, { new: true })
    return res.json({ success: true, message: 'Profile updated', user: sanitizeUser(updated), data: sanitizeUser(updated) })
  } catch (err) {
    console.error('UpdateProfile error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Current and new password are required' })
    if (newPassword.length < 6) return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' })

    const user = await User.findById(req.userId).select('+password')
    if (!user) return res.status(401).json({ success: false, message: 'Not authorized' })

    const matched = await user.matchPassword(currentPassword)
    if (!matched) return res.status(401).json({ success: false, message: 'Current password is incorrect' })

    user.password = newPassword
    await user.save()
    return res.json({ success: true, message: 'Password updated' })
  } catch (err) {
    console.error('ChangePassword error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}

export const getAccountStats = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.userId })
    const budget = await Budget.findOne({ userId: req.userId })
    const summary = summarizeTransactions ? summarizeTransactions(transactions, budget) : {
      transactionCount: transactions.length,
      totalIncome: transactions.filter(t => t.type === 'income').reduce((s, t) => s + (t.amount || 0), 0),
      totalExpense: transactions.filter(t => t.type === 'expense').reduce((s, t) => s + (t.amount || 0), 0),
      savings: 0,
      budgetRemaining: budget ? (budget.monthlyBudget || 0) : null
    }
    return res.json({ success: true, data: summary })
  } catch (err) {
    console.error('getAccountStats error', err)
    return res.status(500).json({ success: false, message: err.message || 'Server error' })
  }
}