import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, message, Space, Upload, Card, DatePicker, Select, Tag } from 'antd'
import { PlusOutlined, UploadOutlined, ReloadOutlined, WarningOutlined, DeleteOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { employeeApi, systemApi } from '../services/api'
import type { Employee } from '../types'

function EmployeeManagement() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    loadEmployees()
  }, [])

  const loadEmployees = async () => {
    setLoading(true)
    try {
      const data = await employeeApi.getAll()
      setEmployees(data.employees || [])
    } catch (error) {
      message.error('載入員工資料失敗')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    form.resetFields()
    setModalVisible(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      // 轉換日期格式
      if (values.hireDate) {
        values.hireDate = values.hireDate.format('YYYY/MM/DD')
      }
      await employeeApi.create(values)
      message.success('新增員工成功')
      setModalVisible(false)
      loadEmployees()
    } catch (error: any) {
      message.error(error.response?.data?.error || '新增員工失敗')
      console.error(error)
    }
  }

  const handleBatchUpload = async (file: File) => {
    try {
      const result = await employeeApi.uploadCSV(file)

      // 顯示詳細的匯入結果
      const { count, duplicates, skipped } = result

      message.success(`成功匯入 ${count} 位員工`)

      // 如果有重複或跳過的記錄，顯示警告
      if (duplicates && duplicates.length > 0) {
        message.warning(`${duplicates.length} 位員工已存在，已跳過`)
      }
      if (skipped && skipped.length > 0) {
        Modal.warning({
          title: `${skipped.length} 筆資料被跳過`,
          width: 560,
          content: (
            <ul style={{ maxHeight: 360, overflow: 'auto', paddingLeft: 20, marginTop: 12 }}>
              {skipped.map((item: { row?: number; employeeId?: string; name?: string; reason: string }, i: number) => (
                <li key={i}>
                  {[item.row && `第 ${item.row} 列`, item.employeeId, item.name].filter(Boolean).join(' ')}：{item.reason}
                </li>
              ))}
            </ul>
          ),
        })
      }

      loadEmployees()
    } catch (error: any) {
      const data = error.response?.data
      if (data?.missingColumns?.length) {
        Modal.error({
          title: 'CSV 欄位不齊，整份檔案未匯入',
          content: `缺少欄位：${data.missingColumns.join('、')}。需要：員編、姓名、區域、桌號、性別`,
        })
      } else {
        message.error(data?.error || '匯入失敗')
      }
      console.error(error)
    }
    return false // 阻止自動上傳
  }

  const handleToggleGift = (employee: Employee) => {
    const next = !employee.hasGift
    Modal.confirm({
      title: next ? '補登交換禮物' : '取消交換禮物',
      content: next
        ? `確定讓 ${employee.name} 參加交換禮物？系統會配發下一個禮物編號。`
        : `確定取消 ${employee.name} 的交換禮物（${employee.giftNumber} 號）？號碼不會回收。`,
      okText: '確定',
      cancelText: '取消',
      okButtonProps: { danger: !next },
      onOk: async () => {
        try {
          await employeeApi.setGift(employee.employeeId, next)
          message.success('已更新')
          loadEmployees()
        } catch (error: any) {
          message.error(error.response?.data?.error || '更新失敗（配對後無法修改）')
        }
      }
    })
  }

  const handleCheckinAll = () => {
    const uncheckedCount = employees.filter(e => !e.hasCheckedIn).length
    if (uncheckedCount === 0) {
      message.info('所有員工皆已報到')
      return
    }
    Modal.confirm({
      title: '一鍵全員報到',
      icon: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
      content: `確定要將 ${uncheckedCount} 位尚未報到的員工全部設為已報到嗎？`,
      okText: '確認報到',
      cancelText: '取消',
      onOk: async () => {
        try {
          const result = await employeeApi.checkinAll()
          message.success(result.message || `一鍵報到完成，共報到 ${result.checkedInCount} 位員工`)
          loadEmployees()
        } catch (error: any) {
          message.error(error.response?.data?.error || '一鍵報到失敗')
          console.error(error)
        }
      }
    })
  }

  const handleReset = () => {
    Modal.confirm({
      title: '重置報到狀態',
      icon: <WarningOutlined style={{ color: '#faad14' }} />,
      content: (
        <div>
          <p>這將會清除所有人員的報到狀態、禮物編號與交換禮物配對。</p>
          <p style={{ marginTop: 12, color: '#52c41a', fontWeight: 'bold' }}>✓ 保留人員資料</p>
        </div>
      ),
      okText: '確認重置',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await systemApi.reset()
          message.success('報到狀態已重置')
          loadEmployees()
        } catch (error: any) {
          message.error(error.response?.data?.error || '重置失敗')
          console.error(error)
        }
      }
    })
  }

  const handleResetAll = () => {
    Modal.confirm({
      title: '完全重置系統',
      icon: <DeleteOutlined style={{ color: '#ff4d4f' }} />,
      content: (
        <div>
          <p style={{ color: '#ff4d4f', fontWeight: 'bold', fontSize: 16 }}>⚠️ 這是不可逆的操作！</p>
          <p>這將會刪除所有人員與報名資料，系統將回到初始狀態！</p>
        </div>
      ),
      okText: '確認完全重置',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const result = await systemApi.resetAll()
          message.success(`完全重置成功：刪除了 ${result.details.deletedEmployees} 位員工`)
          loadEmployees()
        } catch (error: any) {
          message.error(error.response?.data?.error || '重置失敗')
          console.error(error)
        }
      }
    })
  }

  const columns = [
    {
      title: '員工編號',
      dataIndex: 'employeeId',
      key: 'employeeId',
      width: 120
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100
    },
    {
      title: '區域',
      dataIndex: 'area',
      key: 'area',
      width: 120
    },
    {
      title: '性別',
      dataIndex: 'gender',
      key: 'gender',
      width: 70,
      filters: [{ text: '男', value: 'M' }, { text: '女', value: 'F' }],
      onFilter: (value: any, record: Employee) => record.gender === value,
      render: (gender: string | null) => gender === 'M' ? '男' : gender === 'F' ? '女' : '-'
    },
    {
      title: '桌號',
      dataIndex: 'tableNumber',
      key: 'tableNumber',
      width: 80,
      render: (tableNumber: string | null) => tableNumber ? `${tableNumber} 桌` : '-'
    },
    {
      title: '報到狀態',
      dataIndex: 'hasCheckedIn',
      key: 'hasCheckedIn',
      width: 100,
      filters: [{ text: '已報到', value: true }, { text: '未報到', value: false }],
      onFilter: (value: any, record: Employee) => !!record.hasCheckedIn === value,
      render: (hasCheckedIn: boolean) => {
        return hasCheckedIn ? (
          <span style={{ color: '#52c41a', fontWeight: 'bold' }}>✓ 已報到</span>
        ) : (
          <span style={{ color: '#999' }}>未報到</span>
        )
      }
    },
    {
      title: '交換禮物',
      key: 'gift',
      width: 140,
      filters: [{ text: '有帶', value: true }, { text: '沒帶', value: false }],
      onFilter: (value: any, record: Employee) => !!record.hasGift === value,
      sorter: (a: Employee, b: Employee) => (a.giftNumber ?? 9999) - (b.giftNumber ?? 9999),
      render: (_: unknown, record: Employee) => (
        <Space size={4}>
          {record.hasGift ? <Tag color="red">🎁 {record.giftNumber} 號</Tag> : <span style={{ color: '#999' }}>-</span>}
          {record.hasCheckedIn && (
            <Button size="small" type="link" onClick={() => handleToggleGift(record)}>
              {record.hasGift ? '取消' : '補登'}
            </Button>
          )}
        </Space>
      )
    },
    {
      title: '加碼獎',
      key: 'prize',
      width: 140,
      render: (_: unknown, record: Employee) => record.prize ? <Tag color="gold">{record.prize.name}</Tag> : '-'
    },
    {
      title: '報到時間',
      dataIndex: 'checkedInAt',
      key: 'checkedInAt',
      width: 180,
      render: (date: string) => date ? new Date(date).toLocaleString('zh-TW') : '-'
    },
  ]

  return (
    <Card>
      <Space style={{ marginBottom: 16 }} wrap>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleAdd}
        >
          新增員工
        </Button>
        <Upload
          beforeUpload={handleBatchUpload}
          showUploadList={false}
          accept=".csv"
        >
          <Button icon={<UploadOutlined />}>
            批次匯入 CSV
          </Button>
        </Upload>
        <Button
          icon={<CheckCircleOutlined />}
          onClick={handleCheckinAll}
          style={{ backgroundColor: '#52c41a', borderColor: '#52c41a', color: 'white' }}
        >
          一鍵全員報到
        </Button>
        <Button
          icon={<ReloadOutlined />}
          onClick={loadEmployees}
        >
          重新整理
        </Button>
        <Button
          icon={<WarningOutlined />}
          onClick={handleReset}
          style={{ marginLeft: 'auto' }}
        >
          重置報到狀態（保留人員資料）
        </Button>
        <Button
          danger
          icon={<DeleteOutlined />}
          onClick={handleResetAll}
        >
          完全重置（刪除所有資料）
        </Button>
      </Space>

      <div style={{ marginBottom: 16, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div>
          <span style={{ color: '#666' }}>總員工數：</span>
          <span style={{ fontWeight: 'bold', fontSize: 16 }}>{employees.length}</span>
        </div>
        <div>
          <span style={{ color: '#666' }}>已報到：</span>
          <span style={{ fontWeight: 'bold', fontSize: 16, color: '#52c41a' }}>
            {employees.filter(e => e.hasCheckedIn).length}
          </span>
        </div>
        <div>
          <span style={{ color: '#666' }}>未報到：</span>
          <span style={{ fontWeight: 'bold', fontSize: 16, color: '#999' }}>
            {employees.filter(e => !e.hasCheckedIn).length}
          </span>
        </div>
        <div>
          <span style={{ color: '#666' }}>帶禮物：</span>
          <span style={{ fontWeight: 'bold', fontSize: 16, color: '#cf1322' }}>
            {employees.filter(e => e.hasGift).length}
          </span>
        </div>
        <div>
          <span style={{ color: '#666' }}>已報到 男／女：</span>
          <span style={{ fontWeight: 'bold', fontSize: 16 }}>
            {employees.filter(e => e.hasCheckedIn && e.gender === 'M').length}／
            {employees.filter(e => e.hasCheckedIn && e.gender === 'F').length}
          </span>
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={employees}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 筆`
        }}
      />

      <Modal
        title="新增員工"
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        okText="確認"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
        >
          <Form.Item
            name="employeeId"
            label="員工編號"
            rules={[{ required: true, message: '請輸入員工編號' }]}
          >
            <Input placeholder="例如：E001" />
          </Form.Item>

          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '請輸入姓名' }]}
          >
            <Input placeholder="例如：張三" />
          </Form.Item>

          <Form.Item
            name="area"
            label="區域"
          >
            <Input placeholder="選填" />
          </Form.Item>

          <Form.Item
            name="gender"
            label="性別"
          >
            <Select
              allowClear
              placeholder="選擇性別（選填）"
              options={[{ value: 'M', label: '男' }, { value: 'F', label: '女' }]}
            />
          </Form.Item>

          <Form.Item
            name="tableNumber"
            label="桌號"
          >
            <Input placeholder="例如：5（選填）" />
          </Form.Item>

          <Form.Item
            name="hireDate"
            label="到職日期"
          >
            <DatePicker
              style={{ width: '100%' }}
              format="YYYY/MM/DD"
              placeholder="選擇到職日期（選填）"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* CSV 格式說明 */}
      <div style={{ marginTop: 24, padding: 16, background: '#f0f0f0', borderRadius: 8 }}>
        <h4>📋 CSV 檔案格式說明</h4>

        <div>
          <pre style={{ background: 'white', padding: 12, borderRadius: 4, overflow: 'auto' }}>
{`員編,姓名,區域,桌號,性別
E001,張三,台北,1,男
E002,李四,台北,2,女
E003,王五,新竹,3,男`}
          </pre>
          <p style={{ margin: '8px 0 0', color: '#666', fontSize: 12 }}>
            • 欄位依標題列名稱對應，順序不拘；標題列之前的內容會自動跳過<br/>
            • 必填欄位：「員編」、「姓名」、「區域」、「桌號」、「性別」（男／女），缺任何一欄整份檔案都不會匯入<br/>
            • 個別資料列缺值時會跳過該列，並在匯入結果列出<br/>
            • 員編不分大小寫，匯入時會統一轉成大寫<br/>
            • 若有「參加」欄位，只會匯入以「是」開頭的人；沒有此欄位則全部匯入
          </p>
        </div>
      </div>
    </Card>
  )
}

export default EmployeeManagement
