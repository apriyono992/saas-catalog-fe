import { ArrowRight, Layers, Palette, Store, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { storeEnv } from '@/config/env'

const FEATURES = [
  {
    icon: Store,
    title: 'Subdomain Toko Instan',
    description: 'Setiap toko mendapatkan alamat subdomain unik secara otomatis.',
  },
  {
    icon: Palette,
    title: 'Kustomisasi Tampilan',
    description: 'Atur banner, warna tema, dan identitas toko langsung dari CMS.',
  },
  {
    icon: Layers,
    title: 'Katalog & Varian Lengkap',
    description: 'Kelola produk, kategori hierarkis, varian, dan tautan marketplace.',
  },
  {
    icon: TrendingUp,
    title: 'Analitik Klik Marketplace',
    description: 'Pantau performa produk dan jumlah klik ke setiap marketplace.',
  },
] as const

export function LandingPage() {
  const tenantLoginUrl = storeEnv.tenantUrl ? `${storeEnv.tenantUrl}/login` : '/login'
  const tenantRegisterUrl = storeEnv.tenantUrl ? `${storeEnv.tenantUrl}/register` : '/register'

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-lg">
            <Store className="h-5 w-5 text-primary" />
            <span>SaaS Catalog</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="outline" asChild>
              <a href={tenantRegisterUrl}>Daftar</a>
            </Button>
            <Button asChild>
              <a href={tenantLoginUrl}>
                Login Tenant
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Platform Katalog Produk Multi-Tenant
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Bangun etalase katalog produk online untuk bisnis Anda dengan subdomain sendiri,
            kelola banyak toko dalam satu akun, dan undang tim dengan kontrol akses RBAC.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Button size="lg" asChild>
              <a href={tenantRegisterUrl}>
                Buat Akun &amp; Toko Gratis
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href={tenantLoginUrl}>Masuk Portal Tenant</a>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <Card key={feature.title}>
                  <CardHeader>
                    <Icon className="h-6 w-6 text-primary mb-2" />
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        &copy; {new Date().getFullYear()} SaaS Catalog. All rights reserved.
      </footer>
    </div>
  )
}
