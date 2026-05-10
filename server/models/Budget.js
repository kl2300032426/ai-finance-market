import mongoose from 'mongoose'

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    category: {
      type: String,
      enum: ['Salary', 'Freelance', 'Food', 'Rent', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Investments', 'Other'],
      required: true
    },
    limit: {
      type: Number,
      required: true,
      min: 0
    },
    spent: {
      type: Number,
      default: 0,
      min: 0
    },
    month: {
      type: String,
      required: true
    },
    notes: String,
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
)

// Compound indexes for querying
budgetSchema.index({ userId: 1, month: 1 })
budgetSchema.index({ userId: 1, category: 1 })

export default mongoose.model('Budget', budgetSchema)