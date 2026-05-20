'use client'
import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Product, Category } from '@/lib/types'
import { formatCurrency, calculateMargin } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { ProductForm } from '@/components/products/product-form'
import { Plus, Search, Edit2, ToggleLeft, ToggleRight, AlertTriangle, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

interface ProductsClientProps {
  initialProducts: Product[]
  categories: Category[]
  role: 'admin' | 'supervisor'
}

export function ProductsClient({ initialProducts, categories, role }: ProductsClientProps) {
  const router = useRouter()
  const [products, setProducts] = useState(initialProducts)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'low'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.sku || '').toLowerCase().includes(search.toLowerCase())
      const matchCategory = !filterCategory || p.category_id === filterCategory
      const matchStatus =
        filterStatus === 'all' ? true :
        filterStatus === 'active' ? p.active :
        filterStatus === 'inactive' ? !p.active :
        p.stock <= p.min_stock
      return matchSearch && matchCategory && matchStatus
    })
  }, [products, search, filterCategory, filterStatus])

  const handleSave = async (data: Partial<Product>) => {
    const supabase = createClient()
    if (editingProduct) {
      const { data: updated, error } = await supabase
        .from('products')
        .update(data)
        .eq('id', editingProduct.id)
        .select('*, category:categories(id, name)')
        .single()
      if (error) { toast.error('Error al actualizar'); return }
      setProducts((prev) => prev.map((p) => p.id === editingProduct.id ? updated : p))
      toast.success('Producto actualizado')
    } else {
      const { data: created, error } = await supabase
        .from('products')
        .insert(data)
        .select('*, category:categories(id, name)')
        .single()
      if (error) { toast.error('Error al crear producto'); return }
      setProducts((prev) => [created, ...prev])
      toast.success('Producto creado')
    }
    setModalOpen(false)
    setEditingProduct(null)
  }

  const toggleActive = async (product: Product) => {
    const supabase = createClient()
    const { error } = await supabase
      .from('products')
      .update({ active: !product.active })
      .eq('id', product.id)
    if (error) { toast.error('Error al cambiar estado'); return }
    setProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, active: !p.active } : p))
    toast.success(product.active ? 'Producto desactivado' : 'Producto activado')
  }

  const openEdit = (p: Product) => { setEditingProduct(p); setModalOpen(true) }
  const openCreate = () => { setEditingProduct(null); setModalOpen(true) }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
          <p className="text-gray-500 text-sm">{products.length} productos en catálogo</p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" />
          Nuevo producto
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
        >
          <option value="all">Todos</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="low">Stock bajo</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-500">Producto</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Categoría</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">P. Compra</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">P. Venta</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Margen</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Stock</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Estado</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">
                    <Package className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    No hay productos que coincidan
                  </td>
                </tr>
              ) : filtered.map((p) => {
                const margin = calculateMargin(p.purchase_price, p.sale_price)
                const isLowStock = p.stock <= p.min_stock
                return (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{p.name}</p>
                      {p.sku && <p className="text-xs text-gray-400">SKU: {p.sku}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{p.category?.name || '—'}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(p.purchase_price)}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(p.sale_price)}</td>
                    <td className="px-4 py-3 text-right">
                      <Badge variant={margin >= 20 ? 'success' : margin >= 10 ? 'warning' : 'danger'}>
                        {margin.toFixed(1)}%
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${isLowStock ? 'text-amber-600' : 'text-gray-900'}`}>
                        {p.stock} {p.unit}
                      </span>
                      {isLowStock && <AlertTriangle className="inline h-3.5 w-3.5 text-amber-500 ml-1" />}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={p.active ? 'success' : 'neutral'}>
                        {p.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toggleActive(p)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                          title={p.active ? 'Desactivar' : 'Activar'}
                        >
                          {p.active
                            ? <ToggleRight className="h-4 w-4 text-emerald-500" />
                            : <ToggleLeft className="h-4 w-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingProduct(null) }}
        title={editingProduct ? 'Editar producto' : 'Nuevo producto'}
        size="lg"
      >
        <ProductForm
          product={editingProduct}
          categories={categories}
          onSave={handleSave}
          onCancel={() => { setModalOpen(false); setEditingProduct(null) }}
        />
      </Modal>
    </div>
  )
}
