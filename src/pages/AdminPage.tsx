import { useEffect, useState } from 'react'
import { Button, Card, Form, Input, Space, Spin, Tabs, message } from 'antd'
import { HomeOutlined, LockOutlined, LogoutOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { AUTH_EXPIRED_EVENT, adminApi, adminAuth } from '../services/api'
import EmployeeManagement from '../components/EmployeeManagement'
import GiftExchangePanel from '../components/GiftExchangePanel'
import LotteryPanel from '../components/LotteryPanel'
import ResetPanel from '../components/ResetPanel'

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [loading, setLoading] = useState(false)

  const handleLogin = async ({ password }: { password: string }) => {
    setLoading(true)
    try {
      await adminApi.login(password)
      onSuccess()
    } catch (error) {
      message.error(isAxiosError(error) && error.response?.data?.error ? error.response.data.error : '登入失敗')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Card title="🔒 管理後台登入" style={{ width: 360 }}>
        <Form onFinish={handleLogin}>
          <Form.Item name="password" rules={[{ required: true, message: '請輸入管理員密碼' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="管理員密碼" autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            登入
          </Button>
        </Form>
      </Card>
    </div>
  )
}

function AdminPage() {
  const navigate = useNavigate()
  const [authState, setAuthState] = useState<'checking' | 'in' | 'out'>(
    adminAuth.getToken() ? 'checking' : 'out'
  )

  useEffect(() => {
    if (authState === 'checking') {
      adminApi.verify().then(() => setAuthState('in')).catch(() => setAuthState('out'))
    }
  }, [authState])

  useEffect(() => {
    const onExpired = () => {
      setAuthState((prev) => {
        if (prev === 'in') message.warning('登入已過期，請重新登入')
        return 'out'
      })
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  if (authState === 'checking') {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spin /></div>
  }
  if (authState === 'out') {
    return <LoginForm onSuccess={() => setAuthState('in')} />
  }

  const handleLogout = () => {
    adminApi.logout()
    setAuthState('out')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f0f2f5',
      padding: 24
    }}>
      <div style={{
        maxWidth: 1400,
        margin: '0 auto'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 24
        }}>
          <h1 style={{ margin: 0 }}>🎄 Cofit 聖誕派對｜管理後台</h1>
          <Space>
            <Button icon={<HomeOutlined />} onClick={() => navigate('/')}>
              返回報到頁
            </Button>
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>
              登出
            </Button>
          </Space>
        </div>

        <Tabs
          defaultActiveKey="employees"
          destroyOnHidden
          items={[
            { key: 'employees', label: '👥 人員與報到', children: <EmployeeManagement /> },
            { key: 'exchange', label: '🎁 交換禮物', children: <GiftExchangePanel /> },
            { key: 'lottery', label: '🎉 加碼抽獎', children: <LotteryPanel /> },
            { key: 'reset', label: '🧪 測試／重置', children: <ResetPanel /> },
          ]}
        />
      </div>
    </div>
  )
}

export default AdminPage
