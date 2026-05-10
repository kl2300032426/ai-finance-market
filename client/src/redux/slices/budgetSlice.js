import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import * as budgetService from '../../services/budgetService'

const getError = (error) => error.response?.data?.message || error.message || 'Something went wrong'

export const fetchBudgets = createAsyncThunk('budget/fetchBudgets', async (query = {}, { rejectWithValue }) => {
  try {
    const response = await budgetService.getBudgets(query)
    return response.data
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

export const saveBudget = createAsyncThunk('budget/saveBudget', async (data, { rejectWithValue }) => {
  try {
    // If has id, it's an update
    if (data.id) {
      const response = await budgetService.updateBudget(data.id, data)
      return { ...response.data, isNew: false }
    } else {
      const response = await budgetService.createBudget(data)
      return { ...response.data, isNew: true }
    }
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

export const removeBudgetById = createAsyncThunk('budget/removeBudgetById', async (id, { rejectWithValue }) => {
  try {
    await budgetService.deleteBudget(id)
    return id
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

const initialState = {
  budgets: [],
  pagination: { page: 1, limit: 10, total: 0, pages: 1 },
  loading: false,
  error: '',
  filters: { month: null, category: 'All Categories' },
  selectedBudget: null
}

const budgetSlice = createSlice({
  name: 'budget',
  initialState,
  reducers: {
    setBudgets: (state, action) => {
      state.budgets = action.payload
    },
    setLoading: (state, action) => {
      state.loading = action.payload
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    setSelectedBudget: (state, action) => {
      state.selectedBudget = action.payload
    },
    addBudget: (state, action) => {
      state.budgets.unshift(action.payload)
    },
    updateBudget: (state, action) => {
      const idx = state.budgets.findIndex((b) => b._id === action.payload._id)
      if (idx !== -1) state.budgets[idx] = action.payload
    },
    removeBudget: (state, action) => {
      state.budgets = state.budgets.filter((b) => b._id !== action.payload)
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch budgets
      .addCase(fetchBudgets.pending, (state) => {
        state.loading = true
        state.error = ''
      })
      .addCase(fetchBudgets.fulfilled, (state, action) => {
        state.loading = false
        state.budgets = action.payload.data || []
        state.pagination = action.payload.pagination || initialState.pagination
      })
      .addCase(fetchBudgets.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Save budget
      .addCase(saveBudget.fulfilled, (state, action) => {
        if (action.payload.isNew) {
          state.budgets.unshift(action.payload.data)
        } else {
          const idx = state.budgets.findIndex((b) => b._id === action.payload.data._id)
          if (idx !== -1) state.budgets[idx] = action.payload.data
        }
      })
      .addCase(saveBudget.rejected, (state, action) => {
        state.error = action.payload
      })
      // Remove budget
      .addCase(removeBudgetById.fulfilled, (state, action) => {
        state.budgets = state.budgets.filter((b) => b._id !== action.payload)
      })
      .addCase(removeBudgetById.rejected, (state, action) => {
        state.error = action.payload
      })
  }
})

export const { setBudgets, setLoading, setFilters, setSelectedBudget, addBudget, updateBudget, removeBudget } =
  budgetSlice.actions

export default budgetSlice.reducer