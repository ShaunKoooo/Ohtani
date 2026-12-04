import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Modal, Space, Statistic, Steps, Table, Tag, message } from 'antd'
import { exchangeApi } from '../services/api'
import type { ExchangePhase, ExchangeResult, ExchangeState } from '../types'
import { EXCHANGE_PHASE_ORDER, phaseAtLeast } from '../types'
import { tableLabel } from '../utils'

const STEP_ITEMS = [
  { title: '登記中', description: '報到時可登記禮物' },
  { title: '已截止', description: '不再接受新禮物' },
  { title: '已配對', description: '只有後台看得到' },
  { title: '公開號碼', description: '手機顯示拿到幾號' },
  { title: '揭曉送禮人', description: '手機顯示誰送的' },
]

function GiftExchangePanel() {
  const [state, setState] = useState<ExchangeState | null>(null)
  const [results, setResults] = useState<ExchangeResult[]>([])
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const s: ExchangeState = await exchangeApi.getState()
      setState(s)
      if (phaseAtLeast(s.phase, 'matched')) {
        const r = await exchangeApi.getResults()
        setResults(r.results ?? [])
      } else {
        setResults([])
      }
    } catch (error) {
      console.error(error)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [load])

  const run = (title: string, content: React.ReactNode, action: () => Promise<unknown>, danger = false) => {
    Modal.confirm({
      title,
      content,
      okText: '確定',
      cancelText: '取消',
      okButtonProps: { danger },
      onOk: async () => {
        setBusy(true)
        try {
          await action()
          message.success(`${title}：完成`)
          await load()
        } catch (error: any) {
          message.error(error.response?.data?.error || `${title}失敗`)
        } finally {
          setBusy(false)
        }
      },
    })
  }

  const phase: ExchangePhase = state?.phase ?? 'collecting'
  const current = EXCHANGE_PHASE_ORDER.indexOf(phase)
  const giftCount = state?.giftCount ?? 0

  const nextAction = () => {
    switch (phase) {
      case 'collecting':
        return (
          <Button type="primary" size="large" loading={busy}
            onClick={() => run('截止登記禮物', `目前共 ${giftCount} 份禮物。截止後才報到的人不能參加交換禮物。`, exchangeApi.lock)}>
            截止登記禮物
          </Button>
        )
      case 'locked':
        return (
          <Space>
            <Button type="primary" size="large" loading={busy} disabled={giftCount < 2}
              onClick={() => run('開始配對', `將 ${giftCount} 位帶禮物的人隨機配對。配對結果只有後台看得到，公開前可以重抽。`, () => exchangeApi.match())}>
              🎲 開始配對
            </Button>
            <Button size="large" disabled={busy}
              onClick={() => run('重新開放登記', '重新開放後，報到時又可以登記禮物。', exchangeApi.unlock)}>
              重新開放登記
            </Button>
          </Space>
        )
      case 'matched':
        return (
          <Space>
            <Button type="primary" size="large" danger loading={busy}
              onClick={() => run('公開禮物號碼', '所有人的手機會在幾秒內顯示「你拿到 N 號禮物」，公開後不能重抽。', () => exchangeApi.reveal('revealGift'))}>
              📱 公開禮物號碼
            </Button>
            <Button size="large" disabled={busy}
              onClick={() => run('重新配對', '會捨棄目前的配對結果重新抽一次。', () => exchangeApi.match(true))}>
              重新配對
            </Button>
          </Space>
        )
      case 'revealGift':
        return (
          <Button type="primary" size="large" danger loading={busy}
            onClick={() => run('揭曉送禮人', '所有人的手機會顯示「這份禮物是誰送的」。', () => exchangeApi.reveal('revealGiver'))}>
            🎄 揭曉送禮人
          </Button>
        )
      case 'revealGiver':
        return <Tag color="green" style={{ fontSize: 16, padding: '6px 12px' }}>交換禮物已全部完成 🎉</Tag>
    }
  }

  const columns = [
    {
      title: '禮物編號',
      dataIndex: 'giftNumber',
      key: 'giftNumber',
      width: 100,
      sorter: (a: ExchangeResult, b: ExchangeResult) => a.giftNumber - b.giftNumber,
      render: (n: number) => <Tag color="red" style={{ fontSize: 15 }}>🎁 {n}</Tag>,
    },
    {
      title: '送禮人',
      key: 'giver',
      render: (_: unknown, r: ExchangeResult) => `${r.giver.name}（${r.giver.employeeId}）`,
    },
    {
      title: '→',
      key: 'arrow',
      width: 40,
      render: () => '→',
    },
    {
      title: '收禮人',
      key: 'receiver',
      render: (_: unknown, r: ExchangeResult) => `${r.receiver.name}（${r.receiver.employeeId}）`,
    },
    {
      title: '收禮人區域／桌號',
      key: 'table',
      width: 150,
      render: (_: unknown, r: ExchangeResult) =>
        [r.receiver.area, tableLabel(r.receiver.tableNumber)].filter(Boolean).join('・') || '-',
    },
  ]

  return (
    <Card>
      <Steps current={current} items={STEP_ITEMS} style={{ marginBottom: 24 }} />

      <Space size={48} align="center" wrap style={{ marginBottom: 24 }}>
        <Statistic title="已登記禮物" value={giftCount} suffix="份" />
        <div>{nextAction()}</div>
      </Space>

      {phase === 'locked' && giftCount < 2 && (
        <Alert type="warning" showIcon title="至少要 2 份禮物才能配對" style={{ marginBottom: 16 }} />
      )}

      {phaseAtLeast(phase, 'matched') && (
        <>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            title="配對規則：所有人隨機排成一圈，每人拿前一位的禮物，不會拿到自己的，也不會兩人互換。"
          />
          <Table
            columns={columns}
            dataSource={results}
            rowKey="giftNumber"
            pagination={false}
            size="middle"
          />
        </>
      )}

      {phaseAtLeast(phase, 'locked') && (
        <div style={{ marginTop: 24, textAlign: 'right' }}>
          <Button danger type="link" disabled={busy}
            onClick={() => run('重置交換禮物', '會清除配對結果並回到「登記中」，所有人的禮物編號保留。手機上已公開的結果會消失。', exchangeApi.reset, true)}>
            重置交換禮物
          </Button>
        </div>
      )}
    </Card>
  )
}

export default GiftExchangePanel
