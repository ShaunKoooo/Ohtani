import { useRef, useState } from 'react'
import { Modal, Typography } from 'antd'
import { ExpandOutlined } from '@ant-design/icons'
import { THEME } from '../theme'

const { Text } = Typography

// 座位圖：依現場平面圖重畫，座標單位跟原圖相同（約 1680 x 1250）
type Kind = 'four' | 'two' | 'five' | 'eight'

const COLORS: Record<Kind, string> = {
  four: '#F2A65E',
  two: '#F7E84E',
  five: '#7CC66E',
  eight: '#EF9CC9',
}

const LEGEND: { kind: Kind; label: string }[] = [
  { kind: 'four', label: '4人桌' },
  { kind: 'two', label: '2人桌' },
  { kind: 'five', label: '5人桌' },
  { kind: 'eight', label: '8人桌' },
]

interface Piece {
  table: string // 對應員工資料的桌號
  kind: Kind
  x: number
  y: number
  w: number
  h: number
  round?: boolean
  label?: string
  splits?: number[] // 長桌中間的接縫（x 座標）
}

const rect = (table: string, kind: Kind, x: number, y: number, w: number, h: number, extra: Partial<Piece> = {}): Piece =>
  ({ table, kind, x, y, w, h, ...extra })
const round = (table: string, cx: number, cy: number): Piece =>
  ({ table, kind: 'five', x: cx - 60, y: cy - 55, w: 120, h: 110, round: true })

const PIECES: Piece[] = [
  // B 區
  round('B5', 592, 180), round('B6', 735, 180), round('B7', 880, 180),
  round('B1', 592, 298), round('B2', 735, 298), round('B3', 880, 298),
  rect('樂亭', 'eight', 993, 196, 107, 157, { label: '8' }),
  rect('21', 'two', 518, 427, 94, 103),
  rect('22', 'four', 622, 427, 104, 103),
  rect('23', 'four', 736, 427, 107, 103),
  rect('25', 'two', 853, 427, 85, 103),
  rect('26', 'two', 948, 427, 167, 103, { splits: [1035] }),
  rect('27', 'two', 1162, 427, 185, 103, { splits: [1257] }),
  rect('29', 'two', 1360, 427, 185, 103, { splits: [1455] }),
  rect('30', 'two', 1560, 427, 88, 103),
  // A 區
  rect('10B', 'four', 228, 571, 125, 65),
  rect('10A', 'four', 228, 648, 125, 66),
  rect('09', 'four', 228, 727, 125, 71),
  rect('06', 'two', 388, 661, 109, 72), rect('06', 'two', 388, 733, 109, 72), rect('06', 'two', 388, 805, 109, 72),
  rect('05', 'two', 388, 884, 109, 66),
  rect('02', 'two', 388, 962, 109, 66), rect('02', 'two', 388, 1028, 109, 68),
  rect('16', 'four', 55, 873, 97, 93),
  rect('15', 'four', 55, 988, 97, 94),
  rect('12', 'two', 166, 845, 90, 66), rect('12', 'two', 166, 911, 90, 80),
  rect('12', 'four', 166, 995, 90, 93),
  rect('8B', 'four', 270, 878, 92, 88),
  rect('8A', 'four', 272, 990, 92, 98),
  rect('11', 'four', 161, 1112, 94, 86),
  rect('07', 'four', 270, 1112, 95, 88),
  rect('01', 'four', 389, 1110, 107, 88),
]

const WALLS = [
  'M490 555 V22 H563 V105 H1093', // B 區外牆
  'M490 552 H1665', // B 區下緣
  'M193 548 H490', // A 區上緣
  'M193 548 V782 H30 V1230 H520', // A 區外牆
  'M966 200 V318', // 樂亭隔板
  'M673 382 H840', // 圓桌區隔板
  'M1138 415 V548', // 長桌隔板
]

// 桌號正規化：去掉「桌」、統一大寫、純數字補零（9 → 09），8 號桌 = 樂亭
const normalizeTable = (t?: string | null) => {
  if (!t) return null
  const s = t.trim().replace(/桌$/, '').trim().toUpperCase()
  const n = /^\d+$/.test(s) ? String(Number(s)).padStart(2, '0') : s
  return n === '08' ? '樂亭' : n
}

