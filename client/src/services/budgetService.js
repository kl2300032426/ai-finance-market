import API from './api'

export const createBudget = (data) => API.post('/budget', data)

export const getBudgets = (query = {}) => {
  const params = new URLSearchParams(query).toString()
  return API.get(`/budget${params ? '?' + params : ''}`)
}

export const updateBudget = (id, data) => API.put(`/budget/${id}`, data)

export const deleteBudget = (id) => API.delete(`/budget/${id}`)
