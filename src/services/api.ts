import axios from 'axios'
import type { DrawFilter, Prize } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// ========== 管理員登入 token ==========
// 密碼只存在後端；登入後拿到有期限的 token，存在 sessionStorage（關分頁即失效）

const TOKEN_KEY = 'ohtani_admin_token'
export const AUTH_EXPIRED_EVENT = 'ohtani:auth-expired'

export const adminAuth = {
  getToken: () => sessionStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

api.interceptors.request.use((config) => {
  const token = adminAuth.getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 登入請求本身的 401 是「密碼錯誤」，不是 token 過期
    if (error.response?.status === 401 && !error.config?.url?.includes('/admin/login')) {
      adminAuth.clear()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    return Promise.reject(error)
  }
)

export const adminApi = {
  login: async (password: string) => {
    const response = await api.post('/admin/login', { password })
    adminAuth.setToken(response.data.token)
    return response.data
  },
  verify: async () => (await api.get('/admin/verify')).data,
  logout: () => adminAuth.clear(),
}

// ========== 人員管理 ==========

export const employeeApi = {
  // 查詢單一人員資訊（不執行報到）
  // turnstileToken：報到頁的人機驗證 token（一次性）；回傳的 checkinTicket 報到時要帶回去
  getEmployee: async (employeeId: string, turnstileToken?: string | null) => {
    const response = await api.get(`/employees/${employeeId}`, {
      headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined,
    })
    return response.data
  },

  // 報到（hasGift：是否有帶交換禮物；ticket：查詢時拿到的 checkinTicket）
  checkin: async (employeeId: string, hasGift: boolean, ticket: string) => {
    const response = await api.post('/checkin', { employeeId, hasGift, ticket })
    return response.data
  },

  // 取消單一人員報到（測試／現場修正）
  cancelCheckin: async (employeeId: string) => {
    const response = await api.delete(`/checkin/${employeeId}`)
    return response.data
  },

  // 刪除人員（用資料庫 id）
  remove: async (id: number) => {
    const response = await api.delete(`/employees/${id}`)
    return response.data
  },

  // 後台補登／取消交換禮物
  setGift: async (employeeId: string, hasGift: boolean) => {
    const response = await api.patch(`/employees/${employeeId}/gift`, { hasGift })
    return response.data
  },

  // 手機「我的頁面」
  getMe: async (employeeId: string) => {
    const response = await api.get(`/me/${employeeId}`)
    return response.data
  },

  // 一鍵全員報到
  checkinAll: async () => {
    const response = await api.post('/checkin/all')
    return response.data
  },

  // 取得所有人員
  getAll: async () => {
    const response = await api.get('/employees')
    return response.data
  },

  // 新增單一人員
  create: async (employee: {
    employeeId: string
    name: string
    area?: string
    hireDate?: string
    gender?: 'M' | 'F'
    tableNumber?: string
  }) => {
    const response = await api.post('/employees', employee)
    return response.data
  },

  // 上傳 CSV 檔案批次匯入
  uploadCSV: async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/employees/upload-csv', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }
}

// ========== 交換禮物 ==========

export const exchangeApi = {
  getState: async () => (await api.get('/exchange/state')).data,
  lock: async () => (await api.post('/exchange/lock')).data,
  unlock: async () => (await api.post('/exchange/unlock')).data,
  match: async (force = false) => (await api.post('/exchange/match', { force })).data,
  reveal: async (phase: 'revealGift' | 'revealGiver') =>
    (await api.post('/exchange/reveal', { phase })).data,
  reset: async () => (await api.post('/exchange/reset')).data,
  getResults: async () => (await api.get('/exchange/results')).data,
}

// ========== 加碼抽獎 ==========

type PrizeInput = Pick<Prize, 'name' | 'quantity' | 'audience' | 'gender'> & {
  sponsor?: string
  sortOrder?: number
}

export const prizeApi = {
  getAll: async () => (await api.get('/prizes')).data,
  create: async (prize: PrizeInput) => (await api.post('/prizes', prize)).data,
  update: async (id: number, prize: PrizeInput) => (await api.put(`/prizes/${id}`, prize)).data,
  remove: async (id: number) => (await api.delete(`/prizes/${id}`)).data,
}

export const drawApi = {
  batch: async (prizeId: number, count: number, filter: DrawFilter) =>
    (await api.post('/draw/batch', { prizeId, count, filter })).data,
  eligibleCount: async (filter: DrawFilter) =>
    (await api.get('/draw/eligible-count', { params: filter })).data,
  getRecords: async () => (await api.get('/draw/records')).data,
  // 清除中獎紀錄：給 prizeId 只清該獎項，不給清全部
  reset: async (prizeId?: number) => (await api.post('/draw/reset', prizeId ? { prizeId } : {})).data,
  // 撤銷單筆中獎紀錄
  removeRecord: async (id: number) => (await api.delete(`/draw/records/${id}`)).data,
}

// ========== 系統管理 ==========

export const systemApi = {
  // 重置報到狀態（保留人員資料）
  reset: async () => {
    const response = await api.post('/reset', { confirm: true })
    return response.data
  },

  // 完全重置（刪除所有資料）
  resetAll: async () => {
    const response = await api.post('/reset/all', { confirm: 'DELETE_ALL' })
    return response.data
  },

  // 健康檢查
  health: async () => {
    const response = await api.get('/health', {
      baseURL: import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001'
    })
    return response.data
  }
}

export default api
