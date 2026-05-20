import { createClient } from '@/lib/supabase/server'
import { formatCurrency } from '@/lib/utils'
import {
  ShoppingCart, Package, TrendingUp, AlertTriangle,
  DollarSign, BarChart2
} from 'lucide-react'
import { SalesChart } from '@/components/sales/sales-chart'

async function getDashboardData() {
  const supabase = await createClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)

  const [todaySales, monthSales, products, lowStock] = await Promise.all([
    supabase.from('sales').select('total').eq('status', 'completed').gte('created_at', today.toISOString()),
    supabase.from('sales').select('total').eq('status', 'completed').gte('created_at', startOfMonth.toISOString()),
    supabase.from('products').select('id', { count: 'exact' }).eq('active', true),
    supabase.from('products').select('id', { count: 'exact' }).eq('active', true).filter('stock', 'lte', 'min_stock'),
  ])

  const totalToday = (todaySales.data || []).reduce((s, r) => s + Number(r.total), 0)
  const totalMonth = (monthSales.data || []).reduce((s, r) => s + Number(r.total), 0)

  // Last 7 days sales for chart
  const last7 = await Promise.all(
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      d.setHours(0, 0, 0, 0)
      const end = new Date(d)
      end.setHours(23, 59, 59, 999)
      return supabase
        .from('sales')
        .select('total')
        .eq('status', 'completed')
        .gte('created_at', d.toISOString())
        .lte('created_at', end.toISOString())
        .then(({ data }) => ({
          date: d.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric' }),
          total: (data || []).reduce((s, r) => s + Number(r.total), 0),
        }))
    })
  )

  return {
    totalToday,
    totalMonth,
    salesCountToday: todaySales.data?.length ?? 0,
    productCount: products.count ?? 0,
    lowStockCount: lowStock.count ?? 0,
    chartData: last7,
  }
}

export default async function DashboardPage() {
  const data = await getDashboardData()

  const stats = [
    {
      label: 'Ventas hoy',
      value: formatCurrency(data.totalToday),
      sub: `${data.salesCountToday} transacciones`,
      icon: ShoppingCart,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Ingresos del mes',
      value: formatCurrency(data.totalMonth),
      sub: 'Mes en curso',
      icon: DollarSign,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Productos activos',
      value: data.productCount.toString(),
      sub: 'En catálogo',
      icon: Package,
      color: 'text-violet-600 bg-violet-50',
    },
    {
      label: 'Stock bajo',
      value: data.lowStockCount.toString(),
      sub: 'Requieren reposición',
      icon: AlertTriangle,
      color: 'text-amber-600 bg-amber-50',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">Resumen del negocio en tiempo real</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-gray-500">{s.label}</p>
                <div className={`p-2 rounded-lg ${s.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-400 mt-1">{s.sub}</p>
            </div>
          )
        })}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="h-5 w-5 text-emerald-600" />
          <h2 className="font-semibold text-gray-900">Ventas últimos 7 días</h2>
        </div>
        <SalesChart data={data.chartData} />
      </div>
    </div>
  )
}
