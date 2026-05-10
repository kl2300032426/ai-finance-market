import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import * as authService from '../../services/authService'

// helper: extract a readable message from an axios/network error
const getError = (error) => error.response?.data?.message || error.message || 'Something went wrong'

// thunk: loginUser → calls authService.login, returns response.data, rejects with getError
export const loginUser = createAsyncThunk('auth/login', async (data, { rejectWithValue }) => {
  try {
    const res = await authService.login(data)
    return res.data
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

// thunk: signupUser → calls authService.signup, returns response.data, rejects with getError
export const signupUser = createAsyncThunk('auth/signup', async (data, { rejectWithValue }) => {
  try {
    const res = await authService.signup(data)
    return res.data
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

// thunk: refreshUser → calls authService.getMe, returns response.data.user, rejects with getError
export const refreshUser = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    const res = await authService.getMe()
    return res.data.user || res.data
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

// thunk: updateProfileThunk → calls authService.updateProfile, returns response.data.user, rejects with getError
export const updateProfileThunk = createAsyncThunk('auth/updateProfile', async (data, { rejectWithValue }) => {
  try {
    const res = await authService.updateProfile(data)
    return res.data.user || res.data
  } catch (error) {
    return rejectWithValue(getError(error))
  }
})

// read raw user JSON from localStorage (may be null)
const storedUser = localStorage.getItem('user')

// parseStoredUser() → safely JSON.parse storedUser; on failure remove it and return null
const parseStoredUser = () => {
  if (!storedUser) return null
  try {
    return JSON.parse(storedUser)
  } catch (e) {
    localStorage.removeItem('user')
    return null
  }
}

const initialState = {
  user: parseStoredUser(),
  token: localStorage.getItem('token') || null,
  loading: false,
  error: '',
  isAuthenticated: !!localStorage.getItem('token')
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // setLoading(state, action) → set state.loading = action.payload
    setLoading: (state, action) => {
      state.loading = action.payload
    },

    // setUser(state, action) → set user/token/isAuthenticated; persist token & user to localStorage
    setUser: (state, action) => {
      state.user = action.payload.user || action.payload
      state.token = action.payload.token || state.token
      state.isAuthenticated = !!state.token
      if (state.token) localStorage.setItem('token', state.token)
      if (state.user) localStorage.setItem('user', JSON.stringify(state.user))
    },

    // updateUser(state, action) → replace user, mark authenticated, persist user to localStorage
    updateUser: (state, action) => {
      state.user = action.payload
      if (state.user) localStorage.setItem('user', JSON.stringify(state.user))
    },

    // logout(state) → clear user/token/isAuthenticated/error and remove both from localStorage
    logout: (state) => {
      state.user = null
      state.token = null
      state.isAuthenticated = false
      state.loading = false
      state.error = ''
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
  },
  extraReducers: (builder) => {
    // loginUser:
    //   pending   → loading = true, clear error
    //   fulfilled → store user/token, mark authenticated, persist to localStorage
    //   rejected  → loading = false, error = action.payload
    //
    // signupUser:
    //   pending   → loading = true, clear error
    //   fulfilled → store user/token, mark authenticated, persist to localStorage
    //   rejected  → loading = false, error = action.payload
    //
    // refreshUser:
    //   fulfilled → set user, mark authenticated, persist user
    //   rejected  → clear user/token/auth, remove both from localStorage
    //
    // updateProfileThunk:
    //   fulfilled → set user and persist to localStorage
    // loginUser
    builder.addCase(loginUser.pending, (state) => {
      state.loading = true
      state.error = ''
    })
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.loading = false
      const payload = action.payload || {}
      const user = payload.user || payload
      const token = payload.token || payload.accessToken || state.token
      state.user = user
      state.token = token
      state.isAuthenticated = !!token
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
    })
    builder.addCase(loginUser.rejected, (state, action) => {
      state.loading = false
      state.error = action.payload || 'Login failed'
    })

    // signupUser
    builder.addCase(signupUser.pending, (state) => {
      state.loading = true
      state.error = ''
    })
    builder.addCase(signupUser.fulfilled, (state, action) => {
      state.loading = false
      const payload = action.payload || {}
      const user = payload.user || payload
      const token = payload.token || payload.accessToken || state.token
      state.user = user
      state.token = token
      state.isAuthenticated = !!token
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
    })
    builder.addCase(signupUser.rejected, (state, action) => {
      state.loading = false
      state.error = action.payload || 'Signup failed'
    })

    // refreshUser
    builder.addCase(refreshUser.fulfilled, (state, action) => {
      state.user = action.payload || null
      state.isAuthenticated = !!state.token
      if (state.user) localStorage.setItem('user', JSON.stringify(state.user))
    })
    builder.addCase(refreshUser.rejected, (state) => {
      state.user = null
      state.token = null
      state.isAuthenticated = false
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    })

    // updateProfileThunk
    builder.addCase(updateProfileThunk.fulfilled, (state, action) => {
      state.user = action.payload || state.user
      if (state.user) localStorage.setItem('user', JSON.stringify(state.user))
    })
  }
})

export const { setLoading, setUser, updateUser, logout } = authSlice.actions
export default authSlice.reducer