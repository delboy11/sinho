import { Card } from '@/components/ui/card'
import type { Junction, Signal } from '@/lib/signals'
import { signalState } from '@/lib/signals'
import { cn } from '@/lib/utils'

type Props = { junction: Junction; signal: Signal; total: number; className?: string }

export function SignalCard({ junction, signal, total, className }: Props) {
  const { isGreen, remain, duration } = signalState(junction, signal.no, total)

  return (
    <Card
      className={cn(
        'gap-0 rounded-2xl px-4 pt-3 pb-4 text-white ring-0 wide:pt-2.5 wide:pb-3.5',
        isGreen ? 'bg-go' : 'bg-stop',
        className,
      )}
    >
      <div className="flex items-baseline justify-between gap-2 text-[15px] font-bold">
        <span>{signal.no}번</span>
        <span>{signal.side}</span>
      </div>
      <p className="mt-1 flex items-baseline gap-1 tabular-nums">
        <span className="text-[clamp(3.25rem,15vw,4.25rem)] leading-none font-black tracking-[-0.04em] wide:text-[3.5rem]">
          {remain}
        </span>
        <span className="text-xl font-extrabold">초</span>
      </p>
      <p className="mt-1.5 text-[15px] leading-tight font-bold">
        {isGreen ? '초록불 남은 시간' : '초록불까지'}
      </p>
      <div className="mt-3 h-1.5 wide:mt-2.5 overflow-hidden rounded-full bg-black/25">
        <div
          className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
          style={{ width: `${(remain / duration) * 100}%` }}
        />
      </div>
    </Card>
  )
}

export function SignalGrid({ junction, total }: { junction: Junction; total: number }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {junction.layout.map((no, i) => (
        <SignalCard
          key={no}
          junction={junction}
          signal={junction.signals[no - 1]}
          total={total}
          className={junction.layout.length % 2 === 1 && i === 0 ? 'col-span-2' : undefined}
        />
      ))}
    </div>
  )
}
