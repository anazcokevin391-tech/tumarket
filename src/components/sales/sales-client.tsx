'use client'
import { useState, useMemo } from 'react'
import { Sale } from '@/lib/types'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { SalesChart } from '@/components/sales/sales-chart'
import { Eye, BarChart2, ShoppingBag, TrendingUp, Banknote } from 'lucide-react'

interface SalesClientProps {
  sales: Sale[]
  isAdmin: boolean
}

const PAYMENT_LABELS: Record<string, string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
}

const PAYMENT_VARIANT: Record<string, 'success' | 'info' | 'neutral'> = {
  efectivo: 'success',
  tarjeta: 'info',
  transferencia: 'neutral',
}

export function SalesClient({ sales, isAdmin }: SalesClientProps) {
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('week')
  const [detail, setDetail] = useState<Sale | null>(null)

  const now = new Date()

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      const d = new Date(s.created_at)
      if (period === 'today') {
        return d.toDateString() === now.toDateString()
      }
      if (period === 'week') {
        const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7)
        return d >= weekAgo
      }
      if (period === 'month') {
        const monthAgo = new Date(now); monthAgo.setMonth(now.getMonth() - 1)
        return d >= monthAgo
      }
      return true
    })
  }, [sales, period])

  const totalRevenue = filtered.reduce((s, r) => s + Number(r.total), 0)
  const totalProfit = filtered.reduce((s, r) => {
    const profit = (r.items || []).reduce((acc, item) =>
      acc + (item.unit_price - item.purchase_price) * item.quantity, 0)
    return s + profit
  }, 0)
  const avgTicket = filtered.length > 0 ? totalRevenue / filtered.length : 0

  // Chart data for last 7 days
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const label = d.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric' })
    const total = sales
      .filter((s) => new Date(s.created_at).toDateString() === d.toDateString())
      .reduce((sum, s) => sum + Number(s.total), 0)
    return { date: label, total }
  })

  const periodOptions = [
    { key: 'today', label: 'Hoy' },
    { key: 'week', label: '7 días' },
    { key: 'month', label: '30 días' },
    { key: 'all', label: 'Todo' },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ventas</h1>
          <p className="text-gray-500 text-sm">Historial y reportes de ventas</p>
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {periodOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setPeriod(opt.key as typeof period)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                period === opt.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Ingresos', value: formatCurrency(totalRevenue), icon: Banknote, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Ganancia neta', value: formatCurrency(totalProfit), icon: TrendingUp, color: 'text-blue-600 bg-blue-50' },
          { label: 'Ticket promedio', value: formatCurrency(avgTicket), icon: ShoppingBag, color: 'text-violet-600 bg-violet-50' },
        ].map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-500">{s.label}</p>
                <div className={`p-2 rounded-lg ${s.color}`}><Icon className="h-4 w-4" /></div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-400 mt-1">{filtered.length} ventas</p>
            </div>
          )
        })}
      </div>

      {/* Chart */}
      {isAdmin && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 className="h-5 w-5 text-emerald-600" />
            <h2 className="font-semibold text-gray-900">Últimos 7 días</h2>
          </div>
          <SalesChart data={chartData} />
        </div>
      )}

      {/* Sales table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-500">Fecha</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Método</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Total</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Ganancia</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">
                    <ShoppingBag className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    No hay ventas en el período seleccionado
                  </td>
                </tr>
              ) : filtered.map((s) => {
                const profit = (s.items || []).reduce((acc, item) =>
                  acc + (item.unit_price - item.purchase_price) * item.quantity, 0)
                return (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-600">{formatDate(s.created_at)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={PAYMENT_VARIANT[s.payment_method]}>
                        {PAYMENT_LABELS[s.payment_method]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(Number(s.total))}</td>
                    <td className="px-4 py-3 text-right text-emerald-600 font-medium">{formatCurrency(profit)}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => setDetail(s)}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale detail modal */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title="Detalle de venta" size="md">
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-gray-500 text-xs uppercase tracking-wide">Fecha</p><p className="font-semibold text-gray-900 mt-0.5">{formatDate(detail.created_at)}</p></div>
              <div><p className="text-gray-500 text-xs uppercase tracking-wide">Pago</p><p className="font-semibold text-gray-900 mt-0.5 capitalize">{PAYMENT_LABELS[detail.payment_method]}</p></div>
              {detail.cash_received && <div><p className="text-gray-500 text-xs uppercase tracking-wide">Recibido</p><p className="font-semibold text-gray-900 mt-0.5">{formatCurrency(detail.cash_received)}</p></div>}
              {detail.change_amount != null && detail.change_amount > 0 && <div><p className="text-gray-500 text-xs uppercase tracking-wide">Vuelto</p><p className="font-semibold text-emerald-600 mt-0.5">{formatCurrency(detail.change_amount)}</p></div>}
            </div>
            {detail.notes && <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{detail.notes}</p>}
            <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold text-gray-700">Producto</th>
                  <th className="text-right px-3 py-2 font-semibold text-gray-700">Cant.</th>
                  <th className="text-right px-3 py-2 font-semibold text-gray-700">Precio</th>
                  <th className="text-right px-3 py-2 font-semibold text-gray-700">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(detail.items || []).map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-900 font-medium">{item.product_name}</td>
                    <td className="px-3 py-2 text-right text-gray-800">{item.quantity}</td>
                    <td className="px-3 py-2 text-right text-gray-800">{formatCurrency(item.unit_price)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-between text-base font-bold text-gray-900 pt-1 border-t border-gray-100">
              <span>Total</span>
              <span className="text-emerald-700">{formatCurrency(Number(detail.total))}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
