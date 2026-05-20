'use client'
import { useState, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Product, Category, CartItem } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Search, Plus, Minus, Trash2, ShoppingCart,
  CreditCard, Banknote, ArrowLeftRight, CheckCircle, X
} from 'lucide-react'
import toast from 'react-hot-toast'

interface POSClientProps {
  userId: string
  initialProducts: Product[]
  categories: Category[]
}

type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia'

export function POSClient({ userId, initialProducts, categories }: POSClientProps) {
  const [products, setProducts] = useState(initialProducts)
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo')
  const [cashReceived, setCashReceived] = useState('')
  const [processing, setProcessing] = useState(false)
  const [successSale, setSuccessSale] = useState<{ total: number; change: number } | null>(null)
  const [notes, setNotes] = useState('')

  const filtered = useMemo(() => products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = !filterCategory || p.category_id === filterCategory
    return matchSearch && matchCat
  }), [products, search, filterCategory])

  const total = useMemo(() => cart.reduce((s, i) => s + i.product.sale_price * i.quantity, 0), [cart])
  const change = Number(cashReceived) - total

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id)
      if (existing) {
        if (existing.quantity >= product.stock) { toast.error('Sin stock suficiente'); return prev }
        return prev.map((i) => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      }
      return [...prev, { product, quantity: 1 }]
    })
  }, [])

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) => prev
      .map((i) => {
        if (i.product.id !== productId) return i
        const newQty = i.quantity + delta
        if (newQty > i.product.stock) { toast.error('Sin stock suficiente'); return i }
        return { ...i, quantity: Math.max(0, newQty) }
      })
      .filter((i) => i.quantity > 0)
    )
  }

  const removeFromCart = (productId: string) =>
    setCart((prev) => prev.filter((i) => i.product.id !== productId))

  const clearCart = () => { setCart([]); setCashReceived(''); setNotes('') }

  const processSale = async () => {
    if (cart.length === 0) { toast.error('El carrito está vacío'); return }
    if (paymentMethod === 'efectivo' && Number(cashReceived) < total) {
      toast.error('Efectivo insuficiente'); return
    }
    setProcessing(true)
    const supabase = createClient()
    const items = cart.map((i) => ({
      product_id: i.product.id,
      product_name: i.product.name,
      quantity: i.quantity,
      unit_price: i.product.sale_price,
      purchase_price: i.product.purchase_price,
      subtotal: i.product.sale_price * i.quantity,
    }))

    const { data, error } = await supabase.rpc('process_sale', {
      p_user_id: userId,
      p_payment_method: paymentMethod,
      p_cash_received: paymentMethod === 'efectivo' ? Number(cashReceived) : total,
      p_notes: notes || null,
      p_items: items,
    })

    if (error) {
      toast.error(error.message || 'Error al procesar venta')
      setProcessing(false)
      return
    }

    // Update local stock
    setProducts((prev) => prev.map((p) => {
      const item = cart.find((c) => c.product.id === p.id)
      if (!item) return p
      const newStock = p.stock - item.quantity
      return { ...p, stock: newStock }
    }).filter((p) => p.stock > 0))

    setSuccessSale({ total, change: paymentMethod === 'efectivo' ? change : 0 })
    clearCart()
    setProcessing(false)
  }

  const paymentOptions = [
    { key: 'efectivo' as PaymentMethod, label: 'Efectivo', icon: Banknote },
    { key: 'tarjeta' as PaymentMethod, label: 'Tarjeta', icon: CreditCard },
    { key: 'transferencia' as PaymentMethod, label: 'Transferencia', icon: ArrowLeftRight },
  ]

  if (successSale) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4 bg-white rounded-2xl shadow-lg p-10 max-w-sm w-full">
          <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto" />
          <h2 className="text-2xl font-bold text-gray-900">¡Venta exitosa!</h2>
          <div className="space-y-1 text-gray-600">
            <p>Total: <span className="font-bold text-gray-900">{formatCurrency(successSale.total)}</span></p>
            {paymentMethod === 'efectivo' && successSale.change >= 0 && (
              <p>Vuelto: <span className="font-bold text-emerald-600">{formatCurrency(successSale.change)}</span></p>
            )}
          </div>
          <Button onClick={() => setSuccessSale(null)} size="lg" className="w-full">
            Nueva venta
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col lg:flex-row gap-5 h-full min-h-screen">
      {/* Products panel */}
      <div className="flex-1 space-y-4 min-w-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Punto de Venta</h1>
          <p className="text-gray-500 text-sm">Selecciona productos para agregar al carrito</p>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar producto..."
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
            <option value="">Todas</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((p) => {
            const inCart = cart.find((i) => i.product.id === p.id)
            return (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-left hover:border-emerald-300 hover:shadow-md transition-all group relative"
              >
                {inCart && (
                  <span className="absolute top-2 right-2 bg-emerald-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {inCart.quantity}
                  </span>
                )}
                <p className="font-medium text-gray-900 text-sm leading-tight line-clamp-2 mb-2">{p.name}</p>
                <p className="text-emerald-700 font-bold text-base">{formatCurrency(p.sale_price)}</p>
                <p className="text-xs text-gray-400 mt-0.5">Stock: {p.stock} {p.unit}</p>
                {p.stock <= p.min_stock && (
                  <Badge variant="warning" className="mt-1">Stock bajo</Badge>
                )}
              </button>
            )
          })}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-400">
              No hay productos disponibles
            </div>
          )}
        </div>
      </div>

      {/* Cart panel */}
      <div className="w-full lg:w-96 bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col h-fit lg:sticky lg:top-0">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-emerald-600" />
            <h2 className="font-semibold text-gray-900">Carrito</h2>
            <Badge variant="info">{cart.length}</Badge>
          </div>
          {cart.length > 0 && (
            <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-600 transition-colors">
              Vaciar
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-50 max-h-80 lg:max-h-96">
          {cart.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">
              <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-30" />
              El carrito está vacío
            </div>
          ) : cart.map((item) => (
            <div key={item.product.id} className="p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{item.product.name}</p>
                <p className="text-xs text-gray-400">{formatCurrency(item.product.sale_price)} c/u</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => updateQty(item.product.id, -1)}
                  className="p-1 rounded-lg hover:bg-gray-100 text-gray-400"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-medium">{item.quantity}</span>
                <button
                  onClick={() => updateQty(item.product.id, 1)}
                  className="p-1 rounded-lg hover:bg-gray-100 text-gray-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="text-right min-w-16">
                <p className="text-sm font-semibold text-gray-900">
                  {formatCurrency(item.product.sale_price * item.quantity)}
                </p>
              </div>
              <button
                onClick={() => removeFromCart(item.product.id)}
                className="p-1 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Payment section */}
        <div className="p-4 border-t border-gray-100 space-y-3">
          <div className="flex items-center justify-between text-lg font-bold text-gray-900">
            <span>Total</span>
            <span className="text-emerald-700">{formatCurrency(total)}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {paymentOptions.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setPaymentMethod(key)}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs font-medium transition-all ${
                  paymentMethod === key
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {paymentMethod === 'efectivo' && (
            <div className="space-y-1">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                <input
                  type="number"
                  placeholder="Efectivo recibido"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="w-full pl-7 pr-3 py-2 text-sm text-gray-900 placeholder-gray-500 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              {Number(cashReceived) >= total && total > 0 && (
                <p className="text-sm text-emerald-600 font-medium">
                  Vuelto: {formatCurrency(change)}
                </p>
              )}
            </div>
          )}

          <input
            type="text"
            placeholder="Notas (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm text-gray-900 placeholder-gray-500 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <Button
            onClick={processSale}
            loading={processing}
            className="w-full"
            size="lg"
            disabled={cart.length === 0}
          >
            Procesar venta
          </Button>
        </div>
      </div>
    </div>
  )
}
