import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Award, ExternalLink, Package } from 'lucide-react'

interface ProductClickData {
  productId: string
  productName: string
  productSlug: string
  count: number
}

interface TopProductsChartProps {
  data: ProductClickData[]
  isLoading?: boolean
}

export function TopProductsChart({ data, isLoading }: TopProductsChartProps) {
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

  const topItems = data.slice(0, 5)
  const maxCount = Math.max(...topItems.map((item) => item.count), 1)

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Award className="size-4 text-primary" />
          Top Produk Paling Diminati
        </CardTitle>
        <CardDescription className="text-xs">
          Produk dengan frekuensi klik marketplace terbanyak oleh calon pembeli.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-center pt-2">
        {topItems.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground">
            <Package className="size-8 text-muted-foreground/40" />
            <p>Belum ada aktivitas klik produk.</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {topItems.map((product, index) => {
              const rank = index + 1
              const percentage = Math.round((product.count / maxCount) * 100)

              return (
                <div key={product.productId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`size-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                          rank === 1
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                            : rank === 2
                              ? 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30'
                              : rank === 3
                                ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30'
                                : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {rank}
                      </span>
                      <Link
                        to={`/products/${product.productId}`}
                        className="truncate font-medium hover:text-primary hover:underline transition-colors flex items-center gap-1"
                      >
                        {product.productName}
                        <ExternalLink className="size-3 text-muted-foreground opacity-50" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="secondary" className="font-mono text-[11px] px-1.5 py-0">
                        {product.count} klik
                      </Badge>
                    </div>
                  </div>

                  {/* Horizontal Bar */}
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        rank === 1
                          ? 'bg-gradient-to-r from-amber-500 to-primary'
                          : 'bg-primary/80'
                      }`}
                      style={{ width: `${Math.max(percentage, 6)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