function MapSvg({ highlight, width }: { highlight: string | null; width?: number }) {
  const hasMine = !!highlight && PIECES.some((p) => normalizeTable(p.table) === highlight)

  return (
    <svg
      viewBox="10 0 1670 1250"
      width={width ?? '100%'}
      style={{ display: 'block', fontFamily: 'system-ui, -apple-system, "PingFang TC", sans-serif' }}
      role="img"
      aria-label={hasMine ? `座位圖，你的桌號是 ${highlight}` : '座位圖'}
    >
      <style>{`
        .seat-pulse { animation: seat-pulse 1.4s ease-in-out infinite; }
        @keyframes seat-pulse { 0%,100% { stroke-opacity: 1 } 50% { stroke-opacity: .25 } }
        @media (prefers-reduced-motion: reduce) { .seat-pulse { animation: none } }
      `}</style>

      {WALLS.map((d) => (
        <path key={d} d={d} fill="none" stroke="#222" strokeWidth={14} strokeLinecap="square" />
      ))}

      <text x={1260} y={300} fontSize={76} fontWeight={800} fill="#222" textAnchor="middle">B區</text>
      <text x={612} y={862} fontSize={76} fontWeight={800} fill="#222" textAnchor="middle">A區</text>

      {/* 圖例 */}
      <rect x={1078} y={680} width={492} height={462} rx={36} fill="white" stroke="#222" strokeWidth={6} />
      {LEGEND.map(({ kind, label }, i) => {
        const y = 712 + i * 98
        return (
          <g key={kind}>
            {kind === 'five' ? (
              <ellipse cx={1205} cy={y + 46} rx={50} ry={46} fill={COLORS[kind]} stroke="#222" strokeWidth={4} />
            ) : (
              <rect x={1155} y={y + 14} width={100} height={64} rx={4} fill={COLORS[kind]} stroke="#222" strokeWidth={4} />
            )}
            <text x={1300} y={y + 66} fontSize={58} fontWeight={800} fill="#222">{label}</text>
          </g>
        )
      })}

      {/* 報到處標示 */}
      <path d="M548 668 H724 Q734 668 734 678 V744 Q734 754 724 754 H558 Q548 754 548 744 V732 L514 738 L548 712 V678 Q548 668 558 668 Z"
        fill="#FFF8F0" stroke="#2B3A67" strokeWidth={5} strokeLinejoin="round" />
      <text x={641} y={725} fontSize={40} fontWeight={800} fill="#222" textAnchor="middle">報到處</text>

      {PIECES.map((p, i) => {
        const mine = hasMine && normalizeTable(p.table) === highlight
        const dim = hasMine && !mine
        const cx = p.x + p.w / 2
        const cy = p.y + p.h / 2
        return (
          <g key={i} opacity={dim ? 0.4 : 1} data-mine={mine || undefined}>
            {p.round ? (
              <ellipse cx={cx} cy={cy} rx={p.w / 2} ry={p.h / 2} fill={COLORS[p.kind]} stroke="#333" strokeWidth={3} />
            ) : (
              <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={6} fill={COLORS[p.kind]} stroke="#333" strokeWidth={3} />
            )}
            {p.splits?.map((sx) => (
              <line key={sx} x1={sx} x2={sx} y1={p.y} y2={p.y + p.h} stroke="#333" strokeWidth={2} />
            ))}
            {p.kind === 'eight' ? (
              <>
                <text x={cx} y={cy + 8} fontSize={56} fontWeight={800} textAnchor="middle" fill="#222">8</text>
                <text x={cx} y={cy + 52} fontSize={28} fontWeight={700} textAnchor="middle" fill="#D21F3C">樂亭</text>
              </>
            ) : (
              <text x={cx} y={cy + 15} fontSize={42} fontWeight={800} textAnchor="middle" fill="#222">
                {p.label ?? p.table}
              </text>
            )}
          </g>
        )
      })}

      {/* 自己的桌子：最後畫，框線蓋在最上層 */}
      {hasMine && PIECES.filter((p) => normalizeTable(p.table) === highlight).map((p, i) =>
        p.round ? (
          <ellipse key={`hl${i}`} className="seat-pulse" cx={p.x + p.w / 2} cy={p.y + p.h / 2} rx={p.w / 2 + 6} ry={p.h / 2 + 6}
            fill="none" stroke={THEME.primary} strokeWidth={12} />
        ) : (
          <rect key={`hl${i}`} className="seat-pulse" x={p.x - 6} y={p.y - 6} width={p.w + 12} height={p.h + 12} rx={10}
            fill="none" stroke={THEME.primary} strokeWidth={12} />
        ),
      )}
    </svg>
  )
}

interface Props {
  tableNumber?: string | null
}

function SeatMap({ tableNumber }: Props) {
  const [open, setOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const highlight = normalizeTable(tableNumber)

  // 放大後自動捲到自己的桌子
  const scrollToMine = (visible: boolean) => {
    if (!visible) return
    const mine = scrollRef.current?.querySelector('[data-mine]')
    mine?.scrollIntoView({ block: 'center', inline: 'center' })
  }

  return (
    <div style={{ marginTop: 16 }}>
      <div
        role="button"
        onClick={() => setOpen(true)}
        style={{
          position: 'relative',
          background: '#F4F4F7',
          borderRadius: 16,
          padding: 10,
          cursor: 'zoom-in',
          border: '1px solid #eee',
        }}
      >
        <MapSvg highlight={highlight} />
        <span style={{
          position: 'absolute', right: 10, bottom: 10,
          background: 'rgba(0,0,0,0.6)', color: 'white', borderRadius: 999,
          padding: '2px 10px', fontSize: 12,
        }}>
          <ExpandOutlined /> 點擊放大
        </span>
      </div>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        centered
        width="min(960px, 96vw)"
        title="座位圖"
        afterOpenChange={scrollToMine}
        styles={{ body: { padding: 0 } }}
      >
        <div ref={scrollRef} style={{ overflow: 'auto', maxHeight: '75vh', background: '#F4F4F7', borderRadius: 12 }}>
          <div style={{ padding: 12, width: 'max-content' }}>
            <MapSvg highlight={highlight} width={900} />
          </div>
        </div>
        {highlight && (
          <Text style={{ display: 'block', textAlign: 'center', marginTop: 8, color: THEME.primary, fontWeight: 'bold' }}>
            紅框閃爍的就是你的桌子
          </Text>
        )}
      </Modal>
    </div>
  )
}

export default SeatMap
