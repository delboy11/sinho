import { formatClock } from '@/lib/signals'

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

export function Header({ title, total }: { title: string; total: number }) {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-2.5 wide:px-5 wide:py-3.5">
      <div className="flex items-center gap-2">
        <BrandMark />
        <h1 className="text-[1.125rem] leading-none font-black tracking-[-0.03em] wide:text-[1.375rem]">
          {title}
        </h1>
      </div>
      <time className="rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-extrabold tracking-[-0.02em] tabular-nums text-foreground wide:text-[15px]">
        {formatClock(total)}
      </time>
    </header>
  )
}
