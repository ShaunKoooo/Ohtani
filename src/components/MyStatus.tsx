import { useEffect, useRef, useState } from 'react'
import { Button, Spin, Typography, message } from 'antd'
import { employeeApi } from '../services/api'
import type { MeResponse } from '../types'
import { THEME } from '../theme'
import { isNamedTable } from '../utils'

const { Title, Text } = Typography

const POLL_MS = 4000

interface Props {
  employeeId: string
  onSwitchUser: () => void
}

const box = (bg: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
  background: bg,
  borderRadius: 16,
  padding: '20px 16px',
  marginTop: 16,
  textAlign: 'center',
  ...extra,
})

function MyStatus({ employeeId, onSwitchUser }: Props) {
  const [me, setMe] = useState<MeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const prev = useRef<MeResponse | null>(null)

  useEffect(() => {
    let alive = true

    const load = async () => {
      try {
        const data: MeResponse = await employeeApi.getMe(employeeId)
        if (!alive || !data.success) return

        // 後台取消了報到：回到輸入員編畫面
        if (data.employee.hasCheckedIn === false) {
          message.info('報到狀態已被重置，請重新報到')
          onSwitchUser()
          return
        }

        const before = prev.current

        // 有新消息時提醒（第一次載入不提醒）
        if (before) {
          const notify = (text: string) => {
            message.success({ content: text, duration: 5 })
            navigator.vibrate?.(300)
          }
          if (!before.exchange && data.exchange) {
            notify(`🎁 你拿到 ${data.exchange.receivedGiftNumber} 號禮物！`)
          } else if (!before.exchange?.giverName && data.exchange?.giverName) {
            notify(`🎄 送禮人揭曉：${data.exchange.giverName}`)
          }
          if (!before.prize && data.prize) {
            notify(`🎉 恭喜抽中 ${data.prize.name}！`)
          }
        }

        prev.current = data
        setMe(data)
        setError(null)
      } catch (err: any) {
        if (!alive) return
        if (err?.response?.status === 404) {
          setError('找不到這個員工編號，請重新輸入')
        }
        // 其他錯誤（網路不穩）保留畫面，下一輪再試
      }
    }

    load()
    const timer = setInterval(load, POLL_MS)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [employeeId, onSwitchUser])

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: 24 }}>
        <Text type="danger" style={{ fontSize: 16 }}>{error}</Text>
        <div style={{ marginTop: 16 }}>
          <Button onClick={onSwitchUser}>重新輸入</Button>
        </div>
      </div>
    )
  }

  if (!me) {
    return <div style={{ textAlign: 'center', padding: 48 }}><Spin size="large" /></div>
  }

  const { employee, exchange, prize, phase } = me

  return (
    <div>
      <div style={{ textAlign: 'center' }}>
        <Text style={{ color: THEME.green, fontWeight: 'bold' }}>✅ 已完成報到</Text>
        <Title level={2} style={{ margin: '8px 0 0', color: THEME.primary }}>{employee.name}</Title>
      </div>

      {/* 桌號 */}
      {employee.tableNumber ? (
        <div style={box(THEME.green, { color: 'white' })}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 15 }}>
            {employee.area ? `${employee.area}｜用餐桌號` : '用餐桌號'}
          </Text>
          <div style={{ fontSize: 56, fontWeight: 'bold', lineHeight: 1.1, color: 'white' }}>
            {employee.tableNumber}
            {!isNamedTable(employee.tableNumber) && <span style={{ fontSize: 20, marginLeft: 4 }}>桌</span>}
          </div>
        </div>
      ) : (
        <div style={box('#fff7e6', { border: '2px solid #faad14' })}>
          <Text style={{ color: '#ad6800', fontWeight: 'bold' }}>尚未安排桌號，請洽現場工作人員</Text>
        </div>
      )}

      {/* 加碼抽獎中獎 */}
      {prize && (
        <div style={box(THEME.gold, { color: 'white', boxShadow: '0 8px 24px rgba(212,160,23,0.45)' })}>
          <div style={{ fontSize: 15, opacity: 0.9 }}>🎉 恭喜你抽中</div>
          <div style={{ fontSize: 28, fontWeight: 'bold', margin: '4px 0' }}>{prize.name}</div>
          {prize.sponsor && <div style={{ fontSize: 14, opacity: 0.9 }}>由 {prize.sponsor} 提供</div>}
          <div style={{ fontSize: 13, marginTop: 8, opacity: 0.9 }}>請至台前領獎</div>
        </div>
      )}

      {/* 交換禮物 */}
      {employee.hasGift ? (
        <>
          {exchange ? (
            <div style={box(THEME.primary, { color: 'white', boxShadow: '0 8px 24px rgba(139,16,32,0.4)' })}>
              <div style={{ fontSize: 15, opacity: 0.9 }}>🎁 你拿到的交換禮物</div>
              <div style={{ fontSize: 72, fontWeight: 'bold', lineHeight: 1.1 }}>
                {exchange.receivedGiftNumber}<span style={{ fontSize: 22, marginLeft: 4 }}>號</span>
              </div>
              {exchange.giverName ? (
                <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(255,255,255,0.15)', borderRadius: 10 }}>
                  <div style={{ fontSize: 13, opacity: 0.85 }}>這份禮物是</div>
                  <div style={{ fontSize: 24, fontWeight: 'bold' }}>{exchange.giverName}</div>
                  <div style={{ fontSize: 13, opacity: 0.85 }}>送的，記得去說聲謝謝 🎄</div>
                </div>
              ) : (
                <div style={{ fontSize: 14, marginTop: 8, opacity: 0.9 }}>
                  請到禮物區領取 {exchange.receivedGiftNumber} 號禮物<br />送禮人稍後揭曉…
                </div>
              )}
            </div>
          ) : (
            <div style={box(THEME.goldSoft, { border: `2px dashed ${THEME.gold}` })}>
              <div style={{ color: THEME.primary, fontSize: 15 }}>你帶來的禮物編號</div>
              <div style={{ fontSize: 56, fontWeight: 'bold', color: THEME.primary, lineHeight: 1.1 }}>
                {employee.giftNumber}<span style={{ fontSize: 20, marginLeft: 4 }}>號</span>
              </div>
              <div style={{ color: THEME.muted, fontSize: 13, marginTop: 8 }}>
                請把禮物交給報到處，貼上 {employee.giftNumber} 號貼紙
              </div>
              <div style={{ color: THEME.primary, fontSize: 14, marginTop: 12, fontWeight: 'bold' }}>
                {phase === 'matched' ? '🎲 配對完成，等待台上公開…' : '⏳ 交換禮物配對尚未開始'}
              </div>
            </div>
          )}
        </>
      ) : (
        <div style={box('#f5f5f5')}>
          <Text style={{ color: THEME.muted }}>本次未參加交換禮物</Text>
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <Text style={{ color: THEME.muted, fontSize: 12, display: 'block', marginBottom: 8 }}>
          請保持此頁面開啟，結果公布時會自動更新
        </Text>
        <Button type="link" size="small" onClick={onSwitchUser}>不是我？重新輸入員編</Button>
      </div>
    </div>
  )
}

export default MyStatus
