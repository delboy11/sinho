import { LocateFixed, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Intersection } from './timetable'

type Props = {
  items: Intersection[]
  onSelect: (item: Intersection) => void
  onLocate: () => void
  locating: boolean
}

const squash = (text: string) => text.replace(/\s/g, '').toLowerCase()

export function SearchBar({ items, onSelect, onLocate, locating }: Props) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo(() => {
    const query = squash(text)
    if (!query) return []
    return items
      .map((item) => ({ item, at: squash(item.name).indexOf(query) }))
      .filter(({ at }) => at >= 0)
      .sort((a, b) => a.at - b.at || a.item.name.length - b.item.name.length)
      .slice(0, 7)
      .map(({ item }) => item)
  }, [items, text])

  const choose = (item: Intersection) => {
    onSelect(item)
    setText('')
    setOpen(false)
  }

  return (
    <div className="flex shrink-0 gap-2 border-b border-border bg-card px-4 py-2 wide:px-5 wide:py-3">
      <form
        className="relative min-w-0 flex-1"
        onSubmit={(event) => {
          event.preventDefault()
          if (results[0]) choose(results[0])
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="교차로 이름"
          aria-label="교차로 이름으로 찾기"
          autoComplete="off"
          className="h-10 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-base font-bold outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 wide:text-sm"
        />
        {open && text.trim() && (
          <ul className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-border bg-card py-1 shadow-lg">
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="w-full px-3 py-2.5 text-left text-sm font-bold hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  onClick={() => choose(item)}
                >
                  {item.name}
                </button>
              </li>
            ))}
            {results.length === 0 && (
              <li className="px-3 py-2.5 text-sm font-medium text-muted-foreground">
                찾는 교차로가 없어요
              </li>
            )}
          </ul>
        )}
      </form>
      <Button
        variant="ghost"
        className="h-10 gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-bold hover:bg-muted"
        onClick={onLocate}
        disabled={locating}
      >
        <LocateFixed className="size-4" />
        {locating ? '찾는 중' : '내 주변'}
      </Button>
    </div>
  )
}
