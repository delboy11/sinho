import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ZoomButtons({ onZoom }: { onZoom: (delta: number) => void }) {
  return (
    <div className="absolute right-3 bottom-3 z-10 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[0_2px_10px_rgb(17_24_32/0.14)]">
      <Button
        variant="ghost"
        className="size-10 rounded-none text-foreground hover:bg-muted wide:size-11"
        aria-label="지도 확대"
        onClick={() => onZoom(-1)}
      >
        <Plus className="size-5" />
      </Button>
      <Button
        variant="ghost"
        className="size-10 rounded-none border-t border-t-border text-foreground hover:bg-muted wide:size-11"
        aria-label="지도 축소"
        onClick={() => onZoom(1)}
      >
        <Minus className="size-5" />
      </Button>
    </div>
  )
}
