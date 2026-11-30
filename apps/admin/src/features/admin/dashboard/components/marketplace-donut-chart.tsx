import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PieChart, Globe } from 'lucide-react'

interface MarketplaceData {
  marketplaceName: string
  count: number
}

interface MarketplaceDonutChartProps {
  data: MarketplaceData[]
  isLoading?: boolean
}

const MARKETPLACE_COLORS: Record<string, string> = {
  tokopedia: '#00AA5B',
  shopee: '#EE4D2D',
  tiktok: '#FE2C55',
  'tiktok shop': '#FE2C55',
  whatsapp: '#25D366',
  instagram: '#E1306C',
  website: '#3b82f6',
  lazada: '#0f146d',
  blibli: '#0095DA',
}

const FALLBACK_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#64748b',
]

function getMarketplaceColor(name: string, index: number): string {
  const lower = name.toLowerCase().trim()
  for (const [key, color] of Object.entries(MARKETPLACE_COLORS)) {
    if (lower.includes(key)) return color
  }
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length]
}

export function MarketplaceDonutChart({ data, isLoading }: MarketplaceDonutChartProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    )
  }

  const total = data.reduce((acc, curr) => acc + curr.count, 0)
  const size = 180
  const strokeWidth = 24
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  // Calculate segment offsets
  let accumulatedPercent = 0
  const segments = data.map((item, index) => {
    const percent = total > 0 ? item.count / total : 0
    const strokeDasharray = `${percent * circumference} ${circumference * (1 - percent)}`
    const strokeDashoffset = -accumulatedPercent * circumference
    accumulatedPercent += percent
    const color = getMarketplaceColor(item.marketplaceName, index)
    return {
      ...item,
      percent: Math.round(percent * 100),
      strokeDasharray,
      strokeDashoffset,
      color,
    }
  })

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <PieChart className="size-4 text-primary" />
          Distribusi Marketplace
        </CardTitle>
        <CardDescription className="text-xs">
          Perbandingan proporsi klik dari tiap kanal penjualan.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-center">
        {data.length === 0 || total === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground">
            <Globe className="size-8 text-muted-foreground/40" />
            <p>Belum ada data klik marketplace.</p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* SVG Donut */}
            <div className="relative shrink-0 flex items-center justify-center">
              <svg width={size} height={size} className="rotate-[-90deg]">
                {/* Background Track */}
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-muted/30"
                  strokeWidth={strokeWidth}
                />

                {/* Donut Segments */}
                {segments.map((seg, idx) => (
                  <circle
                    key={idx}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    className="transition-all duration-500 ease-out"
                  />
                ))}
              </svg>

              {/* Center Text */}
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tracking-tight text-foreground">{total}</span>
                <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                  Total Klik
                </span>
              </div>
            </div>

            {/* Legend List */}
            <div className="flex-1 space-y-2 w-full">
              {segments.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-foreground">
                      {item.marketplaceName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-muted-foreground">{item.count} klik</span>
                    <span className="text-[11px] font-semibold text-foreground w-10 text-right">
                      {item.percent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
