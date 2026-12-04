export type Gender = 'M' | 'F'

// 人員型別
export interface Employee {
  id: number
  employeeId: string
  name: string
  department?: string
  hireDate?: string
  gender?: Gender | null
  area?: string | null
  tableNumber?: string | null
  hasCheckedIn?: boolean
  checkedInAt?: string
  hasGift?: boolean
  giftNumber?: number | null
  hasDrawn?: boolean
  prize?: { name: string; value: number } | null
  createdAt: string
}

// 報到回應型別
export interface CheckinResponse {
  success: boolean
  message?: string
  error?: string
  giftClosed?: boolean
  employee?: {
    name: string
    employeeId: string
    area?: string | null
    tableNumber?: string | null
    hasGift?: boolean
    giftNumber?: number | null
  }
}

// API 回應型別
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// ========== 交換禮物 ==========

export type ExchangePhase = 'collecting' | 'locked' | 'matched' | 'revealGift' | 'revealGiver'

export const EXCHANGE_PHASE_ORDER: ExchangePhase[] = [
  'collecting',
  'locked',
  'matched',
  'revealGift',
  'revealGiver',
]

export function phaseAtLeast(phase: ExchangePhase | undefined, target: ExchangePhase) {
  if (!phase) return false
  return EXCHANGE_PHASE_ORDER.indexOf(phase) >= EXCHANGE_PHASE_ORDER.indexOf(target)
}

export interface ExchangeState {
  phase: ExchangePhase
  version: number
  updatedAt: string
  giftCount: number
}

export interface ExchangePerson {
  employeeId: string
  name: string
  area?: string | null
  tableNumber?: string | null
}

export interface ExchangeResult {
  giftNumber: number
  giver: ExchangePerson
  receiver: ExchangePerson
}

// ========== 抽獎 ==========

export type Audience = 'all' | 'gift' | 'noGift'
export type GenderFilter = 'any' | Gender

export interface DrawFilter {
  audience: Audience
  gender: GenderFilter
}

export interface Prize {
  id: number
  name: string
  value?: number
  sponsor?: string | null
  quantity: number
  remaining: number
  audience: Audience
  gender: GenderFilter
  sortOrder?: number
}

export interface DrawRecord {
  id?: number
  employee: {
    id: string
    name: string
    department?: string | null
    area?: string | null
    tableNumber?: string | null
    gender?: Gender | null
  }
  prize: {
    id: number
    name: string
    sponsor?: string | null
  }
  drawnAt: string
}

// ========== 手機「我的頁面」 ==========

export interface MeResponse {
  success: boolean
  phase: ExchangePhase
  version: number
  employee: {
    name: string
    employeeId?: string
    area?: string | null
    tableNumber?: string | null
    hasCheckedIn?: boolean
    hasGift: boolean
    giftNumber?: number | null
  }
  exchange: {
    receivedGiftNumber: number
    giverName?: string | null
  } | null
  prize: {
    name: string
    sponsor?: string | null
    drawnAt: string
  } | null
}

export const AUDIENCE_LABEL: Record<Audience, string> = {
  all: '全員（已報到）',
  gift: '有帶交換禮物',
  noGift: '沒帶交換禮物',
}

export const GENDER_FILTER_LABEL: Record<GenderFilter, string> = {
  any: '不限',
  M: '男',
  F: '女',
}
