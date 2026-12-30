import { useEffect, useState, useSyncExternalStore } from 'react'
import { secondsOfDayKST } from '@/lib/signals'

// index.css의 wide 변형과 같은 조건
export const WIDE = '(min-width: 1024px), (min-width: 640px) and (orientation: landscape)'

/** 한국 시간 0시부터 지난 초. 초가 바뀔 때만 다시 그림 */
export function useSecondsOfDay() {
  const [total, setTotal] = useState(() => secondsOfDayKST(Date.now()))
  useEffect(() => {
    const id = setInterval(() => setTotal(secondsOfDayKST(Date.now())), 100)
    return () => clearInterval(id)
  }, [])
  return total
}

/** 지금 시각(ms). 초가 바뀔 때만 다시 그림 */
export function useNow() {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000) * 1000)
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000) * 1000), 100)
    return () => clearInterval(id)
  }, [])
  return now
}

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}
