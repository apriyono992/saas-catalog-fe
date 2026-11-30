import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import {
  MousePointerClick,
  Package,
  FolderTree,
  Palette,
  Globe,
  Plus,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react'
import { PageHeader } from '@/components/common/page-header'
import { EmptyState } from '@/components/common/empty-state'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  useClicksByDateQuery,
  useClicksByMarketplaceQuery,
  useClicksByProductQuery,
  useClicksTotalQuery,
} from '@/features/admin/analytics/api/analytics.queries'
import { useProductsQuery } from '@/features/admin/products/api/products.queries'
import { useCategoriesQuery } from '@/features/admin/categories/api/categories.queries'
import { useActivityLogsQuery } from '@/features/admin/activity-logs/api/activity-logs.queries'
import { TrendChart } from '@/features/admin/dashboard/components/trend-chart'
import { MarketplaceDonutChart } from '@/features/admin/dashboard/components/marketplace-donut-chart'
import { TopProductsChart } from '@/features/admin/dashboard/components/top-products-chart'

export default function DashboardPage() {
  const totalQuery = useClicksTotalQuery({})
  const byDateQuery = useClicksByDateQuery({})
  const byProductQuery = useClicksByProductQuery({})
  const byMarketplaceQuery = useClicksByMarketplaceQuery({})
  const productsQuery = useProductsQuery({ page: 1, limit: 100 })
  const categoriesQuery = useCategoriesQuery()
  const activityQuery = useActivityLogsQuery({ page: 1, limit: 5 })

  const topMarketplace = byMarketplaceQuery.data?.[0]
  const totalProducts = productsQuery.data?.total ?? 0
  const publishedProducts =
    productsQuery.data?.items.filter((p) => p.status === 'published').length ?? 0
  const draftProducts = productsQuery.data?.items.filter((p) => p.status === 'draft').length ?? 0
  const totalCategories = categoriesQuery.data?.length ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Ringkasan performa dan aktivitas etalase toko Anda."
        action={
          <div className="flex items-center gap-2">
            <Button size="sm" asChild>
              <Link to="/products/new">
                <Plus className="size-4 mr-1" />
                Tambah Produk
              </Link>
            </Button>
          </div>
        }
      />

      {/* Metric Cards Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Total Clicks */}
        <Card className="relative overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium text-muted-foreground">
                Total Klik Marketplace
              </CardDescription>
              <span className="rounded-lg bg-primary/10 p-2 text-primary">
                <MousePointerClick className="size-4" />
              </span>
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">
              {totalQuery.isPending ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                totalQuery.data?.total ?? 0
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Pengunjung yang klik tautan toko
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Total Products */}
        <Card className="relative overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium text-muted-foreground">
                Total Produk
              </CardDescription>
              <span className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                <Package className="size-4" />
              </span>
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">
              {productsQuery.isPending ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                totalProducts
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                {publishedProducts} aktif
              </span>
              <span>•</span>
              <span>{draftProducts} draft</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Total Categories */}
        <Card className="relative overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium text-muted-foreground">
                Total Kategori
              </CardDescription>
              <span className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                <FolderTree className="size-4" />
              </span>
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">
              {categoriesQuery.isPending ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                totalCategories
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Struktur klasifikasi produk etalase
            </p>
          </CardContent>
        </Card>

        {/* Card 4: Top Marketplace Channel */}
        <Card className="relative overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-medium text-muted-foreground">
                Marketplace Terlaris
              </CardDescription>
              <span className="rounded-lg bg-purple-500/10 p-2 text-purple-600 dark:text-purple-400">
                <Globe className="size-4" />
              </span>
            </div>
            <CardTitle className="text-xl font-bold tracking-tight truncate">
              {byMarketplaceQuery.isPending ? (
                <Skeleton className="h-7 w-28" />
              ) : (
                topMarketplace?.marketplaceName ?? '—'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {topMarketplace ? `${topMarketplace.count} klik terakumulasi` : 'Belum ada data'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Interactive Trend Chart */}
      <TrendChart
        data={byDateQuery.data ?? []}
        isLoading={byDateQuery.isPending}
        title="Tren Trafik Klik Marketplace"
        description="Pantau intensitas pengunjung yang tertarik membeli produk Anda tiap harinya."
      />

      {/* Secondary Charts: Donut + Top Products */}
      <div className="grid gap-6 lg:grid-cols-2">
        <MarketplaceDonutChart
          data={byMarketplaceQuery.data ?? []}
          isLoading={byMarketplaceQuery.isPending}
        />
        <TopProductsChart
          data={byProductQuery.data ?? []}
          isLoading={byProductQuery.isPending}
        />
      </div>

      {/* Bottom Grid: Recent Activity & Quick Navigation */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Activity (2 cols on lg) */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">Aktivitas Terkini</CardTitle>
              <CardDescription className="text-xs">
                Log riwayat perubahan dan pembaruan sistem toko.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-xs">
              <Link to="/activity-logs">
                Lihat Semua
                <ArrowUpRight className="size-3.5 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {activityQuery.isPending ? (
              <Skeleton className="h-32 w-full" />
            ) : activityQuery.data?.items.length === 0 ? (
              <EmptyState title="Belum ada aktivitas tercatat" />
            ) : (
              <ul className="divide-y divide-border">
                {activityQuery.data?.items.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <div className="size-7 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground shrink-0">
                        {log.user.email.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-xs truncate">{log.user.email}</p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono">
                            {log.action}
                          </Badge>
                          <span>{log.entity}</span>
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground font-mono">
                      {format(new Date(log.createdAt), 'MMM d, HH:mm')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions Shortcuts */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              Akses Cepat
            </CardTitle>
            <CardDescription className="text-xs">
              Pintasan menu penting untuk pengelolaan toko.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-2.5 pt-2">
            <Link
              to="/products"
              className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 rounded-md bg-primary/10 text-primary">
                  <Package className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">Kelola Produk</p>
                  <p className="text-[10px] text-muted-foreground">
                    Tambah, edit harga & varian
                  </p>
                </div>
              </div>
              <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
            </Link>

            <Link
              to="/categories"
              className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 rounded-md bg-amber-500/10 text-amber-600">
                  <FolderTree className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">Kelola Kategori</p>
                  <p className="text-[10px] text-muted-foreground">
                    Atur kategori & hierarki
                  </p>
                </div>
              </div>
              <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
            </Link>

            <Link
              to="/appearance"
              className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 rounded-md bg-purple-500/10 text-purple-600">
                  <Palette className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">Tampilan Toko</p>
                  <p className="text-[10px] text-muted-foreground">
                    Kustomisasi warna & banner
                  </p>
                </div>
              </div>
              <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
