import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronRight, ChevronsUpDown, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useCategoriesQuery } from '@/features/admin/categories/api/categories.queries'
import { cn } from '@/lib/utils'

interface CategoryTreeNode {
  id: string
  name: string
  slug: string
  parentId: string | null
  children: CategoryTreeNode[]
}

function buildCategoryTree(
  categories: Array<{ id: string; name: string; slug: string; parentId: string | null }>
): CategoryTreeNode[] {
  const map = new Map<string, CategoryTreeNode>()
  categories.forEach((c) => {
    map.set(c.id, { ...c, children: [] })
  })

  const roots: CategoryTreeNode[] = []
  categories.forEach((c) => {
    const node = map.get(c.id)!
    if (c.parentId && map.has(c.parentId)) {
      map.get(c.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  })

  return roots
}

function nodeOrDescendantMatches(node: CategoryTreeNode, search: string): boolean {
  if (node.name.toLowerCase().includes(search)) return true
  return node.children.some((child) => nodeOrDescendantMatches(child, search))
}

function CategoryTreeItem({
  node,
  depth = 0,
  selectedIds,
  expandedIds,
  onToggleExpand,
  onSelect,
  searchQuery,
  multiple,
}: {
  node: CategoryTreeNode
  depth?: number
  selectedIds: string[]
  expandedIds: Set<string>
  onToggleExpand: (id: string, e: React.MouseEvent) => void
  onSelect: (id: string) => void
  searchQuery: string
  multiple: boolean
}) {
  const hasChildren = node.children.length > 0
  const isSearchActive = Boolean(searchQuery.trim())
  const isExpanded = isSearchActive ? true : expandedIds.has(node.id)
  const isSelected = selectedIds.includes(node.id)

  const search = searchQuery.toLowerCase().trim()
  if (search && !nodeOrDescendantMatches(node, search)) {
    return null
  }

  return (
    <div>
      <div
        onClick={() => onSelect(node.id)}
        className={cn(
          'group flex w-full items-center justify-between rounded-md py-1.5 pr-2 text-xs transition-colors hover:bg-muted cursor-pointer select-none',
          isSelected && 'bg-muted font-semibold text-primary'
        )}
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
      >
        <div className="flex items-center gap-1 min-w-0 flex-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => onToggleExpand(node.id, e)}
              className="flex size-4 shrink-0 items-center justify-center rounded hover:bg-muted-foreground/20 text-muted-foreground transition-transform"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              <ChevronRight
                className={cn(
                  'size-3.5 transition-transform duration-150',
                  isExpanded && 'rotate-90'
                )}
              />
            </button>
          ) : (
            <span className="size-4 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-1">
          {hasChildren && !isSearchActive && (
            <span className="text-[10px] text-muted-foreground/70 font-mono">
              ({node.children.length})
            </span>
          )}
          {isSelected && <Check className="size-3.5 text-primary" />}
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="space-y-0.5">
          {node.children.map((child) => (
            <CategoryTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedIds={selectedIds}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onSelect={onSelect}
              searchQuery={searchQuery}
              multiple={multiple}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CategoryTreeComboboxProps {
  selectedIds: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
  placeholder?: string
  className?: string
}

export function CategoryTreeCombobox({
  selectedIds,
  onChange,
  multiple = false,
  placeholder = 'Pilih kategori…',
  className,
}: CategoryTreeComboboxProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const categoriesQuery = useCategoriesQuery()
  const categories = categoriesQuery.data ?? []
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const categoryTree = useMemo(() => buildCategoryTree(categories), [categories])

  useEffect(() => {
    if (selectedIds.length > 0) {
      const ancestors = new Set<string>()
      selectedIds.forEach((id) => {
        let curr = categoryMap.get(id)
        while (curr?.parentId) {
          ancestors.add(curr.parentId)
          curr = categoryMap.get(curr.parentId)
        }
      })
      if (ancestors.size > 0) {
        setExpandedIds((prev) => new Set([...prev, ...ancestors]))
      }
    }
  }, [selectedIds, categoryMap])

  function toggleExpand(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function expandAll() {
    const allParentIds = new Set<string>()
    categories.forEach((c) => {
      if (c.parentId) allParentIds.add(c.parentId)
    })
    setExpandedIds(allParentIds)
  }

  function collapseAll() {
    setExpandedIds(new Set())
  }

  function handleSelect(id: string) {
    if (multiple) {
      const next = selectedIds.includes(id)
        ? selectedIds.filter((s) => s !== id)
        : [...selectedIds, id]
      onChange(next)
    } else {
      onChange([id])
      setOpen(false)
      setSearch('')
    }
  }

  const triggerLabel = (() => {
    if (selectedIds.length === 0) return placeholder
    if (selectedIds.length === 1) return categoryMap.get(selectedIds[0])?.name ?? placeholder
    return `${selectedIds.length} kategori dipilih`
  })()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn('justify-between font-normal text-xs sm:text-sm h-9', className)}
        >
          <span className="truncate">{triggerLabel}</span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-2" align="start">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari kategori…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 pr-7 text-xs"
            autoFocus
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between px-1 mb-1.5 text-[11px] text-muted-foreground">
          <span>Pilih Kategori</span>
          {!search && (
            <div className="flex items-center gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={expandAll}
                className="hover:text-foreground transition-colors cursor-pointer"
              >
                Buka semua
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={collapseAll}
                className="hover:text-foreground transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}
        </div>

        <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
          {!multiple && (
            <button
              type="button"
              onClick={() => {
                onChange([])
                setOpen(false)
                setSearch('')
              }}
              className={cn(
                'w-full flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-left transition-colors hover:bg-muted cursor-pointer',
                selectedIds.length === 0 && 'bg-muted font-semibold text-primary'
              )}
            >
              <span>{placeholder}</span>
              {selectedIds.length === 0 && <Check className="size-3.5 text-primary shrink-0" />}
            </button>
          )}

          {categoryTree.filter((root) =>
            search.trim() ? nodeOrDescendantMatches(root, search.toLowerCase().trim()) : true
          ).length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Kategori tidak ditemukan
            </p>
          ) : (
            categoryTree.map((root) => (
              <CategoryTreeItem
                key={root.id}
                node={root}
                depth={0}
                selectedIds={selectedIds}
                expandedIds={expandedIds}
                onToggleExpand={toggleExpand}
                onSelect={handleSelect}
                searchQuery={search}
                multiple={multiple}
              />
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
