import { Button, Space } from 'antd'
import { HomeOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import EmployeeManagement from '../components/EmployeeManagement'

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
          <h1 style={{ margin: 0 }}>🏅 Cofit 第一屆運動會｜報名管理後台</h1>
          <Space>
            <Button icon={<HomeOutlined />} onClick={() => navigate('/')}>
              返回報到頁
            </Button>
          </Space>
        </div>

        <EmployeeManagement />
      </div>
    </div>
  )
}

export default AdminPage
