import { useState, useId } from 'react'
import { format, parseISO } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { TrendingUp, Calendar } from 'lucide-react'

interface TrendDataPoint {
  date: string
  count: number
}

interface TrendChartProps {
  data: TrendDataPoint[]
  isLoading?: boolean
  title?: string
  description?: string
}

export function TrendChart({
  data,
  isLoading,
  title = 'Tren Klik Marketplace',
  description = 'Aktivitas klik pengunjung ke tautan marketplace toko Anda.',
}: TrendChartProps) {
  const gradientId = useId()
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  if (isLoading) {
    return (
      <Card className="col-span-full">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-56 w-full" />
        </CardContent>
      </Card>
    )
  }

  const chartData = data.length > 0 ? data : []
  const maxCount = Math.max(...chartData.map((d) => d.count), 5)

  const width = 800
  const height = 220
  const padLeft = 40
  const padRight = 20
  const padTop = 20
  const padBottom = 35

  const chartWidth = width - padLeft - padRight
  const chartHeight = height - padTop - padBottom

  const points = chartData.map((d, index) => {
    const x =
      chartData.length > 1
        ? padLeft + (index / (chartData.length - 1)) * chartWidth
        : padLeft + chartWidth / 2
    const y = padTop + chartHeight - (d.count / maxCount) * chartHeight
    return { x, y, ...d }
  })

  // Smooth bezier curve generator
  let linePath = ''
  let areaPath = ''

  if (points.length === 1) {
    const p = points[0]
    linePath = `M ${padLeft} ${p.y} L ${width - padRight} ${p.y}`
    areaPath = `M ${padLeft} ${p.y} L ${width - padRight} ${p.y} L ${width - padRight} ${padTop + chartHeight} L ${padLeft} ${padTop + chartHeight} Z`
  } else if (points.length > 1) {
    linePath = `M ${points[0].x} ${points[0].y}`
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i]
      const p1 = points[i + 1]
      const cp1x = p0.x + (p1.x - p0.x) / 2
      const cp1y = p0.y
      const cp2x = p0.x + (p1.x - p0.x) / 2
      const cp2y = p1.y
      linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`
    }
    const first = points[0]
    const last = points[points.length - 1]
    areaPath = `${linePath} L ${last.x} ${padTop + chartHeight} L ${first.x} ${padTop + chartHeight} Z`
  }

  const totalPeriodClicks = chartData.reduce((acc, curr) => acc + curr.count, 0)

  return (
    <Card className="col-span-full overflow-hidden">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 gap-2">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" />
            {title}
          </CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 rounded-lg px-2.5 py-1 border self-start sm:self-auto">
          <Calendar className="size-3.5" />
          <span>Total periode: <strong className="text-foreground">{totalPeriodClicks} klik</strong></span>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {chartData.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
            Belum ada data klik untuk periode ini.
          </div>
        ) : (
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary, #2563eb)" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="var(--color-primary, #2563eb)" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Horizontal Lines */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padTop + chartHeight * (1 - ratio)
                const val = Math.round(maxCount * ratio)
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="currentColor"
                      className="text-border/60"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10"
                      className="fill-muted-foreground font-mono text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                )
              })}

              {/* Gradient Area Fill */}
              {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

              {/* Line Stroke */}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="currentColor"
                  className="text-primary"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Points & Tooltips */}
              {points.map((p, idx) => {
                const isHovered = hoveredIndex === idx
                let formattedDate = p.date
                try {
                  formattedDate = format(parseISO(p.date), 'dd MMM', { locale: idLocale })
                } catch {
                  // fallback to raw
                }

                // Show only some labels if there are many points
                const showLabel =
                  points.length <= 8 ||
                  idx === 0 ||
                  idx === points.length - 1 ||
                  idx % Math.ceil(points.length / 7) === 0

                return (
                  <g key={p.date}>
                    {/* X axis date label */}
                    {showLabel && (
                      <text
                        x={p.x}
                        y={height - 10}
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-muted-foreground text-[10px]"
                      >
                        {formattedDate}
                      </text>
                    )}

                    {/* Interactive hover circle */}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 6 : 3.5}
                      className="fill-background stroke-primary stroke-[2] transition-all cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                    />

                    {/* Tooltip on hover */}
                    {isHovered && (
                      <g className="pointer-events-none transition-opacity">
                        <rect
                          x={Math.min(Math.max(p.x - 45, 5), width - 95)}
                          y={Math.max(p.y - 42, 5)}
                          width="90"
                          height="32"
                          rx="6"
                          className="fill-popover stroke-border stroke-[1] shadow-lg"
                        />
                        <text
                          x={Math.min(Math.max(p.x, 50), width - 50)}
                          y={Math.max(p.y - 28, 19)}
                          textAnchor="middle"
                          fontSize="9"
                          className="fill-muted-foreground"
                        >
                          {formattedDate}
                        </text>
                        <text
                          x={Math.min(Math.max(p.x, 50), width - 50)}
                          y={Math.max(p.y - 15, 32)}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="bold"
                          className="fill-popover-foreground"
                        >
                          {p.count} klik
                        </text>
                      </g>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
