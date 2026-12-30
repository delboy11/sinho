import { useEffect, useState, useSyncExternalStore } from 'react'
import { secondsOfDayKST } from '@/lib/signals'

/** 한국 시간 0시부터 지난 초. 초가 바뀔 때만 다시 그림 */
export function useSecondsOfDay() {
  const [total, setTotal] = useState(() => secondsOfDayKST(Date.now()))
  useEffect(() => {
    const id = setInterval(() => setTotal(secondsOfDayKST(Date.now())), 100)
    return () => clearInterval(id)
  }, [])
  return total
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
