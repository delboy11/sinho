import { Minus, Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import type { Junction } from '@/lib/signals'
import { junctions, signalState } from '@/lib/signals'

type Props = { selected: Junction; onSelect: (junction: Junction) => void; total: number }
type Bubble = { junction: Junction; no: number; el: HTMLButtonElement; seconds: HTMLElement }

// 말풍선이 좌표 위쪽(yAnchor: 1)에 그려지므로 경계 상자 중심에서 살짝 북쪽으로 보정
function visualCenter(junction: Junction): [lat: number, lng: number] {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const { position } of junction.signals) {
    const [lat, lng] = position
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
  }
  return [(minLat + maxLat) / 2 + 0.00005, (minLng + maxLng) / 2]
}

function paint({ junction, no, el, seconds }: Bubble, total: number) {
  const { isGreen, remain } = signalState(junction, no, total)
  el.dataset.state = isGreen ? 'go' : 'stop'
  el.setAttribute(
    'aria-label',
    `${junction.name} ${no}번, ${isGreen ? '초록불 남은 시간' : '빨간불, 초록불까지'} ${remain}초`,
  )
  seconds.textContent = String(remain)
}

const mapsReady = () => Boolean(window.kakao?.maps?.Map)

export function SignalMap({ selected, onSelect, total }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<kakao.maps.Map | null>(null)
  const bubbles = useRef<Bubble[]>([])
  const selectedRef = useRef(selected)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  // 지도와 말풍선은 한 번만 만들고, 이후에는 내용만 바꿈
  useEffect(() => {
    const node = container.current
    if (!node || !mapsReady()) return

    const center = () => new kakao.maps.LatLng(...visualCenter(selectedRef.current))
    const initialLevel = node.clientHeight > 0 && node.clientHeight < 200 ? 2 : 1
    const instance = new kakao.maps.Map(node, { center: center(), level: initialLevel })
    instance.setMaxLevel(5)
    map.current = instance

    const overlays: kakao.maps.CustomOverlay[] = []
    for (const junction of junctions) {
      for (const signal of junction.signals) {
        const el = document.createElement('button')
        el.type = 'button'
        el.className = 'signal-bubble'
        const label = document.createElement('span')
        label.className = 'signal-bubble__no'
        label.textContent = `${signal.no}번`
        const seconds = document.createElement('strong')
        seconds.className = 'signal-bubble__sec'
        el.append(label, seconds)
        el.addEventListener('click', () => onSelectRef.current(junction))
        overlays.push(
          new kakao.maps.CustomOverlay({
            map: instance,
            position: new kakao.maps.LatLng(...signal.position),
            content: el,
            yAnchor: 1,
            clickable: true,
          }),
        )
        bubbles.current.push({ junction, no: signal.no, el, seconds })
      }
    }

    // 화면 회전이나 창 크기 변경 뒤에도 고른 교차로가 가운데에 오게 함
    const observer = new ResizeObserver(() => {
      instance.relayout()
      instance.setCenter(center())
    })
    observer.observe(node)

    return () => {
      observer.disconnect()
      overlays.forEach((overlay) => overlay.setMap(null))
      bubbles.current = []
      map.current = null
      node.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (selectedRef.current === selected) return
    selectedRef.current = selected
    map.current?.panTo(new kakao.maps.LatLng(...visualCenter(selected)))
  }, [selected])

  useEffect(() => {
    bubbles.current.forEach((bubble) => paint(bubble, total))
  }, [total])

  const zoom = (delta: number) => map.current?.setLevel(map.current.getLevel() + delta, { animate: true })

  if (!mapsReady()) {
    return (
      <div className="grid size-full place-items-center bg-muted p-6 text-center text-sm font-bold text-muted-foreground">
        지도를 불러오지 못했어요. 남은 시간은 그대로 볼 수 있어요.
      </div>
    )
  }

  return (
    <div className="relative size-full">
      <div ref={container} className="size-full" />
      <div className="absolute right-3 bottom-3 z-10 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[0_2px_10px_rgb(17_24_32/0.14)]">
        <Button
          variant="ghost"
          className="size-10 rounded-none text-foreground hover:bg-muted wide:size-11"
          aria-label="지도 확대"
          onClick={() => zoom(-1)}
        >
          <Plus className="size-5" />
        </Button>
        <Button
          variant="ghost"
          className="size-10 rounded-none border-t border-t-border text-foreground hover:bg-muted wide:size-11"
          aria-label="지도 축소"
          onClick={() => zoom(1)}
        >
          <Minus className="size-5" />
        </Button>
      </div>
    </div>
  )
}
