import { useCallback, useEffect, useState } from 'react'
import {
  Alert, Button, Card, Col, Form, Input, InputNumber, Modal, Popconfirm, Radio, Row, Select, Space, Table, Tag, message,
} from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { drawApi, prizeApi } from '../services/api'
import type { Audience, DrawFilter, DrawRecord, GenderFilter, Prize } from '../types'
import { AUDIENCE_LABEL, GENDER_FILTER_LABEL } from '../types'
import { tableLabel } from '../utils'

const audienceOptions = (Object.keys(AUDIENCE_LABEL) as Audience[]).map((v) => ({ value: v, label: AUDIENCE_LABEL[v] }))
const genderOptions = (Object.keys(GENDER_FILTER_LABEL) as GenderFilter[]).map((v) => ({ value: v, label: GENDER_FILTER_LABEL[v] }))

const filterTags = (audience: Audience, gender: GenderFilter) => (
  <Space size={4}>
    <Tag color={audience === 'gift' ? 'red' : audience === 'noGift' ? 'default' : 'blue'}>{AUDIENCE_LABEL[audience]}</Tag>
    {gender !== 'any' && <Tag color={gender === 'M' ? 'geekblue' : 'magenta'}>限{GENDER_FILTER_LABEL[gender]}</Tag>}
  </Space>
)

