import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// ========== 人員管理 ==========

export const employeeApi = {
  // 查詢單一人員資訊（不執行報到）
  getEmployee: async (employeeId: string) => {
    const response = await api.get(`/employees/${employeeId}`)
    return response.data
  },

  // 報到
  checkin: async (employeeId: string) => {
    const response = await api.post('/checkin', { employeeId })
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
    department?: string
    hireDate?: string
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
