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

function Header({ total }: { total: number }) {
  return (
    <header className="flex items-center justify-between bg-linear-to-b from-sky-top to-sky-bottom px-4 py-3 wide:px-5 wide:pt-5 wide:pb-3">
      <h1 className="text-2xl font-black tracking-tight wide:text-[2rem]">나상 신호등</h1>
      <time className="rounded-full bg-sun px-3 py-1 text-base font-extrabold tabular-nums wide:text-lg">
        {formatClock(total)}
      </time>
    </header>
  )
}

function Notice() {
  return (
    <p className="text-[13px] leading-snug font-medium text-muted-foreground">
      2024년 주기로 계산해서 실제와 다를 수 있어요. 건널 때는 꼭 신호등을 보세요.
    </p>
  )
}

export default function App() {
  const total = useSecondsOfDay()
  const wide = useMediaQuery(WIDE)
  const [selected, setSelected] = useState(junctions[0])

  return (
    <div className="flex h-dvh flex-col wide:grid wide:grid-cols-[clamp(340px,34vw,440px)_1fr]">
      <div className="contents wide:flex wide:min-h-0 wide:flex-col wide:overflow-y-auto wide:[scrollbar-width:thin]">
        <Header total={total} />
        {wide && (
          <main className="flex flex-col gap-4 px-5 pt-2 pb-4">
            {junctions.map((junction) => (
              <section key={junction.id}>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xl font-extrabold tracking-tight">{junction.name}</h2>
                  <Button
                    variant="ghost"
                    className={cn(
                      'h-9 rounded-full px-3.5 text-sm font-bold',
                      junction === selected ? 'bg-sun hover:bg-sun' : 'bg-muted',
                    )}
                    aria-pressed={junction === selected}
                    onClick={() => setSelected(junction)}
                  >
                    지도에서 보기
                  </Button>
                </div>
                <SignalGrid junction={junction} total={total} />
              </section>
            ))}
            <Notice />
          </main>
        )}
      </div>

      <div className="min-h-40 flex-1 wide:h-dvh">
        <SignalMap selected={selected} onSelect={setSelected} total={total} />
      </div>

      {!wide && (
        <main className="px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <Tabs
            value={selected.id}
            onValueChange={(id) => setSelected(junctions.find((j) => j.id === id) ?? junctions[0])}
            className="gap-3"
          >
            <TabsList className="w-full rounded-full p-1 group-data-horizontal/tabs:h-12">
              {junctions.map((junction) => (
                <TabsTrigger
                  key={junction.id}
                  value={junction.id}
                  className="h-full rounded-full text-base font-extrabold text-foreground/70 data-active:bg-sun data-active:text-foreground"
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
          <div className="mt-3">
            <Notice />
          </div>
        </main>
      )}
    </div>
  )
}
