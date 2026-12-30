import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { SignalGrid } from '@/components/signal-card'
import { SignalMap } from '@/components/signal-map'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useMediaQuery, useSecondsOfDay } from '@/hooks'
import { formatClock, junctions } from '@/lib/signals'
import { cn } from '@/lib/utils'

// index.css의 wide 변형과 같은 조건
const WIDE = '(min-width: 1024px), (min-width: 640px) and (orientation: landscape)'

function BrandMark() {
  return (
    <svg
      viewBox="0 0 20 28"
      className="h-6 w-[17px] shrink-0 wide:h-7 wide:w-5"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="18" height="26" rx="6.5" fill="#111820" />
      <circle cx="10" cy="9.5" r="4" fill="#e53935" />
      <circle cx="10" cy="18.5" r="4" fill="#1db954" />
    </svg>
  )
}

function Header({ total }: { total: number }) {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-2.5 wide:px-5 wide:py-3.5">
      <div className="flex items-center gap-2">
        <BrandMark />
        <h1 className="text-[1.125rem] leading-none font-black tracking-[-0.03em] wide:text-[1.375rem]">
          나상 신호등
        </h1>
      </div>
      <time className="rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-extrabold tracking-[-0.02em] tabular-nums text-foreground wide:text-[15px]">
        {formatClock(total)}
      </time>
    </header>
  )
}

function Notice() {
  return (
    <p className="text-xs leading-snug font-medium text-muted-foreground">
      2024년 주기로 계산해서 실제와 다를 수 있어요. 건널 때는 꼭 신호등을 보세요.
    </p>
  )
}

export default function App() {
  const total = useSecondsOfDay()
  const wide = useMediaQuery(WIDE)
  const [selected, setSelected] = useState(junctions[0])

  return (
    <div className="flex h-dvh flex-col bg-background wide:grid wide:grid-cols-[clamp(360px,31vw,432px)_1fr]">
      <div className="contents wide:flex wide:min-h-0 wide:flex-col wide:overflow-y-auto wide:border-r wide:border-border wide:bg-background wide:[scrollbar-width:thin]">
        <Header total={total} />
        {wide && (
          <main className="flex flex-col gap-5 px-5 pt-4 pb-5">
            {junctions.map((junction) => {
              const isSelected = junction === selected
              return (
                <section key={junction.id}>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h2 className="text-[1.0625rem] font-extrabold tracking-[-0.02em] text-foreground">
                      {junction.name}
                    </h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        'h-8 gap-1 rounded-lg px-2.5 text-xs font-bold',
                        isSelected
                          ? 'bg-foreground text-white hover:bg-foreground/90 hover:text-white'
                          : 'border border-border bg-card text-foreground hover:bg-muted',
                      )}
                      aria-pressed={isSelected}
                      onClick={() => setSelected(junction)}
                    >
                      <MapPin className="size-3.5" />
                      {isSelected ? '지도에 표시 중' : '지도에서 보기'}
                    </Button>
                  </div>
                  <SignalGrid junction={junction} total={total} />
                </section>
              )
            })}
            <Notice />
          </main>
        )}
      </div>

      <div className="min-h-40 flex-1 wide:h-dvh">
        <SignalMap selected={selected} onSelect={setSelected} total={total} />
      </div>

      {!wide && (
        <main className="border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(17_24_32/0.06)]">
          <Tabs
            value={selected.id}
            onValueChange={(id) => setSelected(junctions.find((j) => j.id === id) ?? junctions[0])}
            className="gap-2.5"
          >
            <TabsList className="w-full rounded-xl bg-muted p-1 group-data-horizontal/tabs:h-10">
              {junctions.map((junction) => (
                <TabsTrigger
                  key={junction.id}
                  value={junction.id}
                  className="h-full rounded-lg text-sm font-bold text-muted-foreground data-active:bg-card data-active:font-extrabold data-active:text-foreground data-active:shadow-xs"
                >
                  {junction.name}
                </TabsTrigger>
              ))}
            </TabsList>
            {junctions.map((junction) => (
              <TabsContent key={junction.id} value={junction.id}>
                <SignalGrid junction={junction} total={total} />
              </TabsContent>
            ))}
          </Tabs>
          <div className="mt-2.5">
            <Notice />
          </div>
        </main>
      )}
    </div>
  )
}
