import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function calculateMargin(purchasePrice: number, salePrice: number): number {
  if (salePrice === 0) return 0
  return ((salePrice - purchasePrice) / salePrice) * 100
}

export function calculateMarkup(purchasePrice: number, salePrice: number): number {
  if (purchasePrice === 0) return 0
  return ((salePrice - purchasePrice) / purchasePrice) * 100
}

export function salePriceFromMargin(purchasePrice: number, marginPercent: number): number {
  if (marginPercent >= 100) return 0
  return purchasePrice / (1 - marginPercent / 100)
}

export function salePriceFromMarkup(purchasePrice: number, markupPercent: number): number {
  return purchasePrice * (1 + markupPercent / 100)
}
