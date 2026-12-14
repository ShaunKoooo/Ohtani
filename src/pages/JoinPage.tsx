import { useCallback, useState } from 'react'
import { Card, Input, Button, Typography, Space, Tag, message, Alert } from 'antd'
import { UserOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { employeeApi, exchangeApi } from '../services/api'
import MyStatus from '../components/MyStatus'
import TurnstileWidget from '../components/TurnstileWidget'
import { TURNSTILE_SITE_KEY } from '../utils/turnstile'
import { THEME, STORAGE_KEY } from '../theme'

const { Title, Text, Paragraph } = Typography

type Step = 'input' | 'confirm' | 'done'

interface PendingEmployee {
  name: string
  employeeId: string
  tableNumber?: string | null
  checkinTicket: string
}

const normalizeId = (id: string) => id.trim().toUpperCase()

function JoinPage() {
  const savedId = localStorage.getItem(STORAGE_KEY)
  const [step, setStep] = useState<Step>(savedId ? 'done' : 'input')
  const [myId, setMyId] = useState<string | null>(savedId)
  const [employeeId, setEmployeeId] = useState('')
  const [loading, setLoading] = useState(false)
  const [pending, setPending] = useState<PendingEmployee | null>(null)
  const [hasGift, setHasGift] = useState<boolean | null>(null)
  const [giftOpen, setGiftOpen] = useState(true)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileReset, setTurnstileReset] = useState(0)
  const needsTurnstile = !!TURNSTILE_SITE_KEY && !turnstileToken

  const finish = (id: string) => {
    localStorage.setItem(STORAGE_KEY, id)
    setMyId(id)
    setStep('done')
  }

  // 第一步：查詢員工資料（不執行報到）
  const handleQuery = async () => {
    const id = normalizeId(employeeId)
    if (!id) {
      message.warning('請輸入員工編號')
      return
    }
    if (needsTurnstile) {
      message.warning('請先完成人機驗證')
      return
    }
    setLoading(true)
    try {
      const response = await employeeApi.getEmployee(id, turnstileToken)
      if (!response.success) {
        message.error(response.error || '查詢失敗')
        return
      }
      const employee = response.employee

      if (employee.hasCheckedIn) {
        message.info('您已經報到過了')
        finish(employee.employeeId)
        return
      }

      // 交換禮物是否還能登記
      try {
        const state = await exchangeApi.getState()
        setGiftOpen(state.phase === 'collecting')
      } catch {
        setGiftOpen(true) // 查不到狀態時先讓他選，後端會再擋
      }

      setPending({ ...employee, checkinTicket: response.checkinTicket })
      setHasGift(null)
      setStep('confirm')
    } catch (error: any) {
      message.error(error?.response?.data?.error || '查詢失敗，請稍後再試')
    } finally {
      // 人機驗證 token 只能用一次，查完（不論成功失敗）都要換新的
      setTurnstileReset((n) => n + 1)
      setLoading(false)
    }
  }

  // 第二步：確認報到
  const handleConfirm = async () => {
    if (!pending) return
    if (giftOpen && hasGift === null) {
      message.warning('請選擇是否有帶交換禮物')
      return
    }
    setLoading(true)
    try {
      const response = await employeeApi.checkin(pending.employeeId, giftOpen && hasGift === true, pending.checkinTicket)
      if (!response.success) {
        message.error(response.error || '報到失敗')
        return
      }
      if (hasGift && response.giftClosed) {
        message.warning('交換禮物登記已截止，本次以未參加交換禮物報到')
      } else {
        message.success('報到成功！')
      }
      finish(response.employee.employeeId)
    } catch (error: any) {
      message.error(error?.response?.data?.error || '報到失敗，請稍後再試')
      // 報到票過期：回到輸入員工編號重新驗證
      if (error?.response?.status === 403) {
        setPending(null)
        setTurnstileToken(null)
        setStep('input')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSwitchUser = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setMyId(null)
    setPending(null)
    setEmployeeId('')
    setTurnstileToken(null)
    setStep('input')
  }, [])

  const primaryButtonStyle = {
    background: THEME.primary,
    borderColor: THEME.primary,
    color: 'white',
    height: 50,
    fontSize: 18,
    fontWeight: 'bold' as const,
  }

  const giftOption = (value: boolean, label: string, sub: string) => {
    const selected = hasGift === value
    return (
      <div
        role="button"
        onClick={() => setHasGift(value)}
        style={{
          flex: 1,
          padding: '16px 8px',
          borderRadius: 12,
          cursor: 'pointer',
          border: `2px solid ${selected ? (value ? THEME.primary : THEME.green) : '#d9d9d9'}`,
          background: selected ? (value ? '#FDECEE' : '#E8F5EE') : 'white',
          transition: 'all 0.15s',
        }}
      >
        <div style={{ fontSize: 28 }}>{value ? '🎁' : '🙌'}</div>
        <div style={{ fontWeight: 'bold', fontSize: 16, color: selected ? THEME.primary : '#333' }}>{label}</div>
        <div style={{ fontSize: 12, color: THEME.muted }}>{sub}</div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: `linear-gradient(160deg, ${THEME.bg} 0%, ${THEME.bgLight} 100%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* 裝飾：雪花點點 */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 2px, transparent 2px)',
        backgroundSize: '36px 36px',
        pointerEvents: 'none',
      }} />

      <Card
        style={{
          maxWidth: 480,
          width: '100%',
          borderRadius: 24,
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
          border: `4px solid ${THEME.gold}`,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {step === 'input' && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ fontSize: 72, lineHeight: 1, marginBottom: 16 }}>🎄</div>
            <Title level={2} style={{ color: THEME.primary, marginBottom: 8 }}>Cofit 聖誕派對</Title>
            <Paragraph style={{ color: THEME.muted, marginBottom: 28, fontSize: 16 }}>
              請輸入您的員工編號完成報到
            </Paragraph>

            <Input
              size="large"
              placeholder="員工編號（例：C0104）"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
              onPressEnter={handleQuery}
              prefix={<UserOutlined />}
              disabled={loading}
              autoCapitalize="characters"
              style={{ marginBottom: 16, fontSize: 18 }}
            />

            <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />

            <Button size="large" block onClick={handleQuery} loading={loading} disabled={needsTurnstile} style={needsTurnstile ? { height: 50, fontSize: 18 } : primaryButtonStyle}>
              下一步
            </Button>
          </div>
        )}

        {step === 'confirm' && pending && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <Title level={3} style={{ color: THEME.primary, marginBottom: 16 }}>請確認您的資料</Title>

            <div style={{
              background: '#fafafa',
              border: '1px solid #eee',
              borderRadius: 12,
              padding: 16,
              marginBottom: 20,
            }}>
              <Text strong style={{ fontSize: 22, display: 'block' }}>{pending.name}</Text>
              <Tag style={{ marginTop: 8, fontSize: 14, padding: '2px 12px', background: THEME.primary, color: 'white', border: 'none' }}>
                {pending.employeeId}
              </Tag>
            </div>

            {giftOpen ? (
              <>
                <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 12 }}>
                  今天有帶交換禮物嗎？
                </Text>
                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  {giftOption(true, '有帶', '參加交換禮物')}
                  {giftOption(false, '沒帶', '不參加交換')}
                </div>
              </>
            ) : (
              <Alert
                type="warning"
                showIcon
                style={{ marginBottom: 24, textAlign: 'left' }}
                title="交換禮物登記已截止"
                description="現在報到將不參加交換禮物，仍可參加加碼抽獎。"
              />
            )}

            <Space orientation="vertical" style={{ width: '100%' }} size="middle">
              <Button
                size="large"
                block
                onClick={handleConfirm}
                loading={loading}
                icon={<CheckCircleOutlined />}
                disabled={giftOpen && hasGift === null}
                style={giftOpen && hasGift === null ? { height: 50, fontSize: 18 } : primaryButtonStyle}
              >
                確認報到
              </Button>
              <Button size="large" block onClick={handleSwitchUser} disabled={loading} style={{ height: 50, fontSize: 16 }}>
                返回修改
              </Button>
            </Space>
          </div>
        )}

        {step === 'done' && myId && (
          <MyStatus employeeId={myId} onSwitchUser={handleSwitchUser} />
        )}
      </Card>
    </div>
  )
}

export default JoinPage
