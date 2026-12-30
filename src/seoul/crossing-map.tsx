import { useEffect, useRef, useState } from 'react'
import { ZoomButtons } from '@/components/zoom-buttons'
import type { Intersection, Leg } from './timetable'
import { hasSignalNow, LEG_NAMES, legsOf, legState } from './timetable'

type Props = {
  items: Intersection[]
  selected: Intersection
  onSelect: (item: Intersection) => void
  now: number
  me: { lat: number; lng: number } | null
}
type Bubble = { leg: Leg; el: HTMLElement; seconds: HTMLElement }

const START_LEVEL = 2
/** 이보다 멀리서 보면 점이 너무 많아져서 그리지 않음 */
const DOT_LEVEL = 6

/** 교차로 중심에서 횡단보도 쪽으로 옮길 거리(도)와, 말풍선에서 그 자리에 맞출 부분 */
const OFFSET = 0.000125
const UNIT: Record<Leg, [north: number, east: number]> = {
  N: [1, 0],
  NE: [0.7, 0.7],
  E: [0, 1],
  SE: [-0.7, 0.7],
  S: [-1, 0],
  SW: [-0.7, -0.7],
  W: [0, -1],
  NW: [0.7, -0.7],
}

const mapsReady = () => Boolean(window.kakao?.maps?.Map)

export function CrossingMap({ items, selected, onSelect, now, me }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<kakao.maps.Map | null>(null)
  const [far, setFar] = useState(false)
  const bubbles = useRef<Bubble[]>([])
  const nowRef = useRef(now)
  const selectedRef = useRef(selected)
  const centered = useRef(selected.id)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    nowRef.current = now
    onSelectRef.current = onSelect
    selectedRef.current = selected
  }, [now, onSelect, selected])

  useEffect(() => {
    const node = container.current
    if (!node || !mapsReady()) return
    const center = () => new kakao.maps.LatLng(selectedRef.current.lat, selectedRef.current.lng)
    const instance = new kakao.maps.Map(node, { center: center(), level: START_LEVEL })
    instance.setMaxLevel(9)
    setMap(instance)

    let width = node.clientWidth
    const observer = new ResizeObserver(() => {
      const turned = node.clientWidth !== width
      width = node.clientWidth
      instance.relayout()
      if (turned) instance.setCenter(center())
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
      node.replaceChildren()
      setMap(null)
    }
  }, [])

  // 화면 안에 있는 교차로만 점으로 그림
  useEffect(() => {
    if (!map) return
    const drawn = new Map<string, kakao.maps.CustomOverlay>()
    const draw = () => {
      const bounds = map.getBounds()
      const sw = bounds.getSouthWest()
      const ne = bounds.getNorthEast()
      const tooFar = map.getLevel() > DOT_LEVEL
      setFar(tooFar)
      const visible = new Set<string>()
      for (const item of tooFar ? [] : items) {
        if (item.id === selected.id) continue
        if (item.lat < sw.getLat() || item.lat > ne.getLat()) continue
        if (item.lng < sw.getLng() || item.lng > ne.getLng()) continue
        visible.add(item.id)
        if (drawn.has(item.id)) continue
        const el = document.createElement('button')
        el.type = 'button'
        el.className = 'crossing-dot'
        el.title = item.name
        el.setAttribute('aria-label', `${item.name} 보기`)
        el.dataset.now = String(hasSignalNow(item, nowRef.current))
        el.addEventListener('click', () => onSelectRef.current(item))
        drawn.set(
          item.id,
          new kakao.maps.CustomOverlay({
            map,
            position: new kakao.maps.LatLng(item.lat, item.lng),
            content: el,
            yAnchor: 0.5,
            clickable: true,
          }),
        )
      }
      for (const [id, overlay] of drawn) {
        if (visible.has(id)) continue
        overlay.setMap(null)
        drawn.delete(id)
      }
    }
    draw()
    kakao.maps.event.addListener(map, 'idle', draw)
    return () => {
      kakao.maps.event.removeListener(map, 'idle', draw)
      drawn.forEach((overlay) => overlay.setMap(null))
    }
  }, [map, items, selected])

  // 고른 교차로의 횡단보도마다 남은 초를 띄움
  useEffect(() => {
    if (!map) return
    const legs = legsOf(selected)
    const overlays = legs.map((leg) => {
      const [north, east] = UNIT[leg]
      const el = document.createElement('div')
      el.className = 'signal-bubble signal-bubble--leg'
      // 지도를 멀리 봐도 겹치지 않게 픽셀로도 벌림. 북쪽과 북동쪽처럼 이웃하면 대각선 쪽을 더 밂
      const crowded = leg.length === 2 && legs.some((other) => other.length === 1 && leg.includes(other))
      const [x, y] = leg.length === 1 ? [14, 14] : crowded ? [42, 28] : [20, 14]
      el.style.translate = `${Math.sign(east) * x}px ${-Math.sign(north) * y}px`
      const label = document.createElement('span')
      label.className = 'signal-bubble__no'
      label.textContent = LEG_NAMES[leg]
      const seconds = document.createElement('strong')
      seconds.className = 'signal-bubble__sec'
      el.append(label, seconds)
      bubbles.current.push({ leg, el, seconds })
      return new kakao.maps.CustomOverlay({
        map,
        position: new kakao.maps.LatLng(selected.lat + north * OFFSET, selected.lng + east * OFFSET * 1.26),
        content: el,
        xAnchor: crowded ? (1 - Math.sign(east)) / 2 : (1 - east) / 2,
        yAnchor: crowded ? 0.5 : (1 + north) / 2,
      })
    })
    if (centered.current !== selected.id) {
      centered.current = selected.id
      if (map.getLevel() > START_LEVEL + 1) map.setLevel(START_LEVEL)
      map.panTo(new kakao.maps.LatLng(selected.lat, selected.lng))
    }
    return () => {
      overlays.forEach((overlay) => overlay.setMap(null))
      bubbles.current = []
    }
  }, [map, selected])

  useEffect(() => {
    bubbles.current.forEach(({ leg, el, seconds }) => {
      const state = legState(selected, leg, now)
      el.dataset.state = !state ? 'none' : state.light === 'stop' ? 'stop' : 'go'
      seconds.textContent = String(state?.remain ?? '–')
    })
  }, [map, selected, now])

  useEffect(() => {
    if (!map || !me) return
    const el = document.createElement('div')
    el.className = 'size-4 rounded-full border-[3px] border-white bg-[#0f6cbd] shadow-md'
    const overlay = new kakao.maps.CustomOverlay({
      map,
      position: new kakao.maps.LatLng(me.lat, me.lng),
      content: el,
      yAnchor: 0.5,
    })
    return () => overlay.setMap(null)
  }, [map, me])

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
      {far && (
        <p className="pointer-events-none absolute inset-x-0 top-3 z-10 mx-auto w-fit rounded-lg bg-foreground px-3 py-1.5 text-xs font-bold text-white">
          확대하면 교차로가 보여요
        </p>
      )}
      <ZoomButtons
        onZoom={(delta) => map?.setLevel(map.getLevel() + delta, { animate: true })}
      />
    </div>
  )
}
