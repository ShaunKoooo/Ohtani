import { Button, Space, Tabs } from 'antd'
import { HomeOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import EmployeeManagement from '../components/EmployeeManagement'
import GiftExchangePanel from '../components/GiftExchangePanel'
import LotteryPanel from '../components/LotteryPanel'
import ResetPanel from '../components/ResetPanel'

function AdminPage() {
  const navigate = useNavigate()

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
