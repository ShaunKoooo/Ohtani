import { useState } from 'react'
import { Card, Input, Button, Typography, Space, Tag, message, Result, Descriptions } from 'antd'
import { UserOutlined, CheckCircleOutlined, TeamOutlined, FlagOutlined } from '@ant-design/icons'
import { employeeApi } from '../services/api'

const { Title, Text, Paragraph } = Typography

// 運動會配色
const THEME = {
  bg: '#0B3D91',        // 深藍底
  primary: '#0B3D91',
  accent: '#FF8C00',    // 活力橘
  accentSoft: '#FFF4E6',
  table: '#16A34A',     // 桌號綠
}

interface EmployeeInfoState {
  name: string
  employeeId: string
  hireDate: string
  department: string
  position: string
  roleType: 'A' | 'B' | 'C'
  tableNumber?: string | null
  hasDrawn: boolean
  hasCheckedIn?: boolean
}

function JoinPage() {
  const [employeeId, setEmployeeId] = useState('')
  const [joined, setJoined] = useState(false)
  const [loading, setLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfoState | null>(null)

  // 第一步：查詢員工資料（不執行報到）
  const handleQueryEmployee = async () => {
    if (!employeeId.trim()) {
      message.warning('請輸入員工編號')
      return
    }

    setLoading(true)

    try {
      const response = await employeeApi.getEmployee(employeeId.toUpperCase())

      if (!response.success) {
        message.error(response.error || '查詢失敗')
        setLoading(false)
        return
      }

      const employee = response.employee

      // 已報到過：直接顯示桌號結果頁
      if (employee.hasCheckedIn) {
        message.info('您已經報到過了，以下是您的桌號')
        setEmployeeInfo(employee)
        setJoined(true)
        setLoading(false)
        return
      }

      // 顯示確認頁面
      setEmployeeInfo(employee)
      setConfirming(true)
      setLoading(false)

    } catch (error: any) {
      console.error('Query error:', error)
      const errorMsg = error?.response?.data?.error || '查詢失敗，請稍後再試'
      message.error(errorMsg)
      setLoading(false)
    }
  }

  // 第二步：確認報到
  const handleConfirmCheckin = async () => {
    if (!employeeInfo) return

    setLoading(true)

    try {
      const response = await employeeApi.checkin(employeeInfo.employeeId)

      if (!response.success) {
        message.error(response.error || '報到失敗')
        setLoading(false)
        return
      }

      setEmployeeInfo(response.employee)
      setJoined(true)
      setConfirming(false)
      setLoading(false)
      message.success('報到成功！')

    } catch (error: any) {
      console.error('Checkin error:', error)
      const errorMsg = error?.response?.data?.error || '報到失敗，請稍後再試'
      message.error(errorMsg)
      setLoading(false)
    }
  }

  // 取消確認，返回輸入頁面
  const handleCancelConfirm = () => {
    setConfirming(false)
    setEmployeeInfo(null)
  }

  const handleReset = () => {
    setJoined(false)
    setConfirming(false)
    setEmployeeInfo(null)
    setEmployeeId('')
  }

  const primaryButtonStyle = {
    background: THEME.accent,
    borderColor: THEME.accent,
    color: 'white',
    height: 50,
    fontSize: 18,
    fontWeight: 'bold' as const
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: `linear-gradient(160deg, ${THEME.bg} 0%, #1E5BC6 100%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* 裝飾：跑道線條 */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '100%',
        backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 80px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        top: '-100px',
        right: '-100px',
        width: '300px',
        height: '300px',
        borderRadius: '50%',
        background: 'rgba(255, 140, 0, 0.18)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-150px',
        left: '-150px',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.06)',
        pointerEvents: 'none'
      }} />

      <Card
        style={{
          maxWidth: 500,
          width: '100%',
          borderRadius: 24,
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
          border: `4px solid ${THEME.accent}`,
          position: 'relative',
          zIndex: 1
        }}
      >
        {!joined && !confirming ? (
          // 第一步：輸入員工編號
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{
              width: 120,
              height: 120,
              margin: '0 auto 30px',
              background: THEME.accent,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(255, 140, 0, 0.4)'
            }}>
              <FlagOutlined style={{ fontSize: 60, color: 'white' }} />
            </div>

            <Title level={2} style={{ color: THEME.primary, marginBottom: 8 }}>Cofit 第一屆運動會</Title>
            <Paragraph style={{ color: '#666', marginBottom: 32, fontSize: 16 }}>
              請輸入您的員工編號完成報到並查看用餐桌號
            </Paragraph>

            <Input
              size="large"
              placeholder="員工編號(C0104)"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
              onPressEnter={handleQueryEmployee}
              prefix={<UserOutlined />}
              disabled={loading}
              style={{ marginBottom: 16, fontSize: 18 }}
            />

            <Button
              size="large"
              block
              onClick={handleQueryEmployee}
              loading={loading}
              icon={<CheckCircleOutlined />}
              style={primaryButtonStyle}
            >
              {loading ? '查詢中...' : '下一步'}
            </Button>

            <div style={{ marginTop: 24, padding: 16, background: THEME.accentSoft, borderRadius: 8, border: `1px solid ${THEME.accent}` }}>
              <Text style={{ fontSize: 13, color: THEME.primary }}>
                🍱 報到後會顯示您的用餐桌號，請依桌號入座
              </Text>
            </div>
          </div>
        ) : confirming && employeeInfo ? (
          // 第二步：確認頁面
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{
              width: 100,
              height: 100,
              margin: '0 auto 24px',
              background: THEME.accent,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(255, 140, 0, 0.4)'
            }}>
              <UserOutlined style={{ fontSize: 50, color: 'white' }} />
            </div>

            <Title level={2} style={{ color: THEME.primary, marginBottom: 8 }}>請確認您的資料</Title>
            <Paragraph style={{ color: '#666', marginBottom: 24, fontSize: 14 }}>
              確認無誤後，請按下「確認報到」按鈕
            </Paragraph>

            <div style={{
              background: '#f5f5f5',
              border: '2px solid #d9d9d9',
              borderRadius: 12,
              padding: 24,
              marginBottom: 24,
              textAlign: 'left'
            }}>
              <Descriptions column={1} size="middle" labelStyle={{ fontWeight: 'bold', color: THEME.primary }}>
                <Descriptions.Item label="姓名">
                  <Text strong style={{ fontSize: 16 }}>{employeeInfo.name}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="員工編號">
                  <Tag style={{
                    fontSize: 14,
                    padding: '4px 12px',
                    background: THEME.primary,
                    color: 'white',
                    border: 'none'
                  }}>
                    {employeeInfo.employeeId}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={<><TeamOutlined /> 部門</>}>
                  <Text>{employeeInfo.department}</Text>
                </Descriptions.Item>
              </Descriptions>
            </div>

            <Space style={{ width: '100%', display: 'flex', flexDirection: 'column' }} size="middle">
              <Button
                size="large"
                block
                onClick={handleConfirmCheckin}
                loading={loading}
                icon={<CheckCircleOutlined />}
                style={primaryButtonStyle}
              >
                {loading ? '報到中...' : '✓ 確認報到'}
              </Button>

              <Button
                size="large"
                block
                onClick={handleCancelConfirm}
                disabled={loading}
                style={{ height: 50, fontSize: 16 }}
              >
                返回修改
              </Button>
            </Space>
          </div>
        ) : (
          // 報到成功 / 已報到：顯示桌號
          <div style={{ textAlign: 'center' }}>
            <Result
              status="success"
              icon={<CheckCircleOutlined style={{ color: THEME.table, fontSize: 80 }} />}
              title={<Title level={2} style={{ color: THEME.primary, margin: 0 }}>報到成功！</Title>}
              subTitle={
                <div>
                  <div style={{ marginBottom: 20, marginTop: 16 }}>
                    <Title level={3} style={{ margin: 0, color: THEME.primary }}>{employeeInfo?.name}</Title>
                    <Space style={{ marginTop: 12 }} size="middle" wrap>
                      <Tag style={{
                        fontSize: 16,
                        padding: '6px 16px',
                        background: THEME.primary,
                        color: 'white',
                        border: 'none'
                      }}>
                        {employeeInfo?.employeeId}
                      </Tag>
                      {employeeInfo?.department && (
                        <Tag icon={<TeamOutlined />} style={{
                          fontSize: 16,
                          padding: '6px 16px',
                          background: THEME.accent,
                          color: 'white',
                          border: 'none'
                        }}>
                          {employeeInfo.department}
                        </Tag>
                      )}
                    </Space>
                  </div>

                  {/* 桌號主視覺 */}
                  {employeeInfo?.tableNumber ? (
                    <div style={{
                      background: THEME.table,
                      borderRadius: 16,
                      padding: '24px 20px',
                      marginTop: 20,
                      boxShadow: '0 8px 24px rgba(22, 163, 74, 0.35)'
                    }}>
                      <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.85)', display: 'block', marginBottom: 4 }}>
                        您的用餐桌號
                      </Text>
                      <Text style={{ fontSize: 64, fontWeight: 'bold', color: 'white', display: 'block', lineHeight: 1.1 }}>
                        {employeeInfo.tableNumber}
                      </Text>
                      <Text style={{ fontSize: 20, color: 'white', fontWeight: 'bold' }}>桌</Text>
                    </div>
                  ) : (
                    <div style={{
                      background: '#fff7e6',
                      border: '2px solid #faad14',
                      borderRadius: 12,
                      padding: 20,
                      marginTop: 20
                    }}>
                      <Text style={{ fontSize: 15, color: '#ad6800', fontWeight: 'bold' }}>
                        ⚠️ 尚未安排桌號，請洽現場工作人員
                      </Text>
                    </div>
                  )}

                  <div style={{
                    background: THEME.accentSoft,
                    border: `2px solid ${THEME.accent}`,
                    borderRadius: 12,
                    padding: 20,
                    marginTop: 20
                  }}>
                    <Paragraph style={{ margin: 0, fontSize: 16, color: THEME.primary, lineHeight: 1.8 }}>
                      ✅ 您已完成報到<br />
                      🍱 請依桌號入座用餐<br />
                      🏃 用餐後請至集合地點參加運動會
                    </Paragraph>
                  </div>
                </div>
              }
              extra={[
                <Button
                  key="close"
                  size="large"
                  onClick={() => window.close()}
                  style={{
                    background: THEME.primary,
                    borderColor: THEME.primary,
                    color: 'white',
                    fontWeight: 'bold'
                  }}
                >
                  關閉網頁
                </Button>,
                <Button key="back" size="large" onClick={handleReset}>
                  返回
                </Button>
              ]}
            />
          </div>
        )}
      </Card>
    </div>
  )
}

export default JoinPage
