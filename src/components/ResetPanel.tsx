import { Alert, Button, Card, Col, Input, Modal, Row, Typography, message } from 'antd'
import { drawApi, exchangeApi, systemApi } from '../services/api'

const { Text } = Typography

interface ResetItem {
  title: string
  clears: string
  keeps: string
  button: string
  danger?: boolean
  // 需要輸入確認字才能執行
  confirmWord?: string
  action: () => Promise<unknown>
}

const ITEMS: ResetItem[] = [
  {
    title: '清除所有中獎紀錄',
    clears: '所有加碼抽獎的中獎紀錄，獎項數量回補',
    keeps: '報到、禮物編號、交換禮物配對、獎項設定',
    button: '清除中獎紀錄',
    action: () => drawApi.reset(),
  },
  {
    title: '重置交換禮物配對',
    clears: '配對結果，階段回到「登記中」，手機上已公開的結果會消失',
    keeps: '報到、每個人的禮物編號、中獎紀錄',
    button: '重置配對',
    action: () => exchangeApi.reset(),
  },
  {
    title: '重置報到（保留名單）',
    clears: '所有人的報到、禮物編號、交換禮物配對、中獎紀錄',
    keeps: '人員名單、獎項設定',
    button: '重置報到',
    danger: true,
    action: () => systemApi.reset(),
  },
  {
    title: '完全刪除',
    clears: '人員名單、獎項、所有紀錄，系統回到初始狀態',
    keeps: '無',
    button: '全部刪除',
    danger: true,
    confirmWord: 'DELETE',
    action: () => systemApi.resetAll(),
  },
]

function runReset(item: ResetItem) {
  let typed = ''
  Modal.confirm({
    title: item.title,
    width: 480,
    content: (
      <div style={{ marginTop: 8 }}>
        <p><Text type="danger">會清除：</Text>{item.clears}</p>
        <p><Text type="success">會保留：</Text>{item.keeps}</p>
        {item.confirmWord && (
          <>
            <p style={{ marginTop: 12 }}>請輸入 <Text code>{item.confirmWord}</Text> 確認：</p>
            <Input onChange={(e) => { typed = e.target.value }} />
          </>
        )}
      </div>
    ),
    okText: item.button,
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      if (item.confirmWord && typed !== item.confirmWord) {
        message.error(`請輸入 ${item.confirmWord}`)
        throw new Error('confirm word mismatch') // 讓 Modal 保持開啟
      }
      try {
        await item.action()
        message.success(`${item.title}：完成`)
      } catch (error: any) {
        message.error(error.response?.data?.error || `${item.title}失敗`)
      }
    },
  })
}

function ResetPanel() {
  return (
    <Card>
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 16 }}
        title="測試用。活動當天開始前請先「重置報到」，確認名單和獎項都還在。"
        description="單筆修正在各分頁：人員列表可以「取消報到」、加碼抽獎的中獎紀錄可以「撤銷」、獎項可以「清除此獎紀錄」。"
      />
      <Row gutter={[16, 16]}>
        {ITEMS.map((item) => (
          <Col xs={24} md={12} key={item.title}>
            <Card
              size="small"
              title={item.title}
              style={{ height: '100%', borderColor: item.danger ? '#ffccc7' : undefined }}
              extra={
                <Button danger={item.danger} type={item.danger ? 'primary' : 'default'} onClick={() => runReset(item)}>
                  {item.button}
                </Button>
              }
            >
              <div><Text type="danger">清除：</Text>{item.clears}</div>
              <div><Text type="success">保留：</Text>{item.keeps}</div>
            </Card>
          </Col>
        ))}
      </Row>
    </Card>
  )
}

export default ResetPanel
