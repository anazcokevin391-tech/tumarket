'use client'
import { useState, useEffect } from 'react'
import { Product, Category } from '@/lib/types'
import { calculateMargin, formatCurrency } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'

interface ProductFormProps {
  product: Product | null
  categories: Category[]
  onSave: (data: Partial<Product>) => Promise<void>
  onCancel: () => void
}

const UNIT_OPTIONS = [
  { value: 'unidad', label: 'Unidad' },
  { value: 'kg', label: 'Kilogramo (kg)' },
  { value: 'gr', label: 'Gramo (gr)' },
  { value: 'lt', label: 'Litro (lt)' },
  { value: 'ml', label: 'Mililitro (ml)' },
  { value: 'pack', label: 'Pack' },
  { value: 'caja', label: 'Caja' },
]

export function ProductForm({ product, categories, onSave, onCancel }: ProductFormProps) {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    category_id: product?.category_id || '',
    purchase_price: product?.purchase_price?.toString() || '0',
    sale_price: product?.sale_price?.toString() || '0',
    stock: product?.stock?.toString() || '0',
    min_stock: product?.min_stock?.toString() || '5',
    unit: product?.unit || 'unidad',
    active: product?.active ?? true,
  })

  const margin = calculateMargin(Number(form.purchase_price), Number(form.sale_price))
  const profit = Number(form.sale_price) - Number(form.purchase_price)

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await onSave({
      name: form.name,
      sku: form.sku || null,
      category_id: form.category_id || null,
      purchase_price: Number(form.purchase_price),
      sale_price: Number(form.sale_price),
      stock: Number(form.stock),
      min_stock: Number(form.min_stock),
      unit: form.unit,
      active: form.active,
    })
    setLoading(false)
  }

  const catOptions = categories.map((c) => ({ value: c.id, label: c.name }))

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Input id="name" label="Nombre del producto *" value={form.name} onChange={set('name')} required placeholder="Ej: Leche Entera 1lt" />
        </div>
        <Input id="sku" label="SKU / Código" value={form.sku} onChange={set('sku')} placeholder="Opcional" />
        <Select
          id="category"
          label="Categoría"
          value={form.category_id}
          onChange={set('category_id')}
          options={catOptions}
          placeholder="Sin categoría"
        />
        <Input id="purchase_price" label="Precio de compra *" type="number" min="0" step="1" value={form.purchase_price} onChange={set('purchase_price')} prefix="$" required />
        <Input id="sale_price" label="Precio de venta *" type="number" min="0" step="1" value={form.sale_price} onChange={set('sale_price')} prefix="$" required />
        <Input id="stock" label="Stock actual" type="number" min="0" value={form.stock} onChange={set('stock')} />
        <Input id="min_stock" label="Stock mínimo (alerta)" type="number" min="0" value={form.min_stock} onChange={set('min_stock')} />
        <Select id="unit" label="Unidad de medida" value={form.unit} onChange={set('unit')} options={UNIT_OPTIONS} />
      </div>

      {/* Margin preview */}
      {Number(form.purchase_price) > 0 && Number(form.sale_price) > 0 && (
        <div className={`rounded-lg p-3 text-sm flex items-center justify-between ${
          margin >= 20 ? 'bg-emerald-50 text-emerald-700' :
          margin >= 10 ? 'bg-amber-50 text-amber-700' :
          'bg-red-50 text-red-700'
        }`}>
          <span>Margen real: <strong>{margin.toFixed(1)}%</strong></span>
          <span>Ganancia por unidad: <strong>{formatCurrency(profit)}</strong></span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="active"
          checked={form.active}
          onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
          className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
        />
        <label htmlFor="active" className="text-sm text-gray-700">Producto activo (visible en POS)</label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Cancelar</Button>
        <Button type="submit" loading={loading} className="flex-1">
          {product ? 'Guardar cambios' : 'Crear producto'}
        </Button>
      </div>
    </form>
  )
}
