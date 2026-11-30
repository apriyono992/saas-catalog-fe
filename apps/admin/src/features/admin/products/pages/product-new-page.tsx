import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  Image as ImageIcon,
  Link2,
  Package,
  Rocket,
} from 'lucide-react'
import { PageHeader } from '@/components/common/page-header'
import { Stepper } from '@/components/common/stepper'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ProductDetailsForm } from '@/features/admin/products/components/product-details-form'
import { ProductImagesTab } from '@/features/admin/products/components/product-images-tab'
import { ProductMarketplaceLinksTab } from '@/features/admin/products/components/product-marketplace-links-tab'
import {
  useCreateProductMutation,
  useProductQuery,
  usePublishProductMutation,
  useUpdateProductMutation,
} from '@/features/admin/products/api/products.queries'
import { publishProduct } from '@/services/cms/products.api'
import { resolveAssetUrl } from '@/lib/resolve-asset-url'
import { formatCurrency } from '@/utils/format-currency'
import type { ProductFormValues } from '@/features/admin/products/product.schema'

const WIZARD_STEPS = [
  { id: 1, label: 'Informasi Produk', description: 'Detail & Kategori' },
  { id: 2, label: 'Upload Gambar', description: 'Foto Produk' },
  { id: 3, label: 'Marketplace Links', description: 'Tautan Toko' },
  { id: 4, label: 'Review & Publish', description: 'Konfirmasi Akhir' },
]

