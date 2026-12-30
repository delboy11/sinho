import { Card } from '@/components/ui/card'
import type { Junction, Signal } from '@/lib/signals'
import { signalState } from '@/lib/signals'
import { cn } from '@/lib/utils'

type CardProps = {
  /** 검은 이름표에 들어갈 글자 */
  label: string
  side?: string
  isGreen: boolean
  /** 남은 초. 모르면 null */
  remain: number | null
  /** 0~1 */
  progress: number
  status: string
  caption: string
  /** 지금 색을 모르는 카드. 빨간불로 보이지 않게 회색으로 둠 */
  unknown?: boolean
  className?: string
}

export function SignalCard(props: CardProps) {
  const { label, side, isGreen, remain, progress, status, caption, unknown, className } = props

  return (
    <Card
      className={cn(
        'gap-0 rounded-2xl py-0 [--card-spacing:0px] transition-colors duration-200',
        isGreen
          ? 'bg-go text-white ring-1 ring-go-deep/25 shadow-[0_6px_16px_-6px_rgb(11_135_67/0.5)]'
          : 'bg-card text-foreground ring-1 ring-border shadow-[0_1px_2px_rgb(17_24_32/0.04)]',
        className,
      )}
    >
      <div className="px-3 pt-2.5 pb-2 wide:px-3.5 wide:pt-3 wide:pb-2.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center rounded-md px-1.5 py-0.5 text-xs leading-none font-extrabold',
                isGreen ? 'bg-white/20 text-white' : 'bg-foreground text-white',
              )}
            >
              {label}
            </span>
            {side && (
              <span
                className={cn(
                  'text-[13px] leading-none font-bold',
                  isGreen ? 'text-white/90' : 'text-muted-foreground',
                )}
              >
                {side}
              </span>
            )}
          </div>
          <span
            className={cn(
              'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] leading-none font-extrabold',
              isGreen && 'bg-white text-go',
              !isGreen && (unknown ? 'bg-muted text-muted-foreground' : 'bg-stop-soft text-stop-ink'),
            )}
          >
            {status}
          </span>
        </div>

        <p className="mt-1.5 flex items-baseline gap-0.5 tabular-nums wide:mt-2">
          <span
            className={cn(
              'text-[3.375rem] leading-none font-black tracking-[-0.04em] wide:text-[3rem]',
              unknown && 'text-muted-foreground/40',
            )}
          >
            {remain ?? '–'}
          </span>
          {remain !== null && (
            <span
              className={cn(
                'text-base font-extrabold wide:text-lg',
                isGreen ? 'text-white/90' : 'text-muted-foreground',
              )}
            >
              초
            </span>
          )}
        </p>

        <p
          className={cn(
            'mt-1 text-[13px] leading-tight font-bold',
            isGreen ? 'text-white/90' : 'text-muted-foreground',
          )}
        >
          {caption}
        </p>
      </div>

      <div className={cn('h-1 w-full', isGreen ? 'bg-black/20' : 'bg-muted')}>
        <div
          className={cn(
            'h-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none',
            isGreen ? 'bg-white/90' : 'bg-stop/75',
          )}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </Card>
  )
}

function JunctionCard({ junction, signal, total, className }: JunctionCardProps) {
  const { isGreen, remain, duration } = signalState(junction, signal.no, total)
  return (
    <SignalCard
      label={`${signal.no}번`}
      side={signal.side}
      isGreen={isGreen}
      remain={remain}
      progress={remain / duration}
      status={isGreen ? '초록불' : '빨간불'}
      caption={isGreen ? '남은 시간' : '초록불까지'}
      className={className}
    />
  )
}

type JunctionCardProps = { junction: Junction; signal: Signal; total: number; className?: string }

export function SignalGrid({ junction, total }: { junction: Junction; total: number }) {
  return (
    <div className="grid grid-cols-2 gap-2 wide:gap-2.5">
      {junction.layout.map((no, i) => (
        <JunctionCard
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
