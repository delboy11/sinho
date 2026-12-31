import { useEffect, useMemo, useState } from 'react'
import { Header } from '@/components/header'
import { SignalCard } from '@/components/signal-card'
import { useMediaQuery, useNow, WIDE } from '@/hooks'
import { formatClock, secondsOfDayKST } from '@/lib/signals'
import { CrossingMap } from './crossing-map'
import { SearchBar } from './search'
import type { Intersection, Leg } from './timetable'
import { dayInfoKST, distance, hasSignalNow, LEG_NAMES, legsOf, legState, nextStart } from './timetable'
import dataUrl from './timetable.json?url'

const FIRST = '2589' // 숭실대정문

/** 09:10 */
const clock = (ms: number) => formatClock(secondsOfDayKST(ms)).slice(0, 5)

function LegCard({ item, leg, now, className }: { item: Intersection; leg: Leg; now: number; className?: string }) {
  const state = legState(item, leg, now)
  const isGreen = state ? state.light !== 'stop' : false
  const flashing = state?.light === 'flash'
  const next = state ? null : nextStart(item, leg, now)
  return (
    <SignalCard
      label={LEG_NAMES[leg]}
      isGreen={isGreen}
      remain={state?.remain ?? null}
      progress={state?.remain && state.duration ? state.remain / state.duration : 0}
      status={!state ? '정보 없음' : flashing ? '깜빡임' : isGreen ? '초록불' : '빨간불'}
      caption={!state ? (next ? `${clock(next)}부터 나와요` : '오늘은 더 없어요') : flashing ? '빨간불까지' : isGreen ? '남은 시간' : '초록불까지'}
      unknown={!state}
      className={className}
    />
  )
}

function Crossings({ item, now }: { item: Intersection; now: number }) {
  const legs = legsOf(item)
  const holiday = dayInfoKST(now).holiday
  return (
    <section>
      <h2 className="mb-2 text-[1.0625rem] font-extrabold tracking-[-0.02em] wide:mb-2.5">{item.name}</h2>
      {holiday && (
        <p className="mb-2 text-[13px] font-bold text-stop-ink">공휴일은 신호 시간이 달라서 보여드리지 않아요.</p>
      )}
      {!holiday && !hasSignalNow(item, now) && (
        <p className="mb-2 text-[13px] leading-snug font-medium text-muted-foreground">
          지금은 신호 간격이 들쭉날쭉하거나 기록이 적어서 계산할 수 없는 시간대예요.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 wide:gap-2.5">
        {legs.map((leg, i) => (
          <LegCard
            key={leg}
            item={item}
            leg={leg}
            now={now}
            className={legs.length % 2 === 1 && i === 0 ? 'col-span-2' : undefined}
          />
        ))}
      </div>
    </section>
  )
}

function Nearby({ items, from, onSelect }: { items: Intersection[]; from: Intersection; onSelect: (item: Intersection) => void }) {
  const near = useMemo(
    () =>
      items
        .filter((item) => item.id !== from.id)
        .map((item) => ({ item, meters: distance(item.lat, item.lng, from.lat, from.lng) }))
        .sort((a, b) => a.meters - b.meters)
        .slice(0, 6),
    [items, from],
  )
  return (
    <section>
      <h2 className="mb-1 text-sm font-extrabold text-muted-foreground">가까운 교차로</h2>
      <ul className="divide-y divide-border">
        {near.map(({ item, meters }) => (
          <li key={item.id}>
            <button
              type="button"
              className="flex w-full items-baseline justify-between gap-3 py-2.5 text-left text-sm font-bold hover:text-ring focus-visible:text-ring focus-visible:outline-none"
              onClick={() => onSelect(item)}
            >
              <span className="min-w-0 truncate">{item.name}</span>
              <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                {meters < 1000 ? `${Math.round(meters / 10) * 10}m` : `${(meters / 1000).toFixed(1)}km`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Notice() {
  return (
    <p className="text-xs leading-snug font-medium text-muted-foreground">
      <a href="https://t-data.seoul.go.kr" target="_blank" rel="noreferrer" className="underline underline-offset-2">
        서울시 T-Data
      </a>
      의 2026년 12월 신호 기록으로 계산해서 실제와 다를 수 있어요. 건널 때는 꼭 신호등을 보세요.{' '}
      <a href="/" className="font-bold text-foreground underline underline-offset-2">
        동탄 보기
      </a>
    </p>
  )
}

export default function App() {
  const now = useNow()
  const wide = useMediaQuery(WIDE)
  const [items, setItems] = useState<Intersection[]>([])
  const [selected, setSelected] = useState<Intersection | null>(null)
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch(dataUrl)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((list: Intersection[]) => {
        const wanted = location.hash.slice(1)
        setItems(list)
        setSelected(list.find(({ id }) => id === wanted) ?? list.find(({ id }) => id === FIRST) ?? list[0])
      })
      .catch(() => setMessage('시간표를 불러오지 못했어요. 새로고침해 주세요.'))
  }, [])

  // 주소의 # 뒤가 바뀌면(링크, 직접 입력) 그 교차로로 옮김
  useEffect(() => {
    const follow = () => {
      const item = items.find(({ id }) => id === location.hash.slice(1))
      if (item) setSelected(item)
    }
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [items])

  const select = (item: Intersection) => {
    setSelected(item)
    setMessage('')
    history.replaceState(null, '', `#${item.id}`)
  }

  const locate = () => {
    if (!navigator.geolocation) return setMessage('이 브라우저에서는 위치를 쓸 수 없어요.')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        const here = { lat: coords.latitude, lng: coords.longitude }
        let best = items[0]
        let meters = Infinity
        for (const item of items) {
          const d = distance(item.lat, item.lng, here.lat, here.lng)
          if (d < meters) [best, meters] = [item, d]
        }
        if (meters > 3000) return setMessage('근처에 시간표가 있는 교차로가 없어요. 서울에서만 돼요.')
        setMe(here)
        select(best)
      },
      () => {
        setLocating(false)
        setMessage('위치를 알 수 없어요. 브라우저의 위치 권한을 확인해 주세요.')
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    )
  }

  const status = message && (
    <p role="status" className="text-[13px] font-bold text-stop-ink">
      {message}
    </p>
  )

  return (
    <div className="flex h-dvh flex-col bg-background wide:grid wide:grid-cols-[clamp(360px,31vw,432px)_1fr]">
      <div className="contents wide:flex wide:min-h-0 wide:flex-col wide:border-r wide:border-border">
        <Header title="서울 신호등" total={secondsOfDayKST(now)} />
        <SearchBar items={items} onSelect={select} onLocate={locate} locating={locating} />
        {wide && (
          <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-4 pb-5 [scrollbar-width:thin]">
            {status}
            {selected && <Crossings item={selected} now={now} />}
            {selected && <Nearby items={items} from={selected} onSelect={select} />}
            <Notice />
          </main>
        )}
      </div>

      <div className="min-h-40 flex-1 wide:h-dvh">
        {selected && <CrossingMap items={items} selected={selected} onSelect={select} now={now} me={me} />}
      </div>

      {!wide && (
        <main className="flex max-h-[58dvh] flex-col gap-2.5 overflow-y-auto border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {status}
          {selected && <Crossings item={selected} now={now} />}
          <Notice />
        </main>
      )}
    </div>
  )
}