function LotteryPanel() {
  const [prizes, setPrizes] = useState<Prize[]>([])
  const [records, setRecords] = useState<DrawRecord[]>([])
  const [loading, setLoading] = useState(false)

  // 獎項編輯
  const [editing, setEditing] = useState<Prize | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm()

  // 抽獎控制
  const [prizeId, setPrizeId] = useState<number | null>(null)
  const [filter, setFilter] = useState<DrawFilter>({ audience: 'all', gender: 'any' })
  const [count, setCount] = useState(1)
  const [eligible, setEligible] = useState<number | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [lastResults, setLastResults] = useState<DrawRecord[]>([])

  const selectedPrize = prizes.find((p) => p.id === prizeId) ?? null

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, r] = await Promise.all([prizeApi.getAll(), drawApi.getRecords()])
      setPrizes(p.prizes ?? [])
      setRecords(r.records ?? [])
    } catch (error) {
      message.error('載入獎項失敗')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // 篩選條件改變時，更新符合資格人數
  useEffect(() => {
    let alive = true
    drawApi.eligibleCount(filter)
      .then((d) => alive && setEligible(d.eligibleCount))
      .catch(() => alive && setEligible(null))
    return () => {
      alive = false
    }
  }, [filter, records.length])

  const selectPrize = (id: number) => {
    const prize = prizes.find((p) => p.id === id)
    setPrizeId(id)
    setLastResults([])
    if (prize) {
      setFilter({ audience: prize.audience ?? 'all', gender: prize.gender ?? 'any' })
      setCount(1)
    }
  }

  const openEditor = (prize: Prize | null) => {
    setEditing(prize)
    form.setFieldsValue(prize ?? { name: '', sponsor: '', quantity: 1, audience: 'all', gender: 'any' })
    setModalOpen(true)
  }

  const savePrize = async () => {
    try {
      const values = await form.validateFields()
      if (editing) {
        await prizeApi.update(editing.id, values)
      } else {
        await prizeApi.create(values)
      }
      message.success('已儲存')
      setModalOpen(false)
      load()
    } catch (error: any) {
      if (error?.errorFields) return
      message.error(error.response?.data?.error || '儲存失敗')
    }
  }

  const deletePrize = (prize: Prize) => {
    Modal.confirm({
      title: `刪除「${prize.name}」？`,
      okText: '刪除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await prizeApi.remove(prize.id)
          message.success('已刪除')
          if (prizeId === prize.id) setPrizeId(null)
          load()
        } catch (error: any) {
          message.error(error.response?.data?.error || '刪除失敗')
        }
      },
    })
  }

  const clearPrizeRecords = async (prize: Prize) => {
    try {
      const res = await drawApi.reset(prize.id)
      message.success(`已清除「${prize.name}」${res.deletedRecords ?? ''} 筆紀錄`)
      setLastResults([])
      load()
    } catch (error: any) {
      message.error(error.response?.data?.error || '清除失敗')
    }
  }

  const revokeRecord = async (record: DrawRecord) => {
    if (record.id == null) return
    try {
      await drawApi.removeRecord(record.id)
      message.success(`已撤銷 ${record.employee.name} 的「${record.prize.name}」，可以重抽`)
      setLastResults((prev) => prev.filter((r) => r.id !== record.id))
      load()
    } catch (error: any) {
      message.error(error.response?.data?.error || '撤銷失敗')
    }
  }

  const draw = async () => {
    if (!selectedPrize) return
    setDrawing(true)
    try {
      const res = await drawApi.batch(selectedPrize.id, count, filter)
      const results: DrawRecord[] = res.results ?? []
      setLastResults(results)
      if (res.summary?.stopReason === 'no_eligible' || res.summary?.stopReason === 'all_drawn') {
        message.warning(`符合資格的人不夠，只抽出 ${results.length} 位`)
      } else if (results.length > 0) {
        message.success(`抽出 ${results.length} 位得主！`)
      }
      load()
    } catch (error: any) {
      message.error(error.response?.data?.error || '抽獎失敗')
    } finally {
      setDrawing(false)
    }
  }

  const maxCount = selectedPrize ? Math.max(1, Math.min(selectedPrize.remaining, eligible ?? selectedPrize.remaining)) : 1
  const canDraw = !!selectedPrize && selectedPrize.remaining > 0 && (eligible ?? 1) > 0

  const prizeColumns = [
    { title: '獎項', dataIndex: 'name', key: 'name' },
    { title: '提供者', dataIndex: 'sponsor', key: 'sponsor', render: (s: string | null) => s || '-' },
    {
      title: '預設獎池',
      key: 'pool',
      render: (_: unknown, p: Prize) => filterTags(p.audience ?? 'all', p.gender ?? 'any'),
    },
    {
      title: '剩餘／總數',
      key: 'remaining',
      width: 110,
      render: (_: unknown, p: Prize) => (
        <span style={{ color: p.remaining === 0 ? '#999' : undefined }}>{p.remaining} / {p.quantity}</span>
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 220,
      render: (_: unknown, p: Prize) => (
        <Space size={4}>
          <Button size="small" type={prizeId === p.id ? 'primary' : 'default'} disabled={p.remaining === 0}
            onClick={() => selectPrize(p.id)}>
            {p.remaining === 0 ? '已抽完' : '抽這個'}
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditor(p)} />
          {p.remaining < p.quantity && (
            <Popconfirm
              title={`清除「${p.name}」的 ${p.quantity - p.remaining} 筆中獎紀錄？`}
              okText="清除"
              cancelText="不要"
              okButtonProps={{ danger: true }}
              onConfirm={() => clearPrizeRecords(p)}
            >
              <Button size="small" icon={<ReloadOutlined />} title="清除此獎紀錄" />
            </Popconfirm>
          )}
          <Button size="small" danger icon={<DeleteOutlined />} onClick={() => deletePrize(p)} />
        </Space>
      ),
    },
  ]

  const recordColumns = [
    { title: '獎項', key: 'prize', render: (_: unknown, r: DrawRecord) => r.prize.name },
    { title: '提供者', key: 'sponsor', render: (_: unknown, r: DrawRecord) => r.prize.sponsor || '-' },
    { title: '得主', key: 'name', render: (_: unknown, r: DrawRecord) => `${r.employee.name}（${r.employee.id}）` },
    {
      title: '區域／桌號',
      key: 'table',
      width: 140,
      render: (_: unknown, r: DrawRecord) =>
        [r.employee.area, tableLabel(r.employee.tableNumber)].filter(Boolean).join('・') || '-',
    },
    { title: '時間', key: 'time', width: 180, render: (_: unknown, r: DrawRecord) => new Date(r.drawnAt).toLocaleString('zh-TW') },
    {
      title: '',
      key: 'actions',
      width: 90,
      render: (_: unknown, r: DrawRecord) => (
        <Popconfirm
          title={`撤銷 ${r.employee.name} 的「${r.prize.name}」？`}
          description="獎項數量會回補，這個人可以再被抽"
          okText="撤銷"
          cancelText="不要"
          okButtonProps={{ danger: true }}
          onConfirm={() => revokeRecord(r)}
        >
          <Button size="small" type="link" danger disabled={r.id == null}>撤銷</Button>
        </Popconfirm>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={16}>
        <Col xs={24} lg={14}>
          <Card
            title="獎項／獎池"
            extra={
              <Space>
                <Button icon={<ReloadOutlined />} onClick={load} />
                <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor(null)}>新增獎項</Button>
              </Space>
            }
          >
            <Table columns={prizeColumns} dataSource={prizes} rowKey="id" loading={loading} pagination={false} size="middle" />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title="抽獎">
            {!selectedPrize ? (
              <Alert type="info" showIcon title="從左邊的獎項點「抽這個」" />
            ) : (
              <Space orientation="vertical" size={16} style={{ width: '100%' }}>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 'bold' }}>{selectedPrize.name}</div>
                  {selectedPrize.sponsor && <div style={{ color: '#888' }}>由 {selectedPrize.sponsor} 提供</div>}
                  <div style={{ color: '#888' }}>剩 {selectedPrize.remaining} 份</div>
                </div>

                <div>
                  <div style={{ marginBottom: 6, fontWeight: 500 }}>對象</div>
                  <Radio.Group
                    optionType="button"
                    options={audienceOptions}
                    value={filter.audience}
                    onChange={(e) => setFilter({ ...filter, audience: e.target.value })}
                  />
                </div>
                <div>
                  <div style={{ marginBottom: 6, fontWeight: 500 }}>性別</div>
                  <Radio.Group
                    optionType="button"
                    options={genderOptions}
                    value={filter.gender}
                    onChange={(e) => setFilter({ ...filter, gender: e.target.value })}
                  />
                </div>

                <Alert
                  type={eligible === 0 ? 'error' : 'success'}
                  showIcon
                  title={eligible === null ? '無法取得符合資格人數' : `目前符合資格：${eligible} 人（已報到、尚未中獎）`}
                />

                <Space>
                  <span>抽出</span>
                  <InputNumber min={1} max={maxCount} value={count} onChange={(v) => setCount(v ?? 1)} />
                  <span>位</span>
                </Space>

                <Button type="primary" size="large" block danger loading={drawing} disabled={!canDraw} onClick={draw}>
                  🎉 開始抽獎
                </Button>

                {lastResults.length > 0 && (
                  <div style={{ background: '#FFF7E0', border: '2px solid #D4A017', borderRadius: 12, padding: 16 }}>
                    <div style={{ fontWeight: 'bold', marginBottom: 8 }}>本次得主</div>
                    {lastResults.map((r) => (
                      <div key={r.employee.id} style={{ fontSize: 20, fontWeight: 'bold', lineHeight: 1.6 }}>
                        {r.employee.name}
                        <span style={{ fontSize: 14, color: '#888', marginLeft: 8 }}>
                          {[r.employee.id, r.employee.area, tableLabel(r.employee.tableNumber)].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Space>
            )}
          </Card>
        </Col>
      </Row>

      <Card title={`中獎紀錄（${records.length}）`}>
        <Table columns={recordColumns} dataSource={records} rowKey={(r) => `${r.employee.id}-${r.prize.id}`} pagination={{ defaultPageSize: 20, pageSizeOptions: [20, 50, 100], showSizeChanger: true }} size="middle" />
      </Card>

      <Modal
        title={editing ? '編輯獎項' : '新增獎項'}
        open={modalOpen}
        onOk={savePrize}
        onCancel={() => setModalOpen(false)}
        okText="儲存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="獎項名稱" rules={[{ required: true, message: '請輸入獎項名稱' }]}>
            <Input placeholder="例如：AirPods Pro" />
          </Form.Item>
          <Form.Item name="sponsor" label="提供者">
            <Input placeholder="例如：總經理加碼（選填）" />
          </Form.Item>
          <Form.Item name="quantity" label="數量" rules={[{ required: true, message: '請輸入數量' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="audience" label="預設對象" extra="抽獎時仍可臨時更改">
            <Select options={audienceOptions} />
          </Form.Item>
          <Form.Item name="gender" label="預設性別">
            <Select options={genderOptions} />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}

export default LotteryPanel
