'use client'
import { useState } from 'react'
import {
  formatCurrency, calculateMargin, calculateMarkup,
  salePriceFromMargin, salePriceFromMarkup
} from '@/lib/utils'
import { Calculator, ArrowRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

export default function MarginCalculatorPage() {
  const [purchasePrice, setPurchasePrice] = useState('')
  const [salePrice, setSalePrice] = useState('')
  const [targetMargin, setTargetMargin] = useState('')
  const [targetMarkup, setTargetMarkup] = useState('')

  const purchase = Number(purchasePrice)
  const sale = Number(salePrice)
  const margin = purchase > 0 && sale > 0 ? calculateMargin(purchase, sale) : null
  const markup = purchase > 0 && sale > 0 ? calculateMarkup(purchase, sale) : null
  const profit = purchase > 0 && sale > 0 ? sale - purchase : null

  const suggestedFromMargin = purchase > 0 && Number(targetMargin) > 0
    ? salePriceFromMargin(purchase, Number(targetMargin))
    : null

  const suggestedFromMarkup = purchase > 0 && Number(targetMarkup) > 0
    ? salePriceFromMarkup(purchase, Number(targetMarkup))
    : null

  const getMarginVariant = (m: number): 'success' | 'warning' | 'danger' => {
    if (m >= 20) return 'success'
    if (m >= 10) return 'warning'
    return 'danger'
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Calculadora de Márgenes</h1>
        <p className="text-gray-500 text-sm mt-0.5">Calcula precios de venta y márgenes para tus productos</p>
      </div>

      {/* Analyzer */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Calculator className="h-5 w-5 text-emerald-600" />
          <h2 className="font-semibold text-gray-900">Analizar producto existente</h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            id="purchase"
            label="Precio de compra"
            type="number"
            min="0"
            value={purchasePrice}
            onChange={(e) => setPurchasePrice(e.target.value)}
            prefix="$"
            placeholder="0"
          />
          <Input
            id="sale"
            label="Precio de venta"
            type="number"
            min="0"
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
            prefix="$"
            placeholder="0"
          />
        </div>

        {margin !== null && markup !== null && profit !== null && (
          <div className="grid grid-cols-3 gap-3 mt-2">
            {[
              { label: 'Margen real', value: `${margin.toFixed(2)}%`, sub: 'sobre precio venta', variant: getMarginVariant(margin) },
              { label: 'Markup', value: `${markup.toFixed(2)}%`, sub: 'sobre precio compra', variant: getMarginVariant(markup) },
              { label: 'Ganancia', value: formatCurrency(profit), sub: 'por unidad', variant: profit > 0 ? 'success' : 'danger' as const },
            ].map((item) => (
              <div key={item.label} className={`rounded-xl p-4 text-center ${
                item.variant === 'success' ? 'bg-emerald-50' :
                item.variant === 'warning' ? 'bg-amber-50' : 'bg-red-50'
              }`}>
                <p className={`text-2xl font-bold ${
                  item.variant === 'success' ? 'text-emerald-700' :
                  item.variant === 'warning' ? 'text-amber-700' : 'text-red-700'
                }`}>{item.value}</p>
                <p className="text-xs text-gray-500 font-medium mt-1">{item.label}</p>
                <p className="text-xs text-gray-400">{item.sub}</p>
              </div>
            ))}
          </div>
        )}

        {margin !== null && (
          <div className={`text-sm rounded-lg p-3 ${
            margin >= 20 ? 'bg-emerald-50 text-emerald-700' :
            margin >= 10 ? 'bg-amber-50 text-amber-700' :
            'bg-red-50 text-red-700'
          }`}>
            {margin >= 20
              ? '✓ Margen saludable. El producto es rentable.'
              : margin >= 10
              ? '⚠ Margen bajo. Considera subir el precio de venta.'
              : '✗ Margen muy bajo o negativo. Revisa tu precio de venta.'}
          </div>
        )}
      </div>

      {/* Suggested price calculator */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-5">
        <h2 className="font-semibold text-gray-900">Calcular precio sugerido</h2>

        <div className="space-y-4">
          <Input
            id="purchase2"
            label="Precio de compra del producto"
            type="number"
            min="0"
            value={purchasePrice}
            onChange={(e) => setPurchasePrice(e.target.value)}
            prefix="$"
            placeholder="0"
          />

          {/* By margin */}
          <div className="border border-gray-100 rounded-xl p-4 space-y-3">
            <p className="text-sm font-medium text-gray-700">Método 1: Por margen deseado</p>
            <p className="text-xs text-gray-400">El margen se calcula sobre el precio de venta final</p>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Input
                  id="target_margin"
                  label="Margen objetivo (%)"
                  type="number"
                  min="0"
                  max="99"
                  value={targetMargin}
                  onChange={(e) => setTargetMargin(e.target.value)}
                  placeholder="30"
                />
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400 mb-2 shrink-0" />
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-500 mb-1">Precio sugerido</p>
                <p className="text-xl font-bold text-emerald-700">
                  {suggestedFromMargin ? formatCurrency(Math.ceil(suggestedFromMargin)) : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* By markup */}
          <div className="border border-gray-100 rounded-xl p-4 space-y-3">
            <p className="text-sm font-medium text-gray-700">Método 2: Por markup sobre costo</p>
            <p className="text-xs text-gray-400">El markup se calcula sobre el precio de compra</p>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Input
                  id="target_markup"
                  label="Markup objetivo (%)"
                  type="number"
                  min="0"
                  value={targetMarkup}
                  onChange={(e) => setTargetMarkup(e.target.value)}
                  placeholder="50"
                />
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400 mb-2 shrink-0" />
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-500 mb-1">Precio sugerido</p>
                <p className="text-xl font-bold text-emerald-700">
                  {suggestedFromMarkup ? formatCurrency(Math.ceil(suggestedFromMarkup)) : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Reference table */}
        <div className="border border-gray-100 rounded-xl overflow-hidden">
          <div className="bg-gray-50 px-4 py-2">
            <p className="text-xs font-medium text-gray-500">Referencia rápida de márgenes</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Margen</th>
                <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Markup equiv.</th>
                <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Tipo de negocio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {[
                { margin: '5%', markup: '5.3%', type: 'Supermercado básico (volumen)' },
                { margin: '15%', markup: '17.6%', type: 'Supermercado promedio' },
                { margin: '25%', markup: '33.3%', type: 'Productos procesados' },
                { margin: '40%', markup: '66.7%', type: 'Productos de alta rotación' },
                { margin: '50%', markup: '100%', type: 'Productos gourmets / especiales' },
              ].map((row) => (
                <tr key={row.margin} className="hover:bg-gray-50">
                  <td className="px-4 py-2">
                    <Badge variant={
                      parseFloat(row.margin) >= 25 ? 'success' :
                      parseFloat(row.margin) >= 15 ? 'warning' : 'danger'
                    }>{row.margin}</Badge>
                  </td>
                  <td className="px-4 py-2 text-gray-600">{row.markup}</td>
                  <td className="px-4 py-2 text-gray-500">{row.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
