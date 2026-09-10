// 人員型別
export interface Employee {
  id: number
  employeeId: string
  name: string
  department?: string
  hireDate?: string
  tableNumber?: string | null
  hasCheckedIn?: boolean
  checkedInAt?: string
  createdAt: string
}

// 報到回應型別
export interface CheckinResponse {
  success: boolean
  message?: string
  error?: string
  employee?: {
    name: string
    employeeId: string
    hireDate: string
    department: string
    tableNumber?: string | null
  }
}

// API 回應型別
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}