export default function ProductNewPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [createdProductId, setCreatedProductId] = useState<string | null>(null)
  const [isInstantPublishing, setIsInstantPublishing] = useState(false)

  const createMutation = useCreateProductMutation()
  const updateMutation = useUpdateProductMutation(createdProductId ?? '')
  const publishMutation = usePublishProductMutation(createdProductId ?? '')
  const productQuery = useProductQuery(createdProductId ?? undefined)
  const product = productQuery.data

  function buildDto(values: ProductFormValues) {
    return {
      name: values.name,
      slug: values.slug || undefined,
      description: values.description || undefined,
      categoryId: values.categoryId || undefined,
      categoryIds: values.categoryIds && values.categoryIds.length > 0 ? values.categoryIds : undefined,
      basePrice: values.basePrice || undefined,
      strikePrice: values.strikePrice || undefined,
    }
  }

  function handleStep1Submit(values: ProductFormValues) {
    if (createdProductId) {
      updateMutation.mutate(buildDto(values), {
        onSuccess: () => {
          toast.success('Informasi produk diperbarui')
          setStep(2)
        },
      })
    } else {
      createMutation.mutate(buildDto(values), {
        onSuccess: (newProduct) => {
          setCreatedProductId(newProduct.id)
          toast.success('Produk dibuat. Lanjut ke upload gambar.')
          setStep(2)
        },
      })
    }
  }

  function handleInstantPublish(values: ProductFormValues) {
    setIsInstantPublishing(true)
    if (createdProductId) {
      updateMutation.mutate(buildDto(values), {
        onSuccess: async () => {
          try {
            await publishProduct(createdProductId)
            toast.success('Produk berhasil diperbarui & dipublikasikan')
          } catch {
            toast.error('Gagal mempublikasikan produk')
          } finally {
            setIsInstantPublishing(false)
            navigate(`/products/${createdProductId}`, { replace: true })
          }
        },
        onError: () => setIsInstantPublishing(false),
      })
    } else {
      createMutation.mutate(buildDto(values), {
        onSuccess: async (newProduct) => {
          try {
            await publishProduct(newProduct.id)
            toast.success('Produk berhasil dibuat & dipublikasikan')
          } catch {
            toast.success('Produk berhasil dibuat')
            toast.error('Gagal mempublikasikan produk')
          } finally {
            setIsInstantPublishing(false)
            navigate(`/products/${newProduct.id}`, { replace: true })
          }
        },
        onError: () => setIsInstantPublishing(false),
      })
    }
  }

  function handleFinalPublish() {
    if (!createdProductId) return
    publishMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success('Produk berhasil dipublikasikan!')
        navigate(`/products/${createdProductId}`, { replace: true })
      },
    })
  }

  const initialFormValues: ProductFormValues = product
    ? {
        name: product.name,
        slug: product.slug,
        description: product.description ?? '',
        categoryId: product.categoryId ?? '',
        categoryIds:
          product.productCategories && product.productCategories.length > 0
            ? product.productCategories.map((pc) => pc.category.id)
            : product.categoryId
              ? [product.categoryId]
              : [],
        basePrice: product.basePrice ?? '',
        strikePrice: product.strikePrice ?? '',
      }
    : { name: '', slug: '', description: '', categoryId: '', basePrice: '', strikePrice: '' }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tambah Produk Baru"
        description="Ikuti langkah berikut untuk menambahkan produk, gambar, dan tautan marketplace."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link to="/products">
              <ArrowLeft className="size-4" />
              Kembali ke Daftar
            </Link>
          </Button>
        }
      />

      <div className="rounded-xl border bg-card p-4 sm:p-6 shadow-2xs">
        <Stepper
          steps={WIZARD_STEPS}
          currentStep={step}
          onStepClick={(targetStep) => {
            if (createdProductId || targetStep === 1) {
              setStep(targetStep)
            }
          }}
        />
      </div>

      {/* Step 1: Info Produk */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Langkah 1: Informasi Dasar Produk</CardTitle>
            <CardDescription>
              Isi nama, slug, kategori, dan harga produk Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProductDetailsForm
              key={createdProductId ?? 'new'}
              defaultValues={initialFormValues}
              submitLabel={createdProductId ? 'Simpan & Lanjut ke Gambar' : 'Lanjut ke Upload Gambar'}
              isPending={createMutation.isPending || updateMutation.isPending}
              onSubmit={handleStep1Submit}
              onPublish={handleInstantPublish}
              isPublishPending={isInstantPublishing}
            />
          </CardContent>
        </Card>
      )}

      {/* Step 2: Upload Gambar */}
      {step === 2 && createdProductId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="size-5 text-primary" />
              Langkah 2: Upload Gambar Produk
            </CardTitle>
            <CardDescription>
              Unggah satu atau beberapa foto untuk produk ini. Foto pertama akan menjadi gambar sampul utama.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ProductImagesTab productId={createdProductId} images={product?.images ?? []} />

            <div className="flex items-center justify-between border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="size-4" />
                Kembali
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(3)}
                >
                  Lewati
                </Button>
                <Button type="button" onClick={() => setStep(3)}>
                  Lanjut ke Marketplace Links
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Marketplace Links */}
      {step === 3 && createdProductId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="size-5 text-primary" />
              Langkah 3: Tautan Marketplace
            </CardTitle>
            <CardDescription>
              Tambahkan tautan produk di marketplace seperti Tokopedia, Shopee, TikTok Shop, atau situs web.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ProductMarketplaceLinksTab
              productId={createdProductId}
              links={product?.marketplaceLinks ?? []}
            />

            <div className="flex items-center justify-between border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="size-4" />
                Kembali
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(4)}
                >
                  Lewati
                </Button>
                <Button type="button" onClick={() => setStep(4)}>
                  Lanjut ke Review
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Review & Publish */}
      {step === 4 && createdProductId && product && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="size-5 text-primary" />
              Langkah 4: Review & Selesai
            </CardTitle>
            <CardDescription>
              Periksa kembali data produk Anda sebelum menyimpannya atau langsung mempublikasikannya.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Product Info Summary */}
              <div className="space-y-4 rounded-xl border p-4 bg-muted/20">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base">{product.name}</h3>
                  <Badge variant="outline" className="capitalize">
                    {product.status}
                  </Badge>
                </div>

                <div className="text-sm space-y-1">
                  <p className="text-muted-foreground">Slug:</p>
                  <p className="font-mono text-xs">{product.slug}</p>
                </div>

                <div className="text-sm space-y-1">
                  <p className="text-muted-foreground">Harga:</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-foreground">
                      {formatCurrency(product.basePrice)}
                    </span>
                    {product.strikePrice && (
                      <span className="text-xs text-muted-foreground line-through">
                        {formatCurrency(product.strikePrice)}
                      </span>
                    )}
                  </div>
                </div>

                {product.productCategories && product.productCategories.length > 0 && (
                  <div className="text-sm space-y-1.5">
                    <p className="text-muted-foreground">Kategori:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {product.productCategories.map((pc) => (
                        <Badge key={pc.category.id} variant="secondary" className="text-xs">
                          {pc.category.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {product.description && (
                  <div className="text-sm space-y-1">
                    <p className="text-muted-foreground">Deskripsi:</p>
                    <p className="text-xs text-foreground whitespace-pre-line line-clamp-4">
                      {product.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Images & Links Summary */}
              <div className="space-y-4">
                <div className="rounded-xl border p-4 bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium flex items-center gap-1.5">
                      <ImageIcon className="size-4 text-muted-foreground" />
                      Gambar ({product.images?.length ?? 0})
                    </span>
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs"
                      onClick={() => setStep(2)}
                    >
                      Ubah gambar
                    </Button>
                  </div>

                  {product.images && product.images.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {product.images.slice(0, 4).map((img, idx) => (
                        <div
                          key={img.id}
                          className="relative aspect-square rounded-lg border overflow-hidden bg-background"
                        >
                          <img
                            src={resolveAssetUrl(img.url)}
                            alt=""
                            className="size-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1 left-1 rounded bg-background/90 px-1 text-[9px] font-bold">
                              Utama
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic py-2">
                      Belum ada gambar diunggah.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border p-4 bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium flex items-center gap-1.5">
                      <Globe className="size-4 text-muted-foreground" />
                      Marketplace Links ({product.marketplaceLinks?.length ?? 0})
                    </span>
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs"
                      onClick={() => setStep(3)}
                    >
                      Ubah links
                    </Button>
                  </div>

                  {product.marketplaceLinks && product.marketplaceLinks.length > 0 ? (
                    <div className="space-y-1.5 pt-1">
                      {product.marketplaceLinks.map((link) => (
                        <div
                          key={link.id}
                          className="flex items-center justify-between text-xs rounded-md bg-background border px-2.5 py-1.5"
                        >
                          <span className="font-medium">{link.marketplaceName}</span>
                          <span className="text-muted-foreground truncate max-w-[180px]">
                            {link.url}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic py-2">
                      Belum ada tautan marketplace ditambahkan.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setStep(3)}>
                <ArrowLeft className="size-4" />
                Kembali ke Marketplace Links
              </Button>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    toast.success('Produk disimpan sebagai draft')
                    navigate(`/products/${createdProductId}`, { replace: true })
                  }}
                >
                  <Check className="size-4" />
                  Simpan sebagai Draft
                </Button>
                <Button
                  type="button"
                  disabled={publishMutation.isPending}
                  onClick={handleFinalPublish}
                >
                  <Rocket className="size-4" />
                  {publishMutation.isPending ? 'Mempublikasikan…' : 'Publish Produk'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
